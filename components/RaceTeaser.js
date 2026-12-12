import React from 'react';
import { Box, Button, Typography } from '@mui/material';
import { getLegends } from '../services/legends';
import { TARGET } from '../utils/legends';

// Where each player stands in the frame, from the middle outwards, and how big.
const SLOTS = [
  { order: 4, size: { xs: 92, md: 148 }, lift: 0 },
  { order: 3, size: { xs: 68, md: 112 }, lift: { xs: 10, md: 18 } },
  { order: 5, size: { xs: 68, md: 112 }, lift: { xs: 10, md: 18 } },
  { order: 2, size: { xs: 0, md: 88 }, lift: { xs: 0, md: 36 } },
  { order: 6, size: { xs: 0, md: 88 }, lift: { xs: 0, md: 36 } },
  { order: 1, size: { xs: 0, md: 68 }, lift: { xs: 0, md: 52 } },
  { order: 7, size: { xs: 0, md: 68 }, lift: { xs: 0, md: 52 } },
];

// Home page invitation to the race pages: the leading players in one frame,
// the closest to 1,000 in the middle and largest.
// history: the frame shows the all-time leaders, retired greats included, instead of today's players only.
export default function RaceTeaser({ history = false }) {
  const [players, setPlayers] = React.useState([]);
  // An artwork file placed at public/hero-players.jpg replaces the row of photos
  // on the home page panel. Nothing changes while the file is absent.
  const [art, setArt] = React.useState(null);
  React.useEffect(() => {
    if (!history) return undefined;
    const url = `${process.env.PUBLIC_URL}/hero-players.jpg`;
    const probe = new Image();
    let cancelled = false;
    probe.onload = () => { if (!cancelled && probe.naturalWidth > 600) setArt(url); };
    probe.src = url;
    return () => { cancelled = true; };
  }, [history]);
  React.useEffect(() => {
    let cancelled = false;
    getLegends().then((d) => {
      if (cancelled) return;
      if (history) { setPlayers((d.players || []).filter((p) => p.photo).slice(0, SLOTS.length)); return; }
      const active = (d.players || []).filter((p) => p.active && p.photo);
      // The three highest totals, the two best aged 27 or under, the youngest, then the next highest.
      const young = active.filter((p) => p.age && p.age <= 27);
      const pick = [...active.slice(0, 3), ...young.slice(0, 2), ...[...young].sort((a, b) => a.age - b.age).slice(0, 1)];
      active.forEach((p) => { if (pick.length < SLOTS.length && !pick.includes(p)) pick.push(p); });
      setPlayers([...new Set(pick)].slice(0, SLOTS.length));
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);
  if (players.length < 3) return null;
  const [first, second] = players.filter((p) => p.active);
  const rate = (p) => (p.matches ? p.goals / p.matches : null);
  const last = (p) => p.name.split(' ').slice(-1)[0];
  // Centre-out order: leader in the middle, then alternating left and right.
  const centred = [players[0], players[1], players[2], ...players.slice(3)];

  return (
    <Box component="section" sx={{ position: 'relative', overflow: 'hidden', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', mb: history ? 0 : 6, borderRadius: 3, border: '1px solid rgba(255,255,255,0.1)', minHeight: art ? { xs: 420, md: 560 } : undefined, background: art ? `linear-gradient(180deg, rgba(8,12,22,0.82) 0%, rgba(8,12,22,0.35) 45%, rgba(8,12,22,0.88) 100%), url(${art}) center / cover no-repeat` : history ? `linear-gradient(180deg, rgba(7,12,24,0.86) 0%, rgba(7,12,24,0.62) 42%, rgba(7,12,24,0.93) 100%), url(${process.env.PUBLIC_URL}/img/stadium-soccer.jpg) center 62% / cover no-repeat` : 'radial-gradient(900px 420px at 50% 0%, rgba(74,155,220,0.32), transparent 70%), linear-gradient(180deg, #101d33 0%, #0b1424 100%)', justifyContent: art ? 'space-between' : 'center' }}>
      <Box sx={{ px: { xs: 2, md: 4 }, pt: { xs: 3.5, md: 5 }, textAlign: 'center' }}>
        <Typography sx={{ color: '#7cc0f2', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', fontSize: '0.75rem', mb: 1 }}>Race to 1,000 goals</Typography>
        <Typography variant="h3" component="h2" sx={{ color: 'white', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, fontSize: { xs: '1.8rem', md: '2.8rem' }, mb: 1.5 }}>Who gets to 1,000 first?</Typography>
        <Typography sx={{ color: 'rgba(255,255,255,0.8)', maxWidth: 640, mx: 'auto', fontSize: { xs: '0.95rem', md: '1.05rem' } }}>
          {last(first)} needs {TARGET - first.goals} more. {last(second)} needs {TARGET - second.goals}{rate(second) > rate(first) ? ' but scores faster' : ''}. {history ? 'Nobody in the history of the game has got there: here are the seven who came closest.' : 'And the next generation is already climbing.'}
        </Typography>
      </Box>

      <Box sx={{ display: art ? 'none' : 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: { xs: 1, md: 2.5 }, px: { xs: 1, md: 3 }, pt: { xs: 3, md: 4 }, pb: { xs: 2.5, md: 3.5 } }}>
        {centred.map((p, i) => {
          const slot = SLOTS[i];
          const main = i === 0;
          return (
            <Box key={p.title} component="a" href="#/race-to-1000" aria-label={`${p.name}, ${p.goals} goals`} sx={{ order: slot.order, display: { xs: slot.size.xs ? 'flex' : 'none', md: 'flex' }, flexDirection: 'column', alignItems: 'center', textDecoration: 'none', mb: slot.lift ? { xs: `${slot.lift.xs}px`, md: `${slot.lift.md}px` } : 0, transition: 'transform 0.2s ease', '&:hover': { transform: 'translateY(-6px)' } }}>
              <Box sx={{ position: 'relative' }}>
                <Box component="img" src={p.photo} alt="" loading="lazy" sx={{ display: 'block', width: slot.size, height: slot.size, borderRadius: '50%', objectFit: 'cover', objectPosition: 'top', backgroundColor: '#1b2a41', border: main ? '4px solid #f3c95b' : '2px solid rgba(255,255,255,0.7)', boxShadow: main ? '0 0 0 6px rgba(243,201,91,0.2), 0 18px 40px rgba(0,0,0,0.6)' : '0 10px 24px rgba(0,0,0,0.5)' }} />
                {main && <Box sx={{ position: 'absolute', left: '50%', bottom: -10, transform: 'translateX(-50%)', px: 1.25, py: 0.25, borderRadius: 5, backgroundColor: '#f3c95b', color: '#1a1300', fontWeight: 800, fontSize: '0.72rem', whiteSpace: 'nowrap' }}>{TARGET - p.goals} to go</Box>}
              </Box>
              <Typography sx={{ color: 'white', fontWeight: 800, mt: main ? 2 : 1, fontSize: main ? { xs: '1.5rem', md: '2.2rem' } : { xs: '1rem', md: '1.3rem' }, lineHeight: 1.05, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>{p.goals}</Typography>
              <Typography sx={{ color: 'rgba(255,255,255,0.75)', fontWeight: 600, fontSize: { xs: '0.7rem', md: '0.82rem' }, whiteSpace: 'nowrap' }}>{last(p)}{p.age ? ` · ${p.age}` : p.from ? ` · ${p.from}–${String(p.to || '').slice(2)}` : ''}</Typography>
            </Box>
          );
        })}
      </Box>

      <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', justifyContent: 'center', pb: { xs: 3.5, md: 5 }, px: 2 }}>
        <Button href="#/race-to-1000" variant="contained" sx={{ backgroundColor: '#4a9bdc', color: '#06101c', fontWeight: 800, px: 3.5, py: 1.2, '&:hover': { backgroundColor: '#6db3ea' } }}>See the race</Button>
        <Button href="#/road-to-500" variant="outlined" sx={{ color: 'white', borderColor: 'rgba(255,255,255,0.4)', fontWeight: 700, px: 3.5, py: 1.2, '&:hover': { borderColor: 'white', backgroundColor: 'rgba(255,255,255,0.08)' } }}>Road to 500 assists</Button>
      </Box>
      <Typography sx={{ position: { xs: 'static', md: 'absolute' }, right: 12, bottom: 8, textAlign: { xs: 'center', md: 'right' }, px: { xs: 2, md: 0 }, pb: { xs: 1.5, md: 0 }, mt: { xs: -1.5, md: 0 }, color: 'rgba(255,255,255,0.5)', fontSize: '0.68rem' }}>{art ? 'Illustration' : history ? 'Photos: Wikimedia Commons. Stadium: Krzysztof Popławski, CC BY 4.0' : 'Photos: Wikimedia Commons'}</Typography>
    </Box>
  );
}
