import React from 'react';
import { Box, Typography } from '@mui/material';
import { C } from '../brand';
import { getUpcoming, LEAGUES } from '../services/espn';
import { darkLogo } from '../utils/logos';
import { fairProbs, formatPrice } from '../utils/odds';
import { kickoff, outcomesOf } from './MatchCard';

const example = () => {
  const prices = [-160, 310, 450];
  const p = fairProbs(prices);
  return ['Arsenal', 'Draw', 'Bournemouth'].map((name, i) => ({ name, label: name, price: prices[i], p: p[i], best: i === 0, team: i === 1 ? null : { shortName: name } }));
};

// The closest NFL or Premier League match coming up, large, for the home page panel.
// A worked example stands in until real prices have loaded.
export default function HeroMatch({ onOpenTeam }) {
  const [game, setGame] = React.useState(null);
  React.useEffect(() => {
    let cancelled = false;
    Promise.all(['nfl', 'eng.1'].map((k) => getUpcoming(k).catch(() => []))).then((lists) => {
      const gap = (g) => { const p = outcomesOf(g).map((o) => o.p).sort((a, b) => b - a); return p[0] - p[1]; };
      const closest = lists.flat().filter(outcomesOf).sort((a, b) => gap(a) - gap(b))[0];
      if (!cancelled && closest) setGame(closest);
    });
    return () => { cancelled = true; };
  }, []);
  const outcomes = game ? outcomesOf(game) : example();
  const sides = outcomes.filter((o) => o.team);

  return (
    <Box sx={{ p: { xs: 2.25, md: 3.5 }, borderRadius: 3, color: C.text, backgroundColor: 'rgba(9,16,30,0.8)', backdropFilter: 'blur(14px)', border: `1px solid ${C.lineStrong}`, boxShadow: '0 24px 60px rgba(0,0,0,0.5)' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, mb: 2.5 }}>
        <Typography sx={{ fontSize: '0.86rem', fontWeight: 700, color: C.skyLight }}>{game ? `Closest call · ${LEAGUES[game.leagueKey].name}` : 'Worked example'}</Typography>
        {game && <Typography sx={{ fontSize: '0.86rem', fontWeight: 600, whiteSpace: 'nowrap' }}>{kickoff(game.date)}</Typography>}
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: 1.5, mb: 2.5 }}>
        {sides.map((o, i) => (
          <Box key={o.name} component={game ? 'button' : 'div'} type={game ? 'button' : undefined} onClick={game ? () => onOpenTeam(game.leagueKey, o.team.id) : undefined} sx={{ gridColumn: i === 0 ? 1 : 3, gridRow: 1, minWidth: 0, p: 0, border: 0, background: 'none', color: 'inherit', font: 'inherit', textAlign: 'center', cursor: game ? 'pointer' : 'default' }}>
            {o.team.logo && <Box component="img" {...darkLogo(o.team.logo)} alt="" sx={{ width: { xs: 56, md: 84 }, height: { xs: 56, md: 84 }, objectFit: 'contain' }} />}
            <Typography noWrap sx={{ fontWeight: 800, fontSize: { xs: '1rem', md: '1.15rem' }, mt: 0.75 }}>{o.name}</Typography>
            {o.team.record && <Typography sx={{ color: C.muted, fontSize: '0.82rem' }}>{o.team.record}</Typography>}
          </Box>
        ))}
        <Typography sx={{ gridColumn: 2, gridRow: 1, color: C.muted, fontWeight: 700 }}>{game && game.sport !== 'soccer' ? 'at' : 'v'}</Typography>
      </Box>
      <Box sx={{ display: 'flex', gap: '2px', height: 10, mb: 1.5 }} aria-hidden="true">
        {outcomes.map((o, i) => <Box key={o.label} sx={{ width: `${o.p * 100}%`, backgroundColor: o.best ? C.sky : o.team ? '#4a6a94' : '#33455f', borderRadius: i === 0 ? '5px 0 0 5px' : i === outcomes.length - 1 ? '0 5px 5px 0' : 0 }} />)}
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
        {outcomes.map((o, i) => (
          <Box key={o.label} sx={{ textAlign: i === 0 ? 'left' : i === outcomes.length - 1 ? 'right' : 'center' }}>
            <Typography sx={{ fontWeight: 800, fontSize: { xs: '1.5rem', md: '2rem' }, lineHeight: 1.05, letterSpacing: '-0.02em', color: o.best ? C.skyLight : C.text, fontVariantNumeric: 'tabular-nums' }}>{(o.p * 100).toFixed(1)}%</Typography>
            <Typography sx={{ color: C.muted, fontSize: '0.84rem', fontVariantNumeric: 'tabular-nums' }}>{o.team ? 'Price' : 'Draw'} {formatPrice(o.price)}</Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
