import React, { useEffect, useRef } from 'react';
import { Box, Typography } from '@mui/material';
import { C } from '../brand';

const TONE = { W: C.good, L: C.bad, D: C.muted, T: C.muted };
const WORD = { W: 'won', L: 'lost', D: 'drew', T: 'tied' };

// The whole season as one row of small tiles. Picking a finished game shows it
// below. On phones the row scrolls sideways and starts at the picked game.
// items: { key, label, opponent, result?, score?, note? }
export default function ResultStrip({ items, selected, onSelect, label }) {
  const box = useRef(null);
  useEffect(() => {
    const el = box.current;
    const on = el?.querySelector('[aria-pressed="true"]');
    if (on) el.scrollLeft = on.offsetLeft - el.clientWidth / 2 + on.clientWidth / 2;
  }, [items.length]);

  return (
    <Box ref={box} role="group" aria-label={label} sx={{ position: 'relative', display: 'grid', gap: 1, pb: { xs: 1, md: 0 }, mb: 2, gridAutoFlow: { xs: 'column', md: 'row' }, gridAutoColumns: { xs: 84 }, gridTemplateColumns: { md: 'repeat(auto-fill, minmax(76px, 1fr))' }, overflowX: { xs: 'auto', md: 'visible' }, scrollbarWidth: 'thin', scrollbarColor: `${C.faint} transparent` }}>
      {items.map((g) => {
        const on = g.key === selected;
        const played = Boolean(g.result);
        return (
          <Box key={g.key} component="button" type="button" disabled={!played} aria-pressed={on} onClick={() => onSelect(g.key)} aria-label={played ? `${g.label}, ${WORD[g.result]} ${g.score} against ${g.opponent}` : `${g.label}, ${g.opponent || g.note}`} sx={{ p: 0.9, pt: 0.8, minWidth: 0, borderRadius: 2, border: `1px solid ${on ? C.skyLight : C.line}`, borderTop: `3px solid ${played ? TONE[g.result] : C.line}`, backgroundColor: on ? C.raised : C.surface, color: C.text, font: 'inherit', textAlign: 'center', cursor: played ? 'pointer' : 'default', opacity: played ? 1 : 0.6, '&:hover:not(:disabled)': { backgroundColor: C.raised }, '&:focus-visible': { outline: `2px solid ${C.skyLight}`, outlineOffset: 1 } }}>
            <Typography component="span" noWrap sx={{ display: 'block', color: C.muted, fontSize: '0.72rem', fontWeight: 600 }}>{g.label}</Typography>
            <Typography component="span" noWrap sx={{ display: 'block', fontWeight: 800, fontSize: '0.9rem', lineHeight: 1.45 }}>{g.opponent || '–'}</Typography>
            <Typography component="span" noWrap sx={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: played ? TONE[g.result] : C.muted, fontVariantNumeric: 'tabular-nums' }}>{played ? `${g.result} ${g.score}` : g.note}</Typography>
          </Box>
        );
      })}
    </Box>
  );
}

// The heading of the picked game: opponent, date and the result in words.
export function ResultHeading({ title, logo, opponent, date, result, score }) {
  const text = { W: 'Won', L: 'Lost', D: 'Drew', T: 'Tied' }[result];
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: { xs: 2, md: 3 }, py: 2, borderBottom: `1px solid ${C.line}`, backgroundColor: C.raised }}>
      {logo}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography component="h3" sx={{ fontWeight: 800, fontSize: { xs: '1rem', md: '1.15rem' }, lineHeight: 1.25 }}>{opponent}</Typography>
        <Typography sx={{ color: C.muted, fontSize: '0.84rem' }}>{[title, date].filter(Boolean).join(' · ')}</Typography>
      </Box>
      <Box sx={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
        <Typography sx={{ fontWeight: 800, fontSize: { xs: '1.3rem', md: '1.6rem' }, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>{score}</Typography>
        <Typography sx={{ color: TONE[result], fontWeight: 700, fontSize: '0.84rem' }}>{text}</Typography>
      </Box>
    </Box>
  );
}
