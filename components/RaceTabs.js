import React from 'react';
import { Box } from '@mui/material';

const TABS = [
  ['race-to-1000', 'Career goals: race to 1,000'],
  ['assist-race', 'Assists: this season'],
];

// Switch between the two race pages.
export default function RaceTabs({ current }) {
  return (
    <Box component="nav" aria-label="Races" sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', pt: { xs: 3, md: 5 } }}>
      {TABS.map(([page, label]) => (
        <Box key={page} component="a" href={`#/${page}`} aria-current={page === current ? 'page' : undefined} sx={{ px: 2, py: 0.9, borderRadius: 5, fontSize: '0.88rem', fontWeight: 700, textDecoration: 'none', border: '1px solid', borderColor: page === current ? '#4a9bdc' : 'rgba(255,255,255,0.2)', color: page === current ? '#06101c' : 'rgba(255,255,255,0.85)', backgroundColor: page === current ? '#4a9bdc' : 'transparent', '&:hover': { borderColor: '#4a9bdc' } }}>
          {label}
        </Box>
      ))}
    </Box>
  );
}
