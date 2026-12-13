import React, { useEffect, useRef, useState } from 'react';
import { Box, Card, CardActionArea, Chip, IconButton, Typography } from '@mui/material';
import { ChevronLeft, ChevronRight, OpenInNew, PlayCircle, Whatshot } from '@mui/icons-material';
import { C } from '../brand';
import { getNews, getVideos } from '../services/espn';
import { getSnapshot } from '../services/snapshots';

// Stories gathered from several outlets by the prepared-data job, trending first.
// Falls back to ESPN's own feed when that file is missing or old, and for a single soccer league.
async function loadStories(league, limit) {
  if (league === 'nfl' || league === 'soccer') {
    const prepared = await getSnapshot('news.json', { maxAgeMs: 3 * 60 * 60 * 1000 });
    if (prepared?.[league]?.length) return prepared[league].slice(0, limit);
  }
  return getNews(league, limit);
}

const REFRESH_MS = 5 * 60 * 1000;

function ago(iso) {
  if (!iso) return '';
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

// Latest headlines for a league. Each card opens the story on ESPN in a new tab.
// The list refreshes itself every few minutes while the page is open.
export default function NewsSection({ league, title, limit = 18, videos = false }) {
  const [stories, setStories] = useState([]);
  const track = useRef(null);
  // Arrow buttons move the row by roughly one screen of cards.
  const slide = (direction) => track.current?.scrollBy({ left: direction * track.current.clientWidth * 0.9, behavior: 'smooth' });
  const arrow = { color: 'white', border: '1px solid rgba(255,255,255,0.6)', backgroundColor: 'rgba(255,255,255,0.12)', '&:hover': { backgroundColor: 'rgba(255,255,255,0.28)' } };

  useEffect(() => {
    let cancelled = false;
    setStories([]);
    const load = () => (videos ? getVideos(league, limit) : loadStories(league, limit)).then((list) => !cancelled && setStories(list)).catch(() => {});
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => { cancelled = true; clearInterval(timer); };
  }, [league, limit, videos]);

  if (stories.length === 0) return null;

  return (
    <Box component="section" sx={{ mb: 5 }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 2, mb: 2.5 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h4" component="h2" sx={{ fontWeight: 800, color: 'white', letterSpacing: '-0.02em', fontSize: { xs: '1.5rem', md: '1.9rem' } }}>{title}</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.78)', mt: 0.5 }}>
            {videos ? stories.some((s) => /full|extended/i.test(s.tag)) ? 'Full match highlights first, then short clips and press conferences.' : `${stories.length} videos, highlights first. Each plays on ESPN.` : [...new Set(stories.map((s) => s.source))].length > 1 ? `${stories.length} stories from ESPN, BBC Sport, The Guardian and others. Most covered first.` : `${stories.length} headlines from ESPN, refreshed every 5 minutes.`}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, flexShrink: 0 }}>
          <IconButton aria-label="Previous stories" size="small" onClick={() => slide(-1)} sx={arrow}><ChevronLeft /></IconButton>
          <IconButton aria-label="More stories" size="small" onClick={() => slide(1)} sx={arrow}><ChevronRight /></IconButton>
        </Box>
      </Box>
      <Box ref={track} sx={{ display: 'grid', gridAutoFlow: 'column', gridAutoColumns: { xs: '85%', sm: 'calc((100% - 20px) / 2)', md: 'calc((100% - 40px) / 3)', xl: 'calc((100% - 60px) / 4)' }, gap: '20px', overflowX: 'auto', scrollSnapType: 'x mandatory', pt: 0.5, pb: 2, scrollbarWidth: 'none', '& > *': { scrollSnapAlign: 'start' }, '&::-webkit-scrollbar': { display: 'none' } }}>
        {stories.map((s) => (
          <Card key={s.url} elevation={0} sx={{ borderRadius: 3, color: C.text, background: C.surface, border: `1px solid ${C.line}`, transition: 'border-color 0.15s ease', '&:hover': { borderColor: C.lineStrong }, '&:hover img': { transform: 'scale(1.03)' } }}>
            <CardActionArea component="a" href={s.url} target="_blank" rel="noopener noreferrer" sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start' }}>
              {!s.image && <Box sx={{ width: '100%', aspectRatio: '16 / 9', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 800, fontSize: '1.1rem', background: 'linear-gradient(135deg, #4a9bdc 0%, #1f6fb8 100%)' }}>{s.source}</Box>}
              {s.image && (
                <Box sx={{ position: 'relative', overflow: 'hidden' }}>
                  <Box component="img" src={s.image} alt="" loading="lazy" sx={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', display: 'block', backgroundColor: C.raised, transition: 'transform 0.3s ease' }} />
                  {videos && <PlayCircle sx={{ position: 'absolute', inset: 0, m: 'auto', fontSize: 64, color: 'white', filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.6))' }} />}
                </Box>
              )}
              <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1, flex: 1 }}>
                {s.tag && <Chip label={s.tag} size="small" sx={{ alignSelf: 'flex-start', fontWeight: 700, borderRadius: 1.5, color: /highlights|full/i.test(s.tag) ? '#06101c' : C.text, backgroundColor: /highlights|full/i.test(s.tag) ? C.skyLight : 'rgba(150,185,225,0.16)' }} />}
                {s.outlets?.length > 1 && <Chip icon={<Whatshot />} label={`Trending · ${s.outlets.length} outlets`} size="small" sx={{ alignSelf: 'flex-start', fontWeight: 700, borderRadius: 1.5, color: C.gold, backgroundColor: 'rgba(243,201,91,0.14)', '& .MuiChip-icon': { color: C.gold } }} title={s.outlets.join(', ')} />}
                <Typography sx={{ fontWeight: 700, lineHeight: 1.35, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{s.headline}</Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 'auto' }}>
                  <Typography variant="caption" sx={{ color: C.muted }}>{ago(s.published)}</Typography>
                  <Typography variant="caption" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, fontWeight: 700, color: C.skyLight }}>{videos ? 'Watch' : 'Read'} on {s.source} <OpenInNew sx={{ fontSize: 14 }} /></Typography>
                </Box>
              </Box>
            </CardActionArea>
          </Card>
        ))}
      </Box>
    </Box>
  );
}
