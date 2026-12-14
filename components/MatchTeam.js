import React from 'react';
import { Box, Typography } from '@mui/material';
import { C } from '../brand';
import { darkLogo } from '../utils/logos';

// One side of the "next match" heading. The opponent opens its own page; the
// team whose page this is jumps down to its season below.
export default function MatchTeam({ name, logo, detail, side, href }) {
  const left = side === 'left';
  const jump = () => document.getElementById('season')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const go = href ? { component: 'a', href, onClick: () => window.scrollTo({ top: 0 }) } : { component: 'button', type: 'button', onClick: jump };
  return (
    <Box {...go} aria-label={href ? `${name}: open team page` : `${name}: see the season so far`} sx={{ gridColumn: left ? 1 : 3, gridRow: 1, justifySelf: { xs: 'center', md: left ? 'end' : 'start' }, display: 'flex', flexDirection: { xs: 'column', md: left ? 'row-reverse' : 'row' }, alignItems: 'center', gap: { xs: 1, md: 2.5 }, minWidth: 0, maxWidth: '100%', p: { xs: 0.75, md: 1.25 }, border: 0, borderRadius: 2, background: 'none', color: 'inherit', font: 'inherit', textDecoration: 'none', cursor: 'pointer', textAlign: { xs: 'center', md: left ? 'right' : 'left' }, '&:hover': { backgroundColor: 'rgba(124,192,242,0.1)' }, '&:focus-visible': { outline: `2px solid ${C.skyLight}` } }}>
      {logo && <Box component="img" key={logo} {...darkLogo(logo)} alt="" sx={{ width: { xs: 56, md: 76 }, height: { xs: 56, md: 76 }, objectFit: 'contain', flexShrink: 0 }} />}
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontWeight: 800, fontSize: { xs: '1.05rem', md: '1.6rem' }, lineHeight: 1.15, letterSpacing: '-0.01em' }}>{name}</Typography>
        <Typography sx={{ color: 'rgba(255,255,255,0.7)', fontSize: { xs: '0.78rem', md: '0.9rem' }, mt: 0.25 }}>{detail}</Typography>
        <Typography sx={{ color: C.skyLight, fontSize: { xs: '0.78rem', md: '0.84rem' }, fontWeight: 600, mt: 0.5 }}>{href ? 'Team page ›' : 'Season ↓'}</Typography>
      </Box>
    </Box>
  );
}
