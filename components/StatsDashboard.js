import React, { useState, useEffect, useRef } from "react";
import { onDark } from '../utils/logos';
import {
  Skeleton, Container, Typography, Box, FormControl, InputLabel, Select, MenuItem,
  CircularProgress, Alert, Card, CardContent, Paper, Fade, Chip
} from "@mui/material";
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { Sports, TrendingUp, Person } from "@mui/icons-material";
import WeeklyTeamStats from "./WeeklyTeamStats";
import LeagueStatsOverlay from "./LeagueStatsOverlay";
import RankingsOverlay from "./RankingsOverlay";
import ESPNApiService from "../services/espnApi";
import { extractPlayerStatsByCategory } from "../utils/helpers";
import SoccerTeamView from "./SoccerTeamView";
import SoccerLeagueView from "./SoccerLeagueView";
import { SOCCER_LEAGUES, getSoccerTeams } from "../services/espn";
import { getSnapshot } from "../services/snapshots";
import NewsSection from "./NewsSection";

// Custom theme
const theme = createTheme({
  palette: {
    primary: { main: '#1976d2' },
    secondary: { main: '#ff6b35' },
    background: { default: '#f5f7fa' },
  },
  typography: {
    fontFamily: 'Inter, "Segoe UI", Roboto, Arial, sans-serif',
    button: { textTransform: 'none' },
    h3: { fontWeight: 700, color: '#1a202c' },
    h6: { fontWeight: 600 },
  },
  shape: { borderRadius: 4 },
});

