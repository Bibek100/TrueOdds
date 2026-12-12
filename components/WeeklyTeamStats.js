import React from "react";
import {
  Card, CardContent, Typography, Box, Divider, Table, TableHead, TableBody,
  TableRow, TableCell, Chip, Paper, Fade
} from "@mui/material";
import { createTheme } from '@mui/material/styles';
import PlayersTable from "./PlayersTable";
import UpcomingGameMatchup from "./UpcomingGameMatchup";
import PlayerWeeklyProgression from "./PlayerWeeklyProgression";

// Match the parent theme
const theme = createTheme({
  shape: { borderRadius: 12 },
});

const WeeklyTeamStats = ({ weeklyData, teamName, selectedLeague, teamId }) => {
  // Get team ranking and record from first week's data (same for all weeks)
  const teamRanking = weeklyData.length > 0 ? weeklyData[0].teamRanking : null;
  const teamRecord = weeklyData.length > 0 ? weeklyData[0].teamRecord : null;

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
              name: player.name, totalTDs: 0, weeks: [], rushingTDs: 0, receivingTDs: 0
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
              name: player.name, totalTDs: 0, weeks: [], rushingTDs: 0, receivingTDs: 0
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
        </Box>
      )}

      {/* Team Header with Ranking and Record */}
      <Fade in={true} timeout={500}>
        <Card sx={{
          mb: 4,
          borderRadius: 4,
          background: 'linear-gradient(135deg, rgba(25, 118, 210, 0.95) 0%, rgba(13, 71, 161, 0.95) 100%)',
          backdropFilter: 'blur(10px)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
          border: '2px solid rgba(255,255,255,0.3)'
        }}>
          <CardContent sx={{ p: 3 }}>
            <Box sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 2
            }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Typography variant="h3" sx={{
                  fontWeight: 800,
                  color: 'white',
                  textShadow: '2px 2px 4px rgba(0,0,0,0.3)'
                }}>
                  {teamName}
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                {teamRanking && (
                  <Chip
                    label={`Ranked #${teamRanking}`}
                    sx={{
                      backgroundColor: 'rgba(255, 193, 7, 0.95)',
                      color: '#000',
                      fontWeight: 800,
                      fontSize: '1.1rem',
                      px: 2,
                      py: 3,
                      '& .MuiChip-label': {
                        px: 2
                      }
                    }}
                  />
                )}

                {teamRecord && (
                  <Chip
                    label={`Record: ${teamRecord}`}
                    sx={{
                      backgroundColor: 'rgba(255,255,255,0.95)',
                      color: '#1976d2',
                      fontWeight: 800,
                      fontSize: '1.1rem',
                      px: 2,
                      py: 3,
                      '& .MuiChip-label': {
                        px: 2
                      }
                    }}
                  />
                )}
              </Box>
            </Box>
          </CardContent>
        </Card>
      </Fade>

      {/* Weekly Cards */}
      <Box sx={{
        display: 'flex', overflowX: 'auto', gap: 3, py: 2, mt: 1, mb: 4,
        '&::-webkit-scrollbar': { height: 8 },
        '&::-webkit-scrollbar-track': { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 4 },
        '&::-webkit-scrollbar-thumb': { backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 4 }
      }}>
        {weeklyData.map((week, index) => (
          <Fade in={true} timeout={600 + (index * 200)} key={week.week}>
            <Card sx={{
              minWidth: 340, maxWidth: 360, flex: "0 0 auto",
              borderRadius: 4,
              background: 'rgba(255,255,255,0.95)',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
              border: '1px solid rgba(255,255,255,0.2)',
              transition: 'all 0.3s ease',
              '&:hover': {
                transform: 'translateY(-4px)',
                boxShadow: '0 12px 40px rgba(0,0,0,0.15)'
              }
            }}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  mb: 2
                }}>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main' }}>
                    Week {week.week}
                  </Typography>
                  <Chip
                    label={`vs ${week.opponent}`}
                    color={week.opponent === 'BYE' ? 'default' : 'primary'}
                    variant="outlined"
                    size="small"
                    sx={{ fontWeight: 600 }}
                  />
                </Box>

                {/* Game Result and Score */}
                {week.result && week.teamScore !== undefined && week.opponentScore !== undefined && (
                  <Box sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 2,
                    mb: 2,
                    p: 2,
                    borderRadius: 2,
                    backgroundColor: week.result === 'W' ? 'rgba(46, 125, 50, 0.1)' : (week.result === 'L' ? 'rgba(211, 47, 47, 0.1)' : 'rgba(158, 158, 158, 0.1)'),
                    border: `2px solid ${week.result === 'W' ? '#2e7d32' : (week.result === 'L' ? '#d32f2f' : '#9e9e9e')}`
                  }}>
                    <Chip
                      label={week.result}
                      sx={{
                        fontWeight: 800,
                        fontSize: '1rem',
                        backgroundColor: week.result === 'W' ? '#2e7d32' : (week.result === 'L' ? '#d32f2f' : '#9e9e9e'),
                        color: 'white',
                        width: 40,
                        height: 40
                      }}
                    />
                    <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.primary' }}>
                      {week.teamScore} - {week.opponentScore}
                    </Typography>
                  </Box>
                )}

                {week.date && (
                  <Typography
                    variant="caption"
                    sx={{
                      color: 'text.secondary',
                      fontWeight: 500,
                      display: 'block',
                      mb: 2
                    }}
                  >
                    {formatDate(week.date)}
                  </Typography>
                )}
                
                <Divider sx={{ my: 2, opacity: 0.6 }} />
                
                <Box sx={{ '& > *:not(:last-child)': { mb: 2 } }}>
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1976d2', mb: 1 }}>
                      🎯 Passing
                    </Typography>
                    <PlayersTable data={week.passing} statType="passing" />
                  </Box>
                  
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#2e7d32', mb: 1 }}>
                      🏃 Rushing
                    </Typography>
                    <PlayersTable data={week.rushing} statType="rushing" />
                  </Box>
                  
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#ed6c02', mb: 1 }}>
                      🙌 Receiving
                    </Typography>
                    <PlayersTable data={week.receiving} statType="receiving" />
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Fade>
        ))}
      </Box>

      {/* Player Weekly Progression */}
      <PlayerWeeklyProgression weeklyData={weeklyData} teamName={teamName} />

      {/* Top Touchdown Scorers Section */}
      <Fade in={true} timeout={1000}>
        <Card sx={{ 
          mt: 4,
          borderRadius: 4,
          background: 'rgba(255,255,255,0.95)',
          backdropFilter: 'blur(10px)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
          border: '1px solid rgba(255,255,255,0.2)'
        }}>
          <CardContent sx={{ p: 4 }}>
            <Typography variant="h4" sx={{ 
              fontWeight: 800, 
              mb: 3, 
              textAlign: 'center',
              background: 'linear-gradient(45deg, #667eea, #764ba2)',
              backgroundClip: 'text',
              color: 'transparent',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              🏆 {teamName} Top Touchdown Scorers
            </Typography>
            <Typography variant="subtitle1" sx={{ 
              textAlign: 'center', 
              color: 'text.secondary', 
              mb: 4,
              fontWeight: 500
            }}>
              (Rushing & Receiving Only)
            </Typography>
            
            {topScorers.length > 0 ? (
              <Paper sx={{ 
                borderRadius: 3,
                overflow: 'hidden',
                background: 'rgba(255,255,255,0.8)'
              }}>
                <Table sx={{ maxWidth: 1000, margin: '0 auto' }}>
                  <TableHead>
                    <TableRow sx={{ backgroundColor: 'rgba(25, 118, 210, 0.1)' }}>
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
                        backgroundColor: index < 3 ? 'rgba(255, 193, 7, 0.1)' : 'inherit',
                        '&:hover': { backgroundColor: 'rgba(25, 118, 210, 0.05)' },
                        transition: 'background-color 0.2s ease'
                      }}>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            {index === 0 && <span style={{ fontSize: '1.5rem' }}>🥇</span>}
                            {index === 1 && <span style={{ fontSize: '1.5rem' }}>🥈</span>}
                            {index === 2 && <span style={{ fontSize: '1.5rem' }}>🥉</span>}
                            <Typography sx={{ fontWeight: index < 3 ? 700 : 500, fontSize: '1rem' }}>
                              #{index + 1}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography sx={{ fontWeight: index < 3 ? 700 : 500, fontSize: '1rem' }}>
                            {scorer.name}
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
                            color: '#2e7d32', 
                            fontWeight: 600,
                            fontSize: '1rem'
                          }}>
                            {scorer.rushingTDs}
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ textAlign: 'center' }}>
                          <Typography sx={{ 
                            color: '#ed6c02', 
                            fontWeight: 600,
                            fontSize: '1rem'
                          }}>
                            {scorer.receivingTDs}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                            {scorer.weeks.map((week, idx) => (
                              <Chip 
                                key={idx} 
                                label={week} 
                                size="small" 
                                variant="outlined"
                                sx={{ 
                                  fontSize: '0.75rem',
                                  color: week.includes('Rush') ? '#2e7d32' : '#ed6c02',
                                  borderColor: week.includes('Rush') ? '#2e7d32' : '#ed6c02',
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
