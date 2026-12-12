import React from 'react';
import { Box, Button, IconButton, Typography } from '@mui/material';
import { ChevronLeft, ChevronRight, Pause, PlayArrow } from '@mui/icons-material';
import { getLegends } from '../services/legends';
import { getNflRecords } from '../services/nflRecords';
import { ASSIST_TARGET } from '../utils/legends';
import RaceTeaser from './RaceTeaser';

const eyebrow = { color: '#7cc0f2', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', fontSize: '0.75rem', mb: 1 };
const title = { color: 'white', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, fontSize: { xs: '1.8rem', md: '2.8rem' }, mb: 1.5 };
const lead = { color: 'rgba(255,255,255,0.8)', maxWidth: 560, fontSize: { xs: '0.95rem', md: '1.05rem' }, mb: 3 };
const primary = { backgroundColor: '#4a9bdc', color: '#06101c', fontWeight: 800, px: 3.5, py: 1.2, '&:hover': { backgroundColor: '#6db3ea' } };
const frame = { height: '100%', borderRadius: 3, border: '1px solid rgba(255,255,255,0.1)', background: 'radial-gradient(900px 420px at 50% 0%, rgba(74,155,220,0.3), transparent 70%), linear-gradient(180deg, #101d33 0%, #0b1424 100%)' };
const split = { ...frame, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, alignItems: 'center', gap: { xs: 3, md: 6 }, p: { xs: 3, md: 6 } };
// Each panel has its own colour so the carousel does not read as one long navy block.
const TONES = {
  green: { background: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.035) 0 2px, transparent 2px 9%), radial-gradient(900px 420px at 80% 0%, rgba(52,168,108,0.34), transparent 70%), linear-gradient(160deg, #0e3324 0%, #0a1a1c 55%, #0b1424 100%)', borderColor: 'rgba(110,214,160,0.25)', accent: '#7fe0ad' },
  violet: { background: 'radial-gradient(900px 420px at 15% 0%, rgba(150,110,240,0.36), transparent 70%), linear-gradient(160deg, #2a1d55 0%, #151634 55%, #0b1424 100%)', borderColor: 'rgba(180,150,255,0.25)', accent: '#c4b0ff' },
  amber: { background: 'radial-gradient(900px 420px at 50% 0%, rgba(243,180,70,0.30), transparent 70%), linear-gradient(180deg, #3a2a10 0%, #1c1a1c 55%, #0b1424 100%)', borderColor: 'rgba(243,201,91,0.28)', accent: '#f3c95b' },
};
const face = (size, main) => ({ width: size, height: size, borderRadius: '50%', objectFit: 'cover', objectPosition: 'top', backgroundColor: '#1b2a41', border: main ? '4px solid #4a9bdc' : '2px solid rgba(124,192,242,0.55)', boxShadow: '0 12px 28px rgba(0,0,0,0.45)' });

function Person({ photo, name, value, note, main }) {
  return (
    <Box sx={{ textAlign: 'center', minWidth: 0 }}>
      {photo ? <Box component="img" src={photo} alt="" loading="lazy" sx={face(main ? { xs: 96, md: 132 } : { xs: 72, md: 96 }, main)} /> : <Box sx={face(main ? { xs: 96, md: 132 } : { xs: 72, md: 96 }, main)} />}
      <Typography sx={{ color: 'white', fontWeight: 800, mt: 1, fontSize: main ? { xs: '1.6rem', md: '2.2rem' } : { xs: '1.1rem', md: '1.4rem' }, lineHeight: 1.05, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>{value}</Typography>
      <Typography noWrap sx={{ color: 'rgba(255,255,255,0.8)', fontWeight: 600, fontSize: { xs: '0.75rem', md: '0.85rem' } }}>{name}</Typography>
      {note && <Typography sx={{ color: 'rgba(255,255,255,0.85)', fontWeight: 700, fontSize: '0.75rem' }}>{note}</Typography>}
    </Box>
  );
}

function AssistSlide() {
  const [players, setPlayers] = React.useState([]);
  React.useEffect(() => { getLegends().then((d) => setPlayers((d.players || []).filter((p) => p.career?.assists).sort((a, b) => b.career.assists - a.career.assists).slice(0, 3))).catch(() => {}); }, []);
  return (
    <Box sx={{ ...split, background: TONES.violet.background, borderColor: TONES.violet.borderColor }}>
      <Box>
        <Typography sx={{ ...eyebrow, color: TONES.violet.accent }}>Career assists</Typography>
        <Typography component="h2" sx={title}>The road to 500 assists.</Typography>
        <Typography sx={lead}>{players[0] ? `${players[0].name} leads on ${players[0].career.assists}, ${ASSIST_TARGET - players[0].career.assists} short of 500.` : 'Who has set up the most goals in a career.'} See how every total was built, year by year.</Typography>
        <Button href="#/road-to-500" variant="contained" sx={primary}>See the assists</Button>
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', alignItems: 'end', gap: { xs: 1.5, md: 3 } }}>
        {[players[1], players[0], players[2]].filter(Boolean).map((p) => <Person key={p.title} photo={p.photo} name={p.name.split(' ').slice(1).join(' ') || p.name} value={p.career.assists} main={p === players[0]} />)}
      </Box>
    </Box>
  );
}

function NflSlide() {
  const [pair, setPair] = React.useState(null);
  React.useEffect(() => {
    getNflRecords().then((d) => {
      const cat = d?.categories?.find((c) => c.key === 'passYds') || d?.categories?.[0];
      if (!cat) return;
      const photo = (p) => d.people?.[p.name]?.photo || d.people?.[p.name]?.wikiPhoto || null;
      const holder = cat.players[0];
      const chaser = cat.players.find((p) => p.active && p !== holder);
      if (chaser) setPair({ label: cat.label.toLowerCase(), unit: cat.unit, holder: { ...holder, photo: photo(holder) }, chaser: { ...chaser, photo: photo(chaser) } });
    }).catch(() => {});
  }, []);
  const n = (v) => v.toLocaleString('en-US');
  return (
    <Box sx={{ ...split, background: TONES.green.background, borderColor: TONES.green.borderColor }}>
      <Box>
        <Typography sx={{ ...eyebrow, color: TONES.green.accent }}>NFL career records</Typography>
        <Typography component="h2" sx={title}>Who is chasing the record?</Typography>
        <Typography sx={lead}>{pair ? `${pair.holder.name} holds the ${pair.label} record with ${n(pair.holder.value)}. ${pair.chaser.name} is the closest active player, ${n(pair.holder.value - pair.chaser.value)} behind.` : 'The all-time NFL leaders and the active players closest to them.'} Eight records, every season since 1932.</Typography>
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
          <Button href="#/nfl-records" variant="contained" sx={primary}>See the records</Button>
          <Button href="#/nfl-season-leaders" variant="outlined" sx={{ color: 'white', borderColor: 'rgba(255,255,255,0.4)', fontWeight: 700, px: 3, py: 1.2, '&:hover': { borderColor: 'white', backgroundColor: 'rgba(255,255,255,0.08)' } }}>Leaders by season</Button>
        </Box>
      </Box>
      {pair && (
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: { xs: 1.5, md: 3 } }}>
          <Person photo={pair.holder.photo} name={pair.holder.name} value={n(pair.holder.value)} note="The record" main />
          <Typography sx={{ color: 'rgba(255,255,255,0.45)', fontWeight: 800 }}>VS</Typography>
          <Person photo={pair.chaser.photo} name={pair.chaser.name} value={n(pair.chaser.value)} note={`${Math.round((pair.chaser.value / pair.holder.value) * 100)}% of the record`} />
        </Box>
      )}
    </Box>
  );
}

function SeasonsSlide() {
  return (
    <Box sx={{ ...frame, background: TONES.amber.background, borderColor: TONES.amber.borderColor, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', p: { xs: 3, md: 6 } }}>
      <Typography sx={{ ...eyebrow, color: TONES.amber.accent }}>Season by season</Typography>
      <Typography component="h2" sx={title}>Every top scorer since 1970.</Typography>
      <Typography sx={{ ...lead, mx: 'auto' }}>Pick any season and see who finished on top in the Champions League and Europe's five big leagues, from Gerd Müller's 40 to today.</Typography>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: { xs: 2, md: 4 }, mb: 3, color: 'rgba(255,255,255,0.28)', fontWeight: 800, letterSpacing: '-0.03em' }}>
        {['1970', '1986', '2002', '2012'].map((y) => <Typography key={y} sx={{ fontSize: { xs: '1.2rem', md: '2rem' }, fontWeight: 800 }}>{y}</Typography>)}
        <Typography sx={{ fontSize: { xs: '1.8rem', md: '3rem' }, fontWeight: 800, color: TONES.amber.accent }}>{new Date().getFullYear()}</Typography>
      </Box>
      <Button href="#/season-leaders" variant="contained" sx={primary}>Pick a season</Button>
    </Box>
  );
}

// The top of the home page: several panels that take turns. It moves by itself
// unless the visitor has asked for less motion, is pointing at it, or pauses it.
export default function HomeCarousel({ intro }) {
  const slides = [
    ['Race to 1,000 goals', <RaceTeaser history />],
    ['Win chances', intro],
    ['NFL records', <NflSlide />],
    ['Road to 500 assists', <AssistSlide />],
    ['Season leaders', <SeasonsSlide />],
  ];
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const [hovering, setHovering] = React.useState(false);
  const go = (step) => setIndex((i) => (i + step + slides.length) % slides.length);
  React.useEffect(() => {
    if (paused || hovering) return undefined;
    const timer = setInterval(() => setIndex((i) => (i + 1) % slides.length), 8000);
    return () => clearInterval(timer);
  }, [paused, hovering, slides.length]);
  const control = { color: 'white', border: '1px solid rgba(255,255,255,0.25)', backgroundColor: 'rgba(8,12,22,0.5)', '&:hover': { backgroundColor: 'rgba(255,255,255,0.16)' } };

  return (
    <Box component="section" aria-roledescription="carousel" aria-label="Highlights" onMouseEnter={() => setHovering(true)} onMouseLeave={() => setHovering(false)} onFocus={() => setHovering(true)} onBlur={() => setHovering(false)} sx={{ pt: { xs: 2, md: 5 }, mb: 5 }}>
      <Box sx={{ display: 'grid' }}>
        {slides.map(([name, content], i) => (
          <Box key={name} role="group" aria-roledescription="slide" aria-label={`${name}, ${i + 1} of ${slides.length}`} aria-hidden={i !== index} sx={{ gridArea: '1 / 1', minWidth: 0, display: { xs: i === index ? 'block' : 'none', md: 'block' }, opacity: i === index ? 1 : 0, visibility: i === index ? 'visible' : 'hidden', transition: 'opacity 0.5s ease, visibility 0.5s', pointerEvents: i === index ? 'auto' : 'none' }}>
            {content}
          </Box>
        ))}
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1.5, mt: 2 }}>
        <IconButton aria-label="Previous" size="small" onClick={() => go(-1)} sx={control}><ChevronLeft /></IconButton>
        <Box sx={{ display: 'flex', gap: 1 }}>
          {slides.map(([name], i) => (
            <Box key={name} component="button" type="button" aria-label={`Show ${name}`} aria-current={i === index ? 'true' : undefined} onClick={() => setIndex(i)} sx={{ width: i === index ? 28 : 10, height: 10, p: 0, border: 0, borderRadius: 5, cursor: 'pointer', backgroundColor: i === index ? '#4a9bdc' : 'rgba(255,255,255,0.3)', transition: 'width 0.25s ease, background-color 0.25s ease' }} />
          ))}
        </Box>
        <IconButton aria-label="Next" size="small" onClick={() => go(1)} sx={control}><ChevronRight /></IconButton>
        <IconButton aria-label={paused ? 'Play' : 'Pause'} size="small" onClick={() => setPaused(!paused)} sx={control}>{paused ? <PlayArrow /> : <Pause />}</IconButton>
      </Box>
    </Box>
  );
}
