import React, { useEffect, useState } from 'react';
import Ico from './Ico';
import {
  Box, Card, CardContent, Chip, CircularProgress, Divider, Fade, Paper, Table, TableBody,
  TableCell, TableHead, TableRow, Typography, Alert,
} from '@mui/material';
import { getSoccerTeamSeason } from '../services/espn';
import { fairProbs, formatPrice } from '../utils/odds';

const glass = {
  borderRadius: 4,
  background: '#fff',
  backdropFilter: 'blur(10px)',
  boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
  border: '1px solid rgba(255,255,255,0.2)',
};
const RESULT_COLOR = { W: '#2e7d32', L: '#d32f2f', D: '#9e9e9e' };
const MEDALS = ['🥇', '🥈', '🥉'];
const fmtDate = (iso) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const fmtDateTime = (iso) => new Date(iso).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

function ResultChip({ result, size = 28 }) {
  return <Chip label={result} sx={{ fontWeight: 800, backgroundColor: RESULT_COLOR[result] || '#9e9e9e', color: 'white', width: size, height: size, '& .MuiChip-label': { px: 0 } }} />;
}

function NextMatch({ match }) {
  const { home, away, odds, form, headToHead, stats } = match;
  const ml = odds?.moneyline;
  const probs = ml && ml.home !== null && ml.away !== null && ml.draw !== null ? fairProbs([ml.home, ml.draw, ml.away]) : null;
  const sides = [
    { label: home.name, p: probs?.[0], price: ml?.home, color: '#2e7d32' },
    { label: 'Draw', p: probs?.[1], price: ml?.draw, color: '#9e9e9e' },
    { label: away.name, p: probs?.[2], price: ml?.away, color: '#1976d2' },
  ];
  const best = probs ? Math.max(...probs) : null;

  return (
    <Card sx={{ ...glass, mb: 4 }}>
      <CardContent sx={{ p: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 800, textAlign: 'center', color: 'primary.main', mb: 1 }}><Ico e="⚽" />Next Match</Typography>
        <Typography variant="body1" sx={{ textAlign: 'center', color: 'text.secondary', mb: 3 }}>
          {fmtDateTime(match.date)}{match.venue ? ` · ${match.venue}` : ''}
        </Typography>

        <Box sx={{ display: 'flex', gap: 3, alignItems: 'stretch', flexWrap: 'wrap', mb: 4 }}>
          {[home, away].map((t, i) => (
            <React.Fragment key={t.id}>
              {i === 1 && <Typography variant="h3" sx={{ alignSelf: 'center', fontWeight: 800, color: 'text.secondary' }}>vs</Typography>}
              <Paper sx={{ flex: '1 1 260px', p: 3, borderRadius: 3, color: 'white', display: 'flex', alignItems: 'center', gap: 2, background: `linear-gradient(135deg, ${t.color || '#1976d2'} 0%, #1a237e 100%)` }}>
                {t.logo && <Box component="img" src={t.logo} alt="" sx={{ width: 56, height: 56, objectFit: 'contain', background: 'white', borderRadius: '50%', p: 0.5 }} />}
                <Box>
                  <Typography variant="h5" sx={{ fontWeight: 800 }}>{t.name}</Typography>
                  <Typography variant="body2">{[t.record, i === 0 ? 'Home' : 'Away'].filter(Boolean).join(' · ')}</Typography>
                </Box>
              </Paper>
            </React.Fragment>
          ))}
        </Box>

        {probs ? (
          <Paper sx={{ p: 3, mb: 4, borderRadius: 3, background: 'rgba(25, 118, 210, 0.05)' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, textAlign: 'center', mb: 2 }}>Win Probability (from the odds)</Typography>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap', mb: 2 }}>
              {sides.map((s) => (
                <Box key={s.label} sx={{ textAlign: 'center', flex: 1, minWidth: 110 }}>
                  <Typography variant="h4" sx={{ fontWeight: 800, color: s.p === best ? '#2e7d32' : 'text.primary' }}>{(s.p * 100).toFixed(1)}%</Typography>
                  <Typography variant="body2" color="text.secondary">{s.label}</Typography>
                  <Chip label={formatPrice(s.price)} size="small" variant="outlined" sx={{ mt: 0.5, fontWeight: 700 }} />
                </Box>
              ))}
            </Box>
            <Box sx={{ display: 'flex', height: 12, borderRadius: 2, overflow: 'hidden' }}>
              {sides.map((s) => <Box key={s.label} sx={{ width: `${s.p * 100}%`, backgroundColor: s.color }} />)}
            </Box>
            <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center', flexWrap: 'wrap', mt: 2 }}>
              {odds.total.line !== null && <Chip label={`Total goals: ${odds.total.line} (Over ${formatPrice(odds.total.overPrice)} / Under ${formatPrice(odds.total.underPrice)})`} color="primary" variant="outlined" sx={{ fontWeight: 600 }} />}
              {odds.provider && <Chip label={`Odds: ${odds.provider}`} variant="outlined" />}
            </Box>
          </Paper>
        ) : (
          <Alert severity="info" sx={{ mb: 4, borderRadius: 3 }}>Odds are not posted for this match yet.</Alert>
        )}

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3, mb: stats.length ? 4 : 0 }}>
          {[['home', home], ['away', away]].map(([side, t]) => (
            <Paper key={side} sx={{ p: 3, borderRadius: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main', mb: 2 }}><Ico e="📈" />{t.shortName} — last five</Typography>
              {[...form[side]].reverse().map((g) => (
                <Box key={g.id} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 0.75 }}>
                  <ResultChip result={g.result} />
                  <Typography variant="body2" sx={{ flex: 1 }}>{g.atVs} {g.opponentName || g.opponent}</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>{g.score}</Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ width: 52, textAlign: 'right' }}>{fmtDate(g.date)}</Typography>
                </Box>
              ))}
              {form[side].length === 0 && <Typography variant="body2" color="text.secondary">No recent matches listed.</Typography>}
            </Paper>
          ))}
        </Box>

        {stats.length > 0 && (
          <Paper sx={{ p: 3, borderRadius: 3, mb: headToHead ? 4 : 0 }}>
            <Typography variant="h5" sx={{ fontWeight: 800, textAlign: 'center', color: 'primary.main', mb: 2 }}><Ico e="📊" />Season Comparison</Typography>
            {stats.map((s) => {
              const a = parseFloat(s.home) || 0;
              const b = parseFloat(s.away) || 0;
              const share = a + b > 0 ? (Math.abs(a) / (Math.abs(a) + Math.abs(b))) * 100 : 50;
              return (
                <Box key={s.label} sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" sx={{ textAlign: 'center', fontWeight: 700 }}>{s.label}</Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Typography sx={{ width: 56, textAlign: 'right', fontWeight: 800 }}>{s.home}</Typography>
                    <Box sx={{ flex: 1, display: 'flex', height: 22, borderRadius: 3, overflow: 'hidden' }}>
                      <Box sx={{ width: `${share}%`, background: 'linear-gradient(90deg, #43a047, #2e7d32)' }} />
                      <Box sx={{ flex: 1, background: 'linear-gradient(90deg, #1976d2, #42a5f5)' }} />
                    </Box>
                    <Typography sx={{ width: 56, fontWeight: 800 }}>{s.away}</Typography>
                  </Box>
                </Box>
              );
            })}
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="caption" sx={{ fontWeight: 700 }}>{home.abbr}</Typography>
              <Typography variant="caption" sx={{ fontWeight: 700 }}>{away.abbr}</Typography>
            </Box>
          </Paper>
        )}

        {headToHead && headToHead.games.length > 0 && (
          <Paper sx={{ p: 3, borderRadius: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main', mb: 1 }}><Ico e="🤝" />Head-to-Head {headToHead.summary && <Chip label={headToHead.summary} size="small" sx={{ ml: 1, fontWeight: 600 }} />}</Typography>
            {headToHead.games.map((g) => (
              <Box key={g.id} sx={{ display: 'flex', gap: 2, py: 0.75, flexWrap: 'wrap' }}>
                <Typography variant="caption" color="text.secondary" sx={{ width: 90 }}>{new Date(g.date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</Typography>
                <Typography variant="body2" sx={{ flex: 1 }}>
                  <b style={{ fontWeight: g.home.winner ? 800 : 400 }}>{g.home.name}</b> {g.home.score}–{g.away.score} <b style={{ fontWeight: g.away.winner ? 800 : 400 }}>{g.away.name}</b>
                </Typography>
                <Typography variant="caption" color="text.secondary">{g.competition}</Typography>
              </Box>
            ))}
          </Paper>
        )}
      </CardContent>
    </Card>
  );
}

function topScorers(matches) {
  const map = new Map();
  const get = (name) => {
    if (!map.has(name)) map.set(name, { name, goals: 0, assists: 0, breakdown: [] });
    return map.get(name);
  };
  matches.forEach((m) => {
    const per = new Map();
    m.goals.filter((g) => g.forTeam && !g.ownGoal).forEach((g) => {
      get(g.player).goals += 1;
      per.set(g.player, (per.get(g.player) || 0) + 1);
      if (g.assist) get(g.assist).assists += 1;
    });
    per.forEach((n, name) => get(name).breakdown.push(`M${m.number} ${m.home ? 'vs' : '@'} ${m.opponent}: ${n} ${n === 1 ? 'Goal' : 'Goals'}`));
  });
  return [...map.values()].filter((p) => p.goals > 0 || p.assists > 0).sort((a, b) => b.goals - a.goals || b.assists - a.assists);
}

export default function SoccerTeamView({ league, leagueName, team }) {
  const [state, setState] = useState({ loading: true, data: null, error: null });

  useEffect(() => {
    let cancelled = false;
    setState({ loading: true, data: null, error: null });
    getSoccerTeamSeason(league, team.id)
      .then((data) => !cancelled && setState({ loading: false, data, error: null }))
      .catch(() => !cancelled && setState({ loading: false, data: null, error: 'Failed to load this team.' }));
    return () => { cancelled = true; };
  }, [league, team.id]);

  if (state.loading) {
    return (
      <Paper sx={{ ...glass, p: 6, textAlign: 'center' }}>
        <CircularProgress size={60} thickness={4} sx={{ mb: 2 }} />
        <Typography variant="h6" sx={{ fontWeight: 600, color: 'text.secondary' }}>Loading {team.name} matches...</Typography>
      </Paper>
    );
  }
  if (state.error) return <Alert severity="error" sx={{ borderRadius: 3 }}>{state.error}</Alert>;

  const { matches, nextMatch, record } = state.data;
  const scorers = topScorers(matches);

  return (
    <Box>
      {nextMatch && <NextMatch match={nextMatch} />}

      <Fade in timeout={800}>
        <Box sx={{ mb: 2.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
          <Typography variant="h5" component="h2" sx={{ fontWeight: 800, color: 'white', letterSpacing: '-0.02em' }}>Match by match</Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Chip label={leagueName} sx={{ backgroundColor: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.18)', fontWeight: 700 }} />
            {record && <Chip label={`W-D-L: ${record}`} sx={{ backgroundColor: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.18)', fontWeight: 700 }} />}
          </Box>
        </Box>
      </Fade>

      {matches.length === 0 && <Alert severity="info" sx={{ borderRadius: 3, mb: 4 }}>No finished matches in this competition yet.</Alert>}

      <Box sx={{ display: 'flex', overflowX: 'auto', gap: 3, py: 2, mt: 1, mb: 4, '&::-webkit-scrollbar': { height: 8 }, '&::-webkit-scrollbar-track': { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 4 }, '&::-webkit-scrollbar-thumb': { backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 4 } }}>
        {matches.map((m) => (
          <Card key={m.id} sx={{ ...glass, minWidth: 340, maxWidth: 360, flex: '0 0 auto', transition: 'all 0.3s ease', '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 12px 40px rgba(0,0,0,0.15)' } }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main' }}>Match {m.number}</Typography>
                <Chip label={`${m.home ? 'vs' : '@'} ${m.opponent}`} color="primary" variant="outlined" size="small" sx={{ fontWeight: 600 }} />
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, mb: 2, p: 2, borderRadius: 2, backgroundColor: `${RESULT_COLOR[m.result]}1a`, border: `2px solid ${RESULT_COLOR[m.result]}` }}>
                <ResultChip result={m.result} size={40} />
                <Typography variant="h5" sx={{ fontWeight: 700 }}>{m.teamScore} - {m.opponentScore}</Typography>
              </Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500, display: 'block', mb: 2 }}>{fmtDate(m.date)} · {m.opponentName}</Typography>
              <Divider sx={{ my: 2, opacity: 0.6 }} />

              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'primary.main', mb: 1 }}><Ico e="⚽" />Goals</Typography>
              {m.goals.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>No goals.</Typography>
              ) : (
                <Table size="small" sx={{ mb: 2 }}>
                  <TableHead><TableRow><TableCell sx={{ fontWeight: 700 }}>Player</TableCell><TableCell sx={{ fontWeight: 700 }}>Min</TableCell><TableCell sx={{ fontWeight: 700 }}>Assist</TableCell></TableRow></TableHead>
                  <TableBody>
                    {m.goals.map((g, i) => (
                      <TableRow key={`${g.player}-${g.minute}-${i}`}>
                        <TableCell sx={{ fontWeight: g.forTeam ? 700 : 400, color: g.forTeam ? 'text.primary' : 'text.secondary' }}>
                          {g.player}{g.penalty ? ' (pen)' : ''}{g.ownGoal ? ' (og)' : ''}{!g.forTeam ? ` · ${m.opponent}` : ''}
                        </TableCell>
                        <TableCell sx={{ color: '#388e3c', fontWeight: 700 }}>{g.minute}</TableCell>
                        <TableCell sx={{ color: 'text.secondary' }}>{g.assist || '-'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}

              {m.stats.length > 0 && (
                <>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#f57c00', mb: 1 }}><Ico e="📊" />Match Stats</Typography>
                  <Table size="small">
                    <TableHead><TableRow><TableCell sx={{ fontWeight: 700 }}>Stat</TableCell><TableCell sx={{ fontWeight: 700 }}>{team.abbr}</TableCell><TableCell sx={{ fontWeight: 700 }}>{m.opponent}</TableCell></TableRow></TableHead>
                    <TableBody>
                      {m.stats.map((s) => (
                        <TableRow key={s.label}><TableCell>{s.label}</TableCell><TableCell sx={{ fontWeight: 700 }}>{s.team}</TableCell><TableCell>{s.opponent}</TableCell></TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </>
              )}
            </CardContent>
          </Card>
        ))}
      </Box>

      {scorers.length > 0 && (
        <Card sx={{ ...glass, mb: 4 }}>
          <CardContent sx={{ p: 4 }}>
            <Typography variant="h4" sx={{ fontWeight: 800, textAlign: 'center', color: 'primary.main' }}><Ico e="🏆" />{team.name} Top Goal Scorers</Typography>
            <Typography variant="body1" sx={{ textAlign: 'center', color: 'text.secondary', mb: 3 }}>({leagueName} only)</Typography>
            <Paper sx={{ borderRadius: 3, overflow: 'auto' }}>
              <Table>
                <TableHead>
                  <TableRow sx={{ backgroundColor: 'rgba(25, 118, 210, 0.1)' }}>
                    {['Rank', 'Player', 'Goals', 'Assists', 'Match Breakdown'].map((h) => <TableCell key={h} sx={{ fontWeight: 700 }}>{h}</TableCell>)}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {scorers.map((p, i) => (
                    <TableRow key={p.name} sx={{ backgroundColor: i < 3 ? 'rgba(255, 193, 7, 0.1)' : 'inherit' }}>
                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{MEDALS[i] && <Ico e={MEDALS[i]} size={22} />}#{i + 1}</TableCell>
                      <TableCell sx={{ fontWeight: i < 3 ? 700 : 400 }}>{p.name}</TableCell>
                      <TableCell><Chip label={p.goals} color={i < 3 ? 'primary' : 'default'} sx={{ fontWeight: 700, minWidth: 48 }} /></TableCell>
                      <TableCell sx={{ fontWeight: 700, color: '#f57c00' }}>{p.assists}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                          {p.breakdown.map((b) => <Chip key={b} label={b} size="small" variant="outlined" color="success" />)}
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Paper>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
