import React from 'react';
import { Box, Chip, Paper, Typography } from '@mui/material';
import { getSoccerFixtures, SOCCER_LEAGUES } from '../services/espn';
import { fairProbs, formatPrice } from '../utils/odds';

const EXAMPLE = {
  example: true,
  title: 'Arsenal v Bournemouth',
  rows: [['Arsenal', '-160', 59.1, null], ['Draw', '+310', 23.4, null], ['Bournemouth', '+450', 17.5, null]],
};
const LEAGUES = ['eng.1', 'uefa.champions', 'esp.1'];

// The card in the home page hero. It shows a real upcoming match with its win
// chances when one has prices, and a worked example until then.
export default function HeroMatch({ onOpenLeague }) {
  const [match, setMatch] = React.useState(EXAMPLE);
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      for (const league of LEAGUES) {
        const data = await getSoccerFixtures(league).catch(() => null);
        const game = (data?.games || []).find((g) => g.status.state === 'pre' && g.odds?.moneyline && [g.odds.moneyline.home, g.odds.moneyline.draw, g.odds.moneyline.away].every((v) => v !== null && v !== undefined));
        if (!game) continue;
        const ml = game.odds.moneyline;
        const probs = fairProbs([ml.home, ml.draw, ml.away]);
        if (!cancelled) setMatch({
          league,
          title: `${game.home.shortName || game.home.name} v ${game.away.shortName || game.away.name}`,
          when: new Date(game.date).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }),
          rows: [[game.home.shortName || game.home.name, formatPrice(ml.home), probs[0] * 100, game.home.logo], ['Draw', formatPrice(ml.draw), probs[1] * 100, null], [game.away.shortName || game.away.name, formatPrice(ml.away), probs[2] * 100, game.away.logo]],
        });
        return;
      }
    })();
    return () => { cancelled = true; };
  }, []);
  const best = Math.max(...match.rows.map((r) => r[2]));
  const open = match.league ? () => onOpenLeague(match.league) : undefined;

  return (
    <Paper elevation={0} onClick={open} sx={{ borderRadius: 3, background: '#fff', boxShadow: '0 24px 60px rgba(0,0,0,0.35)', p: { xs: 2.5, md: 3.5 }, cursor: open ? 'pointer' : 'default', transition: 'transform 0.2s ease', '&:hover': open ? { transform: 'translateY(-3px)' } : undefined }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2, mb: 2.5 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#5b6b7f', mb: 0.25 }}>{match.example ? 'How it reads' : `Next up · ${SOCCER_LEAGUES[match.league]}`}</Typography>
          <Typography sx={{ fontWeight: 800, fontSize: '1.2rem', lineHeight: 1.2 }}>{match.title}</Typography>
          {match.when && <Typography sx={{ fontSize: '0.85rem', color: '#5b6b7f' }}>{match.when}</Typography>}
        </Box>
        <Chip label={match.example ? 'Example' : 'Live prices'} size="small" sx={{ fontWeight: 700, color: '#1565c0', backgroundColor: '#e3f0fb', flexShrink: 0 }} />
      </Box>
      {match.rows.map(([name, price, pct, logo]) => (
        <Box key={name} sx={{ mb: 2.25 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.75 }}>
            {logo ? <Box component="img" src={logo} alt="" sx={{ width: 24, height: 24, objectFit: 'contain' }} /> : !match.example && <Box sx={{ width: 24 }} />}
            <Typography sx={{ fontWeight: 700, flex: 1 }}>{name}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>{price}</Typography>
            <Typography sx={{ fontWeight: 800, fontSize: '1.15rem', width: 68, textAlign: 'right', fontVariantNumeric: 'tabular-nums', color: pct === best ? '#1f6fb8' : 'inherit' }}>{pct.toFixed(1)}%</Typography>
          </Box>
          <Box sx={{ height: 8, borderRadius: 4, backgroundColor: '#e6eef7', overflow: 'hidden' }}>
            <Box sx={{ height: '100%', width: `${pct}%`, borderRadius: 4, background: pct === best ? 'linear-gradient(90deg, #4a9bdc 0%, #1f6fb8 100%)' : '#a9cdec' }} />
          </Box>
        </Box>
      ))}
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', pt: 1.5, borderTop: '1px solid #e6eef7' }}>
        {match.example ? 'Bookmaker prices add up to 104.1%. With the margin removed, the win chances add up to 100%.' : 'Win chances from the bookmaker prices, with the margin removed. Select the card for every match this week.'}
      </Typography>
    </Paper>
  );
}
