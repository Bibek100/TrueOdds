import React from 'react';
import { Box, Typography } from '@mui/material';
import { C } from '../brand';
import { darkLogo } from '../utils/logos';
import { compareRows } from '../utils/compare';

const label = (name) => { const t = name.replace('/Game', ' per game'); return t[0] + t.slice(1).toLowerCase(); };
const place = (n) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;

// Two teams' numbers on one line each, the first team on the left. Green is
// always the stronger side, and the longer line always belongs to it.
export default function Comparison({ name, away, home, awayTeam, homeTeam }) {
  const { rows, wins } = compareRows(away, home);
  if (!rows.length) return null;
  const leader = wins.a === wins.h ? null : wins.a > wins.h ? 'a' : 'h';

  const teamHead = (team, key) => (
    <Box sx={{ display: 'flex', flexDirection: key === 'a' ? 'row' : 'row-reverse', alignItems: 'center', gap: 1, minWidth: 0 }}>
      {team.logo && <Box component="img" {...darkLogo(team.logo)} alt="" sx={{ width: 30, height: 30, objectFit: 'contain', flexShrink: 0 }} />}
      <Box sx={{ minWidth: 0, textAlign: key === 'a' ? 'left' : 'right' }}>
        <Typography noWrap sx={{ fontWeight: 700, lineHeight: 1.2 }}>{team.abbreviation}</Typography>
        <Typography sx={{ fontSize: '0.8rem', lineHeight: 1.3, fontWeight: 600, color: leader === key ? C.good : C.muted }}>Better in {wins[key]} of {rows.length}</Typography>
      </Box>
    </Box>
  );
  const number = (stat, key, better) => (
    <Box sx={{ display: 'flex', flexDirection: key === 'a' ? 'row' : 'row-reverse', alignItems: 'baseline', gap: { xs: 0.6, md: 1 }, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
      <Typography component="span" sx={{ fontWeight: better === key ? 800 : 500, fontSize: { xs: '1rem', md: '1.12rem' }, color: better === key ? C.good : C.text }}>{stat.value}</Typography>
      {stat.rank >= 1 && stat.rank <= (stat.of || 32) && <Typography component="span" sx={{ fontSize: { xs: '0.74rem', md: '0.84rem' }, color: C.muted }}>{place(stat.rank)}</Typography>}
    </Box>
  );
  const line = (key, share, better) => <Box sx={{ width: `${share * 100}%`, height: better === key ? 5 : 3, borderRadius: 3, backgroundColor: better === key ? C.good : C.faint }} />;

  return (
    <Box component="section" sx={{ mb: 4, color: C.text }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr) minmax(0, 1fr)', md: 'minmax(0, 1fr) auto minmax(0, 1fr)' }, alignItems: 'center', gap: 1, px: { xs: 1.25, md: 2 }, py: 1.25, mb: 0.5, borderRadius: 2, backgroundColor: C.raised }}>
        {teamHead(awayTeam, 'a')}
        <Typography component="h3" sx={{ gridRow: 1, gridColumn: { xs: '1 / 3', md: 2 }, textAlign: 'center', fontWeight: 800, fontSize: { xs: '1.05rem', md: '1.25rem' }, letterSpacing: '-0.01em' }}>{name}</Typography>
        {teamHead(homeTeam, 'h')}
      </Box>
      {rows.map(({ a, h, better, share }) => (
        <Box key={a.name} sx={{ px: { xs: 1.25, md: 2 }, pt: 1.4 }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'baseline', gap: 1, mb: 0.75 }}>
            {number(a, 'a', better)}
            <Typography sx={{ textAlign: 'center', fontWeight: 600, fontSize: { xs: '0.82rem', md: '0.95rem' }, lineHeight: 1.25 }}>
              {label(a.name)}
              {a.lowerIsBetter && <Box component="span" sx={{ display: { xs: 'block', md: 'inline' }, ml: { md: 0.75 }, color: C.muted, fontWeight: 500, fontSize: '0.76rem' }}>fewer is better</Box>}
            </Typography>
            {number(h, 'h', better)}
          </Box>
          <Box aria-hidden sx={{ display: 'flex', alignItems: 'center', gap: '8px', height: 5 }}>{line('a', share, better)}{line('h', 1 - share, better)}</Box>
        </Box>
      ))}
    </Box>
  );
}
