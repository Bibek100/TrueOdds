import React from 'react';
import { Box, Typography, useMediaQuery } from '@mui/material';
import { C } from '../brand';
import { darkLogo } from '../utils/logos';

const LINE = C.faint;

function Slot({ slot, onPick, top }) {
  const base = { display: 'flex', alignItems: 'center', gap: 0.75, width: '100%', height: 32, px: 1, minWidth: 0, borderTop: top ? 0 : `1px solid ${C.line}` };
  if (!slot?.team) return <Box sx={base}><Typography noWrap sx={{ color: C.muted, fontSize: '0.76rem', fontWeight: 500 }}>{slot?.text || 'Not known yet'}</Typography></Box>;
  return (
    <Box component="button" type="button" title={slot.team.name} aria-label={`${slot.place}, ${slot.team.name}. Open team page`} onClick={() => onPick(slot.team)} sx={{ ...base, borderLeft: 0, borderRight: 0, borderBottom: 0, background: 'none', color: C.text, font: 'inherit', cursor: 'pointer', '&:hover, &:focus-visible': { backgroundColor: 'rgba(74,155,220,0.2)', outline: 'none' } }}>
      <Typography component="span" sx={{ width: 17, flexShrink: 0, textAlign: 'left', color: C.skyLight, fontWeight: 800, fontSize: '0.76rem', fontVariantNumeric: 'tabular-nums' }}>{slot.place}</Typography>
      <Box component="img" {...darkLogo(slot.team.logo)} alt="" loading="lazy" sx={{ width: 22, height: 22, objectFit: 'contain', flexShrink: 0 }} />
      <Typography component="span" noWrap sx={{ minWidth: 0, fontWeight: 700, fontSize: '0.84rem' }}>{slot.label}</Typography>
    </Box>
  );
}

const Tile = ({ match, width, onPick, strong }) => (
  <Box sx={{ width, flexShrink: 0, borderRadius: 2, overflow: 'hidden', backgroundColor: strong ? C.raised : C.surface, border: `1px solid ${strong ? C.sky : C.lineStrong}` }}>
    <Slot slot={match.slots[0]} onPick={onPick} top /><Slot slot={match.slots[1]} onPick={onPick} />
  </Box>
);

// One match with the matches that feed it. The lines are drawn with borders, so
// they always meet the middle of each tile. `flip` mirrors the tree.
function Tree({ match, width, gap, flip, onPick }) {
  const near = flip ? 'left' : 'right';
  const feeds = match.from || [];
  return (
    <Box sx={{ display: 'flex', flexDirection: flip ? 'row-reverse' : 'row', alignItems: 'center' }}>
      {feeds.length > 0 && (
        <Box sx={{ display: 'flex', flexDirection: 'column' }}>
          {feeds.map((f, i) => (
            <Box key={f.key} sx={{ position: 'relative', py: 0.75, [flip ? 'pl' : 'pr']: `${gap / 2}px`,
              '&::after': { content: '""', position: 'absolute', top: '50%', [near]: 0, width: gap / 2, borderTop: `2px solid ${LINE}`, mt: '-1px' },
              ...(feeds.length > 1 && { '&::before': { content: '""', position: 'absolute', [near]: -1, borderLeft: `2px solid ${LINE}`, ...(i === 0 ? { top: '50%', bottom: 0 } : { top: 0, bottom: '50%' }) } }) }}>
              <Tree match={f} width={width} gap={gap} flip={flip} onPick={onPick} />
            </Box>
          ))}
        </Box>
      )}
      {feeds.length > 0 && <Box sx={{ width: gap / 2, flexShrink: 0, borderTop: `2px solid ${LINE}` }} />}
      <Tile match={match} width={width} onPick={onPick} />
    </Box>
  );
}

const Rounds = ({ names, width, gap, flip }) => (
  <Box sx={{ display: 'flex', flexDirection: flip ? 'row-reverse' : 'row', gap: `${gap}px`, mb: 1 }}>
    {names.map((n) => <Typography key={n} sx={{ width, flexShrink: 0, textAlign: 'center', color: C.muted, fontSize: '0.76rem', fontWeight: 700 }}>{n}</Typography>)}
  </Box>
);

// A whole knockout bracket. Wide screens show both halves meeting at the final in
// the middle; narrower ones stack the halves, each read from left to right.
// halves: [{ name, root }], match: { key, slots: [slot, slot], from: [match] }
// slot: { place, team, label } or { text }
export default function Bracket({ halves, rounds, final, width, gap, onPick }) {
  const wide = useMediaQuery('(min-width:1200px)');
  const middle = (
    <Box sx={{ flexShrink: 0, alignSelf: 'center', mx: wide ? 0 : 'auto' }}>
      <Typography sx={{ textAlign: 'center', color: C.gold, fontWeight: 800, fontSize: '0.92rem', mb: 0.75, mt: wide ? '-27px' : 0 }}>{final.name}</Typography>
      <Tile match={final} width={wide ? width : 240} onPick={onPick} strong />
    </Box>
  );
  const half = (h, flip) => (
    <Box sx={{ overflowX: wide ? 'visible' : 'auto', pb: wide ? 0 : 1, scrollbarWidth: 'thin', scrollbarColor: `${C.faint} transparent` }}>
      {h.name && <Typography component="h3" sx={{ color: C.text, fontWeight: 800, mb: 1, textAlign: flip ? 'right' : 'left', position: 'sticky', left: 0 }}>{h.name}</Typography>}
      <Rounds names={rounds} width={width} gap={gap} flip={flip} />
      <Tree match={h.root} width={width} gap={gap} flip={flip} onPick={onPick} />
    </Box>
  );
  // The joining lines sit level with the two semi-final tiles, below the headings.
  const join = <Box sx={{ width: gap, flexShrink: 0, alignSelf: 'center', borderTop: `2px solid ${LINE}` }} />;
  const top = (halves[0].name ? 32 : 0) + 27;
  return (
    <Box sx={{ p: { xs: 1.5, md: 2 }, borderRadius: 3, backgroundColor: C.ink, border: `1px solid ${C.line}` }}>
      {wide ? (
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          {half(halves[0], false)}
          <Box sx={{ display: 'flex', pt: `${top}px` }}>{join}{middle}{join}</Box>
          {half(halves[1], true)}
        </Box>
      ) : (
        <Box sx={{ display: 'grid', gap: 2.5 }}>{halves.map((h, i) => <Box key={h.root.key} sx={{ minWidth: 0 }}>{half({ ...h, name: h.name || `Side ${i + 1}` }, false)}</Box>)}{middle}</Box>
      )}
    </Box>
  );
}
