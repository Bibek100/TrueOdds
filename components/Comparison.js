import React from 'react';
import { Box, Typography } from '@mui/material';

const label = (name) => { const t = name.replace('/Game', ' per game'); return t[0] + t.slice(1).toLowerCase(); };

// Two teams' numbers on one line each, the first team on the left,
// bars growing out from the middle, the better side dark.
export default function Comparison({ name, away, home, awayTeam, homeTeam }) {
  const rows = away.map((a) => ({ a, h: home.find((x) => x.name === a.name) })).filter((r) => r.h);
  if (!rows.length) return null;
  const num = (v) => parseFloat(String(v).replace(/,/g, ''));
  const grid = { display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: '1fr 240px 1fr' }, columnGap: { xs: '3px', md: 2 }, alignItems: 'center' };
  return (
    <Box component="section" sx={{ mb: 4 }}>
      <Box sx={{ ...grid, pb: 1.25, borderBottom: '2px solid #0f1c30' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><Box component="img" src={awayTeam.logo} alt="" sx={{ width: 26, height: 26, objectFit: 'contain' }} /><Typography sx={{ fontWeight: 700 }}>{awayTeam.abbreviation}</Typography></Box>
        <Typography component="h3" sx={{ gridRow: { xs: 1, md: 'auto' }, gridColumn: { xs: '1 / 3', md: 'auto' }, textAlign: 'center', fontWeight: 800, fontSize: '1.15rem', letterSpacing: '-0.01em' }}>{name}</Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 1 }}><Typography sx={{ fontWeight: 700 }}>{homeTeam.abbreviation}</Typography><Box component="img" src={homeTeam.logo} alt="" sx={{ width: 26, height: 26, objectFit: 'contain' }} /></Box>
      </Box>
      {rows.map(({ a, h }) => {
        const [av, hv] = [num(a.value) || 0, num(h.value) || 0];
        const max = Math.max(av, hv) || 1;
        const better = av === hv ? null : (av > hv) !== Boolean(a.lowerIsBetter) ? 'a' : 'h';
        const side = (stat, v, key) => {
          const left = key === 'a';
          const wins = better === key;
          return (
            <Box sx={{ display: 'flex', flexDirection: left ? 'row' : 'row-reverse', alignItems: 'center', gap: { xs: 0.75, md: 1.5 }, minWidth: 0, gridRow: { xs: 2, md: 'auto' } }}>
              <Typography sx={{ width: { xs: 48, md: 62 }, flexShrink: 0, textAlign: left ? 'left' : 'right', fontWeight: wins ? 800 : 500, fontSize: { xs: '0.95rem', md: '1.1rem' }, color: wins ? '#0d1626' : '#5b6b7f', fontVariantNumeric: 'tabular-nums' }}>{stat.value}</Typography>
              <Typography sx={{ width: 30, flexShrink: 0, textAlign: left ? 'left' : 'right', fontSize: '0.78rem', fontWeight: 600, color: '#5b6b7f', fontVariantNumeric: 'tabular-nums' }}>{stat.rank && stat.rank <= 32 ? `#${stat.rank}` : ''}</Typography>
              <Box sx={{ flex: 1, display: 'flex', justifyContent: left ? 'flex-end' : 'flex-start', height: 14, backgroundColor: '#eef3f9', borderRadius: left ? '4px 0 0 4px' : '0 4px 4px 0' }}>
                <Box sx={{ width: `${(Math.max(v, 0) / max) * 100}%`, backgroundColor: wins ? '#1f6fb8' : '#b4cbe3', borderRadius: left ? '4px 0 0 4px' : '0 4px 4px 0' }} />
              </Box>
            </Box>
          );
        };
        return (
          <Box key={a.name} sx={{ ...grid, py: 1.25, borderBottom: '1px solid #e6eef7' }}>
            {side(a, av, 'a')}
            <Box sx={{ textAlign: 'center', gridRow: { xs: 1, md: 'auto' }, gridColumn: { xs: '1 / 3', md: 'auto' }, mb: { xs: 0.5, md: 0 } }}>
              <Typography sx={{ fontWeight: 600, fontSize: '0.92rem', lineHeight: 1.3 }}>{label(a.name)}</Typography>
              {a.lowerIsBetter && <Typography sx={{ fontSize: '0.74rem', color: '#5b6b7f', lineHeight: 1.2 }}>fewer is better</Typography>}
            </Box>
            {side(h, hv, 'h')}
          </Box>
        );
      })}
    </Box>
  );
}
