import React from 'react';
import { Alert, Box, Container, Skeleton, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { getSoccerLeaders, SOCCER_LEAGUES } from '../services/espn';
import RaceTabs from './RaceTabs';

const BLUE = '#4a9bdc';
const UCL = 'uefa.champions';
const DOMESTIC = Object.keys(SOCCER_LEAGUES).filter((slug) => slug !== UCL);
const eyebrow = { color: '#7cc0f2', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', fontSize: '0.75rem', mb: 1 };
const muted = { color: 'rgba(255,255,255,0.7)' };
const panel = { borderRadius: 3, border: '1px solid rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.04)' };
const perMatch = (p) => (p.matches ? (p.value / p.matches).toFixed(2) : '–');

function Crest({ player, size }) {
  return player.teamLogo
    ? <Box component="img" src={player.teamLogo} alt="" loading="lazy" sx={{ width: size, height: size, objectFit: 'contain', flexShrink: 0 }} />
    : <Box sx={{ width: size, height: size, borderRadius: '50%', backgroundColor: '#1b2a41', flexShrink: 0 }} />;
}

function Leader({ player, place }) {
  return (
    <Box sx={{ ...panel, p: { xs: 2.5, md: 3 } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2.5 }}>
        <Crest player={player} size={56} />
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ color: 'white', fontWeight: 800, fontSize: '1.25rem', lineHeight: 1.2 }}>{player.name}</Typography>
          <Typography sx={{ ...muted, fontSize: '0.88rem' }}>{player.teamName} · {player.leagueName}</Typography>
        </Box>
        <Typography sx={{ ml: 'auto', color: 'rgba(255,255,255,0.4)', fontWeight: 800, fontSize: '1.1rem' }}>#{place}</Typography>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 2 }}>
        <Typography sx={{ color: 'white', fontWeight: 800, fontSize: { xs: '2.6rem', md: '3.2rem' }, lineHeight: 1, letterSpacing: '-0.03em' }}>{player.value}</Typography>
        <Typography sx={{ ...muted, fontWeight: 600 }}>assists</Typography>
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1.5 }}>
        {[['Matches', player.matches ?? '–'], ['Goals', player.goals ?? '–'], ['Per match', perMatch(player)]].map(([label, value]) => (
          <Box key={label}>
            <Typography sx={{ fontWeight: 800, fontSize: '1.2rem', color: 'white', lineHeight: 1.2 }}>{value}</Typography>
            <Typography sx={{ ...muted, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>{label}</Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

// This season's assist providers. Europe's five big leagues are ranked together;
// the Champions League is a separate competition, so it is never added to them.
export default function AssistRacePage() {
  const [state, setState] = React.useState({ loading: true, lists: {}, error: false });
  const [show, setShow] = React.useState('top5');
  React.useEffect(() => {
    let cancelled = false;
    Promise.all(Object.keys(SOCCER_LEAGUES).map((slug) => getSoccerLeaders(slug, 50).then((l) => [slug, l.assists.map((p) => ({ ...p, league: slug, leagueName: SOCCER_LEAGUES[slug] }))]).catch(() => [slug, []])))
      .then((pairs) => { if (!cancelled) { const lists = Object.fromEntries(pairs); setState({ loading: false, lists, error: Object.values(lists).every((l) => l.length === 0) }); } });
    return () => { cancelled = true; };
  }, []);
  const rank = (list) => [...list].sort((a, b) => b.value - a.value || (a.matches ?? 99) - (b.matches ?? 99));
  const players = rank(show === 'top5' ? DOMESTIC.flatMap((slug) => state.lists[slug] || []) : state.lists[show] || []).slice(0, 30);
  const most = players[0]?.value || 1;

  return (
    <Container maxWidth="lg" sx={{ pb: 6 }}>
      <RaceTabs current="assist-race" />
      <Box sx={{ pt: { xs: 3, md: 4 }, pb: { xs: 3, md: 5 }, maxWidth: 760 }}>
        <Typography sx={eyebrow}>This season</Typography>
        <Typography variant="h3" component="h1" sx={{ color: 'white', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, fontSize: { xs: '2rem', md: '3rem' }, mb: 2 }}>The assist race.</Typography>
        <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: { xs: '1rem', md: '1.1rem' }, lineHeight: 1.6 }}>
          Who is setting up the most goals this season, across Europe's five big leagues and in the Champions League.
        </Typography>
      </Box>

      <ToggleButtonGroup size="small" exclusive value={show} onChange={(_, v) => v && setShow(v)} aria-label="Competition" sx={{ flexWrap: 'wrap', mb: 3, '& .MuiToggleButton-root': { color: 'rgba(255,255,255,0.75)', borderColor: 'rgba(255,255,255,0.2)', fontWeight: 700, px: 2, textTransform: 'none', '&.Mui-selected, &.Mui-selected:hover': { color: '#06101c', backgroundColor: BLUE } } }}>
        <ToggleButton value="top5">Top five leagues</ToggleButton>
        {DOMESTIC.map((slug) => <ToggleButton key={slug} value={slug}>{SOCCER_LEAGUES[slug]}</ToggleButton>)}
        <ToggleButton value={UCL}>{SOCCER_LEAGUES[UCL]}</ToggleButton>
      </ToggleButtonGroup>

      {state.loading && (
        <Box role="progressbar" aria-label="Loading assists" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 2 }}>
          {[0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={230} sx={{ bgcolor: 'rgba(255,255,255,0.08)', borderRadius: 3 }} />)}
        </Box>
      )}
      {state.error && <Alert severity="warning" sx={{ borderRadius: 3 }}>The assist numbers could not be loaded just now. Please try again in a few minutes.</Alert>}
      {!state.loading && !state.error && players.length === 0 && <Alert severity="info" sx={{ borderRadius: 3 }}>No assists recorded in this competition yet.</Alert>}

      {players.length > 0 && (
        <>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 2, mb: 6 }}>
            {players.slice(0, 3).map((p, i) => <Leader key={`${p.league}:${p.id}`} player={p} place={i + 1} />)}
          </Box>
          <Typography component="h2" sx={{ fontWeight: 800, color: 'white', letterSpacing: '-0.02em', fontSize: { xs: '1.4rem', md: '1.75rem' } }}>Top {players.length}</Typography>
          <Typography sx={{ ...muted, fontSize: '0.9rem', mb: 2 }}>Bars are measured against the leader. Level on assists, the player with fewer matches is placed higher.</Typography>
          <Box sx={{ ...panel, px: { xs: 1, md: 1.5 }, py: 0.5, mb: 3 }}>
            {players.map((p, i) => (
              <Box key={`${p.league}:${p.id}`} sx={{ display: 'grid', gridTemplateColumns: { xs: '28px 32px 1fr 40px', md: '36px 36px minmax(200px, 300px) 1fr 90px 50px' }, alignItems: 'center', columnGap: { xs: 1.25, md: 2 }, py: 1.25, px: { xs: 0.5, md: 1.5 }, borderBottom: i < players.length - 1 ? '1px solid rgba(255,255,255,0.08)' : 0 }}>
                <Typography sx={{ color: 'rgba(255,255,255,0.5)', fontWeight: 700 }}>{i + 1}</Typography>
                <Crest player={p} size={30} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography noWrap sx={{ color: 'white', fontWeight: 700 }}>{p.name}</Typography>
                  <Typography noWrap sx={{ ...muted, fontSize: '0.8rem' }}>{p.teamName}{show === 'top5' ? ` · ${p.leagueName}` : ''}</Typography>
                </Box>
                <Box role="img" aria-label={`${p.name}: ${p.value} assists`} sx={{ display: { xs: 'none', md: 'block' }, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.08)' }}>
                  <Box sx={{ width: `${(p.value / most) * 100}%`, height: '100%', borderRadius: 5, backgroundColor: BLUE }} />
                </Box>
                <Typography sx={{ display: { xs: 'none', md: 'block' }, ...muted, fontSize: '0.8rem', textAlign: 'right', whiteSpace: 'nowrap' }}>{p.matches ?? '–'} matches</Typography>
                <Typography sx={{ color: 'white', fontWeight: 800, fontSize: '1.1rem', textAlign: 'right' }}>{p.value}</Typography>
              </Box>
            ))}
          </Box>
          <Typography sx={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.8rem', lineHeight: 1.6, maxWidth: 820 }}>
            Assists in the current season of each competition, from ESPN. The five leagues are ranked together because a player is in only one of them. Champions League assists are listed on their own and are not added to league totals. Career assist totals are not shown: there is no reliable record of them.
          </Typography>
        </>
      )}
    </Container>
  );
}
