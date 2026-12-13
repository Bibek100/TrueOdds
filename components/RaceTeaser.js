import React from 'react';
import { Box, Button, Typography } from '@mui/material';
import { C } from '../brand';
import { getLegends } from '../services/legends';
import { TARGET } from '../utils/legends';
import { lead, primary, secondary, title } from './heroStyles';
import PhotoPanel from './PhotoPanel';

// Where each player stands in the line-up, from the middle outwards: order, width on a computer, width on a phone.
const SLOTS = [[4, 208, '38%'], [3, 172, '32%'], [5, 172, '32%'], [2, 146, 0], [6, 146, 0], [1, 138, 0], [7, 138, 0]];
const last = (p) => p.name.split(' ').slice(-1)[0];
// Wikipedia serves the same photo at 500 pixels; small originals have no larger version, so those fall back.
const large = (url) => url.replace('/250px-', '/500px-');

// The all-time leading scorers as one overlapping team photo, the closest to 1,000 in the middle.
export default function RaceTeaser() {
  const [players, setPlayers] = React.useState([]);
  // An artwork file placed at public/hero-players.jpg takes the place of the line-up.
  const [art, setArt] = React.useState(null);
  React.useEffect(() => {
    const url = `${process.env.PUBLIC_URL}/hero-players.jpg`;
    const probe = new Image();
    let cancelled = false;
    probe.onload = () => { if (!cancelled && probe.naturalWidth > 600) setArt('../hero-players.jpg'); };
    probe.src = url;
    getLegends().then((d) => { if (!cancelled) setPlayers((d.players || []).filter((p) => p.photo)); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);
  const [first, second] = players.filter((p) => p.active);
  const rate = (p) => (p.matches ? p.goals / p.matches : 0);

  return (
    <PhotoPanel photo={art || 'wembley-final.jpg'} focus="center 30%" shade="centre" glow="rgba(243,201,91,0.22)" credit={art ? 'Illustration' : 'Players: Wikimedia Commons. Stadium: Börkur Sigurbjörnsson, CC BY 2.0, colours adjusted'}>
      <Box sx={{ height: '100%', minHeight: { xs: 500, md: 600 }, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', textAlign: 'center', px: { xs: 2, md: 4 }, pt: { xs: 3.5, md: 5 }, pb: { xs: 5, md: 5 } }}>
        <Box>
          <Typography variant="h3" component="h2" sx={{ ...title, mb: 1 }}>Who gets to 1,000 goals first?</Typography>
          {second && <Typography sx={{ ...lead, mx: 'auto', mb: 0, maxWidth: 680 }}>{last(first)} needs {TARGET - first.goals} more. {last(second)} needs {TARGET - second.goals}{rate(second) > rate(first) ? ' but scores faster' : ''}. Nobody in the history of the game has got there.</Typography>}
        </Box>
        {!art && (
          <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', width: '100%', my: { xs: 2.5, md: 3 } }}>
            {players.slice(0, SLOTS.length).map((p, i) => {
              const [order, width, phone] = SLOTS[i];
              const main = i === 0;
              return (
                <Box key={p.title} component="a" href="#/race-to-1000" aria-label={`${p.name}, ${p.goals} goals`} sx={{ order, position: 'relative', zIndex: 10 - Math.ceil(i / 2), flexShrink: 0, display: { xs: phone ? 'block' : 'none', md: 'block' }, width: { xs: phone || 0, md: width }, aspectRatio: '3 / 4', mx: { xs: '-1.5%', md: '-9px' }, borderRadius: 3, overflow: 'hidden', color: 'white', textDecoration: 'none', backgroundColor: C.raised, border: main ? `2px solid ${C.gold}` : '1px solid rgba(190,215,245,0.4)', boxShadow: main ? '0 0 44px rgba(243,201,91,0.3), 0 24px 50px rgba(0,0,0,0.6)' : '0 16px 36px rgba(0,0,0,0.55)', transition: 'transform 0.2s ease', '&:hover, &:focus-visible': { transform: 'translateY(-8px)', outline: 'none' } }}>
                  <Box component="img" src={large(p.photo)} onError={(e) => { if (e.currentTarget.src !== p.photo) e.currentTarget.src = p.photo; }} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 15%', filter: main ? 'contrast(1.08)' : 'saturate(0.72) contrast(1.1) brightness(0.92)' }} />
                  <Box sx={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, transparent 42%, rgba(7,13,26,0.94) 92%)${main ? '' : ', linear-gradient(0deg, rgba(20,66,120,0.2), rgba(20,66,120,0.2))'}` }} />
                  <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: { xs: 8, md: 12 }, pl: order > 4 ? { xs: 1, md: 2.5 } : 0.5, pr: order < 4 ? { xs: 1, md: 2.5 } : 0.5 }}>
                    <Typography sx={{ fontWeight: 800, fontSize: main ? { xs: '1.9rem', md: '2.9rem' } : { xs: '1.4rem', md: '1.75rem' }, lineHeight: 1, letterSpacing: '-0.03em', color: main ? C.gold : 'white', fontVariantNumeric: 'tabular-nums' }}>{p.goals}</Typography>
                    <Typography noWrap sx={{ fontWeight: 700, fontSize: main ? { xs: '0.88rem', md: '1.05rem' } : { xs: '0.78rem', md: '0.88rem' } }}>{last(p)}</Typography>
                  </Box>
                </Box>
              );
            })}
          </Box>
        )}
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Button href="#/race-to-1000" variant="contained" sx={primary}>See the race</Button>
          <Button href="#/road-to-500" variant="outlined" sx={secondary}>Road to 500 assists</Button>
        </Box>
      </Box>
    </PhotoPanel>
  );
}
