import React from 'react';
import { Box, Typography } from '@mui/material';
import { C } from '../brand';

// Carousel panels that have not been shown yet hold their photo back until they are next in line.
export const ShowPhoto = React.createContext(true);

// A photo with the site's colour grade: colours pulled back, contrast up, a navy
// and sky tint over the top, then a shade where the words go. Every photo on the
// home page goes through this, so pictures from different cameras look related.
// shade: 'left' keeps the right side of the photo open, 'centre' darkens the top and bottom
// around the middle, 'base' leaves the top open and darkens the lower part.
export default function PhotoPanel({ photo, focus = 'center', shade = 'left', glow = 'rgba(74,155,220,0.35)', credit, photoSx, children, sx }) {
  const show = React.useContext(ShowPhoto);
  const scrim = shade === 'left'
    ? { xs: 'linear-gradient(180deg, rgba(7,11,20,0.72) 0%, rgba(7,11,20,0.9) 100%)', md: 'linear-gradient(90deg, rgba(7,11,20,0.94) 0%, rgba(7,11,20,0.78) 38%, rgba(7,11,20,0.3) 72%, rgba(7,11,20,0.45) 100%), linear-gradient(0deg, rgba(7,11,20,0.7) 0%, transparent 35%)' }
    : shade === 'centre' ? 'linear-gradient(180deg, rgba(7,11,20,0.88) 0%, rgba(7,11,20,0.74) 26%, rgba(7,11,20,0.3) 52%, rgba(7,11,20,0.95) 100%)'
    : 'linear-gradient(180deg, rgba(7,11,20,0.25) 0%, rgba(7,11,20,0.2) 38%, rgba(7,11,20,0.92) 68%, rgba(7,11,20,0.97) 100%)';
  const layer = { position: 'absolute', inset: 0 };
  return (
    <Box sx={{ position: 'relative', isolation: 'isolate', overflow: 'hidden', height: '100%', borderRadius: 3, border: `1px solid ${C.line}`, backgroundColor: C.surface, ...sx }}>
      {photo && show && <Box component="img" src={`${process.env.PUBLIC_URL}/img/${photo}`} alt="" sx={{ ...layer, zIndex: -4, width: '100%', height: '100%', objectFit: 'cover', objectPosition: focus, filter: 'saturate(0.75) contrast(1.16) brightness(1.05)', ...photoSx }} />}
      <Box sx={{ ...layer, zIndex: -3, background: 'linear-gradient(120deg, #0a2348 0%, #12508a 55%, #0b2d57 100%)', mixBlendMode: 'color', opacity: 0.72 }} />
      <Box sx={{ ...layer, zIndex: -2, background: `radial-gradient(760px 420px at 82% 0%, ${glow}, transparent 70%)`, mixBlendMode: 'screen' }} />
      <Box sx={{ ...layer, zIndex: -1, background: scrim }} />
      {children}
      {credit && <Typography sx={{ position: 'absolute', right: 12, bottom: 6, left: 12, textAlign: 'right', color: 'rgba(255,255,255,0.55)', fontSize: '0.66rem', lineHeight: 1.3 }}>{credit}</Typography>}
    </Box>
  );
}
