import React, { useEffect, useState } from 'react';
import Ico from './Ico';
import {
  Alert, Box, Card, CardContent, Chip, CircularProgress, Paper, Table, TableBody,
  TableCell, TableHead, TableRow, Typography, Skeleton } from '@mui/material';
import { getSoccerFixtures, getSoccerLeaders } from '../services/espn';
import { fairProbs, formatPrice } from '../utils/odds';

const glass = {
  borderRadius: 4,
  background: '#fff',
  backdropFilter: 'blur(10px)',
  boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
  border: '1px solid rgba(255,255,255,0.2)',
};
const FORM_COLOR = { W: '#2e7d32', L: '#d32f2f', D: '#9e9e9e' };
const dayKey = (iso) => new Date(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const timeOf = (iso) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

function FormDots({ form }) {
  if (!form) return null;
  return (
    <Box sx={{ display: 'flex', gap: 0.4 }} aria-label={`Last five: ${form}`}>
      {form.split('').slice(-5).map((r, i) => (
        <Box key={i} sx={{ width: 18, height: 18, borderRadius: '50%', backgroundColor: FORM_COLOR[r] || '#bdbdbd', color: 'white', fontSize: 10, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{r}</Box>
      ))}
    </Box>
  );
}

function TeamRow({ team, showScore, onSelect }) {
  return (
    <Box
      onClick={() => onSelect(team.id)}
      sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 0.75, px: 1, borderRadius: 2, cursor: 'pointer', '&:hover': { backgroundColor: 'rgba(25, 118, 210, 0.08)' } }}
    >
      {team.logo ? <Box component="img" src={team.logo} alt="" sx={{ width: 32, height: 32, objectFit: 'contain' }} /> : <Box sx={{ width: 32 }} />}
      <Typography sx={{ flex: 1, fontWeight: 700, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={team.name}>{team.shortName || team.name}</Typography>
      <FormDots form={team.form} />
      {showScore && <Typography variant="h6" sx={{ fontWeight: 800, width: 24, textAlign: 'right' }}>{team.score ?? '-'}</Typography>}
    </Box>
  );
}

function MatchCard({ game, onSelect }) {
  const ml = game.odds?.moneyline;
  const hasOdds = ml && ml.home !== null && ml.draw !== null && ml.away !== null;
  const probs = hasOdds ? fairProbs([ml.home, ml.draw, ml.away]) : null;
  const best = probs ? Math.max(...probs) : null;
  const sides = probs && [
    { label: game.home.abbr || 'Home', p: probs[0], price: ml.home, color: '#1f6fb8' },
    { label: 'Draw', p: probs[1], price: ml.draw, color: '#c5d3e0' },
    { label: game.away.abbr || 'Away', p: probs[2], price: ml.away, color: '#7cc0f2' },
  ];
  const favourite = probs && [game.home.shortName, 'Draw', game.away.shortName][probs.indexOf(best)];
  const state = game.status.state;

  return (
    <Card elevation={0} sx={{ borderRadius: 3, background: '#fff', boxShadow: '0 6px 24px rgba(0,0,0,0.14)' }}>
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
          <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
            {state === 'pre' ? `${dayKey(game.date)} · ${timeOf(game.date)}` : `${dayKey(game.date)} · ${game.status.label}`}
          </Typography>
          {state === 'in' && <Chip label="LIVE" size="small" color="error" sx={{ fontWeight: 800 }} />}
          {state === 'post' && <Chip label="Full time" size="small" variant="outlined" sx={{ fontWeight: 700 }} />}
        </Box>

        <TeamRow team={game.home} showScore={state !== 'pre'} onSelect={onSelect} />
        <TeamRow team={game.away} showScore={state !== 'pre'} onSelect={onSelect} />

        {sides ? (
          <Box sx={{ mt: 1.5 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1, mb: 1 }}>
              {sides.map((s) => (
                <Box key={s.label} sx={{ textAlign: 'center', p: 1, borderRadius: 2, backgroundColor: s.p === best ? '#eaf4fd' : '#f5f8fb', border: s.p === best ? '1.5px solid #1f6fb8' : '1.5px solid transparent' }}>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block' }}>{s.label}</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.2, color: s.p === best ? '#1f6fb8' : 'text.primary' }}>{Math.round(s.p * 100)}%</Typography>
                  <Typography variant="caption" sx={{ fontWeight: 600 }}>{formatPrice(s.price)}</Typography>
                </Box>
              ))}
            </Box>
            <Box sx={{ display: 'flex', height: 6, borderRadius: 3, overflow: 'hidden', mb: 1.5 }}>
              {sides.map((s) => <Box key={s.label} sx={{ width: `${s.p * 100}%`, backgroundColor: s.color }} />)}
            </Box>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Chip label={`Favourite: ${favourite}`} size="small" sx={{ fontWeight: 700, color: '#1f6fb8', backgroundColor: '#eaf4fd' }} />
              {game.odds.total.line !== null && <Chip label={`Total goals ${game.odds.total.line}`} size="small" variant="outlined" sx={{ fontWeight: 600 }} />}
            </Box>
          </Box>
        ) : state === 'pre' ? (
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>Odds not posted yet.</Typography>
        ) : null}
      </CardContent>
    </Card>
  );
}

const MEDALS = ['🥇', '🥈', '🥉'];

function LeaderList({ title, icon, rows, valueLabel, otherLabel, otherKey, onSelect }) {
  return (
    <Paper sx={{ borderRadius: 3, overflow: 'auto' }}>
      <Typography variant="h6" sx={{ fontWeight: 800, color: 'primary.main', px: 2, pt: 2, pb: 1 }}><Ico e={icon} />{title}</Typography>
      <Table size="small">
        <TableHead>
          <TableRow sx={{ backgroundColor: 'rgba(25, 118, 210, 0.1)' }}>
            <TableCell sx={{ fontWeight: 700 }}>#</TableCell>
            <TableCell sx={{ fontWeight: 700 }}>Player</TableCell>
            <TableCell align="center" sx={{ fontWeight: 700 }}>Played</TableCell>
            <TableCell align="center" sx={{ fontWeight: 700 }}>{otherLabel}</TableCell>
            <TableCell align="center" sx={{ fontWeight: 700 }}>{valueLabel}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((p, i) => (
            <TableRow key={p.id} hover onClick={() => p.teamId && onSelect(p.teamId)} sx={{ cursor: p.teamId ? 'pointer' : 'default', backgroundColor: i < 3 ? 'rgba(255, 193, 7, 0.1)' : 'inherit' }}>
              <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{MEDALS[i] ? <Ico e={MEDALS[i]} size={20} sx={{ mr: 0 }} /> : i + 1}</TableCell>
              <TableCell>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                  {p.teamLogo && <Box component="img" src={p.teamLogo} alt="" sx={{ width: 24, height: 24, objectFit: 'contain' }} />}
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 700, lineHeight: 1.2 }}>{p.name}</Typography>
                    <Typography variant="caption" color="text.secondary">{p.teamName}</Typography>
                  </Box>
                </Box>
              </TableCell>
              <TableCell align="center">{p.matches ?? '-'}</TableCell>
              <TableCell align="center">{p[otherKey] ?? '-'}</TableCell>
              <TableCell align="center"><Chip label={p.value} color="primary" size="small" sx={{ fontWeight: 800, minWidth: 40 }} /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Paper>
  );
}

export default function SoccerLeagueView({ league, leagueName, teams, onSelectTeam }) {
  const [state, setState] = useState({ loading: true, data: null });
  const [leaders, setLeaders] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setState({ loading: true, data: null });
    getSoccerFixtures(league)
      .then((data) => !cancelled && setState({ loading: false, data }))
      .catch(() => !cancelled && setState({ loading: false, data: { upcoming: true, games: [] } }));
    setLeaders(null);
    getSoccerLeaders(league).then((l) => !cancelled && setLeaders(l)).catch(() => {});
    return () => { cancelled = true; };
  }, [league]);

  const table = teams.filter((t) => t.table && t.table.position !== null).sort((a, b) => a.table.position - b.table.position);
  const days = [];
  (state.data?.games || []).forEach((g) => {
    const key = dayKey(g.date);
    const last = days[days.length - 1];
    if (last && last.key === key) last.games.push(g);
    else days.push({ key, games: [g] });
  });
  const cell = { fontWeight: 700 };

  return (
    <Box>
      <Typography variant="h5" component="h2" sx={{ fontWeight: 800, color: 'white', letterSpacing: '-0.02em', mb: 0.5 }}>
        {state.data && !state.data.upcoming ? 'Latest results' : 'Matches this week'}
      </Typography>
      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.78)', mb: 2.5 }}>
        {state.data && !state.data.upcoming
          ? 'No matches in the next week, so here are the latest scores. Click a team to open its full page.'
          : "Win chances are worked out from the bookmaker's prices. Click a team to open its full page."}
      </Typography>

      {state.loading ? (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)', xl: 'repeat(4, 1fr)' }, gap: 2, mb: 4 }} role="progressbar" aria-label="Loading matches and odds">
          {[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} variant="rounded" height={236} sx={{ bgcolor: 'rgba(255,255,255,0.08)', borderRadius: 3 }} />)}
        </Box>
      ) : days.length === 0 ? (
        <Alert severity="info" sx={{ borderRadius: 3, mb: 4 }}>No {leagueName} matches in the next week.</Alert>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)', xl: 'repeat(4, 1fr)' }, gap: 2, mb: 4 }}>
          {days.flatMap((day) => day.games).map((g) => <MatchCard key={g.id} game={g} onSelect={onSelectTeam} />)}
        </Box>
      )}

      {leaders && (leaders.goals.length > 0 || leaders.assists.length > 0) && (
        <Card sx={{ ...glass, mb: 4, mt: 1 }}>
          <CardContent sx={{ p: { xs: 2, md: 4 } }}>
            <Typography variant="h4" sx={{ fontWeight: 800, textAlign: 'center', color: 'primary.main', mb: 3 }}><Ico e="⭐" />{leagueName} Leaders</Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3 }}>
              {leaders.goals.length > 0 && <LeaderList title="Top Scorers" icon="⚽" rows={leaders.goals} valueLabel="Goals" otherLabel="Assists" otherKey="assists" onSelect={onSelectTeam} />}
              {leaders.assists.length > 0 && <LeaderList title="Top Assists" icon="🤝" rows={leaders.assists} valueLabel="Assists" otherLabel="Goals" otherKey="goals" onSelect={onSelectTeam} />}
            </Box>
          </CardContent>
        </Card>
      )}

      {table.length > 0 && (
        <Card sx={{ ...glass, mb: 4, mt: 1 }}>
          <CardContent sx={{ p: { xs: 2, md: 4 } }}>
            <Typography variant="h4" sx={{ fontWeight: 800, textAlign: 'center', color: 'primary.main', mb: 3 }}><Ico e="🏆" />{leagueName} Table</Typography>
            <Paper sx={{ borderRadius: 3, overflow: 'auto' }}>
              <Table size="small" sx={{ '& .MuiTableCell-root': { px: { xs: 0.75, md: 2 } } }}>
                <TableHead>
                  <TableRow sx={{ backgroundColor: 'rgba(25, 118, 210, 0.1)' }}>
                    <TableCell sx={cell}>#</TableCell>
                    <TableCell sx={cell}>Team</TableCell>
                    {['P', 'W', 'D', 'L', 'GF', 'GA', 'GD', 'Pts'].map((h) => <TableCell key={h} align="center" sx={cell}>{h}</TableCell>)}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {table.map((t) => (
                    <TableRow key={t.id} hover onClick={() => onSelectTeam(t.id)} title={t.table.note || undefined} sx={{ cursor: 'pointer' }}>
                      <TableCell sx={{ ...cell, borderLeft: `5px solid ${t.table.noteColor || 'transparent'}` }}>{t.table.position}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          {t.logo && <Box component="img" src={t.logo} alt="" sx={{ width: 26, height: 26, objectFit: 'contain' }} />}
                          <Typography sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{t.name}</Typography>
                        </Box>
                      </TableCell>
                      {[t.table.played, t.table.wins, t.table.draws, t.table.losses, t.table.goalsFor, t.table.goalsAgainst, t.table.goalDiff].map((v, i) => <TableCell key={i} align="center">{v ?? '-'}</TableCell>)}
                      <TableCell align="center"><Chip label={t.table.points ?? '-'} color="primary" size="small" sx={{ fontWeight: 800, minWidth: 40 }} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Paper>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mt: 2 }}>
              {[...new Map(table.filter((t) => t.table.note).map((t) => [t.table.note, t.table.noteColor])).entries()].map(([note, color]) => (
                <Box key={note} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                  <Box sx={{ width: 12, height: 12, borderRadius: '2px', backgroundColor: color || '#bdbdbd' }} />
                  <Typography variant="caption" color="text.secondary">{note}</Typography>
                </Box>
              ))}
            </Box>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
