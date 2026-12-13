import React from 'react';
import { Box, Button, IconButton, Typography } from '@mui/material';
import { ChevronLeft, ChevronRight, Pause, PlayArrow } from '@mui/icons-material';
import { getLegends } from '../services/legends';
import { getNflRecords } from '../services/nflRecords';
import { ASSIST_TARGET } from '../utils/legends';
import { lead, primary, secondary, title } from './heroStyles';
import { C } from '../brand';
import { assistsLabel } from './AssistCareerPage';
import PhotoPanel, { ShowPhoto } from './PhotoPanel';
import RaceTeaser from './RaceTeaser';

const glass = { p: { xs: 2, md: 4 }, borderRadius: 3, backgroundColor: 'rgba(9,16,30,0.78)', backdropFilter: 'blur(14px)', border: `1px solid ${C.lineStrong}`, boxShadow: '0 24px 60px rgba(0,0,0,0.5)' };
const split = { height: '100%', display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, alignItems: 'center', gap: { xs: 3.5, md: 6 }, p: { xs: 3, md: 6 }, pb: { xs: 5, md: 6 } };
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
    <PhotoPanel photo="match-ball.jpg" focus="center 78%" photoSx={{ width: { xs: '100%', md: '135%' } }} credit="Ball: Peter Glaser, CC0. Players: Wikimedia Commons">
    <Box sx={split}>
      <Box>
        <Typography component="h2" sx={title}>The road to 500 assists.</Typography>
        <Typography sx={lead}>{players[0] ? `${players[0].name} leads on ${players[0].career.assists}, ${ASSIST_TARGET - players[0].career.assists} short of 500.` : 'Who has set up the most goals in a career.'} See how every total was built, year by year.</Typography>
        <Button href="#/road-to-500" variant="contained" sx={primary}>See the assists</Button>
      </Box>
      <Box sx={{ ...glass, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', alignItems: 'end', gap: { xs: 1.5, md: 3 } }}>
        {[players[1], players[0], players[2]].filter(Boolean).map((p) => <Person key={p.title} photo={p.photo} name={p.name.split(' ').slice(1).join(' ') || p.name} value={assistsLabel(p)} main={p === players[0]} />)}
      </Box>
    </Box>
    </PhotoPanel>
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
    <PhotoPanel photo="super-bowl-kick.jpg" focus="center 80%" credit="Photo: Au Kirk, CC BY 2.0, colours adjusted">
    <Box sx={split}>
      <Box>
        <Typography component="h2" sx={title}>Who is chasing the NFL records?</Typography>
        <Typography sx={lead}>{pair ? `${pair.holder.name} holds the ${pair.label} record with ${n(pair.holder.value)}. ${pair.chaser.name} is the closest active player, ${n(pair.holder.value - pair.chaser.value)} behind.` : 'The all-time NFL leaders and the active players closest to them.'} Eight records, every season since 1932.</Typography>
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
          <Button href="#/nfl-records" variant="contained" sx={primary}>See the records</Button>
          <Button href="#/nfl-season-leaders" variant="outlined" sx={secondary}>Leaders by season</Button>
        </Box>
      </Box>
      {pair && (
        <Box sx={{ ...glass, display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: { xs: 1.5, md: 3 } }}>
          <Person photo={pair.holder.photo} name={pair.holder.name} value={n(pair.holder.value)} note="The record" main />
          <Typography sx={{ color: 'rgba(255,255,255,0.45)', fontWeight: 800 }}>VS</Typography>
          <Person photo={pair.chaser.photo} name={pair.chaser.name} value={n(pair.chaser.value)} note={`${Math.round((pair.chaser.value / pair.holder.value) * 100)}% of the record`} />
        </Box>
      )}
    </Box>
    </PhotoPanel>
  );
}

function SeasonsSlide() {
  return (
    <PhotoPanel photo="european-cups.jpg" focus="center 72%" shade="base" photoSx={{ height: { xs: '66%', md: '100%' } }} credit="Photo: FYI2023, CC0">
      <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', textAlign: 'center', p: { xs: 3, md: 6 }, pb: { xs: 5, md: 6 }, pt: { xs: 22, md: 6 } }}>
        <Typography component="h2" sx={title}>Every top scorer since 1970.</Typography>
        <Typography sx={{ ...lead, mx: 'auto' }}>Pick any season and see who finished on top in the Champions League and Europe's five big leagues, from Gerd Müller's 40 to today.</Typography>
        <Button href="#/season-leaders" variant="contained" sx={primary}>Pick a season</Button>
      </Box>
    </PhotoPanel>
  );
}

// The top of the home page: several panels that take turns. It moves by itself
// unless the visitor has asked for less motion, is pointing at it, or pauses it.
export default function HomeCarousel({ intro }) {
  const slides = [
    ['Race to 1,000 goals', <RaceTeaser />],
    ['Win chances', intro],
    ['NFL records', <NflSlide />],
    ['Road to 500 assists', <AssistSlide />],
    ['Season leaders', <SeasonsSlide />],
  ];
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const [seen, setSeen] = React.useState([0]);
  // Fetch a panel's photo only when it is on screen or next in line.
  React.useEffect(() => { setSeen((s) => [...new Set([...s, index, (index + 1) % slides.length])]); }, [index, slides.length]);
  const [hovering, setHovering] = React.useState(false);
  const go = (step) => setIndex((i) => (i + step + slides.length) % slides.length);
  React.useEffect(() => {
    if (paused || hovering) return undefined;
    const timer = setInterval(() => setIndex((i) => (i + 1) % slides.length), 8000);
    return () => clearInterval(timer);
  }, [paused, hovering, slides.length]);
  const control = { color: 'white', border: '1px solid rgba(255,255,255,0.25)', backgroundColor: 'rgba(8,12,22,0.5)', '&:hover': { backgroundColor: 'rgba(255,255,255,0.16)' } };

  return (
    <Box component="section" aria-roledescription="carousel" aria-label="Highlights" onMouseEnter={() => setHovering(true)} onMouseLeave={() => setHovering(false)} onFocus={() => setHovering(true)} onBlur={() => setHovering(false)} sx={{ pt: { xs: 2, md: 3 }, mb: 6 }}>
      <Box sx={{ display: 'grid' }}>
        {slides.map(([name, content], i) => (
          <Box key={name} role="group" aria-roledescription="slide" aria-label={`${name}, ${i + 1} of ${slides.length}`} aria-hidden={i !== index} sx={{ gridArea: '1 / 1', minWidth: 0, display: { xs: i === index ? 'block' : 'none', md: 'block' }, opacity: i === index ? 1 : 0, visibility: i === index ? 'visible' : 'hidden', transition: 'opacity 0.5s ease, visibility 0.5s', pointerEvents: i === index ? 'auto' : 'none' }}>
            <ShowPhoto.Provider value={seen.includes(i)}>{content}</ShowPhoto.Provider>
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
