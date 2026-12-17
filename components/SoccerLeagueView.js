import React, { useEffect, useState } from 'react';
import Ico from './Ico';
import {
  Alert, Box, Card, CardContent, Chip, Paper, Table, TableBody,
  TableCell, TableHead, TableRow, Typography, Skeleton } from '@mui/material';
import { getSoccerFixtures, getSoccerLeaders } from '../services/espn';
import MatchCard from './MatchCard';
import { UclPlayoffRound } from './PlayoffRound';
import { C } from '../brand';
import { darkLogo } from '../utils/logos';
import { matchGrid } from './MatchBoard';
import { usePlayer } from './PlayerProfile';

const glass = {
  borderRadius: 4,
  backgroundColor: C.surface,
  boxShadow: 'none',
  border: `1px solid ${C.line}`,
};
const dayKey = (iso) => new Date(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

const MEDALS = ['🥇', '🥈', '🥉'];

function LeaderList({ title, icon, rows, valueLabel, otherLabel, otherKey, onSelect, league }) {
  const openPlayer = usePlayer();
  return (
    <Paper elevation={0} sx={{ borderRadius: 3, overflow: 'auto', backgroundColor: 'transparent' }}>
      <Typography variant="h6" sx={{ fontWeight: 800, px: 2, pt: 1, pb: 1 }}><Ico e={icon} />{title}</Typography>
      {/* Phones keep the place, the player and the number the list is about. */}
      <Table size="small" sx={{ "& tr > *:nth-of-type(3), & tr > *:nth-of-type(4)": { display: { xs: "none", sm: "table-cell" } } }}>
        <TableHead>
          <TableRow sx={{ backgroundColor: C.raised }}>
            <TableCell sx={{ fontWeight: 700 }}>#</TableCell>
            <TableCell sx={{ fontWeight: 700 }}>Player</TableCell>
            <TableCell align="center" sx={{ fontWeight: 700 }}>Played</TableCell>
            <TableCell align="center" sx={{ fontWeight: 700 }}>{otherLabel}</TableCell>
            <TableCell align="center" sx={{ fontWeight: 700 }}>{valueLabel}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((p, i) => (
            <TableRow key={p.id} hover tabIndex={0} aria-label={`${p.name}: open player profile`} onClick={() => openPlayer({ id: p.id, name: p.name, sport: 'soccer', league })} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPlayer({ id: p.id, name: p.name, sport: 'soccer', league }); } }} sx={{ cursor: 'pointer', '&:focus-visible': { outline: `2px solid ${C.skyLight}`, outlineOffset: -2 }, backgroundColor: i < 3 ? 'rgba(243,201,91,0.06)' : 'inherit' }}>
              <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{MEDALS[i] ? <Ico e={MEDALS[i]} size={20} sx={{ mr: 0 }} /> : i + 1}</TableCell>
              <TableCell>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                  {p.teamLogo && <Box component="img" {...darkLogo(p.teamLogo)} alt="" sx={{ width: 24, height: 24, objectFit: 'contain' }} />}
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 700, lineHeight: 1.2 }}>{p.name}</Typography>
                    <Typography variant="caption" color="text.secondary">{p.teamId ? <Box component="button" type="button" onClick={(e) => { e.stopPropagation(); onSelect(p.teamId); }} sx={{ p: 0, border: 0, background: 'none', color: 'inherit', font: 'inherit', cursor: 'pointer', '&:hover': { color: C.skyLight, textDecoration: 'underline' } }}>{p.teamName}</Box> : p.teamName}</Typography>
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
  const [stake, setStake] = useState(10);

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
          : "Win chances come from the bookmaker's prices with the margin taken out. Select a chance to see what a bet returns, or a team to open its page."}
      </Typography>

      {state.loading ? (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)', xl: 'repeat(4, 1fr)' }, gap: 2, mb: 4 }} role="progressbar" aria-label="Loading matches and odds">
          {[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} variant="rounded" height={236} sx={{ bgcolor: 'rgba(255,255,255,0.08)', borderRadius: 3 }} />)}
        </Box>
      ) : days.length === 0 ? (
        <Alert severity="info" sx={{ borderRadius: 3, mb: 4 }}>No {leagueName} matches in the next week.</Alert>
      ) : (
        <Box sx={{ ...matchGrid, mb: 4 }}>
          {days.flatMap((day) => day.games).map((g) => <MatchCard key={g.id} game={g} onOpenTeam={(_, id) => onSelectTeam(id)} stake={stake} onStake={setStake} />)}
        </Box>
      )}

      {league === 'uefa.champions' && <UclPlayoffRound teams={teams} onPick={onSelectTeam} />}

      {leaders && (leaders.goals.length > 0 || leaders.assists.length > 0) && (
        <Card sx={{ ...glass, mb: 4, mt: 1 }}>
          <CardContent sx={{ p: { xs: 2, md: 4 } }}>
            <Typography variant="h5" component="h2" sx={{ fontWeight: 800, letterSpacing: '-0.02em', mb: 2 }}>{leagueName} leaders</Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3 }}>
              {leaders.goals.length > 0 && <LeaderList title="Top Scorers" icon="⚽" rows={leaders.goals} valueLabel="Goals" otherLabel="Assists" otherKey="assists" onSelect={onSelectTeam} league={league} />}
              {leaders.assists.length > 0 && <LeaderList title="Top Assists" icon="🤝" rows={leaders.assists} valueLabel="Assists" otherLabel="Goals" otherKey="goals" onSelect={onSelectTeam} league={league} />}
            </Box>
          </CardContent>
        </Card>
      )}

      {table.length > 0 && (
        <Card sx={{ ...glass, mb: 4, mt: 1 }}>
          <CardContent sx={{ p: { xs: 2, md: 4 } }}>
            <Typography variant="h5" component="h2" sx={{ fontWeight: 800, letterSpacing: '-0.02em', mb: 2 }}>{leagueName} table</Typography>
            <Paper elevation={0} sx={{ borderRadius: 3, overflow: 'auto', backgroundColor: 'transparent' }}>
              <Table size="small" sx={{ '& .MuiTableCell-root': { px: { xs: 0.75, md: 2 } }, '& tr > *:nth-of-type(n+4):nth-of-type(-n+8)': { display: { xs: 'none', sm: 'table-cell' } } }}>
                <TableHead>
                  <TableRow sx={{ backgroundColor: C.raised }}>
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
                          {t.logo && <Box component="img" {...darkLogo(t.logo)} alt="" sx={{ width: 26, height: 26, objectFit: 'contain' }} />}
                          <Typography sx={{ fontWeight: 700, lineHeight: 1.25, whiteSpace: { xs: 'normal', sm: 'nowrap' } }}>{t.name}</Typography>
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
                  <Box sx={{ width: 12, height: 12, borderRadius: '2px', backgroundColor: color || C.muted }} />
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
