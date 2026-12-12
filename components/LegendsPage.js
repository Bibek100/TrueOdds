import React from 'react';
import { Alert, Box, Chip, Container, Skeleton, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { getLegends } from '../services/legends';
import { TARGET } from '../utils/legends';
import RaceTabs from './RaceTabs';

const BLUE = '#4a9bdc';
const eyebrow = { color: '#7cc0f2', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', fontSize: '0.75rem', mb: 1 };
const muted = { color: 'rgba(255,255,255,0.7)' };
const panel = { borderRadius: 3, border: '1px solid rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.04)' };
const fmt = (n) => (n === null || n === undefined ? '–' : n.toLocaleString('en-US'));
const perMatch = (p) => (p.matches ? p.goals / p.matches : null);
const matchesLeft = (p) => (perMatch(p) && p.goals < TARGET ? Math.ceil((TARGET - p.goals) / perMatch(p)) : null);

export function Photo({ player, size }) {
  const [failed, setFailed] = React.useState(false);
  const initials = player.name.split(' ').map((w) => w[0]).slice(0, 2).join('');
  return player.photo && !failed
    ? <Box component="img" src={player.photo} alt="" loading="lazy" onError={() => setFailed(true)} sx={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', objectPosition: 'top', flexShrink: 0, backgroundColor: '#1b2a41' }} />
    : <Box sx={{ width: size, height: size, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: size * 0.34, color: '#a9cdec', backgroundColor: '#1b2a41' }}>{initials}</Box>;
}

// A track from 0 to 1,000 with the player's total filled in.
function Track({ player, height = 10 }) {
  const share = Math.min(player.goals / TARGET, 1) * 100;
  return (
    <Box role="img" aria-label={`${player.name}: ${player.goals} of ${TARGET} goals`} sx={{ position: 'relative', height, borderRadius: height, backgroundColor: 'rgba(255,255,255,0.08)' }}>
      <Box sx={{ width: `${share}%`, height: '100%', borderRadius: height, backgroundColor: player.active ? BLUE : 'rgba(255,255,255,0.34)' }} />
    </Box>
  );
}

function Stat({ label, value }) {
  return (
    <Box>
      <Typography sx={{ fontWeight: 800, fontSize: '1.25rem', color: 'white', lineHeight: 1.2, fontVariantNumeric: 'tabular-nums' }}>{value}</Typography>
      <Typography sx={{ ...muted, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>{label}</Typography>
    </Box>
  );
}

function Awards({ awards }) {
  if (!awards?.length) return null;
  return (
    <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
      {awards.map((a) => <Chip key={a.label} size="small" label={`${a.label}${a.count > 1 ? ` ×${a.count}` : ''}`} sx={{ fontWeight: 600, color: '#f3d58a', backgroundColor: 'rgba(243,213,138,0.1)', border: '1px solid rgba(243,213,138,0.28)' }} />)}
    </Box>
  );
}

const SURFACE = '#0d1626';

// Every active player as a dot: how old they are against how many they have scored.
// Names are shown for the players nobody their age or younger has outscored.
// A round player photo for use inside a chart.
function Face({ player, cx, cy, r, ring = BLUE }) {
  const id = `face-${player.title.replace(/[^a-z0-9]/gi, '')}-${Math.round(cx)}-${Math.round(cy)}`;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r + 2} fill={SURFACE} />
      {player.photo ? (
        <>
          <clipPath id={id}><circle cx={cx} cy={cy} r={r} /></clipPath>
          <image href={player.photo} x={cx - r} y={cy - r} width={r * 2} height={r * 2} preserveAspectRatio="xMidYMin slice" clipPath={`url(#${id})`} />
        </>
      ) : <circle cx={cx} cy={cy} r={r} fill="#1b2a41" />}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={ring} strokeWidth="2" />
    </g>
  );
}

function ChartTip({ left, top, flip, title, text }) {
  return (
    <Box sx={{ position: 'absolute', left, top, transform: `translate(${flip ? 'calc(-100% - 20px)' : '20px'}, -50%)`, pointerEvents: 'none', px: 1.5, py: 1, borderRadius: 2, backgroundColor: '#fff', color: '#0d1626', boxShadow: '0 8px 24px rgba(0,0,0,0.4)', whiteSpace: 'nowrap', zIndex: 1 }}>
      <Typography sx={{ fontWeight: 800, fontSize: '0.9rem' }}>{title}</Typography>
      <Typography sx={{ fontSize: '0.8rem', color: '#44546a' }}>{text}</Typography>
    </Box>
  );
}

const W = 920, H = 460, L = 56, R = 36, T = 30, B = 46;
const yAt = (value, target) => T + (1 - value / target) * (H - T - B);
const yOf = (goals) => yAt(goals, TARGET);

function Axes({ x, minAge, maxAge, target = TARGET }) {
  const yOf = (v) => yAt(v, target);
  const ticks = [];
  for (let a = Math.ceil(minAge / 4) * 4; a <= maxAge; a += 4) ticks.push(a);
  return (
    <>
      {[0, 0.25, 0.5, 0.75, 1].map((f) => f * target).map((g) => (
        <g key={g}>
          <line x1={L} x2={W - R} y1={yOf(g)} y2={yOf(g)} stroke={g === target ? '#7cc0f2' : 'rgba(255,255,255,0.1)'} strokeWidth={g === target ? 1.5 : 1} strokeDasharray={g === target ? '6 5' : undefined} />
          <text x={L - 10} y={yOf(g) + 4} textAnchor="end" fontSize="12" fill="rgba(255,255,255,0.6)">{Math.round(g).toLocaleString('en-US')}</text>
        </g>
      ))}
      {ticks.map((a) => <text key={a} x={x(a)} y={H - B + 22} textAnchor="middle" fontSize="12" fill="rgba(255,255,255,0.6)">{a}</text>)}
      <text x={(L + W - R) / 2} y={H - 6} textAnchor="middle" fontSize="12" fill="rgba(255,255,255,0.6)">Age</text>
    </>
  );
}

// Every active player as a face: how old they are against how many they have scored.
// Names are shown for the players nobody their age or younger has outscored.
function AgeChart({ players }) {
  const [hover, setHover] = React.useState(null);
  const dots = players.filter((p) => p.active && p.age).sort((a, b) => a.age - b.age || a.goals - b.goals);
  if (dots.length < 3) return null;
  const minAge = Math.min(...dots.map((p) => p.age)) - 1;
  const maxAge = Math.max(...dots.map((p) => p.age)) + 1;
  const x = (age) => L + ((age - minAge) / (maxAge - minAge)) * (W - L - R);
  const RAD = 13;
  let best = -1;
  const leaders = dots.filter((p) => { const lead = p.goals > best; best = Math.max(best, p.goals); return lead; });
  // The youngest is named first, then the rest from the highest total down.
  leaders.sort((a, b) => (b === leaders[0]) - (a === leaders[0]) || b.goals - a.goals);
  const labels = new Map();
  const boxes = [];
  const hits = (box, self) => boxes.some((o) => box.x < o.x + o.w && o.x < box.x + box.w && box.y < o.y + o.h && o.y < box.y + box.h)
    || dots.some((d) => d !== self && x(d.age) > box.x - RAD && x(d.age) < box.x + box.w + RAD && yOf(d.goals) > box.y - RAD && yOf(d.goals) < box.y + box.h + RAD);
  leaders.forEach((p) => {
    const text = `${p.name.split(' ').slice(-1)[0]} ${p.goals}`;
    const w = text.length * 7.6;
    // Beside the face if there is room, otherwise just above or below it.
    const spots = [
      ['start', x(p.age) + RAD + 6, yOf(p.goals) - 9],
      ['end', x(p.age) - RAD - 6 - w, yOf(p.goals) - 9],
      ['end', x(p.age) - w + RAD, yOf(p.goals) - RAD - 22],
      ['end', x(p.age) - w + RAD, yOf(p.goals) + RAD + 6],
    ];
    for (const [side, bx, by] of spots) {
      const box = { x: bx, y: by, w, h: 17 };
      if (box.x < L || box.x + w > W - 2 || box.y < 2 || hits(box, p)) continue;
      boxes.push(box);
      labels.set(p.title, { text, side, tx: side === 'start' ? box.x : box.x + w, ty: box.y + 13 });
      break;
    }
  });
  const order = hover === null ? dots : [...dots.filter((_, i) => i !== hover), dots[hover]];
  const shown = hover !== null ? dots[hover] : null;
  return (
    <Box sx={{ ...panel, p: { xs: 1.5, md: 3 }, mb: 7 }}>
      <Box sx={{ position: 'relative' }} onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Career goals by age for active players" style={{ display: 'block', width: '100%', height: 'auto' }}>
          <Axes x={x} minAge={minAge} maxAge={maxAge} />
          {order.map((p) => <Face key={p.title} player={p} cx={x(p.age)} cy={yOf(p.goals)} r={shown === p ? RAD + 4 : RAD} ring={shown === p ? '#fff' : BLUE} />)}
          {dots.map((p) => labels.has(p.title) && <text key={p.title} x={labels.get(p.title).tx} y={labels.get(p.title).ty} textAnchor={labels.get(p.title).side} fontSize="13" fontWeight="700" fill="#fff">{labels.get(p.title).text}</text>)}
          {dots.map((p, i) => <circle key={p.title} cx={x(p.age)} cy={yOf(p.goals)} r="16" fill="transparent" tabIndex={0} aria-label={`${p.name}, age ${p.age}, ${p.goals} goals`} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} onClick={() => setHover(i)} style={{ cursor: 'pointer', outline: 'none' }} />)}
        </svg>
        {shown && <ChartTip left={`${(x(shown.age) / W) * 100}%`} top={`${(yOf(shown.goals) / H) * 100}%`} flip={shown.age > (minAge + maxAge) / 2} title={shown.name} text={`Age ${shown.age} · ${fmt(shown.goals)} goals${perMatch(shown) ? ` · ${perMatch(shown).toFixed(2)} a match` : ''}`} />}
      </Box>
    </Box>
  );
}

// How each player's total grew: goals scored by the end of the year they turned each age.
export function CareerChart({ players, target = TARGET, yearly = (p) => p.byYear, label = 'Career goals at each age', include = (p) => p.active, feature = null }) {
  const yOf = (v) => yAt(v, target);
  const [hover, setHover] = React.useState(null);
  const thisYear = new Date().getFullYear();
  const lines = players.filter((p) => include(p) && yearly(p) && p.born).map((p) => {
    const birth = Number(p.born.slice(0, 4));
    const years = {};
    Object.entries(yearly(p)).forEach(([y, g]) => { const year = Math.min(Number(y), thisYear); years[year] = (years[year] || 0) + g; });
    let total = 0;
    const points = Object.keys(years).map(Number).sort((a, b) => a - b).map((year) => { total += years[year]; return { age: year - birth, goals: total }; });
    return { player: p, points, last: points[points.length - 1] };
  }).filter((l) => l.points.length > 1);
  if (lines.length < 2) return null;
  const minAge = Math.min(...lines.map((l) => l.points[0].age));
  const maxAge = Math.max(...lines.map((l) => l.last.age)) + 1;
  const x = (age) => L + ((age - minAge) / (maxAge - minAge)) * (W - L - R);
  // Featured from the start: the two highest totals and the three best of the players aged 27 or under.
  const byGoals = [...lines].sort((a, b) => b.last.goals - a.last.goals);
  const featured = feature ? new Set(lines.filter((l) => feature(l.player)).map((l) => l.player.title)) : new Set([...byGoals.slice(0, 2), ...byGoals.filter((l) => l.player.age <= 27).slice(0, 2), ...[...lines].sort((a, b) => a.player.age - b.player.age).slice(0, 1)].map((l) => l.player.title));
  const path = (l) => l.points.map((pt, i) => `${i ? 'L' : 'M'}${x(pt.age).toFixed(1)} ${yOf(pt.goals).toFixed(1)}`).join(' ');
  const strong = (l) => featured.has(l.player.title) || hover === l.player.title;
  const shown = lines.find((l) => l.player.title === hover);
  const ordered = [...lines].sort((a, b) => strong(a) - strong(b) || (a.player.title === hover) - (b.player.title === hover));
  return (
    <Box sx={{ ...panel, p: { xs: 1.5, md: 3 }, mb: 7 }}>
      <Box sx={{ position: 'relative' }} onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} style={{ display: 'block', width: '100%', height: 'auto' }}>
          <Axes x={x} minAge={minAge} maxAge={maxAge} target={target} />
          {ordered.map((l) => <path key={l.player.title} d={path(l)} fill="none" stroke={l.player.title === hover ? '#fff' : strong(l) ? BLUE : 'rgba(255,255,255,0.16)'} strokeWidth={strong(l) ? 2.5 : 1.5} strokeLinejoin="round" strokeLinecap="round" />)}
          {/* Every line ends in the player's face; the featured ones are larger and named. */}
          {ordered.map((l) => (
            <g key={l.player.title}>
              <Face player={l.player} cx={x(l.last.age)} cy={yOf(l.last.goals)} r={l.player.title === hover ? 16 : strong(l) ? 13 : 9} ring={l.player.title === hover ? '#fff' : strong(l) ? BLUE : 'rgba(255,255,255,0.4)'} />
              {strong(l) && <text x={x(l.last.age) - 19} y={yOf(l.last.goals) - 12} textAnchor="end" fontSize="13" fontWeight="700" fill="#fff">{l.player.name.split(' ').slice(-1)[0]}</text>}
            </g>
          ))}
          {lines.map((l) => <path key={l.player.title} d={path(l)} fill="none" stroke="transparent" strokeWidth="16" tabIndex={0} aria-label={`${l.player.name}: ${l.last.goals} by age ${l.last.age}`} onMouseEnter={() => setHover(l.player.title)} onFocus={() => setHover(l.player.title)} onBlur={() => setHover(null)} onClick={() => setHover(l.player.title)} style={{ cursor: 'pointer', outline: 'none' }} />)}
        </svg>
        {shown && <ChartTip left={`${(x(shown.last.age) / W) * 100}%`} top={`${(yOf(shown.last.goals) / H) * 100}%`} flip title={shown.player.name} text={[25, 30, 35].map((age) => { const pt = [...shown.points].reverse().find((q) => q.age <= age); return pt && shown.last.age >= age ? `${pt.goals} by ${age}` : null; }).filter(Boolean).concat(`${shown.last.goals} now`).join(' · ')} />}
      </Box>
    </Box>
  );
}

// The two or three players closest to 1,000 who are still playing.
function Contender({ player }) {
  const left = TARGET - player.goals;
  const need = matchesLeft(player);
  return (
    <Box sx={{ ...panel, p: { xs: 2.5, md: 3 }, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Photo player={player} size={72} />
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ color: 'white', fontWeight: 800, fontSize: '1.3rem', lineHeight: 1.2 }}>{player.name}</Typography>
          <Typography sx={{ ...muted, fontSize: '0.88rem' }}>{[player.country, player.age && `age ${player.age}`, player.team].filter(Boolean).join(' · ')}</Typography>
        </Box>
        <Typography sx={{ ml: 'auto', color: 'rgba(255,255,255,0.4)', fontWeight: 800, fontSize: '1.1rem' }}>#{player.rank}</Typography>
      </Box>
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 1 }}>
          <Typography sx={{ color: 'white', fontWeight: 800, fontSize: { xs: '2.6rem', md: '3.2rem' }, lineHeight: 1, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' }}>{fmt(player.goals)}</Typography>
          <Typography sx={{ ...muted, fontWeight: 600 }}>of {fmt(TARGET)} goals</Typography>
          <Typography sx={{ ml: 'auto', color: '#7cc0f2', fontWeight: 700 }}>{left > 0 ? `${fmt(left)} to go` : 'Reached'}</Typography>
        </Box>
        <Track player={player} height={12} />
        {need && <Typography sx={{ ...muted, fontSize: '0.85rem', mt: 1 }}>About {fmt(need)} more matches at his career rate of {perMatch(player).toFixed(2)} goals a match.</Typography>}
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1.5 }}>
        <Stat label="Matches" value={fmt(player.matches)} />
        <Stat label="Club goals" value={fmt(player.club)} />
        <Stat label="Country goals" value={fmt(player.international)} />
        <Stat label="Per match" value={perMatch(player) ? perMatch(player).toFixed(2) : '–'} />
      </Box>
      {player.season && player.season.goals !== null && (
        <Typography sx={{ ...muted, fontSize: '0.88rem', pt: 2, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <Box component="span" sx={{ color: 'white', fontWeight: 700 }}>{player.season.label}:</Box> {player.season.goals} goals, {player.season.assists ?? 0} assists{player.season.shots ? `, ${player.season.shots} shots` : ''}
        </Typography>
      )}
      <Awards awards={player.awards} />
    </Box>
  );
}

function Row({ player }) {
  const [open, setOpen] = React.useState(false);
  const rate = perMatch(player);
  return (
    <Box sx={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
      <Box component="button" type="button" onClick={() => setOpen(!open)} aria-expanded={open} sx={{ width: '100%', display: 'grid', gridTemplateColumns: { xs: '28px 40px 1fr 56px', md: '36px 44px minmax(180px, 280px) 1fr 70px' }, alignItems: 'center', columnGap: { xs: 1.25, md: 2 }, py: 1.25, px: { xs: 0.5, md: 1.5 }, border: 0, background: 'none', color: 'inherit', font: 'inherit', textAlign: 'left', cursor: 'pointer', borderRadius: 2, '&:hover, &:focus-visible': { backgroundColor: 'rgba(255,255,255,0.05)', outline: 'none' } }}>
        <Typography sx={{ color: 'rgba(255,255,255,0.5)', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{player.rank}</Typography>
        <Photo player={player} size={40} />
        <Box sx={{ minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography noWrap sx={{ color: 'white', fontWeight: 700 }}>{player.name}</Typography>
            {player.active && <Chip label="Active" size="small" sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700, color: '#06101c', backgroundColor: BLUE }} />}
          </Box>
          <Typography noWrap sx={{ ...muted, fontSize: '0.8rem' }}>{[player.country, player.active ? player.age && `age ${player.age}` : player.from && `${player.from}–${player.to || ''}`].filter(Boolean).join(' · ')}</Typography>
          <Box sx={{ display: { xs: 'block', md: 'none' }, mt: 0.75 }}><Track player={player} height={6} /></Box>
        </Box>
        <Box sx={{ display: { xs: 'none', md: 'block' } }}><Track player={player} /></Box>
        <Typography sx={{ color: 'white', fontWeight: 800, fontSize: '1.1rem', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{fmt(player.goals)}</Typography>
      </Box>
      {open && (
        <Box sx={{ pl: { xs: 1, md: '110px' }, pr: 1.5, pb: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(3, 1fr)', md: 'repeat(6, minmax(0, 130px))' }, gap: 2 }}>
            {player.league !== null ? <Stat label="League" value={fmt(player.league)} /> : <Stat label="Club" value={fmt(player.club)} />}
            {player.cup !== null && <Stat label="Cups" value={fmt(player.cup)} />}
            {player.continental !== null && <Stat label="Continental" value={fmt(player.continental)} />}
            <Stat label="Country" value={fmt(player.international)} />
            <Stat label="Matches" value={fmt(player.matches)} />
            <Stat label="Per match" value={rate ? rate.toFixed(2) : '–'} />
          </Box>
          {player.active && matchesLeft(player) && <Typography sx={{ ...muted, fontSize: '0.85rem' }}>{fmt(TARGET - player.goals)} goals from 1,000: about {fmt(matchesLeft(player))} more matches at this rate.</Typography>}
          {player.season && player.season.goals !== null && <Typography sx={{ ...muted, fontSize: '0.85rem' }}>{player.season.label}: {player.season.goals} goals, {player.season.assists ?? 0} assists{player.team ? ` for ${player.team}` : ''}</Typography>}
          <Awards awards={player.awards} />
        </Box>
      )}
    </Box>
  );
}

export default function LegendsPage() {
  const [state, setState] = React.useState({ loading: true, data: null, error: false });
  const [show, setShow] = React.useState('all');
  React.useEffect(() => {
    let cancelled = false;
    getLegends().then((data) => !cancelled && setState({ loading: false, data, error: false })).catch(() => !cancelled && setState({ loading: false, data: null, error: true }));
    return () => { cancelled = true; };
  }, []);
  const players = state.data?.players || [];
  const contenders = players.filter((p) => p.active).slice(0, 3);
  const list = show === 'active' ? players.filter((p) => p.active) : show === 'young' ? players.filter((p) => p.active && p.age && p.age <= 27) : players;
  const updated = state.data?.generatedAt && new Date(state.data.generatedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <Container maxWidth="lg" sx={{ pb: 6 }}>
      <RaceTabs current="race-to-1000" />
      <Box sx={{ pt: { xs: 3, md: 4 }, pb: { xs: 3, md: 5 }, maxWidth: 760 }}>
        <Typography sx={eyebrow}>Career goals</Typography>
        <Typography variant="h3" component="h1" sx={{ color: 'white', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, fontSize: { xs: '2rem', md: '3rem' }, mb: 2 }}>The race to 1,000 goals.</Typography>
        <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: { xs: '1rem', md: '1.1rem' }, lineHeight: 1.6 }}>
          No player has scored 1,000 goals in top-level matches. Here is everyone past 500, today's biggest names chasing them, and how far each still has to go.
        </Typography>
      </Box>

      {state.loading && (
        <Box role="progressbar" aria-label="Loading career goals" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 2 }}>
          {[0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={380} sx={{ bgcolor: 'rgba(255,255,255,0.08)', borderRadius: 3 }} />)}
        </Box>
      )}
      {state.error && <Alert severity="warning" sx={{ borderRadius: 3 }}>The career goal totals could not be loaded just now. Please try again in a few minutes.</Alert>}

      {players.length > 0 && (
        <>
          <Typography component="h2" sx={{ fontWeight: 800, color: 'white', letterSpacing: '-0.02em', fontSize: { xs: '1.4rem', md: '1.75rem' }, mb: 2.5 }}>Closest among active players</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: `repeat(${contenders.length}, 1fr)` }, gap: 2, mb: 7 }}>
            {contenders.map((p) => <Contender key={p.title} player={p} />)}
          </Box>

          <Typography component="h2" sx={{ fontWeight: 800, color: 'white', letterSpacing: '-0.02em', fontSize: { xs: '1.4rem', md: '1.75rem' } }}>Goals at every age</Typography>
          <Typography sx={{ ...muted, fontSize: '0.9rem', mb: 2.5, maxWidth: 820 }}>How each total was built, year by year. A steeper line means faster scoring; a line above another at the same age means that player was ahead at that point in his career. Point at a line to pick out one player.</Typography>
          <CareerChart players={players} />

          <Typography component="h2" sx={{ fontWeight: 800, color: 'white', letterSpacing: '-0.02em', fontSize: { xs: '1.4rem', md: '1.75rem' } }}>Where everyone stands today</Typography>
          <Typography sx={{ ...muted, fontSize: '0.9rem', mb: 2.5 }}>Every active player on the list. The higher a dot sits for its age, the further ahead of the others that player is. The dashed line is 1,000.</Typography>
          <AgeChart players={players} />

          <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, mb: 2 }}>
            <Box>
              <Typography component="h2" sx={{ fontWeight: 800, color: 'white', letterSpacing: '-0.02em', fontSize: { xs: '1.4rem', md: '1.75rem' } }}>The ladder</Typography>
              <Typography sx={{ ...muted, fontSize: '0.9rem' }}>Each bar runs from 0 to 1,000 goals. Select a player for the full breakdown.</Typography>
            </Box>
            <ToggleButtonGroup size="small" exclusive value={show} onChange={(_, v) => v && setShow(v)} aria-label="Players shown" sx={{ '& .MuiToggleButton-root': { color: 'rgba(255,255,255,0.75)', borderColor: 'rgba(255,255,255,0.2)', fontWeight: 700, px: 2, textTransform: 'none', '&.Mui-selected, &.Mui-selected:hover': { color: '#06101c', backgroundColor: BLUE } } }}>
              <ToggleButton value="all">All time</ToggleButton>
              <ToggleButton value="active">Still playing</ToggleButton>
              <ToggleButton value="young">27 and under</ToggleButton>
            </ToggleButtonGroup>
          </Box>
          <Box sx={{ display: 'flex', gap: 2.5, mb: 1.5 }}>
            {[[BLUE, 'Still playing'], ['rgba(255,255,255,0.34)', 'Retired']].map(([color, label]) => (
              <Box key={label} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <Box sx={{ width: 18, height: 8, borderRadius: 4, backgroundColor: color }} />
                <Typography sx={{ ...muted, fontSize: '0.8rem' }}>{label}</Typography>
              </Box>
            ))}
          </Box>
          <Box sx={{ ...panel, px: { xs: 1, md: 1.5 }, py: 0.5, mb: 3, '& > :last-child': { borderBottom: 0 } }}>
            {list.map((p) => <Row key={p.title} player={p} />)}
          </Box>
          <Typography sx={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.8rem', lineHeight: 1.6, maxWidth: 820 }}>
            Goals in top-level club and senior international matches, as listed by Wikipedia{updated ? ` on ${updated}` : ''}. Totals for players below 500, and every line in the goals-at-every-age chart, come from the season tables on each player's own page. Those include reserve-team and lower-division goals, so a line can end a little above the player's figure on the ladder. Counts differ between sources, mostly over friendlies and older records. This season's numbers come from ESPN and cover the player's current league only. Photos from Wikimedia Commons.
          </Typography>
        </>
      )}
    </Container>
  );
}
