import React from 'react';
import { Box, Button, Skeleton, Typography, useMediaQuery } from '@mui/material';
import { C } from '../brand';
import { getUpcoming, LEAGUES } from '../services/espn';
import MatchCard, { outcomesOf } from './MatchCard';

export const matchGrid = { display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)', xl: 'repeat(4, 1fr)' }, gap: 2 };
const gapOf = (g) => { const p = outcomesOf(g).map((o) => o.p).sort((a, b) => b - a); return p[0] - p[1]; };
const SORTS = [
  ['soon', 'Starting soon', (a, b) => new Date(a.date) - new Date(b.date)],
  ['close', 'Closest', (a, b) => gapOf(a) - gapOf(b)],
  ['clear', 'Biggest favourites', (a, b) => gapOf(b) - gapOf(a)],
];

function Pill({ on, children, ...props }) {
  return <Box component="button" type="button" aria-pressed={on} {...props} sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, flexShrink: 0, px: 1.5, py: 0.85, borderRadius: 2, border: `1px solid ${on ? C.sky : C.line}`, backgroundColor: on ? 'rgba(74,155,220,0.24)' : 'rgba(255,255,255,0.03)', color: on ? C.text : C.muted, font: 'inherit', fontSize: '0.86rem', fontWeight: 700, whiteSpace: 'nowrap', cursor: 'pointer', '&:hover, &:focus-visible': { borderColor: C.sky, color: C.text, outline: 'none' } }}>{children}</Box>;
}

// Upcoming matches with prices, every competition together or one at a time.
export default function MatchBoard({ league = null, title, onOpenTeam }) {
  const [games, setGames] = React.useState({});
  const [ready, setReady] = React.useState(false);
  const [filter, setFilter] = React.useState('all');
  const [sort, setSort] = React.useState('soon');
  const [all, setAll] = React.useState(false);
  const [stake, setStake] = React.useState(10);
  const PAGE = useMediaQuery('(max-width:599px)') ? 5 : 12;
  const keys = league ? [league] : Object.keys(LEAGUES);
  React.useEffect(() => {
    let cancelled = false;
    setReady(false);
    setGames({});
    Promise.all(keys.map((k) => getUpcoming(k, league ? 8 : 4).catch(() => []).then((list) => !cancelled && setGames((g) => ({ ...g, [k]: list.filter(outcomesOf) }))))).then(() => !cancelled && setReady(true));
    return () => { cancelled = true; };
  }, [league]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = keys.filter((k) => games[k]?.length);
  const compare = SORTS.find(([k]) => k === sort)[2];
  const list = (filter === 'all' ? open : open.filter((k) => k === filter)).flatMap((k) => games[k]).sort(compare);
  // No point hiding one last row of two or three.
  const long = list.length > PAGE + 3;
  const shown = all || !long ? list : list.slice(0, PAGE);
  if (ready && !open.length) return league ? <Typography sx={{ color: C.muted, mb: 5 }}>No upcoming {LEAGUES[league].name} matches have prices yet.</Typography> : null;
  const row = { display: 'flex', gap: 1, overflowX: 'auto', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } };

  return (
    <Box component="section" id="matches" sx={{ mb: 7, scrollMarginTop: 130 }}>
      <Typography variant="h4" component="h2" sx={{ color: C.text, fontWeight: 800, letterSpacing: '-0.025em', fontSize: { xs: '1.6rem', md: '2.1rem' } }}>{title}</Typography>
      <Typography sx={{ color: C.muted, mt: 0.5, mb: 2.5, maxWidth: 680 }}>Win chances come from the bookmaker's prices with the margin taken out. Select a chance to see what a bet returns and what it costs on average.</Typography>
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', lg: 'row' }, justifyContent: 'space-between', gap: 1.5, mb: 2.5 }}>
        {!league && (
          <Box sx={row}>
            <Pill on={filter === 'all'} onClick={() => { setFilter('all'); setAll(false); }}>All</Pill>
            {open.map((k) => <Pill key={k} on={filter === k} onClick={() => { setFilter(k); setAll(false); }}><Box component="img" src={LEAGUES[k].logo} alt="" sx={{ width: 18, height: 18, objectFit: 'contain' }} />{LEAGUES[k].name}</Pill>)}
          </Box>
        )}
        <Box sx={row}>{SORTS.map(([k, label]) => <Pill key={k} on={sort === k} onClick={() => setSort(k)}>{label}</Pill>)}</Box>
      </Box>
      {!ready ? (
        <Box sx={matchGrid} role="progressbar" aria-label="Loading matches">{Array.from({ length: PAGE }, (_, i) => <Skeleton key={i} variant="rounded" height={272} sx={{ bgcolor: 'rgba(255,255,255,0.06)', borderRadius: 3 }} />)}</Box>
      ) : (
        <>
          <Box sx={matchGrid}>{shown.map((g) => <MatchCard key={g.id} game={g} leagueName={league ? null : LEAGUES[g.leagueKey].name} leagueLogo={league ? null : LEAGUES[g.leagueKey].logo} onOpenTeam={onOpenTeam} stake={stake} onStake={setStake} />)}</Box>
          {long && <Box sx={{ textAlign: 'center', mt: 2.5 }}><Button onClick={() => setAll(!all)} sx={{ color: C.text, fontWeight: 700, px: 3, py: 1, borderRadius: 2, border: `1px solid ${C.lineStrong}`, '&:hover': { backgroundColor: 'rgba(124,192,242,0.1)' } }}>{all ? 'Show fewer' : `Show all ${list.length} matches`}</Button></Box>}
          <Typography sx={{ color: C.muted, fontSize: '0.78rem', mt: 2 }}>Prices from {[...new Set(list.map((g) => g.odds.provider).filter(Boolean))].join(', ') || 'ESPN'} by way of ESPN. A fair bet averages $0.00, so a minus figure is the bookmaker's cut. Information only, not betting advice.</Typography>
        </>
      )}
    </Box>
  );
}
