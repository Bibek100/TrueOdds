import React from 'react';
import { Box, Typography } from '@mui/material';

const GROUPS = [
  ['Soccer', [
    ['race-to-1000', 'Goals: race to 1,000'],
    ['road-to-500', 'Assists: road to 500'],
    ['season-leaders', 'Season leaders by year'],
  ]],
  ['NFL', [
    ['nfl-records', 'Career records'],
    ['nfl-season-leaders', 'Season leaders by year'],
  ]],
];
export const RACE_PAGES = GROUPS.flatMap(([, tabs]) => tabs.map(([page]) => page));

// Switch between the race and record pages, grouped by sport.
export default function RaceTabs({ current }) {
  return (
    <Box component="nav" aria-label="Races and records" sx={{ display: 'flex', columnGap: 4, rowGap: 1.5, flexWrap: 'wrap', pt: { xs: 3, md: 5 } }}>
      {GROUPS.map(([sport, tabs]) => (
        <Box key={sport} sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Typography sx={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', mr: 0.5 }}>{sport}</Typography>
          {tabs.map(([page, label]) => (
            <Box key={page} component="a" href={`#/${page}`} aria-current={page === current ? 'page' : undefined} sx={{ px: 2, py: 0.9, borderRadius: 5, fontSize: '0.88rem', fontWeight: 700, textDecoration: 'none', border: '1px solid', borderColor: page === current ? '#4a9bdc' : 'rgba(255,255,255,0.2)', color: page === current ? '#06101c' : 'rgba(255,255,255,0.85)', backgroundColor: page === current ? '#4a9bdc' : 'transparent', '&:hover': { borderColor: '#4a9bdc' } }}>
              {label}
            </Box>
          ))}
        </Box>
      ))}
    </Box>
  );
}
