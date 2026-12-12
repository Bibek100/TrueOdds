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
  return <Chip label={result} sx={{ fontWeight: 800, fontSize: size < 24 ? '0.65rem' : undefined, backgroundColor: RESULT_COLOR[result] || '#9e9e9e', color: 'white', width: size, height: size, '& .MuiChip-label': { px: 0 } }} />;
}

const HOME_COLOR = '#1f6fb8';
const AWAY_COLOR = '#7cc0f2';
const DRAW_COLOR = '#c5d3e0';
const sectionTitle = { fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#5b6b7f' };
const section = { px: { xs: 2.5, md: 4 }, py: { xs: 3, md: 3.5 }, borderTop: '1px solid #e6eef7' };

function NextMatch({ match }) {
  const { home, away, odds, form, headToHead, stats } = match;
  const ml = odds?.moneyline;
  const probs = ml && ml.home !== null && ml.away !== null && ml.draw !== null ? fairProbs([ml.home, ml.draw, ml.away]) : null;
  const sides = [
    { label: home.shortName || home.name, p: probs?.[0], price: ml?.home, color: HOME_COLOR, align: 'left' },
    { label: 'Draw', p: probs?.[1], price: ml?.draw, color: DRAW_COLOR, align: 'center' },
    { label: away.shortName || away.name, p: probs?.[2], price: ml?.away, color: AWAY_COLOR, align: 'right' },
  ];
  const best = probs ? Math.max(...probs) : null;
  const when = new Date(match.date);

  return (
    <Card elevation={0} sx={{ borderRadius: 3, background: '#fff', boxShadow: '0 12px 40px rgba(0,0,0,0.28)', overflow: 'hidden', mb: 4 }}>
      {/* Scoreboard: the two teams either side of the kick-off time. */}
      <Box sx={{ background: 'linear-gradient(180deg, #0f1c30 0%, #162a45 100%)', color: 'white', px: { xs: 2, md: 4 }, py: { xs: 3, md: 4 } }}>
        <Typography sx={{ textAlign: 'center', color: '#7cc0f2', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', fontSize: '0.72rem', mb: { xs: 2, md: 2.5 } }}>Next match</Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', columnGap: { xs: 1.5, md: 4 } }}>
          {[home, away].map((t, i) => (
            <Box key={t.id} sx={{ gridColumn: i === 0 ? 1 : 3, gridRow: 1, display: 'flex', flexDirection: { xs: 'column', md: i === 0 ? 'row-reverse' : 'row' }, alignItems: 'center', justifyContent: { md: 'flex-start' }, gap: { xs: 1, md: 2.5 }, textAlign: { xs: 'center', md: i === 0 ? 'right' : 'left' }, minWidth: 0 }}>
              {t.logo && <Box component="img" src={t.logo} alt="" sx={{ width: { xs: 56, md: 76 }, height: { xs: 56, md: 76 }, objectFit: 'contain', flexShrink: 0 }} />}
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontWeight: 800, fontSize: { xs: '1.05rem', md: '1.6rem' }, lineHeight: 1.15, letterSpacing: '-0.01em' }}>{t.name}</Typography>
                <Typography sx={{ color: 'rgba(255,255,255,0.7)', fontSize: { xs: '0.78rem', md: '0.9rem' }, mt: 0.25 }}>{[i === 0 ? 'Home' : 'Away', t.record].filter(Boolean).join(' · ')}</Typography>
              </Box>
            </Box>
          ))}
          <Box sx={{ gridColumn: 2, gridRow: 1, textAlign: 'center', px: { xs: 0.5, md: 2 } }}>
            <Typography sx={{ fontWeight: 800, fontSize: { xs: '1.3rem', md: '2rem' }, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>{when.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</Typography>
            <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: { xs: '0.78rem', md: '0.92rem' }, fontWeight: 600 }}>{when.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</Typography>
          </Box>
        </Box>
        {match.venue && <Typography sx={{ textAlign: 'center', color: 'rgba(255,255,255,0.6)', fontSize: '0.82rem', mt: { xs: 2, md: 2.5 } }}>{match.venue}</Typography>}
      </Box>

      <Box sx={{ ...section, borderTop: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 2.5 }}>
          <Typography component="h3" sx={sectionTitle}>Win chance</Typography>
          {probs && <Typography sx={{ fontSize: '0.8rem', color: '#5b6b7f' }}>{odds.provider ? `From ${odds.provider} prices, ` : 'From the prices, '}bookmaker margin removed</Typography>}
        </Box>
        {probs ? (
          <>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', mb: 1.5 }}>
              {sides.map((s) => (
                <Box key={s.label} sx={{ textAlign: s.align }}>
                  <Typography sx={{ fontWeight: 800, fontSize: { xs: '1.7rem', md: '2.4rem' }, lineHeight: 1.05, letterSpacing: '-0.02em', color: s.p === best ? HOME_COLOR : '#0d1626', fontVariantNumeric: 'tabular-nums' }}>{(s.p * 100).toFixed(1)}%</Typography>
                  <Typography sx={{ fontWeight: 600, fontSize: '0.9rem', color: '#0d1626' }}>{s.label}{s.p === best ? ' · favourite' : ''}</Typography>
                  <Typography sx={{ fontSize: '0.8rem', color: '#5b6b7f', fontVariantNumeric: 'tabular-nums' }}>Price {formatPrice(s.price)}</Typography>
                </Box>
              ))}
            </Box>
            <Box sx={{ display: 'flex', gap: '2px', height: 10 }} role="img" aria-label={sides.map((s) => `${s.label} ${(s.p * 100).toFixed(1)}%`).join(', ')}>
              {sides.map((s, i) => <Box key={s.label} sx={{ width: `${s.p * 100}%`, backgroundColor: s.color, borderRadius: i === 0 ? '5px 0 0 5px' : i === 2 ? '0 5px 5px 0' : 0 }} />)}
            </Box>
            {odds.total.line !== null && (
              <Typography sx={{ fontSize: '0.88rem', color: '#44546a', mt: 2 }}>
                <Box component="span" sx={{ fontWeight: 700, color: '#0d1626' }}>Total goals {odds.total.line}:</Box> over {formatPrice(odds.total.overPrice)}, under {formatPrice(odds.total.underPrice)}
              </Typography>
            )}
          </>
        ) : (
          <Typography sx={{ color: '#5b6b7f' }}>Odds are not posted for this match yet.</Typography>
        )}
      </Box>

      <Box sx={{ ...section, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: { xs: 3, md: 6 } }}>
        {[['home', home], ['away', away]].map(([side, t]) => (
          <Box key={side}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
              <Typography component="h3" sx={sectionTitle}>{t.shortName} · last five</Typography>
              <Box sx={{ display: 'flex', gap: 0.5 }}>{[...form[side]].reverse().map((g) => <ResultChip key={g.id} result={g.result} size={20} />)}</Box>
            </Box>
            {[...form[side]].reverse().map((g) => (
              <Box key={g.id} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 0.9, borderBottom: '1px solid #f0f4f9', '&:last-of-type': { borderBottom: 0 } }}>
                <Typography sx={{ width: 50, fontSize: '0.78rem', color: '#5b6b7f' }}>{fmtDate(g.date)}</Typography>
                <Typography sx={{ flex: 1, fontSize: '0.92rem', minWidth: 0 }} noWrap><Box component="span" sx={{ color: '#5b6b7f' }}>{g.atVs}</Box> {g.opponentName || g.opponent}</Typography>
                <Typography sx={{ fontWeight: 700, fontSize: '0.92rem', fontVariantNumeric: 'tabular-nums' }}>{g.score}</Typography>
                <ResultChip result={g.result} size={22} />
              </Box>
            ))}
            {form[side].length === 0 && <Typography variant="body2" color="text.secondary">No recent matches listed.</Typography>}
          </Box>
        ))}
      </Box>

      {stats.length > 0 && (
        <Box sx={section}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 2.5 }}>
            <Typography component="h3" sx={sectionTitle}>Season comparison</Typography>
            <Box sx={{ display: 'flex', gap: 2 }}>
              {[[HOME_COLOR, home.shortName], [AWAY_COLOR, away.shortName]].map(([color, label]) => (
                <Box key={label} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                  <Box sx={{ width: 14, height: 8, borderRadius: 4, backgroundColor: color }} />
                  <Typography sx={{ fontSize: '0.8rem', color: '#44546a' }}>{label}</Typography>
                </Box>
              ))}
            </Box>
          </Box>
          <Box sx={{ display: 'grid', rowGap: 2 }}>
            {stats.map((s) => {
              const a = parseFloat(s.home) || 0;
              const b = parseFloat(s.away) || 0;
              const share = Math.abs(a) + Math.abs(b) > 0 ? (Math.abs(a) / (Math.abs(a) + Math.abs(b))) * 100 : 50;
              return (
                <Box key={s.label} sx={{ display: 'grid', gridTemplateColumns: { xs: '44px 1fr 44px', md: '64px 1fr 64px' }, alignItems: 'center', columnGap: 1.5 }}>
                  <Typography sx={{ textAlign: 'right', fontWeight: a >= b ? 800 : 500, fontVariantNumeric: 'tabular-nums' }}>{s.home}</Typography>
                  <Box>
                    <Typography sx={{ textAlign: 'center', fontSize: '0.8rem', fontWeight: 600, color: '#44546a', mb: 0.5 }}>{s.label}</Typography>
                    <Box sx={{ display: 'flex', gap: '2px', height: 8 }}>
                      <Box sx={{ width: `${share}%`, backgroundColor: HOME_COLOR, borderRadius: '4px 0 0 4px' }} />
                      <Box sx={{ flex: 1, backgroundColor: AWAY_COLOR, borderRadius: '0 4px 4px 0' }} />
                    </Box>
                  </Box>
                  <Typography sx={{ fontWeight: b >= a ? 800 : 500, fontVariantNumeric: 'tabular-nums' }}>{s.away}</Typography>
                </Box>
              );
            })}
          </Box>
        </Box>
      )}

      {headToHead && headToHead.games.length > 0 && (
        <Box sx={section}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
            <Typography component="h3" sx={sectionTitle}>Head to head</Typography>
            {headToHead.summary && <Typography sx={{ fontSize: '0.8rem', color: '#44546a', fontWeight: 600 }}>{headToHead.summary}</Typography>}
          </Box>
          {headToHead.games.map((g) => (
            <Box key={g.id} sx={{ display: 'grid', gridTemplateColumns: { xs: '86px 1fr', md: '110px 1fr auto' }, alignItems: 'center', columnGap: 2, py: 0.9, borderBottom: '1px solid #f0f4f9', '&:last-of-type': { borderBottom: 0 } }}>
              <Typography sx={{ fontSize: '0.78rem', color: '#5b6b7f' }}>{new Date(g.date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</Typography>
              <Typography sx={{ fontSize: '0.92rem' }}>
                <Box component="span" sx={{ fontWeight: g.home.winner ? 800 : 400 }}>{g.home.name}</Box> <Box component="span" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{g.home.score}–{g.away.score}</Box> <Box component="span" sx={{ fontWeight: g.away.winner ? 800 : 400 }}>{g.away.name}</Box>
              </Typography>
              <Typography sx={{ display: { xs: 'none', md: 'block' }, fontSize: '0.78rem', color: '#5b6b7f' }}>{g.competition}</Typography>
            </Box>
          ))}
        </Box>
      )}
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
