import React from 'react';
import { Alert, Box, Chip, Container, Skeleton, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { getNflRecords } from '../services/nflRecords';
import { CareerChart, Photo } from './LegendsPage';
import RaceTabs from './RaceTabs';

const BLUE = '#4a9bdc';
const eyebrow = { color: '#7cc0f2', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', fontSize: '0.75rem', mb: 1 };
const muted = { color: 'rgba(255,255,255,0.7)' };
const panel = { borderRadius: 3, border: '1px solid rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.04)' };
const h2 = { fontWeight: 800, color: 'white', letterSpacing: '-0.02em', fontSize: { xs: '1.4rem', md: '1.75rem' } };
const toggles = { flexWrap: { xs: 'nowrap', md: 'wrap' }, overflowX: { xs: 'auto', md: 'visible' }, maxWidth: '100%', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' }, '& .MuiToggleButton-root': { flexShrink: 0, whiteSpace: 'nowrap', color: 'rgba(255,255,255,0.75)', borderColor: 'rgba(255,255,255,0.2)', fontWeight: 700, px: 2, textTransform: 'none', '&.Mui-selected, &.Mui-selected:hover': { color: '#06101c', backgroundColor: BLUE } } };
const fmt = (n) => (n === null || n === undefined ? '–' : n.toLocaleString('en-US'));
const ageOf = (born) => (born ? Math.floor((Date.now() - new Date(born).getTime()) / (365.2425 * 24 * 60 * 60 * 1000)) : null);

// What a player has averaged over his last two full seasons.
function recentPace(player) {
  const year = new Date().getFullYear();
  const seasons = [year - 1, year - 2].map((y) => player.byYear?.[y]).filter((v) => v > 0);
  return seasons.length ? seasons.reduce((a, b) => a + b, 0) / seasons.length : null;
}

function Track({ player, record, height = 10 }) {
  return (
    <Box role="img" aria-label={`${player.name}: ${fmt(player.value)} of the record ${fmt(record)}`} sx={{ height, borderRadius: height, backgroundColor: 'rgba(255,255,255,0.08)' }}>
      <Box sx={{ width: `${Math.min(player.value / record, 1) * 100}%`, height: '100%', borderRadius: height, backgroundColor: player.active ? BLUE : 'rgba(255,255,255,0.34)' }} />
    </Box>
  );
}

function Holder({ player, unit }) {
  return (
    <Box sx={{ ...panel, p: { xs: 2.5, md: 3 }, background: 'linear-gradient(135deg, rgba(243,213,138,0.14), rgba(255,255,255,0.03))', borderColor: 'rgba(243,213,138,0.3)' }}>
      <Typography sx={{ color: '#f3d58a', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', fontSize: '0.72rem', mb: 2 }}>The record</Typography>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2.5 }}>
        <Photo player={player} size={72} />
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ color: 'white', fontWeight: 800, fontSize: '1.3rem', lineHeight: 1.2 }}>{player.name}</Typography>
          <Typography sx={{ ...muted, fontSize: '0.88rem' }}>{[player.position, player.span, player.active ? 'still playing' : null].filter(Boolean).join(' · ')}</Typography>
        </Box>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
        <Typography sx={{ color: 'white', fontWeight: 800, fontSize: { xs: '2.6rem', md: '3.2rem' }, lineHeight: 1, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' }}>{fmt(player.value)}</Typography>
        <Typography sx={{ ...muted, fontWeight: 600 }}>{unit}</Typography>
      </Box>
    </Box>
  );
}

function Chaser({ player, holder, unit }) {
  const behind = holder.value - player.value;
  const pace = recentPace(player);
  const seasons = pace && behind > 0 ? behind / pace : null;
  return (
    <Box sx={{ ...panel, p: { xs: 2.5, md: 3 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Photo player={player} size={64} />
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ color: 'white', fontWeight: 800, fontSize: '1.15rem', lineHeight: 1.2 }}>{player.name}</Typography>
          <Typography sx={{ ...muted, fontSize: '0.85rem' }}>{[player.team, player.age && `age ${player.age}`].filter(Boolean).join(' · ')}</Typography>
        </Box>
        <Typography sx={{ ml: 'auto', color: 'rgba(255,255,255,0.4)', fontWeight: 800 }}>#{player.rank}</Typography>
      </Box>
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 1 }}>
          <Typography sx={{ color: 'white', fontWeight: 800, fontSize: '2rem', lineHeight: 1, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>{fmt(player.value)}</Typography>
          <Typography sx={{ ml: 'auto', color: '#7cc0f2', fontWeight: 700, fontSize: '0.9rem' }}>{behind > 0 ? `${fmt(Math.round(behind * 10) / 10)} behind` : 'Record holder'}</Typography>
        </Box>
        <Track player={player} record={holder.value} height={10} />
      </Box>
      <Typography sx={{ ...muted, fontSize: '0.85rem' }}>
        {Math.round((player.value / holder.value) * 100)}% of the record.
        {seasons ? ` At his recent pace of ${fmt(Math.round(pace))} ${unit} a season, about ${seasons < 1 ? 'one more season' : `${Math.ceil(seasons)} more seasons`}.` : ''}
      </Typography>
    </Box>
  );
}

// NFL career records in eight categories: the record, the active players chasing it,
// how each career was built, and the all-time list.
export default function NflRecordsPage() {
  const [state, setState] = React.useState({ loading: true, data: null });
  const [key, setKey] = React.useState('passYds');
  React.useEffect(() => {
    let cancelled = false;
    getNflRecords().then((data) => !cancelled && setState({ loading: false, data })).catch(() => !cancelled && setState({ loading: false, data: null }));
    return () => { cancelled = true; };
  }, []);
  const categories = state.data?.categories || [];
  const category = categories.find((c) => c.key === key) || categories[0];
  const people = state.data?.people || {};
  const players = (category?.players || []).map((p) => {
    const person = people[p.name] || {};
    const byYear = person.seasons?.[category.key];
    const years = byYear ? Object.keys(byYear).map(Number) : [];
    return { ...p, title: p.name, photo: person.photo || person.wikiPhoto || null, born: person.born || null, age: p.active ? ageOf(person.born) : null, team: person.team || null, position: person.position || null, byYear, span: years.length ? `${Math.min(...years)}–${p.active ? 'now' : Math.max(...years)}` : null };
  });
  const holder = players[0];
  const chasers = players.filter((p) => p.active && p !== holder).slice(0, 3);
  const featured = new Set([holder, ...chasers].filter(Boolean).map((p) => p.name));
  const updated = state.data?.generatedAt && new Date(state.data.generatedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <Container maxWidth="lg" sx={{ pb: 6 }}>
      <RaceTabs current="nfl-records" />
      <Box sx={{ pt: { xs: 3, md: 4 }, pb: { xs: 3, md: 4 }, maxWidth: 760 }}>
        <Typography sx={eyebrow}>NFL career records</Typography>
        <Typography variant="h3" component="h1" sx={{ color: 'white', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, fontSize: { xs: '2rem', md: '3rem' }, mb: 2 }}>Who is chasing the record?</Typography>
        <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: { xs: '1rem', md: '1.1rem' }, lineHeight: 1.6 }}>
          The all-time leaders in the NFL's biggest career numbers, and how close today's players are to catching them.
        </Typography>
      </Box>

      {state.loading && <Skeleton role="progressbar" aria-label="Loading NFL records" variant="rounded" height={420} sx={{ bgcolor: 'rgba(255,255,255,0.08)', borderRadius: 3 }} />}
      {!state.loading && !category && <Alert severity="info" sx={{ borderRadius: 3 }}>NFL records are not available just now. Please try again later.</Alert>}

      {category && holder && (
        <>
          <ToggleButtonGroup size="small" exclusive value={category.key} onChange={(_, v) => v && setKey(v)} aria-label="Record" sx={{ ...toggles, mb: 4 }}>
            {categories.map((c) => <ToggleButton key={c.key} value={c.key}>{c.label}</ToggleButton>)}
          </ToggleButtonGroup>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: `repeat(${Math.min(chasers.length, 3) + 1}, 1fr)` }, gap: 2, mb: 7 }}>
            <Holder player={holder} unit={category.unit} />
            {chasers.map((p) => <Chaser key={p.name} player={p} holder={holder} unit={category.unit} />)}
          </Box>
          {chasers.length === 0 && <Typography sx={{ ...muted, mt: -5, mb: 7 }}>No active player is on this list yet.</Typography>}

          <Typography component="h2" sx={h2}>{category.label} at every age</Typography>
          <Typography sx={{ ...muted, fontSize: '0.9rem', mb: 2.5, maxWidth: 820 }}>How each career total was built, season by season. The dashed line is the record. Point at a line to pick out one player.</Typography>
          <CareerChart players={players} target={holder.value} yearly={(p) => p.byYear} include={(p) => Boolean(p.byYear)} feature={(p) => featured.has(p.name)} label={`Career ${category.label.toLowerCase()} at each age`} />

          <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, mb: 1.5 }}>
            <Box>
              <Typography component="h2" sx={h2}>All-time list</Typography>
              <Typography sx={{ ...muted, fontSize: '0.9rem' }}>Each bar is measured against the record.</Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 2.5 }}>
              {[[BLUE, 'Still playing'], ['rgba(255,255,255,0.34)', 'Retired']].map(([color, label]) => (
                <Box key={label} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                  <Box sx={{ width: 18, height: 8, borderRadius: 4, backgroundColor: color }} />
                  <Typography sx={{ ...muted, fontSize: '0.8rem' }}>{label}</Typography>
                </Box>
              ))}
            </Box>
          </Box>
          <Box sx={{ ...panel, px: { xs: 1, md: 1.5 }, py: 0.5, mb: 3 }}>
            {players.map((p, i) => (
              <Box key={p.name + i} sx={{ display: 'grid', gridTemplateColumns: { xs: '28px 40px 1fr 70px', md: '36px 44px minmax(180px, 280px) 1fr 80px' }, alignItems: 'center', columnGap: { xs: 1.25, md: 2 }, py: 1.1, px: { xs: 0.5, md: 1.5 }, borderBottom: i < players.length - 1 ? '1px solid rgba(255,255,255,0.08)' : 0 }}>
                <Typography sx={{ color: 'rgba(255,255,255,0.5)', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{p.rank}</Typography>
                <Photo player={p} size={40} />
                <Box sx={{ minWidth: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography noWrap sx={{ color: 'white', fontWeight: 700 }}>{p.name}</Typography>
                    {p.active && <Chip label="Active" size="small" sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700, color: '#06101c', backgroundColor: BLUE }} />}
                  </Box>
                  <Typography noWrap sx={{ ...muted, fontSize: '0.8rem' }}>{[p.position, p.active ? p.team : p.span, p.hof ? 'Hall of Fame' : null].filter(Boolean).join(' · ') || ' '}</Typography>
                  <Box sx={{ display: { xs: 'block', md: 'none' }, mt: 0.75 }}><Track player={p} record={holder.value} height={6} /></Box>
                </Box>
                <Box sx={{ display: { xs: 'none', md: 'block' } }}><Track player={p} record={holder.value} /></Box>
                <Typography sx={{ color: 'white', fontWeight: 800, fontSize: '1.05rem', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{fmt(p.value)}</Typography>
              </Box>
            ))}
          </Box>
          <Typography sx={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.8rem', lineHeight: 1.6, maxWidth: 820 }}>
            Regular-season career totals from Wikipedia's leader lists, which cite Pro Football Reference{updated ? `, read on ${updated}` : ''}. Season-by-season lines, ages and photos come from ESPN and are shown only for a player whose ESPN career total matches the list. Sacks have been an official statistic only since 1982. Photos of retired players are from Wikimedia Commons.
          </Typography>
        </>
      )}
    </Container>
  );
}
