import React, { useEffect, useMemo, useState } from "react";
import Ico from './Ico';
import { C } from '../brand';
import {
  Card, CardContent, Typography, Box, Table, TableHead, TableBody,
  TableRow, TableCell, Chip, Paper, Fade
} from "@mui/material";
import { createTheme } from '@mui/material/styles';
import ResultStrip from "./ResultStrip";
import GameCarousel from "./GameCarousel";
import { PlayerName } from "./PlayerProfile";
import { getNflRosterIds } from "../services/players";
import { darkLogo } from "../utils/logos";
import UpcomingGameMatchup from "./UpcomingGameMatchup";
import GameParlay from "./GameParlay";
import PlayerWeeklyProgression from "./PlayerWeeklyProgression";

// Match the parent theme
const theme = createTheme({
  shape: { borderRadius: 4 },
});

const WeeklyTeamStats = ({ weeklyData: rawWeeks, teamName, selectedLeague, teamId }) => {
  // Give every player row an id so the name can open their profile. Prepared
  // data may carry names only; the team's roster fills those in.
  const [roster, setRoster] = useState(null);
  useEffect(() => {
    let off = false;
    setRoster(null);
    if (selectedLeague === 'nfl' && teamId) getNflRosterIds(teamId).then((m) => !off && setRoster(m)).catch(() => {});
    return () => { off = true; };
  }, [selectedLeague, teamId]);
  const weeklyData = useMemo(() => {
    if (!roster) return rawWeeks;
    const fill = (rows) => (rows || []).map((p) => (p.id ? p : { ...p, id: roster.get(p.name) || null }));
    return rawWeeks.map((w) => ({ ...w, passing: fill(w.passing), rushing: fill(w.rushing), receiving: fill(w.receiving) }));
  }, [rawWeeks, roster]);
  // Get team ranking and record from first week's data (same for all weeks)
  const teamRanking = weeklyData.length > 0 ? weeklyData[0].teamRanking : null;
  const teamRecord = weeklyData.length > 0 ? weeklyData[0].teamRecord : null;

  // The game shown in full: the one picked, or the latest one played.
  const [picked, setPicked] = useState(null);
  const played = weeklyData.filter(week => week.result);
  const shown = played.find(week => week.week === picked) || played[played.length - 1];

  // Find upcoming game (game with status.state === 'pre')
  const upcomingGame = weeklyData.find(week => week.gameStatus === 'pre');

  // Calculate top touchdown scorers (ONLY rushing and receiving TDs - NO PASSING)
  const calculateTopScorers = () => {
    const scorers = {};
    
    weeklyData.forEach(week => {
      // Process ONLY rushing touchdowns
      week.rushing.forEach(player => {
        if (player.td > 0) {
          if (!scorers[player.name]) {
            scorers[player.name] = { 
              id: player.id, name: player.name, totalTDs: 0, weeks: [], rushingTDs: 0, receivingTDs: 0
            };
          }
          const tdCount = parseInt(player.td);
          scorers[player.name].totalTDs += tdCount;
          scorers[player.name].rushingTDs += tdCount;
          scorers[player.name].weeks.push(`W${week.week}: ${player.td} Rush TD`);
        }
      });
      
      // Process ONLY receiving touchdowns
      week.receiving.forEach(player => {
        if (player.td > 0) {
          if (!scorers[player.name]) {
            scorers[player.name] = { 
              id: player.id, name: player.name, totalTDs: 0, weeks: [], rushingTDs: 0, receivingTDs: 0
            };
          }
          const tdCount = parseInt(player.td);
          scorers[player.name].totalTDs += tdCount;
          scorers[player.name].receivingTDs += tdCount;
          scorers[player.name].weeks.push(`W${week.week}: ${player.td} Rec TD`);
        }
      });
    });
    
    return Object.values(scorers).sort((a, b) => b.totalTDs - a.totalTDs).slice(0, 10);
  };

  const topScorers = calculateTopScorers();

  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <Box>
      {/* Upcoming Game Preview for NFL only */}
      {selectedLeague === 'nfl' && upcomingGame && upcomingGame.gameData && (
        <Box sx={{ mb: 4 }}>
          <UpcomingGameMatchup
            gameData={upcomingGame.gameData}
            teamId={teamId}
            selectedLeague={selectedLeague}
          />
          <GameParlay gameId={upcomingGame.gameData.id} title={upcomingGame.gameData.shortName || upcomingGame.gameData.name} />
        </Box>
      )}

      {/* Team Header with Ranking and Record */}
      <Fade in={true} timeout={500}>
        <Card id="season" elevation={0} sx={{ scrollMarginTop: 130, mb: 2.5, background: 'transparent', boxShadow: 'none' }}>
          <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
            <Box sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 2
            }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Typography variant="h5" component="h2" sx={{ fontWeight: 800, color: 'white', letterSpacing: '-0.02em' }}>
                  Week by week
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                {teamRanking && (
                  <Chip
                    label={`Ranked #${teamRanking}`}
                    sx={{ backgroundColor: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.18)', fontWeight: 700 }}
                  />
                )}

                {teamRecord && (
                  <Chip
                    label={`Record: ${teamRecord}`}
                    sx={{ backgroundColor: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.18)', fontWeight: 700 }}
                  />
                )}
              </Box>
            </Box>
          </CardContent>
        </Card>
      </Fade>

      {/* Every week at a glance, then the picked game in full */}
      <ResultStrip
        label="Games this season"
        selected={shown?.week}
        onSelect={setPicked}
        items={weeklyData.map(week => ({
          key: week.week,
          label: `Week ${week.week}`,
          opponent: week.opponent === 'BYE' ? '' : week.opponent,
          result: week.result,
          score: week.result ? `${week.teamScore}–${week.opponentScore}` : '',
          note: week.opponent === 'BYE' ? 'No game' : formatDate(week.date)
        }))}
      />
      <GameCarousel
        games={played}
        selected={shown?.week}
        onSelect={setPicked}
        formatDate={formatDate}
        logo={(g) => selectedLeague === 'nfl' && <Box component="img" {...darkLogo(`https://a.espncdn.com/i/teamlogos/nfl/500/${String(g.opponent).toLowerCase()}.png`)} alt="" loading="lazy" sx={{ width: 32, height: 32, objectFit: 'contain', flexShrink: 0 }} />}
      />

      {/* Player Weekly Progression */}
      <PlayerWeeklyProgression weeklyData={weeklyData} teamName={teamName} />

      {/* Top Touchdown Scorers Section */}
      <Fade in={true} timeout={1000}>
        <Card sx={{ 
          mt: 4,
          borderRadius: 4,
          backgroundColor: C.surface,
          boxShadow: 'none',
          border: `1px solid ${C.line}`
        }}>
          <CardContent sx={{ p: { xs: 2, md: 4 } }}>
            <Typography variant="h5" component="h2" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>
              {teamName} top touchdown scorers
            </Typography>
            <Typography sx={{ color: 'text.secondary', mb: 2.5 }}>
              Rushing and receiving touchdowns. Passes thrown are not counted.
            </Typography>
            
            {topScorers.length > 0 ? (
              <Paper sx={{ 
                borderRadius: 3,
                overflow: 'auto',
                backgroundColor: 'transparent', boxShadow: 'none'
              }}>
                <Table sx={{ '& tbody tr:last-of-type .MuiTableCell-root': { borderBottom: 0 } }}>
                  <TableHead>
                    <TableRow sx={{ backgroundColor: C.raised }}>
                      <TableCell sx={{ fontWeight: 700, fontSize: '1rem' }}>Rank</TableCell>
                      <TableCell sx={{ fontWeight: 700, fontSize: '1rem' }}>Player</TableCell>
                      <TableCell sx={{ fontWeight: 700, fontSize: '1rem', textAlign: 'center' }}>Total TDs</TableCell>
                      <TableCell sx={{ fontWeight: 700, fontSize: '1rem', textAlign: 'center' }}>Rush TDs</TableCell>
                      <TableCell sx={{ fontWeight: 700, fontSize: '1rem', textAlign: 'center' }}>Rec TDs</TableCell>
                      <TableCell sx={{ fontWeight: 700, fontSize: '1rem' }}>Weekly Breakdown</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {topScorers.map((scorer, index) => (
                      <TableRow key={scorer.name} sx={{ 
                        backgroundColor: index < 3 ? 'rgba(243,201,91,0.06)' : 'inherit',
                        '&:hover': { backgroundColor: 'rgba(74,155,220,0.14)' },
                        transition: 'background-color 0.2s ease'
                      }}>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            {index === 0 && <Ico e="🥇" size={26} />}
                            {index === 1 && <Ico e="🥈" size={26} />}
                            {index === 2 && <Ico e="🥉" size={26} />}
                            <Typography sx={{ fontWeight: index < 3 ? 700 : 500, fontSize: '1rem' }}>
                              #{index + 1}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography sx={{ fontWeight: index < 3 ? 700 : 500, fontSize: '1rem' }}>
                            <PlayerName id={scorer.id} name={scorer.name} sport="nfl" />
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ textAlign: 'center' }}>
                          <Chip 
                            label={scorer.totalTDs} 
                            color={index < 3 ? "primary" : "default"}
                            sx={{ fontWeight: 700, minWidth: 50 }}
                          />
                        </TableCell>
                        <TableCell sx={{ textAlign: 'center' }}>
                          <Typography sx={{ 
                            color: C.text,
                            fontWeight: 600,
                            fontSize: '1rem'
                          }}>
                            {scorer.rushingTDs}
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ textAlign: 'center' }}>
                          <Typography sx={{ 
                            color: C.text,
                            fontWeight: 600,
                            fontSize: '1rem'
                          }}>
                            {scorer.receivingTDs}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', flexWrap: { xs: 'nowrap', md: 'wrap' }, gap: 0.5 }}>
                            {scorer.weeks.map((week, idx) => (
                              <Chip 
                                key={idx} 
                                label={week} 
                                size="small" 
                                variant="outlined"
                                sx={{ 
                                  fontSize: '0.75rem',
                                  color: C.muted,
                                  borderColor: C.lineStrong,
                                  fontWeight: 500
                                }}
                              />
                            ))}
                          </Box>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Paper>
            ) : (
              <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 3 }}>
                <Typography sx={{ color: 'text.secondary', fontSize: '1.1rem' }}>
                  No rushing or receiving touchdown data available.
                </Typography>
              </Paper>
            )}
          </CardContent>
        </Card>
      </Fade>
    </Box>
  );
};

export default WeeklyTeamStats;