const StatsDashboard = ({ league = "nfl", teamId = null, onLeagueChange, onTeamChange }) => {
  const [selectedLeague, setSelectedLeague] = useState(league);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [teams, setTeams] = useState([]);
  const [weeklyData, setWeeklyData] = useState([]);
  const [allTeamsData, setAllTeamsData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const isSoccer = selectedLeague in SOCCER_LEAGUES;
  const leagueLabel = isSoccer ? SOCCER_LEAGUES[selectedLeague] : 'NFL';

  // Follow the address bar (back/forward buttons, links from the home page).
  useEffect(() => {
    if (league !== selectedLeague) { setSelectedLeague(league); setSelectedTeam(null); setAllTeamsData([]); }
  }, [league]);
  useEffect(() => { loadAllTeams(); }, [selectedLeague]);
  // A team in the address (from search) opens that team once the list has loaded.
  useEffect(() => {
    if (league !== selectedLeague) return;
    if (!teamId) { if (selectedTeam) setSelectedTeam(null); return; }
    const team = teams.find((t) => String(t.id) === teamId);
    if (team && team.id !== selectedTeam?.id) setSelectedTeam(team);
  }, [teamId, teams]);
  // Choosing a team also puts it in the address, so the page can be shared and the back button works.
  const pickTeam = (team) => {
    setSelectedTeam(team);
    if (team && onTeamChange) onTeamChange(selectedLeague, team.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  useEffect(() => { if (selectedTeam && !isSoccer) loadTeamWeeklyStats(); }, [selectedTeam]);

  // Load ALL teams from scoreboard, but use rankings for league leaders
  // Each load gets a number; a slow load that finishes after the user has
  // switched league is ignored instead of overwriting the newer one.
  const loadNumber = useRef(0);
  const loadAllTeams = async () => {
    const thisLoad = ++loadNumber.current;
    const stale = () => thisLoad !== loadNumber.current;
    setLoading(true);
    setError(null);
    setTeams([]);
    try {
      if (isSoccer) {
        const soccerTeams = await getSoccerTeams(selectedLeague);
        if (!stale()) setTeams(soccerTeams);
        return;
      }
      // Fast path: prepared files. Anything missing falls through to live loading.
      if (selectedLeague === "nfl") {
        const prepared = await getSnapshot("nfl/teams.json");
        if (stale()) return;
        if (prepared?.teams?.length) {
          setTeams(prepared.teams);
          setLoading(false);
          const leaders = await getSnapshot("nfl/leaders.json");
          if (stale()) return;
          if (leaders?.teams?.length) { setAllTeamsData(leaders.teams); return; }
          await loadAllTeamsData(prepared.teams.filter(t => prepared.leaderTeamIds.includes(t.id)));
          return;
        }
      }
      
      // Always load all teams from scoreboard method
      const allTeams = await loadTeamsFromScoreboard();
      if (stale()) return;
      setTeams(allTeams);
      // Teams are ready: let the user pick one now. League-leader stats
      // (many requests) keep loading in the background.
      setLoading(false);
      
      // Get top 15 teams for league leaders based on rankings
      const top15Teams = await getTop15TeamsForLeaders(allTeams);
      if (stale()) return;
      await loadAllTeamsData(top15Teams);
      
    } catch (err) {
      if (!stale()) setError("Failed to load teams.");
      console.error(err);
    } finally {
      if (!stale()) setLoading(false);
    }
  };

  // Get top 15 teams prioritized by rankings/standings
  const getTop15TeamsForLeaders = async (allTeams) => {
    
    if (selectedLeague === "college-football") {
      try {
        const rankingsData = await ESPNApiService.getNCAAFRankings();
        
        if (rankingsData && rankingsData.rankings && rankingsData.rankings.length > 0) {
          const firstRanking = rankingsData.rankings[0];
          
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
            
            return top15;
          }
        }
      } catch (rankingError) {
      }
    } else if (selectedLeague === "nfl") {
      try {
        const standingsData = await ESPNApiService.getNFLStandings();
        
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
          
          return top15;
        }
      } catch (standingsError) {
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
    const allTeamsResults = [];
    
    for (const team of teamsList) {
      try {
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
      if (selectedLeague === "nfl") {
        const prepared = await getSnapshot(`nfl/team-${selectedTeam.id}.json`);
        if (prepared?.weeklyData?.length) { setWeeklyData(prepared.weeklyData); return; }
      }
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
          let teamGame = null;
          if (data.events) {
            teamGame = data.events.find(game =>
              game.competitions &&
              game.competitions[0] &&
              game.competitions[0].competitors.some(competitor => competitor.team.id === selectedTeam.id)
            );
          }
          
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
        pb: 4
      }}>
        <Container maxWidth="lg">
          {/* Header Section */}
          <Box sx={{ pt: { xs: 3, md: 5 }, pb: 3 }}>
            {selectedTeam && (
              <Box component="button" type="button" onClick={() => { setSelectedTeam(null); if (onLeagueChange) onLeagueChange(selectedLeague); }} sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, mb: 2, p: 0, border: 0, background: 'none', color: 'rgba(255,255,255,0.78)', font: 'inherit', fontSize: '0.88rem', fontWeight: 600, cursor: 'pointer', '&:hover': { color: 'white' } }}>
                ← All {leagueLabel} {isSoccer ? 'matches and table' : 'teams'}
              </Box>
            )}
            <Typography sx={{ color: '#7cc0f2', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', fontSize: '0.75rem', mb: 1 }}>
              {selectedTeam ? leagueLabel : isSoccer ? 'Soccer' : 'American football'}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
              {selectedTeam?.logo && <Box component="img" src={onDark(selectedTeam.logo)} alt="" sx={{ width: { xs: 48, md: 60 }, height: { xs: 48, md: 60 }, objectFit: 'contain' }} />}
              <Typography variant="h3" component="h1" sx={{ color: 'white', fontWeight: 800, letterSpacing: '-0.02em', fontSize: { xs: '1.9rem', md: '2.5rem' } }}>
                {selectedTeam ? selectedTeam.name : leagueLabel}
              </Typography>
            </Box>
            <Typography sx={{ color: 'rgba(255,255,255,0.78)', maxWidth: 640 }}>
              {selectedTeam
                ? (isSoccer ? 'Next match with win chances, recent form, every match played and top goal scorers.' : 'Next game with win chance, defensive comparison, every week played and touchdown scorers.')
                : isSoccer ? 'This week\'s matches with win chances, top scorers and the league table. Pick a team for its full page.' : 'Pick a team for its next matchup, win chance, weekly stat cards and touchdown scorers.'}
            </Typography>
          </Box>

          {/* Controls Section */}
          <Fade in={true} timeout={1200}>
            <Paper sx={{ 
              p: 3, 
              mb: 4, 
              borderRadius: 4,
              background: '#fff',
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
                      if (onLeagueChange) onLeagueChange(e.target.value);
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
                    <MenuItem value="nfl">
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <TrendingUp sx={{ fontSize: 20 }} />
                        NFL
                      </Box>
                    </MenuItem>
                    {Object.entries(SOCCER_LEAGUES).map(([slug, name]) => (
                      <MenuItem key={slug} value={slug}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Sports sx={{ fontSize: 20 }} />
                          {name}
                        </Box>
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                
                <FormControl sx={{ minWidth: 300 }}>
                  <InputLabel sx={{ fontWeight: 600 }}>Team</InputLabel>
                  <Select
                    value={selectedTeam?.id || ""}
                    label="Team"
                    onChange={e => pickTeam(teams.find(t => t.id === e.target.value))}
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
                          {team.logo
                            ? <Box component="img" src={team.logo} alt="" sx={{ width: 22, height: 22, objectFit: 'contain' }} />
                            : <Person sx={{ fontSize: 20, color: 'primary.main' }} />}
                          {team.rank && <Chip label={`#${team.rank}`} size="small" color="primary" sx={{ mr: 1 }} />}
                          {team.name}
                        </Box>
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                
                {!isSoccer && (
                  <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', ml: { md: 'auto' } }}>
                    <LeagueStatsOverlay allTeamsData={allTeamsData} selectedLeague={selectedLeague} />
                    <RankingsOverlay selectedLeague={selectedLeague} />
                  </Box>
                )}
              </Box>
            </Paper>
          </Fade>
          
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
              <Box role="progressbar" aria-label="Loading teams" sx={{ display: 'grid', gridTemplateColumns: isSoccer ? { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)', xl: 'repeat(4, 1fr)' } : { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)', md: 'repeat(6, 1fr)', lg: 'repeat(8, 1fr)' }, gap: isSoccer ? 2 : 1.5 }}>
                {Array.from({ length: isSoccer ? 6 : 16 }, (_, i) => <Skeleton key={i} variant="rounded" height={isSoccer ? 236 : 106} sx={{ bgcolor: 'rgba(255,255,255,0.08)', borderRadius: 3 }} />)}
              </Box>
            </Fade>
          )}
          
          {/* Main Content */}
          {!loading && (
            selectedTeam && isSoccer ? (
              <Box>
                <SoccerTeamView league={selectedLeague} leagueName={SOCCER_LEAGUES[selectedLeague]} team={selectedTeam} />
              </Box>
            ) : isSoccer && !error ? (
              <SoccerLeagueView
                league={selectedLeague}
                leagueName={SOCCER_LEAGUES[selectedLeague]}
                teams={teams}
                onSelectTeam={(id) => {
                  const team = teams.find(t => t.id === String(id));
                  if (team) pickTeam(team);
                }}
              />
            ) : selectedTeam ? (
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
                <Box>
                  <Typography variant="h5" component="h2" sx={{ color: 'white', fontWeight: 800, letterSpacing: '-0.02em', mb: 0.5 }}>All {teams.length} teams</Typography>
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.78)', mb: 2.5 }}>Open a team to see its next game, win chance and week-by-week stats.</Typography>
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)', md: 'repeat(6, 1fr)', lg: 'repeat(8, 1fr)' }, gap: 1.5 }}>
                    {[...teams].sort((a, b) => a.name.localeCompare(b.name)).map((team) => (
                      <Box
                        key={team.id}
                        component="button"
                        type="button"
                        onClick={() => pickTeam(team)}
                        sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, p: 1.5, border: '1px solid rgba(255,255,255,0.1)', borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.05)', color: 'white', cursor: 'pointer', font: 'inherit', transition: 'background-color 0.15s ease, border-color 0.15s ease', '&:hover, &:focus-visible': { backgroundColor: 'rgba(74,155,220,0.18)', borderColor: '#4a9bdc', outline: 'none' } }}
                      >
                        {team.logo
                          ? <Box component="img" src={onDark(team.logo)} alt="" loading="lazy" sx={{ width: 44, height: 44, objectFit: 'contain' }} />
                          : <Person sx={{ fontSize: 44, opacity: 0.6 }} />}
                        <Typography sx={{ fontSize: '0.78rem', fontWeight: 600, lineHeight: 1.25, textAlign: 'center' }}>{team.name}</Typography>
                      </Box>
                    ))}
                  </Box>
                </Box>
              </Fade>
            )
          )}
          <Box sx={{ mt: 5 }}>
            <NewsSection
              league={selectedLeague}
              title={`Latest ${isSoccer ? SOCCER_LEAGUES[selectedLeague] : "NFL"} stories`}
            />
            <NewsSection
              league={selectedLeague}
              title={`${isSoccer ? SOCCER_LEAGUES[selectedLeague] : "NFL"} videos and highlights`}
              videos
            />
          </Box>
        </Container>
      </Box>
    </ThemeProvider>
  );
};

export default StatsDashboard;