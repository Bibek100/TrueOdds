import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Box, IconButton, Typography } from '@mui/material';
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import Ico from './Ico';
import { C } from '../brand';
import { PlayerName } from './PlayerProfile';

const TONE = { W: C.good, L: C.bad, T: C.muted, D: C.muted };
const WORD = { W: 'Won', L: 'Lost', T: 'Tied', D: 'Drew' };
const GAP = 16;

// One stat group inside a card: name, yards and touchdowns, one player a row.
function Group({ name, icon, rows }) {
  return (
    <Box component="section" aria-label={name} sx={{ '& + &': { mt: 1.5 } }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 44px 30px', alignItems: 'baseline', pb: 0.5, borderBottom: `1px solid ${C.line}` }}>
        <Typography component="h4" sx={{ fontWeight: 700, color: C.skyLight, fontSize: '0.86rem' }}><Ico e={icon} size={15} />{name}</Typography>
        <Typography component="span" sx={{ color: C.muted, fontSize: '0.7rem', fontWeight: 600, textAlign: 'right' }}>Yds</Typography>
        <Typography component="span" sx={{ color: C.muted, fontSize: '0.7rem', fontWeight: 600, textAlign: 'right' }}>TD</Typography>
      </Box>
      {rows.length === 0 && <Typography sx={{ color: C.muted, fontSize: '0.84rem', py: 0.5 }}>–</Typography>}
      {rows.map((p, i) => {
        const td = Number(p.td) > 0;
        return (
          <Box key={`${p.name}-${i}`} sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 44px 30px', alignItems: 'center', py: 0.45, mx: -0.75, px: 0.75, borderTop: i ? `1px solid ${C.line}` : 0, fontVariantNumeric: 'tabular-nums', ...(td && { backgroundColor: 'rgba(61,220,145,0.11)', boxShadow: `inset 3px 0 0 ${C.good}`, borderRadius: 1, borderTopColor: 'transparent', '& + *': { borderTopColor: 'transparent' } }) }}>
            <Typography noWrap title={p.name} sx={{ fontSize: '0.86rem', fontWeight: td ? 700 : 400, pl: td ? 0.5 : 0 }}><PlayerName id={p.id} name={p.name} sport="nfl" /></Typography>
            <Typography sx={{ fontSize: '0.86rem', textAlign: 'right', fontWeight: td ? 700 : 400 }}>{p.yards}</Typography>
            <Box sx={{ textAlign: 'right' }}>
              {td
                ? <Box component="span" aria-label={`${p.td} touchdown${Number(p.td) > 1 ? 's' : ''}`} sx={{ display: 'inline-block', minWidth: 20, px: 0.5, borderRadius: 1, backgroundColor: C.good, color: C.ink, fontSize: '0.78rem', fontWeight: 800, lineHeight: '18px', textAlign: 'center' }}>{p.td}</Box>
                : <Typography component="span" sx={{ fontSize: '0.86rem', color: C.faint }}>{p.td}</Typography>}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

// Every game played as a card in a sideways carousel, several on screen at once
// so weeks can be compared side by side. Inside a card the passing, rushing and
// receiving numbers are stacked. The picked game (from the strip above, or a
// click on a card) is outlined and scrolled into view.
export default function GameCarousel({ games, selected, onSelect, logo, formatDate }) {
  const box = useRef(null);
  const [ends, setEnds] = useState({ start: true, end: true });
  const first = useRef(true);

  const measure = useCallback(() => {
    const el = box.current;
    if (!el) return;
    setEnds({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  }, []);

  // Bring the picked card into view; the first time without animation.
  useLayoutEffect(() => {
    const el = box.current;
    const card = el?.querySelector(`[data-key="${selected}"]`);
    if (!card) return;
    const left = card.offsetLeft;
    const right = left + card.clientWidth;
    let target = null;
    if (first.current || right > el.scrollLeft + el.clientWidth) target = right - el.clientWidth;
    else if (left < el.scrollLeft) target = left;
    if (target !== null) el.scrollTo({ left: Math.max(0, target), behavior: first.current ? 'auto' : 'smooth' });
    first.current = false;
    measure();
  }, [selected, measure]);

  useEffect(() => {
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  const page = (d) => {
    const el = box.current;
    el.scrollBy({ left: d * (el.clientWidth + GAP), behavior: 'smooth' });
  };

  if (!games.length) return null;

  return (
    <Box sx={{ mb: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, mb: 1.25 }}>
        <Typography sx={{ color: C.muted, fontSize: '0.84rem' }}>{games.length} games played, oldest on the left. Green rows scored a touchdown.</Typography>
        <Box sx={{ display: 'flex', gap: 0.75, flexShrink: 0 }}>
          {[[-1, 'Earlier games', ChevronLeftRounded, ends.start], [1, 'Later games', ChevronRightRounded, ends.end]].map(([d, name, Icon, off]) => (
            <IconButton key={d} size="small" aria-label={name} disabled={off} onClick={() => page(d)} sx={{ width: 34, height: 34, borderRadius: 2, border: `1px solid ${C.line}`, backgroundColor: C.surface, color: C.text, '&:hover': { backgroundColor: C.raised, borderColor: C.lineStrong }, '&.Mui-disabled': { color: C.faint, backgroundColor: 'transparent' } }}>
              <Icon fontSize="small" />
            </IconButton>
          ))}
        </Box>
      </Box>

      <Box
        ref={box}
        role="region"
        aria-label="Games played"
        tabIndex={0}
        onScroll={measure}
        sx={{
          position: 'relative', display: 'grid', gridAutoFlow: 'column', gap: `${GAP}px`, alignItems: 'stretch',
          gridAutoColumns: { xs: '86%', sm: `calc((100% - ${GAP}px) / 2)`, md: `calc((100% - ${2 * GAP}px) / 3)`, lg: `calc((100% - ${3 * GAP}px) / 4)` },
          overflowX: 'auto', scrollSnapType: 'x mandatory', overscrollBehaviorX: 'contain', pb: 1,
          scrollbarWidth: 'thin', scrollbarColor: `${C.faint} transparent`,
          '&:focus-visible': { outline: `2px solid ${C.skyLight}`, outlineOffset: 2, borderRadius: 2 },
        }}
      >
        {games.map((g) => {
          const on = g.week === selected;
          return (
            <Box
              key={g.week}
              data-key={g.week}
              component="article"
              aria-label={`Week ${g.week}, ${WORD[g.result]} ${g.teamScore}–${g.opponentScore} against ${g.opponentName || g.opponent}`}
              onClick={() => onSelect(g.week)}
              sx={{ scrollSnapAlign: 'start', minWidth: 0, display: 'flex', flexDirection: 'column', borderRadius: 3, overflow: 'hidden', cursor: on ? 'default' : 'pointer', color: C.text, backgroundColor: C.surface, border: `1px solid ${on ? C.skyLight : C.line}`, borderTop: `3px solid ${TONE[g.result] || C.line}`, transition: 'border-color .15s', '&:hover': { borderColor: on ? C.skyLight : C.lineStrong, borderTopColor: TONE[g.result] || C.line } }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, px: 1.75, py: 1.25, backgroundColor: C.raised, borderBottom: `1px solid ${C.line}` }}>
                {logo(g)}
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography noWrap sx={{ fontWeight: 800, fontSize: '0.95rem', lineHeight: 1.25 }}>{g.opponentName || g.opponent}</Typography>
                  <Typography noWrap sx={{ color: C.muted, fontSize: '0.76rem' }}>Week {g.week} · {formatDate(g.date)}</Typography>
                </Box>
                <Box sx={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <Typography sx={{ fontWeight: 800, fontSize: '1.1rem', lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' }}>{g.teamScore}–{g.opponentScore}</Typography>
                  <Typography sx={{ color: TONE[g.result], fontWeight: 700, fontSize: '0.74rem' }}>{WORD[g.result]}</Typography>
                </Box>
              </Box>
              <Box sx={{ px: 1.75, pt: 1.25, pb: 1.5, flex: 1 }}>
                <Group name="Passing" icon="🎯" rows={g.passing} />
                <Group name="Rushing" icon="🏃" rows={g.rushing} />
                <Group name="Receiving" icon="🙌" rows={g.receiving} />
              </Box>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
