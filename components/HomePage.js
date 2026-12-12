import React from 'react';
import Ico from './Ico';
import { Box, Button, Chip, Container, Fade, Paper, Typography } from '@mui/material';
import { APP_NAME } from '../brand';
import { SOCCER_LEAGUES } from '../services/espn';
import NewsSection from './NewsSection';
import RaceTeaser from './RaceTeaser';

const EXAMPLE = [
  ['Arsenal', '-160', '61.5%', '59.1%'],
  ['Draw', '+310', '24.4%', '23.4%'],
  ['Bournemouth', '+450', '18.2%', '17.5%'],
];

export default function HomePage({ onOpenLeague }) {
  return (
    <Box sx={{ pb: 2 }}>
      <Container maxWidth="lg">
        <Fade in timeout={800}>
          <Box sx={{ pt: { xs: 5, md: 9 }, pb: { xs: 6, md: 9 }, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.15fr 0.85fr' }, gap: { xs: 4, md: 7 }, alignItems: 'center' }}>
            <Box>
              <Typography sx={{ color: '#7cc0f2', fontWeight: 700, fontSize: '0.8rem', letterSpacing: '0.12em', textTransform: 'uppercase', mb: 2 }}>
                NFL · Champions League · Europe's top five leagues
              </Typography>
              <Typography variant="h2" component="h1" sx={{ color: 'white', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.08, mb: 2.5, fontSize: { xs: '2.3rem', md: '3.5rem' } }}>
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
            </Box>

            <Paper elevation={0} sx={{ borderRadius: 3, background: '#fff', boxShadow: '0 24px 60px rgba(0,0,0,0.28)', p: { xs: 2.5, md: 3.5 } }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2.5 }}>
                <Typography sx={{ fontWeight: 800 }}>Arsenal v Bournemouth</Typography>
                <Chip label="Example" size="small" sx={{ fontWeight: 700, color: '#1565c0', backgroundColor: '#e3f0fb' }} />
              </Box>
              {EXAMPLE.map(([name, price, , fair], i) => (
                <Box key={name} sx={{ mb: 2.25 }}>
                  <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 0.75 }}>
                    <Typography sx={{ fontWeight: 700, flex: 1 }}>{name}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>{price}</Typography>
                    <Typography sx={{ fontWeight: 800, width: 62, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{fair}</Typography>
                  </Box>
                  <Box sx={{ height: 8, borderRadius: 4, backgroundColor: '#e6eef7', overflow: 'hidden' }}>
                    <Box sx={{ height: '100%', width: fair, borderRadius: 4, background: i === 0 ? 'linear-gradient(90deg, #4a9bdc 0%, #1f6fb8 100%)' : '#a9cdec' }} />
                  </Box>
                </Box>
              ))}
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', pt: 1.5, borderTop: '1px solid #e6eef7' }}>
                Bookmaker prices add up to 104.1%. With the margin removed, the win chances add up to 100%.
              </Typography>
            </Paper>
          </Box>
        </Fade>

        <RaceTeaser />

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
