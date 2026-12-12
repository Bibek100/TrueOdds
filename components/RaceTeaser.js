import React from 'react';
import { Box, Button, Typography } from '@mui/material';
import { getLegends } from '../services/legends';
import { TARGET } from '../utils/legends';

// Home page invitation to the Race to 1,000 page: the two closest active players side by side.
export default function RaceTeaser() {
  const [players, setPlayers] = React.useState([]);
  React.useEffect(() => {
    let cancelled = false;
    getLegends().then((d) => !cancelled && setPlayers((d.players || []).filter((p) => p.active).slice(0, 2))).catch(() => {});
    return () => { cancelled = true; };
  }, []);
  if (players.length < 2) return null;
  const rate = (p) => (p.matches ? p.goals / p.matches : null);
  const faster = rate(players[0]) && rate(players[1]) ? (rate(players[0]) >= rate(players[1]) ? players[0] : players[1]) : null;

  return (
    <Box component="section" sx={{ mb: 6, p: { xs: 2.5, md: 4 }, borderRadius: 3, border: '1px solid rgba(255,255,255,0.1)', background: 'linear-gradient(135deg, rgba(74,155,220,0.18), rgba(255,255,255,0.03))' }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '5fr 7fr' }, gap: { xs: 3, md: 6 }, alignItems: 'center' }}>
        <Box>
          <Typography sx={{ color: '#7cc0f2', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', fontSize: '0.75rem', mb: 1 }}>Race to 1,000 goals</Typography>
          <Typography variant="h4" component="h2" sx={{ color: 'white', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.15, fontSize: { xs: '1.6rem', md: '2.1rem' }, mb: 1.5 }}>Who gets to 1,000 first?</Typography>
          <Typography sx={{ color: 'rgba(255,255,255,0.8)', mb: 2.5 }}>
            {players[0].name.split(' ').slice(-1)[0]} needs {TARGET - players[0].goals} more. {players[1].name.split(' ').slice(-1)[0]} needs {TARGET - players[1].goals}{faster && faster.title === players[1].title ? ' but scores faster' : ''}. See who is on pace, and where Mbappé, Haaland and Yamal stand for their age.
          </Typography>
          <Button href="#/race-to-1000" variant="contained" sx={{ backgroundColor: '#4a9bdc', color: '#06101c', fontWeight: 800, px: 3, py: 1.1, '&:hover': { backgroundColor: '#6db3ea' } }}>See the race</Button>
        </Box>
        <Box sx={{ display: 'grid', gap: 2.5 }}>
          {players.map((p) => (
            <Box key={p.title} sx={{ display: 'grid', gridTemplateColumns: '56px 1fr', columnGap: 2, alignItems: 'center' }}>
              {p.photo
                ? <Box component="img" src={p.photo} alt="" sx={{ width: 56, height: 56, borderRadius: '50%', objectFit: 'cover', objectPosition: 'top', backgroundColor: '#1b2a41' }} />
                : <Box sx={{ width: 56, height: 56, borderRadius: '50%', backgroundColor: '#1b2a41' }} />}
              <Box sx={{ minWidth: 0 }}>
                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 0.75 }}>
                  <Typography noWrap sx={{ color: 'white', fontWeight: 700 }}>{p.name}</Typography>
                  <Typography sx={{ color: 'rgba(255,255,255,0.65)', fontSize: '0.82rem', whiteSpace: 'nowrap' }}>{rate(p) ? `${rate(p).toFixed(2)} a match` : ''}</Typography>
                  <Typography sx={{ ml: 'auto', color: 'white', fontWeight: 800, fontSize: '1.25rem', fontVariantNumeric: 'tabular-nums' }}>{p.goals}</Typography>
                </Box>
                <Box role="img" aria-label={`${p.name}: ${p.goals} of ${TARGET} goals`} sx={{ height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.1)' }}>
                  <Box sx={{ width: `${Math.min(p.goals / TARGET, 1) * 100}%`, height: '100%', borderRadius: 5, backgroundColor: '#4a9bdc' }} />
                </Box>
              </Box>
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
