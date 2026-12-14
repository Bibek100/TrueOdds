import React, { useState, useEffect } from 'react';
import { darkLogo } from '../utils/logos';
import { Card, CardContent, Typography, Box, CircularProgress, Fade } from '@mui/material';
import Comparison from './Comparison';
import { C } from '../brand';
import { getNflDivisions, getNflTeamRanks } from '../services/espn';
import ESPNApiService from '../services/espnApi';

const UpcomingGameMatchup = ({ gameData, teamId, selectedLeague }) => {
  const [matchupData, setMatchupData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (gameData && selectedLeague === 'nfl') {
      loadMatchupData();
    }
  }, [gameData, teamId]);

  const loadMatchupData = async () => {
    setLoading(true);
    setError(null);

    try {
      const competition = gameData.competitions[0];
      const homeTeam = competition.competitors.find(c => c.homeAway === 'home');
      const awayTeam = competition.competitors.find(c => c.homeAway === 'away');

      // Fetch team statistics, predictor data, and defensive yards allowed in parallel
      const [homeStats, awayStats, predictor, ranks] = await Promise.all([
        ESPNApiService.getNFLTeamStats(homeTeam.team.id),
        ESPNApiService.getNFLTeamStats(awayTeam.team.id),
        ESPNApiService.getGamePredictor(gameData.id).catch(() => null), // Predictor might not be available
        getNflTeamRanks().catch(() => null)
      ]);
      const ranked = Boolean(ranks?.[homeTeam.team.id]?.defence.length && ranks?.[awayTeam.team.id]?.defence.length);
      // Without the all-teams table, yards allowed are added up from opponents' games instead.
      const [homeDefensiveYards, awayDefensiveYards, divisions] = ranked ? [null, null, []] : await Promise.all([
        ESPNApiService.calculateDefensiveYardsAllowed(homeTeam.team.id),
        ESPNApiService.calculateDefensiveYardsAllowed(awayTeam.team.id),
        getNflDivisions().catch(() => []) // points allowed come from the standings
      ]);

      // Set matchup data (no rankings calculation)
      setMatchupData({
        homeTeam: { ...homeTeam, stats: homeStats, defensiveYards: homeDefensiveYards },
        awayTeam: { ...awayTeam, stats: awayStats, defensiveYards: awayDefensiveYards },
        predictor: predictor,
        divisions,
        ranks: ranked ? ranks : null,
        date: gameData.date,
        venue: competition.venue
      });

      setLoading(false);

    } catch (err) {
      console.error('Error loading matchup data:', err);
      setError('Failed to load matchup data');
      setLoading(false);
    }
  };

  const extractOffensiveStats = (teamStats) => {
    if (!teamStats?.splits?.categories) return [];

    const categories = teamStats.splits.categories;
    const offensiveStats = [];

    // Extract key offensive stats
    const generalCat = categories.find(c => c.name === 'general');
    const passingCat = categories.find(c => c.name === 'passing');
    const rushingCat = categories.find(c => c.name === 'rushing');

    if (passingCat) {
      const passingYards = passingCat.stats.find(s => s.name === 'netPassingYardsPerGame');
      if (passingYards) offensiveStats.push({
        name: 'Passing Yards/Game',
        value: passingYards.displayValue,
        rank: passingYards.rank,
        icon: '🎯'
      });
    }

    if (rushingCat) {
      const rushingYards = rushingCat.stats.find(s => s.name === 'rushingYardsPerGame');
      if (rushingYards) offensiveStats.push({
        name: 'Rushing Yards/Game',
        value: rushingYards.displayValue,
        rank: rushingYards.rank,
        icon: '🏃'
      });
    }

    const points = categories.find(c => c.name === 'scoring')?.stats.find(s => s.name === 'totalPointsPerGame');
    if (points) offensiveStats.unshift({ name: 'Points/Game', value: points.displayValue, rank: points.rank });

    if (generalCat) {
      const totalYards = generalCat.stats.find(s => s.name === 'netYardsPerGame');

      if (totalYards) offensiveStats.push({
        name: 'Total Yards/Game',
        value: totalYards.displayValue,
        rank: totalYards.rank,
        icon: '📊'
      });

    }

    return offensiveStats;
  };

  const pointsAllowed = (teamId) => {
    const all = (matchupData.divisions || []).flatMap(d => d.teams).filter(t => t.allowed !== null);
    const team = all.find(t => t.id === String(teamId));
    if (!team) return [];
    return [{ name: 'Points Allowed/Game', value: team.allowed.toFixed(1), rank: all.length === 32 ? all.filter(t => t.allowed < team.allowed).length + 1 : null, lowerIsBetter: true }];
  };

  const extractDefensiveStats = (teamStats, defensiveYards) => {
    if (!teamStats?.splits?.categories) return [];

    const categories = teamStats.splits.categories;
    const defensiveStats = [];

    // Extract key defensive stats
    const defenseCat = categories.find(c => c.name === 'defensive');
    const generalCat = categories.find(c => c.name === 'general');

    // *** PASSING YARDS ALLOWED (Calculated from opponent data) ***
    if (defensiveYards?.passingYardsAllowedPerGame && defensiveYards.passingYardsAllowedPerGame !== 'N/A') {
      defensiveStats.push({
        name: 'Pass Yards Allowed/Game',
        value: defensiveYards.passingYardsAllowedPerGame,
        rank: null, // We don't have rank for calculated stats
        icon: '🎯',
        lowerIsBetter: true
      });
    }

    // *** RUSHING YARDS ALLOWED (Calculated from opponent data) ***
    if (defensiveYards?.rushingYardsAllowedPerGame && defensiveYards.rushingYardsAllowedPerGame !== 'N/A') {
      defensiveStats.push({
        name: 'Rush Yards Allowed/Game',
        value: defensiveYards.rushingYardsAllowedPerGame,
        rank: null,
        icon: '🏃',
        lowerIsBetter: true
      });
    }

    // Total Yards Allowed
    if (generalCat) {
      const totalYardsAllowed = generalCat.stats.find(s => s.name === 'yardsAllowed');
      if (totalYardsAllowed && totalYardsAllowed.value > 0) {
        const gamesPlayed = generalCat.stats.find(s => s.name === 'gamesPlayed');
        const perGame = gamesPlayed ? (totalYardsAllowed.value / gamesPlayed.value).toFixed(1) : totalYardsAllowed.displayValue;
        defensiveStats.push({
          name: 'Total Yards Allowed/Game',
          value: perGame,
          rank: totalYardsAllowed.rank,
          icon: '🛡️',
          lowerIsBetter: true
        });
      }
    }

    // Sacks
    if (defenseCat) {
      const sacks = defenseCat.stats.find(s => s.name === 'sacks');
      const interceptions = categories.find(c => c.name === 'defensiveInterceptions')?.stats.find(s => s.name === 'interceptions');
      const passesDefended = defenseCat.stats.find(s => s.name === 'passesDefended');

      if (sacks) defensiveStats.push({
        name: 'Sacks',
        value: sacks.displayValue,
        rank: sacks.rank,
        icon: '💥'
      });

      if (interceptions) defensiveStats.push({
        name: 'Interceptions',
        value: interceptions.displayValue,
        rank: interceptions.rank,
        icon: '✋'
      });

      if (passesDefended && passesDefended.rank) defensiveStats.push({
        name: 'Passes Defended',
        value: passesDefended.displayValue,
        rank: passesDefended.rank,
        icon: '🚧'
      });
    }

    // Forced Fumbles from general category
    if (generalCat && !defensiveStats.some(s => s.name === 'Forced Fumbles')) {
      const forcedFumbles = generalCat.stats.find(s => s.name === 'fumblesForced');
      if (forcedFumbles && forcedFumbles.rank) defensiveStats.push({
        name: 'Forced Fumbles',
        value: forcedFumbles.displayValue,
        rank: forcedFumbles.rank,
        icon: '🏈'
      });
    }

    return defensiveStats;
  };

  // The ranked table first, then the stats only the team page carries.
  const rowsFor = (t) => {
    const attack = extractOffensiveStats(t.stats);
    const defence = [...pointsAllowed(t.team.id), ...extractDefensiveStats(t.stats, t.defensiveYards)];
    const table = matchupData.ranks?.[t.team.id];
    if (!table) return { attack, defence };
    return { attack: table.attack, defence: [...table.defence, ...defence.filter(s => ['Passes Defended', 'Forced Fumbles'].includes(s.name))] };
  };

  const getWinProbability = (teamId, predictor) => {
    if (!predictor) return null;

    const homeTeam = predictor.homeTeam;
    const awayTeam = predictor.awayTeam;

    // Determine if this team is home or away
    const isHome = matchupData.homeTeam.team.id === teamId;
    const teamData = isHome ? homeTeam : awayTeam;

    const winProb = teamData.statistics.find(s => s.name === 'gameProjection');
    return winProb ? parseFloat(winProb.value) : null;
  };

  if (loading) {
    return (
      <Card sx={{ p: 4, textAlign: 'center', borderRadius: 4 }}>
        <CircularProgress />
        <Typography sx={{ mt: 2 }}>Loading matchup data...</Typography>
      </Card>
    );
  }

  if (error || !matchupData) {
    return (
      <Card sx={{ p: 4, textAlign: 'center', borderRadius: 4 }}>
        <Typography color="error">{error || 'No matchup data available'}</Typography>
      </Card>
    );
  }

  const homeWinProb = getWinProbability(matchupData.homeTeam.team.id, matchupData.predictor);
  const awayWinProb = getWinProbability(matchupData.awayTeam.team.id, matchupData.predictor);
  const awayRows = rowsFor(matchupData.awayTeam);
  const homeRows = rowsFor(matchupData.homeTeam);

  return (
    <Fade in={true} timeout={600}>
      <Card elevation={0} sx={{ borderRadius: 3, color: C.text, backgroundColor: C.surface, backgroundImage: 'none', border: `1px solid ${C.line}`, boxShadow: '0 12px 40px rgba(0,0,0,0.28)', overflow: 'hidden' }}>
        {/* Scoreboard: away team, kick-off, home team. */}
        <Box sx={{ background: 'linear-gradient(180deg, #0f1c30 0%, #162a45 100%)', color: 'white', px: { xs: 2, md: 4 }, py: { xs: 3, md: 4 } }}>
          <Typography sx={{ textAlign: 'center', color: '#7cc0f2', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', fontSize: '0.72rem', mb: { xs: 2, md: 2.5 } }}>Next game</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', columnGap: { xs: 1.5, md: 4 } }}>
            {[matchupData.awayTeam, matchupData.homeTeam].map((t, i) => (
              <Box key={t.team.id} sx={{ gridColumn: i === 0 ? 1 : 3, gridRow: 1, display: 'flex', flexDirection: { xs: 'column', md: i === 0 ? 'row-reverse' : 'row' }, alignItems: 'center', gap: { xs: 1, md: 2.5 }, textAlign: { xs: 'center', md: i === 0 ? 'right' : 'left' }, minWidth: 0 }}>
                {t.team.logo && <Box component="img" {...darkLogo(t.team.logo)} alt="" sx={{ width: { xs: 56, md: 76 }, height: { xs: 56, md: 76 }, objectFit: 'contain', flexShrink: 0 }} />}
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 800, fontSize: { xs: '1.05rem', md: '1.6rem' }, lineHeight: 1.15, letterSpacing: '-0.01em' }}>{t.team.displayName}</Typography>
                  <Typography sx={{ color: 'rgba(255,255,255,0.7)', fontSize: { xs: '0.78rem', md: '0.9rem' }, mt: 0.25 }}>{[i === 0 ? 'Away' : 'Home', t.records?.find(r => r.name === 'overall')?.summary].filter(Boolean).join(' · ')}</Typography>
                </Box>
              </Box>
            ))}
            <Box sx={{ gridColumn: 2, gridRow: 1, textAlign: 'center', px: { xs: 0.5, md: 2 } }}>
              <Typography sx={{ fontWeight: 800, fontSize: { xs: '1.3rem', md: '2rem' }, lineHeight: 1.1 }}>{new Date(matchupData.date).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</Typography>
              <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: { xs: '0.78rem', md: '0.92rem' }, fontWeight: 600 }}>{new Date(matchupData.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</Typography>
            </Box>
          </Box>
          {matchupData.venue && (
            <Typography sx={{ textAlign: 'center', color: 'rgba(255,255,255,0.6)', fontSize: '0.82rem', mt: { xs: 2, md: 2.5 } }}>
              {[matchupData.venue.fullName, [matchupData.venue.address?.city, matchupData.venue.address?.state].filter(Boolean).join(', ')].filter(Boolean).join(' · ')}
            </Typography>
          )}
        </Box>

        {matchupData.predictor && (homeWinProb !== null || awayWinProb !== null) && (
          <Box sx={{ px: { xs: 2.5, md: 4 }, py: { xs: 3, md: 3.5 }, borderBottom: `1px solid ${C.line}` }}>
            <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 2.5 }}>
              <Typography component="h3" sx={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: C.muted }}>Win chance</Typography>
              <Typography sx={{ fontSize: '0.8rem', color: C.muted }}>ESPN matchup predictor</Typography>
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', mb: 1.5 }}>
              {[[matchupData.awayTeam, awayWinProb, 'left'], [matchupData.homeTeam, homeWinProb, 'right']].map(([t, p, align]) => (
                <Box key={t.team.id} sx={{ textAlign: align }}>
                  <Typography sx={{ fontWeight: 800, fontSize: { xs: '1.7rem', md: '2.4rem' }, lineHeight: 1.05, letterSpacing: '-0.02em', color: p > 50 ? C.good : C.text }}>{p?.toFixed(1)}%</Typography>
                  <Typography sx={{ fontWeight: 600, fontSize: '0.9rem', color: C.text }}>{t.team.displayName}{p > 50 ? ' · favourite' : ''}</Typography>
                </Box>
              ))}
            </Box>
            <Box sx={{ display: 'flex', gap: '2px', height: 10 }} role="img" aria-label={`${matchupData.awayTeam.team.displayName} ${awayWinProb?.toFixed(1)}%, ${matchupData.homeTeam.team.displayName} ${homeWinProb?.toFixed(1)}%`}>
              <Box sx={{ width: `${awayWinProb}%`, backgroundColor: awayWinProb > homeWinProb ? C.good : C.faint, borderRadius: '5px 0 0 5px' }} />
              <Box sx={{ flex: 1, backgroundColor: homeWinProb > awayWinProb ? C.good : C.faint, borderRadius: '0 5px 5px 0' }} />
            </Box>
          </Box>
        )}

        <CardContent sx={{ p: { xs: 2.5, md: 4 } }}>
          <Comparison name="Attack" away={awayRows.attack} home={homeRows.attack} awayTeam={matchupData.awayTeam.team} homeTeam={matchupData.homeTeam.team} />
          <Comparison name="Defence" away={awayRows.defence} home={homeRows.defence} awayTeam={matchupData.awayTeam.team} homeTeam={matchupData.homeTeam.team} />
          <Typography sx={{ color: C.muted, fontSize: '0.8rem' }}>Green and the longer line mark the better team on each row. 1st to 32nd is the team's place among all NFL teams, 1st being best.</Typography>
        </CardContent>
      </Card>
    </Fade>
  );
};

export default UpcomingGameMatchup;
