import React from 'react';
import Ico from './Ico';
import { Box, Button, Chip, Container, Typography } from '@mui/material';
import { APP_NAME } from '../brand';
import { SOCCER_LEAGUES } from '../services/espn';
import NewsSection from './NewsSection';
import HomeCarousel from './HomeCarousel';
import HeroMatch from './HeroMatch';

export default function HomePage({ onOpenLeague }) {
  const intro = (
          <Box sx={{ height: '100%', p: { xs: 3, md: 6 }, borderRadius: 3, border: '1px solid rgba(255,255,255,0.1)', background: 'radial-gradient(900px 420px at 20% 0%, rgba(74,155,220,0.26), transparent 70%), linear-gradient(180deg, #101d33 0%, #0b1424 100%)', display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.15fr 0.85fr' }, gap: { xs: 4, md: 7 }, alignItems: 'center' }}>
            <Box>
              <Typography sx={{ color: '#7cc0f2', fontWeight: 700, fontSize: '0.8rem', letterSpacing: '0.12em', textTransform: 'uppercase', mb: 2 }}>
                NFL · Champions League · Europe's top five leagues
              </Typography>
              <Typography variant="h2" component="h1" sx={{ color: 'white', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.08, mb: 2.5, fontSize: { xs: '2.3rem', md: '3.5rem' }, maxWidth: 620, textWrap: 'balance' }}>
                The real win chance behind every price.
              </Typography>
              <Typography sx={{ color: 'rgba(255,255,255,0.88)', maxWidth: 540, mb: 4, lineHeight: 1.55, fontSize: { xs: '1.05rem', md: '1.2rem' } }}>
                {APP_NAME} puts stats, form and bookmaker odds in one place and turns them into plain win chances, so a bet takes minutes to research instead of an evening.
              </Typography>
              <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', mb: 3 }}>
                <Button variant="contained" size="large" onClick={() => onOpenLeague('nfl')} sx={{ px: 3.5, py: 1.4, borderRadius: 2.5, fontWeight: 700, fontSize: '1rem', boxShadow: '0 6px 20px rgba(0,0,0,0.25)', backgroundColor: '#4a9bdc', color: '#06101c', '&:hover': { backgroundColor: '#6db3ea', boxShadow: '0 8px 24px rgba(0,0,0,0.3)' } }}>
                  <Ico e="🏈" />Open NFL
                </Button>
                <Button variant="outlined" size="large" onClick={() => onOpenLeague('eng.1')} sx={{ px: 3.5, py: 1.4, borderRadius: 2.5, fontWeight: 700, fontSize: '1rem', color: 'white', borderColor: 'rgba(255,255,255,0.7)', backgroundColor: 'rgba(255,255,255,0.1)', '&:hover': { borderColor: 'white', backgroundColor: 'rgba(255,255,255,0.2)' } }}>
                  <Ico e="⚽" />Open Soccer
                </Button>
              </Box>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                {Object.entries(SOCCER_LEAGUES).map(([slug, name]) => (
                  <Chip key={slug} label={name} size="small" onClick={() => onOpenLeague(slug)} sx={{ fontWeight: 600, color: 'rgba(255,255,255,0.95)', border: '1px solid rgba(255,255,255,0.35)', backgroundColor: 'rgba(255,255,255,0.08)', '&:hover': { backgroundColor: 'rgba(255,255,255,0.22)' } }} />
                ))}
              </Box>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5, mt: 3.5, maxWidth: 620 }}>
                {[
                  ['#/race-to-1000', 'Race to 1,000 goals', 'Ronaldo or Messi: who gets there first?'],
                  ['#/road-to-500', 'Road to 500 assists', 'Career assists: who is closest to 500?'],
                ].map(([href, title, text]) => (
                  <Box key={href} component="a" href={href} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1.75, borderRadius: 2.5, textDecoration: 'none', color: 'white', border: '1px solid rgba(124,192,242,0.45)', backgroundColor: 'rgba(74,155,220,0.14)', transition: 'background-color 0.15s ease, border-color 0.15s ease', '&:hover, &:focus-visible': { backgroundColor: 'rgba(74,155,220,0.28)', borderColor: '#7cc0f2', outline: 'none' } }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 800, fontSize: '0.98rem', lineHeight: 1.25 }}>{title}</Typography>
                      <Typography sx={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.78)', lineHeight: 1.35 }}>{text}</Typography>
                    </Box>
                    <Box component="span" aria-hidden="true" sx={{ ml: 'auto', fontSize: '1.3rem', color: '#7cc0f2', lineHeight: 1 }}>→</Box>
                  </Box>
                ))}
              </Box>
            </Box>

            <HeroMatch onOpenLeague={onOpenLeague} />
          </Box>
  );
  return (
    <Box sx={{ pb: 2 }}>
      <Container maxWidth="lg">
        <HomeCarousel intro={intro} />

        <NewsSection league="nfl" title="Trending NFL stories" />
        <NewsSection league="soccer" title="Trending soccer stories" />
        <NewsSection league="nfl" title="NFL videos and highlights" videos />
        <NewsSection league="soccer" title="Soccer videos and highlights" videos />

        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 2, p: { xs: 3, md: 4 }, mb: 5, borderRadius: 3, border: '1px solid rgba(255,255,255,0.1)', background: 'linear-gradient(135deg, rgba(74,155,220,0.16), rgba(255,255,255,0.03))' }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h5" component="h2" sx={{ fontWeight: 800, color: 'white', letterSpacing: '-0.02em', mb: 0.5 }}>New here?</Typography>
            <Typography sx={{ color: 'rgba(255,255,255,0.78)' }}>See what the numbers mean and how a bookmaker price becomes a win chance.</Typography>
          </Box>
          <Button href="#/how-it-works" variant="outlined" sx={{ color: 'white', borderColor: 'rgba(255,255,255,0.4)', fontWeight: 700, px: 3, py: 1, '&:hover': { borderColor: 'white', backgroundColor: 'rgba(255,255,255,0.08)' } }}>How it works</Button>
        </Box>

      </Container>
    </Box>
  );
}
