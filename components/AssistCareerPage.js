import React from 'react';
import { Alert, Box, Container, Skeleton, Typography } from '@mui/material';
import { getLegends } from '../services/legends';
import { ASSIST_TARGET } from '../utils/legends';
import { CareerChart, Photo } from './LegendsPage';
import RaceTabs from './RaceTabs';

const BLUE = '#4a9bdc';
const eyebrow = { color: '#7cc0f2', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', fontSize: '0.75rem', mb: 1 };
const muted = { color: 'rgba(255,255,255,0.7)' };
const panel = { borderRadius: 3, border: '1px solid rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.04)' };
const h2 = { fontWeight: 800, color: 'white', letterSpacing: '-0.02em', fontSize: { xs: '1.4rem', md: '1.75rem' } };
const rate = (p) => (p.career.matches ? p.career.assists / p.career.matches : null);
// A total is a minimum when ESPN did not record assists for a real share of the player's matches.
const partial = (p) => (p.career.untracked || 0) >= 20;
export const assistsLabel = (p) => `${p.career.assists}${partial(p) ? '+' : ''}`;
const gap = (p) => {
  const y = p.career.untrackedYears || [];
  const span = y.length > 1 ? `${y[0]}–${String(y[y.length - 1] + 1).slice(2)}` : y.length ? `${y[0]}–${String(y[0] + 1).slice(2)}` : '';
  return `No assists on record for ${p.career.untracked} league matches${span ? ` (seasons ${span})` : ''}, so the real total is higher.`;
};

function Track({ player, height = 10 }) {
  return (
    <Box role="img" aria-label={`${player.name}: ${player.career.assists} of ${ASSIST_TARGET} assists`} sx={{ height, borderRadius: height, backgroundColor: 'rgba(255,255,255,0.08)' }}>
      <Box sx={{ width: `${Math.min(player.career.assists / ASSIST_TARGET, 1) * 100}%`, height: '100%', borderRadius: height, backgroundColor: BLUE }} />
    </Box>
  );
}

function Contender({ player, place }) {
  const left = ASSIST_TARGET - player.career.assists;
  const need = rate(player) && left > 0 ? Math.ceil(left / rate(player)) : null;
  return (
    <Box sx={{ ...panel, p: { xs: 2.5, md: 3 }, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Photo player={player} size={72} />
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ color: 'white', fontWeight: 800, fontSize: '1.3rem', lineHeight: 1.2 }}>{player.name}</Typography>
          <Typography sx={{ ...muted, fontSize: '0.88rem' }}>{[player.country, player.age && `age ${player.age}`, player.team].filter(Boolean).join(' · ')}</Typography>
        </Box>
        <Typography sx={{ ml: 'auto', color: 'rgba(255,255,255,0.4)', fontWeight: 800, fontSize: '1.1rem' }}>#{place}</Typography>
      </Box>
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 1 }}>
          <Typography sx={{ color: 'white', fontWeight: 800, fontSize: { xs: '2.6rem', md: '3.2rem' }, lineHeight: 1, letterSpacing: '-0.03em' }}>{assistsLabel(player)}</Typography>
          <Typography sx={{ ...muted, fontWeight: 600 }}>of {ASSIST_TARGET} assists</Typography>
          <Typography sx={{ ml: 'auto', color: '#7cc0f2', fontWeight: 700 }}>{left > 0 ? `${left} to go` : 'Reached'}</Typography>
        </Box>
        <Track player={player} height={12} />
        {partial(player) && <Typography sx={{ color: '#f3d58a', fontSize: '0.82rem', mt: 1 }}>{gap(player)}</Typography>}
        {need && <Typography sx={{ ...muted, fontSize: '0.85rem', mt: 1 }}>About {need.toLocaleString('en-US')} more matches at his career rate of {rate(player).toFixed(2)} assists a match.</Typography>}
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1.5 }}>
        {[['Matches', player.career.matches.toLocaleString('en-US')], ['Goals', player.career.goals], ['Goals + assists', player.career.goals + player.career.assists]].map(([label, value]) => (
          <Box key={label}>
            <Typography sx={{ fontWeight: 800, fontSize: '1.2rem', color: 'white', lineHeight: 1.2 }}>{value}</Typography>
            <Typography sx={{ ...muted, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>{label}</Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

// Career assists for the active players on the goals list, as ESPN recorded them season by season.
export default function AssistCareerPage() {
  const [state, setState] = React.useState({ loading: true, players: [], error: false });
  React.useEffect(() => {
    let cancelled = false;
    getLegends().then((d) => !cancelled && setState({ loading: false, error: false, players: (d.players || []).filter((p) => p.career?.assists > 0).sort((a, b) => b.career.assists - a.career.assists) }))
      .catch(() => !cancelled && setState({ loading: false, players: [], error: true }));
    return () => { cancelled = true; };
  }, []);
  const { players } = state;

  return (
    <Container maxWidth="lg" sx={{ pb: 6 }}>
      <RaceTabs current="road-to-500" />
      <Box sx={{ pt: { xs: 3, md: 4 }, pb: { xs: 3, md: 5 }, maxWidth: 760 }}>
        <Typography sx={eyebrow}>Career assists</Typography>
        <Typography variant="h3" component="h1" sx={{ color: 'white', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, fontSize: { xs: '2rem', md: '3rem' }, mb: 2 }}>The road to 500 assists.</Typography>
        <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: { xs: '1rem', md: '1.1rem' }, lineHeight: 1.6 }}>
          Career assists for today's biggest names, added up season by season from one source, and how far each is from 500.
        </Typography>
      </Box>

      {state.loading && (
        <Box role="progressbar" aria-label="Loading career assists" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 2 }}>
          {[0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={330} sx={{ bgcolor: 'rgba(255,255,255,0.08)', borderRadius: 3 }} />)}
        </Box>
      )}
      {state.error && <Alert severity="warning" sx={{ borderRadius: 3 }}>Career assists could not be loaded just now. Please try again in a few minutes.</Alert>}
      {!state.loading && !state.error && players.length === 0 && <Alert severity="info" sx={{ borderRadius: 3 }}>Career assists are being prepared. Please check back soon.</Alert>}

      {players.length > 0 && (
        <>
          <Typography component="h2" sx={{ ...h2, mb: 2.5 }}>Closest to 500</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 2, mb: 7 }}>
            {players.slice(0, 3).map((p, i) => <Contender key={p.title} player={p} place={i + 1} />)}
          </Box>

          <Typography component="h2" sx={h2}>Assists at every age</Typography>
          <Typography sx={{ ...muted, fontSize: '0.9rem', mb: 2.5, maxWidth: 820 }}>How each total was built, year by year. Point at a line to pick out one player. The dashed line is 500.</Typography>
          <CareerChart players={players} target={ASSIST_TARGET} yearly={(p) => p.career?.byYear} label="Career assists at each age" />

          <Typography component="h2" sx={h2}>The ladder</Typography>
          <Typography sx={{ ...muted, fontSize: '0.9rem', mb: 2 }}>Each bar runs from 0 to 500 assists.</Typography>
          <Box sx={{ ...panel, px: { xs: 1, md: 1.5 }, py: 0.5, mb: 3 }}>
            {players.map((p, i) => (
              <Box key={p.title} sx={{ display: 'grid', gridTemplateColumns: { xs: '28px 40px 1fr 48px', md: '36px 44px minmax(180px, 280px) 1fr 120px 56px' }, alignItems: 'center', columnGap: { xs: 1.25, md: 2 }, py: 1.25, px: { xs: 0.5, md: 1.5 }, borderBottom: i < players.length - 1 ? '1px solid rgba(255,255,255,0.08)' : 0 }}>
                <Typography sx={{ color: 'rgba(255,255,255,0.5)', fontWeight: 700 }}>{i + 1}</Typography>
                <Photo player={p} size={40} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography noWrap sx={{ color: 'white', fontWeight: 700 }}>{p.name}</Typography>
                  <Typography noWrap sx={{ ...muted, fontSize: '0.8rem' }}>{[p.country, p.age && `age ${p.age}`].filter(Boolean).join(' · ')}</Typography>
                  {partial(p) && <Typography sx={{ color: '#f3d58a', fontSize: '0.74rem', lineHeight: 1.3 }}>{gap(p)}</Typography>}
                  <Box sx={{ display: { xs: 'block', md: 'none' }, mt: 0.75 }}><Track player={p} height={6} /></Box>
                </Box>
                <Box sx={{ display: { xs: 'none', md: 'block' } }}><Track player={p} /></Box>
                <Typography sx={{ display: { xs: 'none', md: 'block' }, ...muted, fontSize: '0.8rem', textAlign: 'right', whiteSpace: 'nowrap' }}>{p.career.matches.toLocaleString('en-US')} matches</Typography>
                <Typography sx={{ color: 'white', fontWeight: 800, fontSize: '1.1rem', textAlign: 'right' }}>{assistsLabel(p)}</Typography>
              </Box>
            ))}
          </Box>
          <Typography sx={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.8rem', lineHeight: 1.6, maxWidth: 820 }}>
            Assists in competitive club and international matches as recorded by ESPN, added up across every season and competition it holds for each player. Pre-season and exhibition club matches are left out. There is no official record of career assists, so other sources give different totals. ESPN did not record assists in every league and season, mostly before 2010: a total marked with a plus sign is a minimum, and the note beside it says how many matches have no assists on record. Matches ESPN did not cover at all are also missing. Only players on the goals list are included, and retired players are not shown.
          </Typography>
        </>
      )}
    </Container>
  );
}
