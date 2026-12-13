import React from 'react';
import { Box, Button, Container, Typography } from '@mui/material';
import { APP_NAME, C } from '../brand';
import NewsSection from './NewsSection';
import HomeCarousel from './HomeCarousel';
import { lead, primary, secondary, title } from './heroStyles';
import HeroMatch from './HeroMatch';
import MatchBoard from './MatchBoard';
import PhotoPanel from './PhotoPanel';

export default function HomePage({ onOpenTeam }) {
  const toMatches = () => document.getElementById('matches')?.scrollIntoView({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const intro = (
    <PhotoPanel photo="old-trafford.jpg" focus="center 60%" credit="Photo: Daniel, CC BY 2.0, colours adjusted">
      <Box sx={{ height: '100%', p: { xs: 3, md: 6 }, pb: { xs: 5, md: 6 }, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.1fr 0.9fr' }, gap: { xs: 3.5, md: 7 }, alignItems: 'center' }}>
        <Box>
          <Typography variant="h2" component="h1" sx={{ ...title, fontSize: { xs: '2.2rem', md: '3.5rem' }, maxWidth: 620 }}>The real win chance behind every price.</Typography>
          <Typography sx={lead}>{APP_NAME} takes the bookmaker's margin out of the odds for the NFL, the Champions League and Europe's five biggest leagues, then sets the stats and form beside them.</Typography>
          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
            <Button variant="contained" onClick={toMatches} sx={primary}>See this week's matches</Button>
            <Button variant="outlined" href="#/how-it-works" sx={secondary}>How it works</Button>
          </Box>
        </Box>
        <HeroMatch onOpenTeam={onOpenTeam} />
      </Box>
    </PhotoPanel>
  );
  return (
    <Box sx={{ pb: 2 }}>
      <Container maxWidth="lg">
        <HomeCarousel intro={intro} />
        <MatchBoard title="This week's win chances" onOpenTeam={onOpenTeam} />

        <NewsSection league="nfl" title="Trending NFL stories" />
        <NewsSection league="soccer" title="Trending soccer stories" />
        <NewsSection league="nfl" title="NFL videos and highlights" videos />
        <NewsSection league="soccer" title="Soccer videos and highlights" videos />

        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 2, p: { xs: 3, md: 4 }, mb: 5, borderRadius: 3, border: `1px solid ${C.line}`, backgroundColor: C.surface }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h5" component="h2" sx={{ fontWeight: 800, color: C.text, letterSpacing: '-0.02em', mb: 0.5 }}>New here?</Typography>
            <Typography sx={{ color: C.muted }}>See what the numbers mean and how a bookmaker price becomes a win chance.</Typography>
          </Box>
          <Button href="#/how-it-works" variant="outlined" sx={secondary}>How it works</Button>
        </Box>
      </Container>
    </Box>
  );
}
