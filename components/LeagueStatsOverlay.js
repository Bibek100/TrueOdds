import React, { useState } from "react";
import Ico from './Ico';
import { 
  Button, Dialog, DialogTitle, DialogContent, DialogActions, 
  Grid, Paper, Typography, Box, Chip, CircularProgress, Table, 
  TableHead, TableBody, TableRow, TableCell
} from "@mui/material";
import { Assessment, TrendingUp } from "@mui/icons-material";

const LeagueStatsOverlay = ({ allTeamsData, selectedLeague }) => {
  const [overlayOpen, setOverlayOpen] = useState(false);

  // Calculate season-long cumulative stats across ALL teams and ALL weeks
  const calculateSeasonLeaders = () => {
    const seasonStats = {
      passingYards: {},
      passingTDs: {},
      rushingYards: {},
      rushingTDs: {},
      receivingYards: {},
      receivingTDs: {},
      combinedTDs: {} // Rush + Rec TDs only
    };


    // Accumulate stats across all teams and all weeks
    allTeamsData.forEach(teamData => {
      const teamName = teamData.teamName;
      
      teamData.weeklyData.forEach(week => {
        // Accumulate passing stats
        week.passing.forEach(player => {
          const yards = parseInt(player.yards) || 0;
          const tds = parseInt(player.td) || 0;
          const playerKey = `${player.name} (${teamName})`;
          
          if (!seasonStats.passingYards[playerKey]) {
            seasonStats.passingYards[playerKey] = { 
              player: player.name, team: teamName, total: 0, games: 0 
            };
          }
          if (!seasonStats.passingTDs[playerKey]) {
            seasonStats.passingTDs[playerKey] = { 
              player: player.name, team: teamName, total: 0, games: 0 
            };
          }
          
          if (yards > 0) {
            seasonStats.passingYards[playerKey].total += yards;
            seasonStats.passingYards[playerKey].games++;
          }
          if (tds > 0) {
            seasonStats.passingTDs[playerKey].total += tds;
            seasonStats.passingTDs[playerKey].games++;
          }
        });

        // Accumulate rushing stats
        week.rushing.forEach(player => {
          const yards = parseInt(player.yards) || 0;
          const tds = parseInt(player.td) || 0;
          const playerKey = `${player.name} (${teamName})`;
          
          if (!seasonStats.rushingYards[playerKey]) {
            seasonStats.rushingYards[playerKey] = { 
              player: player.name, team: teamName, total: 0, games: 0 
            };
          }
          if (!seasonStats.rushingTDs[playerKey]) {
            seasonStats.rushingTDs[playerKey] = { 
              player: player.name, team: teamName, total: 0, games: 0 
            };
          }
          if (!seasonStats.combinedTDs[playerKey]) {
            seasonStats.combinedTDs[playerKey] = { 
              player: player.name, team: teamName, total: 0, games: 0 
            };
          }
          
          if (yards > 0) {
            seasonStats.rushingYards[playerKey].total += yards;
            seasonStats.rushingYards[playerKey].games++;
          }
          if (tds > 0) {
            seasonStats.rushingTDs[playerKey].total += tds;
            seasonStats.rushingTDs[playerKey].games++;
            seasonStats.combinedTDs[playerKey].total += tds;
            seasonStats.combinedTDs[playerKey].games++;
          }
        });

        // Accumulate receiving stats
        week.receiving.forEach(player => {
          const yards = parseInt(player.yards) || 0;
          const tds = parseInt(player.td) || 0;
          const playerKey = `${player.name} (${teamName})`;
          
          if (!seasonStats.receivingYards[playerKey]) {
            seasonStats.receivingYards[playerKey] = { 
              player: player.name, team: teamName, total: 0, games: 0 
            };
          }
          if (!seasonStats.receivingTDs[playerKey]) {
            seasonStats.receivingTDs[playerKey] = { 
              player: player.name, team: teamName, total: 0, games: 0 
            };
          }
          if (!seasonStats.combinedTDs[playerKey]) {
            seasonStats.combinedTDs[playerKey] = { 
              player: player.name, team: teamName, total: 0, games: 0 
            };
          }
          
          if (yards > 0) {
            seasonStats.receivingYards[playerKey].total += yards;
            seasonStats.receivingYards[playerKey].games++;
          }
          if (tds > 0) {
            seasonStats.receivingTDs[playerKey].total += tds;
            seasonStats.receivingTDs[playerKey].games++;
            seasonStats.combinedTDs[playerKey].total += tds;
            seasonStats.combinedTDs[playerKey].games++;
          }
        });
      });
    });

    // Convert to top 5 rankings
    const getTop20 = (category) => {
      return Object.values(seasonStats[category])
        .filter(player => player.total > 0)
        .sort((a, b) => b.total - a.total)
        .slice(0, 20);
    };

    return {
      passingYards: getTop20('passingYards'),
      passingTDs: getTop20('passingTDs'),
      rushingYards: getTop20('rushingYards'),
      rushingTDs: getTop20('rushingTDs'),
      receivingYards: getTop20('receivingYards'),
      receivingTDs: getTop20('receivingTDs'),
      combinedTDs: getTop20('combinedTDs')
    };
  };

  const seasonLeaders = calculateSeasonLeaders();

  const LeaderboardTable = ({ title, leaders, statType, icon, color }) => (
    <Paper sx={{ p: 2, backgroundColor: color || '#f8f9fa' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        {icon}
        <Typography variant="h6" sx={{ ml: 1, fontWeight: 'bold' }}>
          {title}
        </Typography>
      </Box>
      
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell sx={{ fontWeight: 'bold', padding: '4px 8px' }}>Rank</TableCell>
            <TableCell sx={{ fontWeight: 'bold', padding: '4px 8px' }}>Player</TableCell>
            <TableCell sx={{ fontWeight: 'bold', padding: '4px 8px' }}>Team</TableCell>
            <TableCell sx={{ fontWeight: 'bold', padding: '4px 8px', textAlign: 'center' }}>
              Total {statType}
            </TableCell>
            <TableCell sx={{ fontWeight: 'bold', padding: '4px 8px', textAlign: 'center' }}>
              Games
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {leaders.length > 0 ? leaders.map((leader, index) => (
            <TableRow key={`${leader.player}-${leader.team}`} sx={{
              backgroundColor: index === 0 ? '#fff3cd' : 'inherit',
              '&:hover': { backgroundColor: '#f5f5f5' }
            }}>
              <TableCell sx={{ padding: '4px 8px' }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  {index === 0 && <Ico e="🥇" />}
                  {index === 1 && <Ico e="🥈" />}
                  {index === 2 && <Ico e="🥉" />}
                  <Typography sx={{ ml: index < 3 ? 1 : 0, fontWeight: index === 0 ? 'bold' : 'normal' }}>
                    #{index + 1}
                  </Typography>
                </Box>
              </TableCell>
              <TableCell sx={{ padding: '4px 8px' }}>
                <Typography sx={{ fontWeight: index === 0 ? 'bold' : 'normal', fontSize: '0.9rem' }}>
                  {leader.player}
                </Typography>
              </TableCell>
              <TableCell sx={{ padding: '4px 8px' }}>
                <Typography sx={{ fontSize: '0.8rem', color: '#666' }}>
                  {leader.team}
                </Typography>
              </TableCell>
              <TableCell sx={{ padding: '4px 8px', textAlign: 'center' }}>
                <Chip 
                  label={leader.total} 
                  size="small"
                  color={index === 0 ? "primary" : "default"}
                  sx={{ fontWeight: 'bold', minWidth: '45px' }}
                />
              </TableCell>
              <TableCell sx={{ padding: '4px 8px', textAlign: 'center' }}>
                <Typography sx={{ fontSize: '0.8rem' }}>
                  {leader.games}
                </Typography>
              </TableCell>
            </TableRow>
          )) : (
            <TableRow>
              <TableCell colSpan={5} sx={{ textAlign: 'center', padding: '16px', color: '#999' }}>
                No data available
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Paper>
  );

  return (
    <>
      {/* League Stats Overview Button */}
      <Box sx={{ display: 'inline-flex' }}>
        <Button
          variant="outlined"
          startIcon={<Assessment />}
          onClick={() => setOverlayOpen(true)}
          sx={{
            borderColor: 'rgba(190,215,245,0.4)', borderRadius: 2,
            color: '#f3f7fc',
            backgroundColor: 'transparent',
            '&:hover': { backgroundColor: 'rgba(124,192,242,0.14)', borderColor: '#7cc0f2' },
            px: 2,
            py: 1,
            fontWeight: 700
          }}
        >
          League Leaders
        </Button>
      </Box>

      {/* League Stats Overlay Dialog */}
      <Dialog 
        open={overlayOpen} 
        onClose={() => setOverlayOpen(false)}
        maxWidth="xl"
        fullWidth
      >
        <DialogTitle sx={{ textAlign: 'center', backgroundColor: '#ff6b35', color: 'white' }}>
          <TrendingUp sx={{ mr: 1 }} />
          {selectedLeague === 'college-football' ? 'NCAAF' : 'NFL'} Season Leaders (Cumulative)
        </DialogTitle>
        <DialogContent sx={{ p: 3 }}>
          {allTeamsData.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <CircularProgress sx={{ mb: 2 }} />
              <Typography>Loading league data from all teams...</Typography>
            </Box>
          ) : (
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <LeaderboardTable
                  title="Passing Yards Leaders"
                  leaders={seasonLeaders.passingYards}
                  statType="Yards"
                  icon={<Ico e="🎯" />}
                  color="#e3f2fd"
                />
              </Grid>
              
              <Grid item xs={12} md={6}>
                <LeaderboardTable
                  title="Passing TDs Leaders"
                  leaders={seasonLeaders.passingTDs}
                  statType="TDs"
                  icon={<Ico e="🎯" />}
                  color="#fce4ec"
                />
              </Grid>
              
              <Grid item xs={12} md={6}>
                <LeaderboardTable
                  title="Rushing Yards Leaders"
                  leaders={seasonLeaders.rushingYards}
                  statType="Yards"
                  icon={<Ico e="🏃" />}
                  color="#e8f5e8"
                />
              </Grid>
              
              <Grid item xs={12} md={6}>
                <LeaderboardTable
                  title="Rushing TDs Leaders"
                  leaders={seasonLeaders.rushingTDs}
                  statType="TDs"
                  icon={<Ico e="🏈" />}
                  color="#e8f5e8"
                />
              </Grid>
              
              <Grid item xs={12} md={6}>
                <LeaderboardTable
                  title="Receiving Yards Leaders"
                  leaders={seasonLeaders.receivingYards}
                  statType="Yards"
                  icon={<Ico e="🙌" />}
                  color="#fff3e0"
                />
              </Grid>
              
              <Grid item xs={12} md={6}>
                <LeaderboardTable
                  title="Receiving TDs Leaders"
                  leaders={seasonLeaders.receivingTDs}
                  statType="TDs"
                  icon={<Ico e="🎯" />}
                  color="#fff3e0"
                />
              </Grid>
              
              <Grid item xs={12}>
                <LeaderboardTable
                  title="Combined TDs Leaders (Rush + Rec)"
                  leaders={seasonLeaders.combinedTDs}
                  statType="TDs"
                  icon={<Ico e="🔥" />}
                  color="#f3e5f5"
                />
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOverlayOpen(false)} variant="contained">
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default LeagueStatsOverlay;
 //params.append('dates', '20240802-20250108');
