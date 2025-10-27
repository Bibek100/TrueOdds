import React, { useState, useEffect } from "react";
import {
  Container, Typography, Box, FormControl, InputLabel, Select, MenuItem,
  CircularProgress, Alert, Card, CardContent, Paper, Fade, Chip
} from "@mui/material";
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { Sports, TrendingUp, Person } from "@mui/icons-material";
import WeeklyTeamStats from "./WeeklyTeamStats";
import LeagueStatsOverlay from "./LeagueStatsOverlay";
import RankingsOverlay from "./RankingsOverlay ";
import ESPNApiService from "../services/espnApi";
import { extractPlayerStatsByCategory } from "../utils/helpers";

// Custom theme
const theme = createTheme({
  palette: {
    primary: { main: '#1976d2' },
    secondary: { main: '#ff6b35' },
    background: { default: '#f5f7fa' },
  },
  typography: {
    h3: { fontWeight: 700, color: '#1a202c' },
    h6: { fontWeight: 600 },
  },
  shape: { borderRadius: 12 },
});

const StatsDashboard = () => {
  const [selectedLeague, setSelectedLeague] = useState("nfl");
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [teams, setTeams] = useState([]);
  const [weeklyData, setWeeklyData] = useState([]);
  const [allTeamsData, setAllTeamsData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => { loadAllTeams(); }, [selectedLeague]);
  useEffect(() => { if (selectedTeam) loadTeamWeeklyStats(); }, [selectedTeam]);

  // Load ALL teams from scoreboard, but use rankings for league leaders
  const loadAllTeams = async () => {
    setLoading(true);
    setError(null);
    try {
      console.log("Loading ALL teams from scoreboard...");
      
      // Always load all teams from scoreboard method
      const allTeams = await loadTeamsFromScoreboard();
      console.log(`Total teams loaded: ${allTeams.length}`);
      setTeams(allTeams);
      
      // Get top 15 teams for league leaders based on rankings
      const top15Teams = await getTop15TeamsForLeaders(allTeams);
      await loadAllTeamsData(top15Teams);
      
    } catch (err) {
      setError("Failed to load teams.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Get top 15 teams prioritized by rankings/standings
  const getTop15TeamsForLeaders = async (allTeams) => {
    console.log("Getting top 15 teams for league leaders...");
    console.log(allTeams);
    
    if (selectedLeague === "college-football") {
      try {
        const rankingsData = await ESPNApiService.getNCAAFRankings();
        console.log("Rankings response:", rankingsData);
        
        if (rankingsData && rankingsData.rankings && rankingsData.rankings.length > 0) {
          const firstRanking = rankingsData.rankings[0];
          console.log("Using ranking for leaders:", firstRanking.name);
          
          if (firstRanking.ranks) {
            const rankedTeamIds = firstRanking.ranks.slice(0, 15).map(rank => rank.team.id);
            
            // Find these teams in our allTeams list
            const top15 = [];
            rankedTeamIds.forEach(teamId => {
              const team = allTeams.find(t => t.id === teamId);
              if (team) {
                top15.push(team);
              }
            });
            
            console.log(`Using ${top15.length} ranked teams for league leaders`);
            return top15;
          }
        }
      } catch (rankingError) {
        console.log("Rankings not available for leaders, using first 15 alphabetically");
      }
    } else if (selectedLeague === "nfl") {
      try {
        const standingsData = await ESPNApiService.getNFLStandings();
        console.log("NFL Standings response for leaders:", standingsData);
        
        if (standingsData && standingsData.children) {
          const allNFLTeams = [];
          
          // Extract all teams from standings
          standingsData.children.forEach(conference => {
            if (conference.children) {
              conference.children.forEach(division => {
                if (division.standings && division.standings.entries) {
                  division.standings.entries.forEach(teamEntry => {
                    const wins = parseInt(teamEntry.stats.find(s => s.name === 'wins')?.value || 0);
                    const losses = parseInt(teamEntry.stats.find(s => s.name === 'losses')?.value || 0);
                    const winPct = parseFloat(teamEntry.stats.find(s => s.name === 'winPercent')?.value || 0);
                    
                    allNFLTeams.push({
                      id: teamEntry.team.id,
                      name: teamEntry.team.displayName,
                      winPct: winPct,
                      wins: wins
                    });
                  });
                }
              });
            }
          });
          
          // Sort by win percentage, then by wins
          const sortedNFLTeams = allNFLTeams.sort((a, b) => {
            if (b.winPct !== a.winPct) return b.winPct - a.winPct;
            return b.wins - a.wins;
          });
          
          // Get top 15 team IDs
          const top15TeamIds = sortedNFLTeams.slice(0, 15).map(team => team.id);
          
          // Find these teams in our allTeams list
          const top15 = [];
          top15TeamIds.forEach(teamId => {
            const team = allTeams.find(t => t.id === teamId);
            if (team) {
              top15.push(team);
            }
          });
          
          console.log(`Using ${top15.length} top NFL teams by record for league leaders`);
          return top15;
        }
      } catch (standingsError) {
        console.log("NFL standings not available for leaders, using first 15 alphabetically");
      }
    }
    
    // Fallback: return first 15 teams alphabetically
    return allTeams.slice(0, 15);
  };

  // Original scoreboard loading method (unchanged)
  const loadTeamsFromScoreboard = async () => {
    const teamSet = new Set();
    const teamList = [];
    
    // Get teams from multiple weeks (1-5) to capture ALL teams
    for (let week = 1; week <= 15; week++) {
      try {
        console.log(`Loading teams from week ${week}...`);
        let data;
        
        if (selectedLeague === "college-football") {
          data = await ESPNApiService.getNCAAFScoreboard(null, week);
        } else {
          data = await ESPNApiService.getNFLScoreboard(week);
        }
        
        if (data.events) {
          data.events.forEach(game => {
            if (game.competitions && game.competitions[0] && game.competitions[0].competitors) {
              game.competitions[0].competitors.forEach(competitor => {
                const teamKey = competitor.team.id;
                if (!teamSet.has(teamKey)) {
                  teamSet.add(teamKey);
                  teamList.push({
                    id: competitor.team.id,
                    name: competitor.team.displayName,
                    abbreviation: competitor.team.abbreviation,
                    logo: competitor.team.logo || null,
                  });
                }
              });
            }
          });
        }
      } catch (error) {
        console.error(`Error loading week ${week}:`, error);
      }
    }
    
    // Also try to get current week's games
    try {
      console.log("Loading current week games...");
      let currentData;
      if (selectedLeague === "college-football") {
        currentData = await ESPNApiService.getNCAAFScoreboard();
      } else {
        currentData = await ESPNApiService.getNFLScoreboard();
      }
      
      if (currentData.events) {
        currentData.events.forEach(game => {
          if (game.competitions && game.competitions[0] && game.competitions[0].competitors) {
            game.competitions[0].competitors.forEach(competitor => {
              const teamKey = competitor.team.id;
              if (!teamSet.has(teamKey)) {
                teamSet.add(teamKey);
                teamList.push({
                  id: competitor.team.id,
                  name: competitor.team.displayName,
                  abbreviation: competitor.team.abbreviation,
                  logo: competitor.team.logo || null,
                });
              }
            });
          }
        });
      }
    } catch (error) {
      console.error("Error loading current week:", error);
    }
    
    return teamList.sort((a, b) => a.name.localeCompare(b.name));
  };
  
  const loadAllTeamsData = async (teamsList) => {
    console.log("Loading all teams data for league leaders...");
    const allTeamsResults = [];
    
    for (const team of teamsList) {
      try {
        console.log(`Loading data for ${team.name}...`);
        const teamWeeklyData = await loadTeamDataForLeague(team);
        if (teamWeeklyData.length > 0) {
          allTeamsResults.push({
            teamName: team.name,
            teamId: team.id,
            weeklyData: teamWeeklyData
          });
        }
      } catch (error) {
        console.error(`Error loading data for ${team.name}:`, error);
      }
    }
    
    setAllTeamsData(allTeamsResults);
  };

  const loadTeamDataForLeague = async (team) => {
    const weeklyStats = [];
    
    for (let week = 1; week <= 15; week++) {
      try {
        let data;
        if (selectedLeague === "college-football") {
          data = await ESPNApiService.getNCAAFScoreboard(null, week);
        } else {
          data = await ESPNApiService.getNFLScoreboard(week);
        }
        
        let teamGame = null;
        if (data.events) {
          teamGame = data.events.find(game =>
            game.competitions &&
            game.competitions[0] &&
            game.competitions[0].competitors.some(competitor => competitor.team.id === team.id)
          );
        }
        
        if (teamGame) {
          const competition = teamGame.competitions[0];
          const gameStatus = competition?.status?.type?.state || 'unknown';

          // Only load stats for completed games
          if (gameStatus === 'post') {
            const gameData = await ESPNApiService.getGameSummary(selectedLeague, teamGame.id);
            const statGroups = extractPlayerStatsByCategory(gameData, team.id);
            const teamCompetitor = competition.competitors.find(c => c.team.id === team.id);
            const opponent = competition.competitors.find(c => c.team.id !== team.id);

            // Extract score and result
            const teamScore = teamCompetitor?.score || "0";
            const opponentScore = opponent?.score || "0";
            const gameResult = teamCompetitor?.winner ? "W" : (opponent?.winner ? "L" : "T");

            weeklyStats.push({
              week: week,
              gameId: teamGame.id,
              gameStatus: gameStatus,
              opponent: opponent ? opponent.team.abbreviation : "Unknown",
              opponentName: opponent ? opponent.team.displayName : "Unknown",
              date: teamGame.date,
              teamScore: teamScore,
              opponentScore: opponentScore,
              result: gameResult,
              passing: statGroups.passing || [],
              rushing: statGroups.rushing || [],
              receiving: statGroups.receiving || [],
            });
          }
        }
      } catch (error) {
        console.error(`Error loading week ${week} for ${team.name}:`, error);
      }
    }
    
    return weeklyStats;
  };

  const loadTeamWeeklyStats = async () => {
    if (!selectedTeam) return;
    setLoading(true);
    setError(null);

    try {
      // Fetch team ranking/standing info
      let teamRanking = null;
      let teamRecord = null;

      if (selectedLeague === "college-football") {
        try {
          const rankingsData = await ESPNApiService.getNCAAFRankings();
          if (rankingsData?.rankings?.[0]?.ranks) {
            const teamRank = rankingsData.rankings[0].ranks.find(r => r.team.id === selectedTeam.id);
            if (teamRank) {
              teamRanking = teamRank.current;
              teamRecord = teamRank.team.record || teamRank.recordSummary;
            }
          }
        } catch (error) {
          console.log("Rankings not available for team");
        }
      } else if (selectedLeague === "nfl") {
        try {
          const standingsData = await ESPNApiService.getNFLStandings();
          if (standingsData?.children) {
            // Search through conferences and divisions
            for (const conference of standingsData.children) {
              if (conference.children) {
                for (const division of conference.children) {
                  if (division.standings?.entries) {
                    const teamEntry = division.standings.entries.find(e => e.team.id === selectedTeam.id);
                    if (teamEntry) {
                      const wins = teamEntry.stats.find(s => s.name === 'wins')?.value || 0;
                      const losses = teamEntry.stats.find(s => s.name === 'losses')?.value || 0;
                      const ties = teamEntry.stats.find(s => s.name === 'ties')?.value || 0;
                      teamRecord = ties > 0 ? `${wins}-${losses}-${ties}` : `${wins}-${losses}`;
                      break;
                    }
                  }
                }
              }
            }
          }
        } catch (error) {
          console.log("Standings not available for team");
        }
      }

      const weeklyStats = [];
      for (let week = 1; week <= 15; week++) {
        try {
          let data;
          if (selectedLeague === "college-football") {
            data = await ESPNApiService.getNCAAFScoreboard(null, week);
          } else {
            data = await ESPNApiService.getNFLScoreboard(week);
          }
          console.log(data,"data");
          let teamGame = null;
          if (data.events) {
            teamGame = data.events.find(game =>
              game.competitions &&
              game.competitions[0] &&
              game.competitions[0].competitors.some(competitor => competitor.team.id === selectedTeam.id)
            );
          }
          
          console.log(teamGame,"teamGame")
          if (teamGame) {
            const competition = teamGame.competitions[0];
            const gameStatus = competition?.status?.type?.state || 'unknown';

            // For completed games, load detailed stats
            if (gameStatus === 'post') {
              const gameData = await ESPNApiService.getGameSummary(selectedLeague, teamGame.id);
              const statGroups = extractPlayerStatsByCategory(gameData, selectedTeam.id);
              const teamCompetitor = competition.competitors.find(c => c.team.id === selectedTeam.id);
              const opponent = competition.competitors.find(c => c.team.id !== selectedTeam.id);

              // Extract score and result
              const teamScore = teamCompetitor?.score || "0";
              const opponentScore = opponent?.score || "0";
              const gameResult = teamCompetitor?.winner ? "W" : (opponent?.winner ? "L" : "T");

              weeklyStats.push({
                week: week,
                gameId: teamGame.id,
                gameStatus: gameStatus,
                gameData: teamGame,
                opponent: opponent ? opponent.team.abbreviation : "Unknown",
                opponentName: opponent ? opponent.team.displayName : "Unknown",
                date: teamGame.date,
                teamScore: teamScore,
                opponentScore: opponentScore,
                result: gameResult,
                passing: statGroups.passing,
                rushing: statGroups.rushing,
                receiving: statGroups.receiving,
              });
            } else if (gameStatus === 'pre') {
              // For upcoming games, just store basic info
              const opponent = competition.competitors.find(c => c.team.id !== selectedTeam.id);

              weeklyStats.push({
                week: week,
                gameId: teamGame.id,
                gameStatus: gameStatus,
                gameData: teamGame,
                opponent: opponent ? opponent.team.abbreviation : "TBD",
                opponentName: opponent ? opponent.team.displayName : "TBD",
                date: teamGame.date,
                passing: [],
                rushing: [],
                receiving: []
              });
            }
          } else {
            weeklyStats.push({
              week,
              opponent: "BYE",
              gameStatus: 'bye',
              passing: [],
              rushing: [],
              receiving: []
            });
          }
        } catch {
          weeklyStats.push({
            week,
            opponent: "BYE",
            gameStatus: 'bye',
            passing: [],
            rushing: [],
            receiving: []
          });
        }
      }

      // Calculate record from game results if not available from API
      if (!teamRecord) {
        let wins = 0, losses = 0, ties = 0;
        weeklyStats.forEach(week => {
          if (week.result === 'W') wins++;
          else if (week.result === 'L') losses++;
          else if (week.result === 'T') ties++;
        });
        teamRecord = ties > 0 ? `${wins}-${losses}-${ties}` : `${wins}-${losses}`;
      }

      setWeeklyData(weeklyStats.map(week => ({
        ...week,
        teamRanking,
        teamRecord
      })));
    } catch (err) {
      setError("Failed to load team statistics.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ThemeProvider theme={theme}>
      <Box sx={{ 
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        pb: 4
      }}>
        <Container maxWidth="xl">
          {/* Header Section */}
          <Box sx={{ pt: 4, pb: 3, textAlign: 'center' }}>
            <Fade in={true} timeout={1000}>
              <Box>
                <Sports sx={{ fontSize: 60, color: 'white', mb: 2 }} />
                <Typography 
                  variant="h3" 
                  sx={{ 
                    color: 'white',
                    fontWeight: 800,
                    textShadow: '2px 2px 4px rgba(0,0,0,0.3)',
                    mb: 1
                  }}
                >
                  Player Weekly Statistics Dashboard
                </Typography>
                <Typography 
                  variant="h6" 
                  sx={{ 
                    color: 'rgba(255,255,255,0.9)',
                    fontWeight: 400,
                    textShadow: '1px 1px 2px rgba(0,0,0,0.2)'
                  }}
                >
                  Comprehensive player performance tracking across all weeks
                </Typography>
              </Box>
            </Fade>
          </Box>
          
          {/* Controls Section */}
          <Fade in={true} timeout={1200}>
            <Paper sx={{ 
              p: 3, 
              mb: 4, 
              borderRadius: 4,
              background: 'rgba(255,255,255,0.95)',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
              border: '1px solid rgba(255,255,255,0.2)'
            }}>
              <Box sx={{ display: "flex", gap: 3, flexWrap: "wrap", alignItems: 'center' }}>
                <FormControl sx={{ minWidth: 200 }}>
                  <InputLabel sx={{ fontWeight: 600 }}>League</InputLabel>
                  <Select 
                    value={selectedLeague} 
                    label="League"
                    onChange={e => { 
                      setSelectedLeague(e.target.value); 
                      setSelectedTeam(null); 
                      setAllTeamsData([]);
                    }}
                    sx={{
                      borderRadius: 2,
                      '& .MuiOutlinedInput-notchedOutline': {
                        borderColor: 'rgba(0,0,0,0.1)',
                      },
                      '&:hover .MuiOutlinedInput-notchedOutline': {
                        borderColor: 'primary.main',
                      }
                    }}
                  >
                    <MenuItem value="college-football">
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <TrendingUp sx={{ fontSize: 20 }} />
                        NCAAF
                      </Box>
                    </MenuItem>
                    <MenuItem value="nfl">
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <TrendingUp sx={{ fontSize: 20 }} />
                        NFL
                      </Box>
                    </MenuItem>
                  </Select>
                </FormControl>
                
                <FormControl sx={{ minWidth: 300 }}>
                  <InputLabel sx={{ fontWeight: 600 }}>Team</InputLabel>
                  <Select
                    value={selectedTeam?.id || ""}
                    label="Team"
                    onChange={e => setSelectedTeam(teams.find(t => t.id === e.target.value))}
                    disabled={!teams.length}
                    sx={{
                      borderRadius: 2,
                      '& .MuiOutlinedInput-notchedOutline': {
                        borderColor: 'rgba(0,0,0,0.1)',
                      },
                      '&:hover .MuiOutlinedInput-notchedOutline': {
                        borderColor: 'primary.main',
                      }
                    }}
                  >
                    {teams.map(team => (
                      <MenuItem key={team.id} value={team.id}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Person sx={{ fontSize: 20, color: 'primary.main' }} />
                          {team.rank && <Chip label={`#${team.rank}`} size="small" color="primary" sx={{ mr: 1 }} />}
                          {team.name}
                        </Box>
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Chip 
                    label={`${teams.length} teams loaded`}
                    color="success"
                    variant="outlined"
                    sx={{ fontWeight: 600 }}
                  />
                  {allTeamsData.length > 0 && (
                    <Chip 
                      label={`${allTeamsData.length} with stats`}
                      color="primary"
                      variant="outlined"
                      sx={{ fontWeight: 600 }}
                    />
                  )}
                </Box>
              </Box>
            </Paper>
          </Fade>
          
          {/* League Stats Overlay Component */}
          <LeagueStatsOverlay 
            allTeamsData={allTeamsData} 
            selectedLeague={selectedLeague} 
          />
          
          {/* Rankings Overlay Component */}
          <RankingsOverlay 
            selectedLeague={selectedLeague} 
          />
        
          
          {/* Error Display */}
          {error && (
            <Fade in={true}>
              <Alert 
                severity="error" 
                sx={{ 
                  mb: 3,
                  borderRadius: 3,
                  '& .MuiAlert-message': { fontWeight: 500 }
                }}
              >
                {error}
              </Alert>
            </Fade>
          )}
          
          {/* Loading State */}
          {loading && (
            <Fade in={true}>
              <Paper sx={{ 
                p: 6, 
                textAlign: 'center',
                borderRadius: 4,
                background: 'rgba(255,255,255,0.95)',
                backdropFilter: 'blur(10px)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.1)'
              }}>
                <CircularProgress size={60} thickness={4} sx={{ mb: 2 }} />
                <Typography variant="h6" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                  Loading all teams from multiple weeks...
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>
                  This may take a moment to ensure we get all teams
                </Typography>
              </Paper>
            </Fade>
          )}
          
          {/* Main Content */}
          {!loading && (
            selectedTeam ? (
              <Fade in={true} timeout={800}>
                <Box>
                  <WeeklyTeamStats
                    teamName={selectedTeam.name}
                    weeklyData={weeklyData}
                    selectedLeague={selectedLeague}
                    teamId={selectedTeam.id}
                  />
                </Box>
              </Fade>
            ) : (
              <Fade in={true} timeout={600}>
                <Card sx={{ 
                  mt: 4,
                  borderRadius: 4,
                  background: 'rgba(255,255,255,0.95)',
                  backdropFilter: 'blur(10px)',
                  boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
                  border: '1px solid rgba(255,255,255,0.2)'
                }}>
                  <CardContent sx={{ p: 6, textAlign: 'center' }}>
                    <Person sx={{ fontSize: 80, color: 'primary.main', mb: 2, opacity: 0.7 }} />
                    <Typography variant="h4" sx={{ fontWeight: 700, mb: 2, color: 'primary.main' }}>
                      Select a Team
                    </Typography>
                    <Typography variant="h6" sx={{ color: 'text.secondary', maxWidth: 600, mx: 'auto' }}>
                      Choose from <strong>{teams.length} available teams</strong> to view detailed weekly player statistics
                    </Typography>
                    <Box sx={{ mt: 3, display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
                      <Chip label="📊 Weekly Performance" variant="outlined" />
                      <Chip label="🏆 Touchdown Rankings" variant="outlined" />
                      <Chip label="📈 Season Stats" variant="outlined" />
                    </Box>
                  </CardContent>
                </Card>
              </Fade>
            )
          )}
        </Container>
      </Box>
    </ThemeProvider>
  );
};

export default StatsDashboard;