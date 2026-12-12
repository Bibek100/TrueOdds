import React, { useState, useEffect } from 'react';
import { onDark } from '../utils/logos';
import Ico from './Ico';
import {
  Card, CardContent, Typography, Box, Grid, LinearProgress,
  Chip, Paper, CircularProgress, Divider, Table, TableBody,
  TableRow, TableCell, Fade
} from '@mui/material';
import { TrendingUp, TrendingDown, Shield, SportsFootball } from '@mui/icons-material';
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
      const [homeStats, awayStats, predictor, homeDefensiveYards, awayDefensiveYards] = await Promise.all([
        ESPNApiService.getNFLTeamStats(homeTeam.team.id),
        ESPNApiService.getNFLTeamStats(awayTeam.team.id),
        ESPNApiService.getGamePredictor(gameData.id).catch(() => null), // Predictor might not be available
        ESPNApiService.calculateDefensiveYardsAllowed(homeTeam.team.id),
        ESPNApiService.calculateDefensiveYardsAllowed(awayTeam.team.id)
      ]);

      // Set matchup data (no rankings calculation)
      setMatchupData({
        homeTeam: { ...homeTeam, stats: homeStats, defensiveYards: homeDefensiveYards },
        awayTeam: { ...awayTeam, stats: awayStats, defensiveYards: awayDefensiveYards },
        predictor: predictor,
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

    if (generalCat) {
      const totalYards = generalCat.stats.find(s => s.name === 'netYardsPerGame');
      const pointsPerGame = generalCat.stats.find(s => s.name === 'pointsPerGame' || s.name === 'avgPointsFor');

      if (totalYards) offensiveStats.push({
        name: 'Total Yards/Game',
        value: totalYards.displayValue,
        rank: totalYards.rank,
        icon: '📊'
      });

      if (pointsPerGame) offensiveStats.push({
        name: 'Points/Game',
        value: pointsPerGame.displayValue,
        rank: pointsPerGame.rank,
        icon: '🏈'
      });
    }

    return offensiveStats;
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

    // Points Allowed
    if (generalCat) {
      const pointsAllowed = generalCat.stats.find(s => s.name === 'pointsAllowed');
      if (pointsAllowed && pointsAllowed.value > 0) {
        const gamesPlayed = generalCat.stats.find(s => s.name === 'gamesPlayed');
        const perGame = gamesPlayed ? (pointsAllowed.value / gamesPlayed.value).toFixed(1) : pointsAllowed.displayValue;
        defensiveStats.push({
          name: 'Points Allowed/Game',
          value: perGame,
          rank: pointsAllowed.rank,
          icon: '🚫',
          lowerIsBetter: true
        });
      }
    }

    // Sacks
    if (defenseCat) {
      const sacks = defenseCat.stats.find(s => s.name === 'sacks');
      const interceptions = defenseCat.stats.find(s => s.name === 'interceptions');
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

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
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

  return (
    <Fade in={true} timeout={600}>
      <Card elevation={0} sx={{ borderRadius: 3, background: '#fff', boxShadow: '0 12px 40px rgba(0,0,0,0.28)', overflow: 'hidden' }}>
        {/* Scoreboard: away team, kick-off, home team. */}
        <Box sx={{ background: 'linear-gradient(180deg, #0f1c30 0%, #162a45 100%)', color: 'white', px: { xs: 2, md: 4 }, py: { xs: 3, md: 4 } }}>
          <Typography sx={{ textAlign: 'center', color: '#7cc0f2', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', fontSize: '0.72rem', mb: { xs: 2, md: 2.5 } }}>Next game</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', columnGap: { xs: 1.5, md: 4 } }}>
            {[matchupData.awayTeam, matchupData.homeTeam].map((t, i) => (
              <Box key={t.team.id} sx={{ gridColumn: i === 0 ? 1 : 3, gridRow: 1, display: 'flex', flexDirection: { xs: 'column', md: i === 0 ? 'row-reverse' : 'row' }, alignItems: 'center', gap: { xs: 1, md: 2.5 }, textAlign: { xs: 'center', md: i === 0 ? 'right' : 'left' }, minWidth: 0 }}>
                {t.team.logo && <Box component="img" src={onDark(t.team.logo)} alt="" sx={{ width: { xs: 56, md: 76 }, height: { xs: 56, md: 76 }, objectFit: 'contain', flexShrink: 0 }} />}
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
          <Box sx={{ px: { xs: 2.5, md: 4 }, py: { xs: 3, md: 3.5 }, borderBottom: '1px solid #e6eef7' }}>
            <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 2.5 }}>
              <Typography component="h3" sx={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#5b6b7f' }}>Win chance</Typography>
              <Typography sx={{ fontSize: '0.8rem', color: '#5b6b7f' }}>ESPN matchup predictor</Typography>
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', mb: 1.5 }}>
              {[[matchupData.awayTeam, awayWinProb, 'left'], [matchupData.homeTeam, homeWinProb, 'right']].map(([t, p, align]) => (
                <Box key={t.team.id} sx={{ textAlign: align }}>
                  <Typography sx={{ fontWeight: 800, fontSize: { xs: '1.7rem', md: '2.4rem' }, lineHeight: 1.05, letterSpacing: '-0.02em', color: p > 50 ? '#1f6fb8' : '#0d1626' }}>{p?.toFixed(1)}%</Typography>
                  <Typography sx={{ fontWeight: 600, fontSize: '0.9rem', color: '#0d1626' }}>{t.team.displayName}{p > 50 ? ' · favourite' : ''}</Typography>
                </Box>
              ))}
            </Box>
            <Box sx={{ display: 'flex', gap: '2px', height: 10 }} role="img" aria-label={`${matchupData.awayTeam.team.displayName} ${awayWinProb?.toFixed(1)}%, ${matchupData.homeTeam.team.displayName} ${homeWinProb?.toFixed(1)}%`}>
              <Box sx={{ width: `${awayWinProb}%`, backgroundColor: '#1f6fb8', borderRadius: '5px 0 0 5px' }} />
              <Box sx={{ flex: 1, backgroundColor: '#7cc0f2', borderRadius: '0 5px 5px 0' }} />
            </Box>
          </Box>
        )}

        <CardContent sx={{ p: { xs: 2.5, md: 4 } }}>
          {/* Defensive Stats Comparison (Visual Display) */}
          {matchupData.homeTeam?.defensiveYards && matchupData.awayTeam?.defensiveYards && (
            <DefensiveStatsComparisonSimple
              homeTeam={matchupData.homeTeam}
              awayTeam={matchupData.awayTeam}
            />
          )}

          {/* Team Matchup */}
          <Grid container spacing={4}>
            {/* Away Team */}
            <Grid item xs={12} md={5}>
              <TeamStatsCard
                team={matchupData.awayTeam}
                isAway={true}
                offensiveStats={extractOffensiveStats(matchupData.awayTeam.stats)}
                defensiveStats={extractDefensiveStats(matchupData.awayTeam.stats, matchupData.awayTeam.defensiveYards)}
              />
            </Grid>

            {/* VS Divider */}
            <Grid item xs={12} md={2} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Typography variant="h3" sx={{ fontWeight: 800, color: 'text.secondary' }}>
                @
              </Typography>
            </Grid>

            {/* Home Team */}
            <Grid item xs={12} md={5}>
              <TeamStatsCard
                team={matchupData.homeTeam}
                isAway={false}
                offensiveStats={extractOffensiveStats(matchupData.homeTeam.stats)}
                defensiveStats={extractDefensiveStats(matchupData.homeTeam.stats, matchupData.homeTeam.defensiveYards)}
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>
    </Fade>
  );
};

const DefensiveStatsComparisonSimple = ({ homeTeam, awayTeam }) => {
  const getDefensiveColor = (awayStat, homeStat, isAway) => {
    const stat = isAway ? awayStat : homeStat;
    const opponentStat = isAway ? homeStat : awayStat;

    // Lower is better for defense
    if (stat < opponentStat * 0.85) return '#2e7d32'; // Much better (15%+ better)
    if (stat < opponentStat * 0.95) return '#388e3c'; // Better
    if (stat < opponentStat * 1.05) return '#ffa726'; // About equal
    if (stat < opponentStat * 1.15) return '#f57c00'; // Worse
    return '#d32f2f'; // Much worse
  };

  const StatComparisonRow = ({ label, icon, awayStat, homeStat }) => {
    const awayColor = getDefensiveColor(awayStat, homeStat, true);
    const homeColor = getDefensiveColor(awayStat, homeStat, false);

    const awayValue = parseFloat(awayStat);
    const homeValue = parseFloat(homeStat);

    // For defense: LOWER yards is BETTER
    // So the team with LOWER value should get a BIGGER bar
    const totalYards = awayValue + homeValue;

    // Calculate bar widths: team with LOWER yards gets BIGGER bar
    // If away=150 (better) and home=200 (worse): away should get bigger bar
    // awayWidth should be proportional to how much BETTER away is
    // We flip the values: use opponent's stat for our width
    const awayWidth = totalYards > 0 ? (homeValue / totalYards) * 100 : 50;
    const homeWidth = totalYards > 0 ? (awayValue / totalYards) * 100 : 50;

    // Determine if stats are equal (within 5%)
    const difference = Math.abs(awayValue - homeValue);
    const average = (awayValue + homeValue) / 2;
    const percentDiff = (difference / average) * 100;
    const isEqual = percentDiff < 5;

    // For labels: Lower yards = Better defense
    const awayIsBetter = awayValue < homeValue; // True if away allows fewer yards
    const homeIsBetter = homeValue < awayValue; // True if home allows fewer yards

    return (
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 1 }}>
          <Ico e={icon} size="1.3rem" />
          <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.primary' }}>
            {label}
          </Typography>
        </Box>

        {/* Team Names and Stats */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
          <Box sx={{ flex: 1, textAlign: 'left' }}>
            <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.secondary' }}>
              {awayTeam.team.abbreviation}
            </Typography>
          </Box>
          <Box sx={{ flex: 1, textAlign: 'center' }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
              Yards Allowed/Game (Lower is Better)
            </Typography>
          </Box>
          <Box sx={{ flex: 1, textAlign: 'right' }}>
            <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.secondary' }}>
              {homeTeam.team.abbreviation}
            </Typography>
          </Box>
        </Box>

        {/* Visual Comparison Bar */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
          <Box sx={{ flex: 1, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 800, color: awayColor, minWidth: 60, textAlign: 'right' }}>
              {awayStat}
            </Typography>
          </Box>

          {/* Center Bar */}
          <Box sx={{ flex: 3, position: 'relative' }}>
            <Box sx={{
              display: 'flex',
              height: 36,
              borderRadius: 2,
              overflow: 'hidden',
              boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.1)'
            }}>
              <Box sx={{
                width: `${awayWidth}%`,
                background: `linear-gradient(90deg, ${awayColor}dd, ${awayColor})`,
                transition: 'width 0.5s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Typography variant="body2" sx={{ color: 'white', fontWeight: 700 }}>
                  {isEqual ? 'Equal' : (awayIsBetter ? '✓ Better' : '')}
                </Typography>
              </Box>
              <Box sx={{
                width: `${homeWidth}%`,
                background: `linear-gradient(270deg, ${homeColor}dd, ${homeColor})`,
                transition: 'width 0.5s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Typography variant="body2" sx={{ color: 'white', fontWeight: 700 }}>
                  {isEqual ? '' : (homeIsBetter ? 'Better ✓' : '')}
                </Typography>
              </Box>
            </Box>
          </Box>

          <Box sx={{ flex: 1, display: 'flex', justifyContent: 'flex-start', alignItems: 'center', gap: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 800, color: homeColor, minWidth: 60 }}>
              {homeStat}
            </Typography>
          </Box>
        </Box>

        {/* Legend */}
        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mt: 1 }}>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            Lower is Better
          </Typography>
        </Box>
      </Box>
    );
  };

  return (
    <Paper sx={{ p: 3, mb: 4, borderRadius: 3, background: 'rgba(255,255,255,0.98)' }}>
      <Typography variant="h5" sx={{ fontWeight: 800, mb: 3, textAlign: 'center', color: 'primary.main' }}>
        <Ico e="🛡️" />Defensive Comparison
      </Typography>

      {/* Passing Defense Comparison */}
      {awayTeam.defensiveYards?.passingYardsAllowedPerGame && homeTeam.defensiveYards?.passingYardsAllowedPerGame && (
        <StatComparisonRow
          label="Pass Defense"
          icon="🎯"
          awayStat={awayTeam.defensiveYards.passingYardsAllowedPerGame.toFixed(1)}
          homeStat={homeTeam.defensiveYards.passingYardsAllowedPerGame.toFixed(1)}
        />
      )}

      <Divider sx={{ my: 2 }} />

      {/* Rushing Defense Comparison */}
      {awayTeam.defensiveYards?.rushingYardsAllowedPerGame && homeTeam.defensiveYards?.rushingYardsAllowedPerGame && (
        <StatComparisonRow
          label="Rush Defense"
          icon="🏃"
          awayStat={awayTeam.defensiveYards.rushingYardsAllowedPerGame.toFixed(1)}
          homeStat={homeTeam.defensiveYards.rushingYardsAllowedPerGame.toFixed(1)}
        />
      )}
    </Paper>
  );
};

const TeamStatsCard = ({ team, isAway, offensiveStats, defensiveStats }) => {
  return (
    <Box>
      {/* Team Header */}
      <Paper elevation={0} sx={{
        pl: 1.5,
        py: 0.5,
        mb: 2,
        borderRadius: 0,
        background: 'transparent',
        borderLeft: `4px solid #${team.team.color || '1976d2'}`,
        color: '#0d1626'
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {team.team.logo && (
            <img src={team.team.logo} alt="" style={{ width: 40, height: 40, objectFit: 'contain' }} />
          )}
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
              {team.team.displayName}
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.9 }}>
              {team.records?.find(r => r.name === 'overall')?.summary || 'N/A'}
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* Offensive Stats */}
      <Paper sx={{ p: 2, mb: 2, borderRadius: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <SportsFootball sx={{ color: '#2e7d32' }} />
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#2e7d32' }}>
            Offensive Stats
          </Typography>
        </Box>
        <StatsList stats={offensiveStats} />
      </Paper>

      {/* Defensive Stats */}
      <Paper sx={{ p: 2, borderRadius: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <Shield sx={{ color: '#d32f2f' }} />
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#d32f2f' }}>
            Defensive Stats
          </Typography>
        </Box>
        <StatsList stats={defensiveStats} />
      </Paper>
    </Box>
  );
};

const StatsList = ({ stats }) => {
  if (!stats || stats.length === 0) {
    return (
      <Typography variant="body2" sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
        No stats available
      </Typography>
    );
  }

  return (
    <Table size="small">
      <TableBody>
        {stats.map((stat, index) => (
          <TableRow key={index}>
            <TableCell sx={{ border: 'none', py: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Ico e={stat.icon} />
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  {stat.name}
                </Typography>
              </Box>
            </TableCell>
            <TableCell sx={{ border: 'none', py: 1, textAlign: 'right' }}>
              <Typography variant="body1" sx={{ fontWeight: 700 }}>
                {stat.value}
              </Typography>
            </TableCell>
            <TableCell sx={{ border: 'none', py: 1, textAlign: 'right' }}>
              {stat.rank ? (
                <Chip
                  label={`#${stat.rank}`}
                  size="small"
                  color={stat.rank <= 10 ? 'success' : stat.rank >= 25 ? 'error' : 'default'}
                  sx={{ fontWeight: 600, minWidth: 45 }}
                />
              ) : (
                <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.7rem' }}>
                  (calc)
                </Typography>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};

export default UpcomingGameMatchup;
