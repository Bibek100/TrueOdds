import React, { useState, useEffect } from "react";
import { 
  Button, Dialog, DialogTitle, DialogContent, DialogActions, 
  Grid, Paper, Typography, Box, Chip, CircularProgress, Table, 
  TableHead, TableBody, TableRow, TableCell, Avatar
} from "@mui/material";
import { EmojiEvents, TrendingUp, Sports } from "@mui/icons-material";
import ESPNApiService from "../services/espnApi";

const RankingsOverlay = ({ selectedLeague }) => {
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [rankings, setRankings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [rankingType, setRankingType] = useState('');

  // Load rankings when overlay opens - NOW SUPPORTS BOTH LEAGUES
  useEffect(() => {
    if (overlayOpen) {
      loadRankings();
    }
  }, [overlayOpen, selectedLeague]);

  const loadRankings = async () => {
    setLoading(true);
    try {
      if (selectedLeague === 'college-football') {
        await loadCollegeRankings();
      } else if (selectedLeague === 'nfl') {
        await loadNFLStandings();
      }
    } catch (error) {
      console.error('Error loading rankings:', error);
      setRankings([]);
    } finally {
      setLoading(false);
    }
  };

  const loadCollegeRankings = async () => {
    const rankingsData = await ESPNApiService.getNCAAFRankings();
    console.log(rankingsData);
    
    if (rankingsData && rankingsData.rankings && rankingsData.rankings.length > 0) {
      const firstRanking = rankingsData.rankings[0];
      setRankingType(firstRanking.name || 'Current Rankings');
      
      if (firstRanking.ranks) {
        const top25 = firstRanking.ranks.slice(0, 25).map((rank, index) => ({
          rank: index + 1,
          team: {
            id: rank.team.id,
            name: rank.team.displayName || rank.team.name,
            abbreviation: rank.team.abbreviation,
            logo: rank.team.logo || rank.team.logos?.[0]?.href
          },
          record: rank.recordSummary || 'N/A',
          points: rank.points || 'N/A',
          previousRank: rank.previous || null,
          trend: rank.trend || 0
        }));
        
        setRankings(top25);
      }
    }
  };

  const loadNFLStandings = async () => {
    const standingsData = await ESPNApiService.getNFLStandings();
    setRankingType('NFL Standings (By Record)');
    
    if (standingsData && standingsData.children) {
      const allTeams = [];
      
      // Extract all teams from all conferences and divisions
      standingsData.children.forEach(conference => {
        if (conference.children) {
          conference.children.forEach(division => {
            if (division.standings && division.standings.entries) {
              division.standings.entries.forEach(teamEntry => {
                const wins = parseInt(teamEntry.stats.find(s => s.name === 'wins')?.value || 0);
                const losses = parseInt(teamEntry.stats.find(s => s.name === 'losses')?.value || 0);
                const ties = parseInt(teamEntry.stats.find(s => s.name === 'ties')?.value || 0);
                const winPct = parseFloat(teamEntry.stats.find(s => s.name === 'winPercent')?.value || 0);
                
                allTeams.push({
                  team: {
                    id: teamEntry.team.id,
                    name: teamEntry.team.displayName,
                    abbreviation: teamEntry.team.abbreviation,
                    logo: teamEntry.team.logo
                  },
                  record: `${wins}-${losses}${ties > 0 ? `-${ties}` : ''}`,
                  winPct: winPct,
                  wins: wins,
                  losses: losses,
                  ties: ties,
                  conference: conference.name,
                  division: division.name
                });
              });
            }
          });
        }
      });
      
      // Sort by win percentage, then by wins
      const sortedTeams = allTeams.sort((a, b) => {
        if (b.winPct !== a.winPct) return b.winPct - a.winPct;
        return b.wins - a.wins;
      });
      
      // Take top 16 teams (playoff picture)
      const top16 = sortedTeams.slice(0, 16).map((team, index) => ({
        rank: index + 1,
        team: team.team,
        record: team.record,
        points: `${(team.winPct * 100).toFixed(1)}%`,
        conference: team.conference,
        division: team.division,
        playoffStatus: index < 7 ? 'AFC/NFC Leader' : index < 14 ? 'Wild Card' : 'In Hunt'
      }));
      
      setRankings(top16);
    }
  };

  const getRankChangeIcon = (current, previous, trend) => {
    if (!previous || previous === current) return null;
    
    if (current < previous) {
      return <Box sx={{ color: 'green', display: 'flex', alignItems: 'center', fontSize: '0.8rem' }}>
        ↑ {previous - current}
      </Box>;
    } else {
      return <Box sx={{ color: 'red', display: 'flex', alignItems: 'center', fontSize: '0.8rem' }}>
        ↓ {current - previous}
      </Box>;
    }
  };

  const getRankChipColor = (rank, league) => {
    if (league === 'nfl') {
      if (rank <= 7) return 'error'; // Division leaders + top wild cards
      if (rank <= 14) return 'warning'; // Wild card contenders
      return 'success'; // Still in hunt
    } else {
      if (rank <= 5) return 'error';
      if (rank <= 15) return 'warning'; 
      if (rank <= 25) return 'success';
      return 'default';
    }
  };

  return (
    <>
      {/* Rankings Button - NOW WORKS FOR BOTH LEAGUES */}
      <Box sx={{ position: 'fixed', right: 20, top: '50%', transform: 'translateY(-50%)', zIndex: 1000 }}>
        <Button
          variant="contained"
          startIcon={<EmojiEvents />}
          onClick={() => setOverlayOpen(true)}
          sx={{
            backgroundColor: '#ffa726',
            '&:hover': { backgroundColor: '#ff9800' },
            borderRadius: '25px',
            px: 3,
            py: 1.5,
            fontSize: '14px',
            fontWeight: 'bold',
            boxShadow: 3
          }}
        >
          {selectedLeague === 'college-football' ? 'Top 25 Rankings' : 'Top 16 Standings'}
        </Button>
      </Box>

      {/* Rankings Overlay Dialog */}
      <Dialog 
        open={overlayOpen} 
        onClose={() => setOverlayOpen(false)}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle sx={{ textAlign: 'center', backgroundColor: '#ffa726', color: 'white' }}>
          <EmojiEvents sx={{ mr: 1 }} />
          {selectedLeague === 'college-football' ? 'NCAAF' : 'NFL'} {rankingType}
        </DialogTitle>
        <DialogContent sx={{ p: 3 }}>
          {loading ? (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <CircularProgress sx={{ mb: 2 }} />
              <Typography>Loading {selectedLeague === 'college-football' ? 'rankings' : 'standings'}...</Typography>
            </Box>
          ) : rankings.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography color="text.secondary">
                No {selectedLeague === 'college-football' ? 'rankings' : 'standings'} data available at this time.
              </Typography>
            </Box>
          ) : (
            <Paper sx={{ borderRadius: 3, overflow: 'hidden' }}>
              <Table>
                <TableHead>
                  <TableRow sx={{ backgroundColor: 'rgba(255, 167, 38, 0.1)' }}>
                    <TableCell sx={{ fontWeight: 'bold', padding: '12px 16px' }}>Rank</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', padding: '12px 16px' }}>Team</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', padding: '12px 16px', textAlign: 'center' }}>Record</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', padding: '12px 16px', textAlign: 'center' }}>
                      {selectedLeague === 'college-football' ? 'Points' : 'Win %'}
                    </TableCell>
                    {selectedLeague === 'college-football' ? (
                      <TableCell sx={{ fontWeight: 'bold', padding: '12px 16px', textAlign: 'center' }}>Change</TableCell>
                    ) : (
                      <TableCell sx={{ fontWeight: 'bold', padding: '12px 16px', textAlign: 'center' }}>Status</TableCell>
                    )}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rankings.map((team, index) => (
                    <TableRow 
                      key={team.team.id} 
                      sx={{
                        backgroundColor: selectedLeague === 'college-football' 
                          ? (index < 4 ? 'rgba(255, 193, 7, 0.1)' : index === 4 ? 'rgba(76, 175, 80, 0.1)' : 'inherit')
                          : (index < 7 ? 'rgba(255, 193, 7, 0.1)' : index < 14 ? 'rgba(76, 175, 80, 0.1)' : 'inherit'),
                        '&:hover': { backgroundColor: 'rgba(255, 167, 38, 0.05)' },
                        borderLeft: selectedLeague === 'college-football'
                          ? (index < 4 ? '4px solid #ffc107' : index === 4 ? '4px solid #4caf50' : 'none')
                          : (index < 7 ? '4px solid #ffc107' : index < 14 ? '4px solid #4caf50' : 'none')
                      }}
                    >
                      <TableCell sx={{ padding: '12px 16px' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Chip 
                            label={team.rank}
                            color={getRankChipColor(team.rank, selectedLeague)}
                            sx={{ 
                              fontWeight: 'bold', 
                              minWidth: '40px',
                              fontSize: '0.9rem'
                            }}
                          />
                          {selectedLeague === 'college-football' && team.rank <= 4 && <Box sx={{ fontSize: '1.2rem' }}>🏆</Box>}
                          {selectedLeague === 'college-football' && team.rank === 5 && <Box sx={{ fontSize: '1.2rem' }}>⭐</Box>}
                          {selectedLeague === 'nfl' && team.rank <= 7 && <Box sx={{ fontSize: '1.2rem' }}>🏆</Box>}
                          {selectedLeague === 'nfl' && team.rank > 7 && team.rank <= 14 && <Box sx={{ fontSize: '1.2rem' }}>🎯</Box>}
                        </Box>
                      </TableCell>
                      
                      <TableCell sx={{ padding: '12px 16px' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          {team.team.logo && (
                            <Avatar 
                              src={team.team.logo} 
                              sx={{ width: 32, height: 32 }}
                              alt={team.team.name}
                            />
                          )}
                          <Box>
                            <Typography 
                              sx={{ 
                                fontWeight: (selectedLeague === 'college-football' && team.rank <= 5) || 
                                           (selectedLeague === 'nfl' && team.rank <= 7) ? 700 : 500,
                                fontSize: '1rem',
                                color: (selectedLeague === 'college-football' && team.rank <= 5) || 
                                       (selectedLeague === 'nfl' && team.rank <= 7) ? 'primary.main' : 'inherit'
                              }}
                            >
                              {team.team.name}
                            </Typography>
                            <Typography 
                              variant="caption" 
                              sx={{ color: 'text.secondary' }}
                            >
                              {team.team.abbreviation}
                              {selectedLeague === 'nfl' && team.division && ` • ${team.division}`}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      
                      <TableCell sx={{ padding: '12px 16px', textAlign: 'center' }}>
                        <Typography sx={{ fontWeight: 600 }}>
                          {team.record}
                        </Typography>
                      </TableCell>
                      
                      <TableCell sx={{ padding: '12px 16px', textAlign: 'center' }}>
                        <Typography sx={{ fontWeight: 500 }}>
                          {team.points}
                        </Typography>
                      </TableCell>
                      
                      <TableCell sx={{ padding: '12px 16px', textAlign: 'center' }}>
                        {selectedLeague === 'college-football' ? (
                          getRankChangeIcon(team.rank, team.previousRank, team.trend) || (
                            <Typography variant="body2" color="text.secondary">
                              -
                            </Typography>
                          )
                        ) : (
                          <Chip 
                            label={team.playoffStatus} 
                            size="small"
                            color={team.rank <= 7 ? 'error' : team.rank <= 14 ? 'success' : 'default'}
                            sx={{ fontSize: '0.7rem' }}
                          />
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Paper>
          )}
          
          {rankings.length > 0 && (
            <Box sx={{ mt: 3, display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
              {selectedLeague === 'college-football' ? (
                <>
                  <Chip 
                    icon={<Box sx={{ fontSize: '1rem' }}>🏆</Box>} 
                    label="College Football Playoff" 
                    variant="outlined" 
                    color="warning"
                  />
                  <Chip 
                    icon={<Box sx={{ fontSize: '1rem' }}>⭐</Box>} 
                    label="Top 5" 
                    variant="outlined" 
                    color="success"
                  />
                  <Chip 
                    label="↑ Moved Up" 
                    variant="outlined" 
                    sx={{ color: 'green', borderColor: 'green' }}
                  />
                  <Chip 
                    label="↓ Moved Down" 
                    variant="outlined" 
                    sx={{ color: 'red', borderColor: 'red' }}
                  />
                </>
              ) : (
                <>
                  <Chip 
                    icon={<Box sx={{ fontSize: '1rem' }}>🏆</Box>} 
                    label="Playoff Leaders" 
                    variant="outlined" 
                    color="warning"
                  />
                  <Chip 
                    icon={<Box sx={{ fontSize: '1rem' }}>🎯</Box>} 
                    label="Wild Card" 
                    variant="outlined" 
                    color="success"
                  />
                  <Chip 
                    label="In Hunt" 
                    variant="outlined" 
                    color="primary"
                  />
                </>
              )}
            </Box>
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

export default RankingsOverlay;