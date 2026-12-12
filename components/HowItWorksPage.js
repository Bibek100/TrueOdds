import React from 'react';
import Ico from './Ico';
import { Box, Button, Container, Paper, Typography } from '@mui/material';
import { APP_NAME } from '../brand';

const FEATURES = [
  ['🎯', 'Win chances, not just odds', 'Bookmaker prices are converted into a plain percentage for each outcome, with the bookmaker\'s margin removed.'],
  ['📅', 'Matches this week', 'Every upcoming soccer match in a league on one screen: home, draw and away chances, the favourite and the total goals line.'],
  ['🛡️', 'Head-to-head matchup', 'For the next NFL game: win probability, pass and rush defence compared, and offensive and defensive stats with league ranks.'],
  ['📊', 'Game-by-game detail', 'A card for every week or match played: the result, who scored, and the passing, rushing, receiving or match stats.'],
  ['🏆', 'Top scorers', 'Touchdown and goal scorers ranked for each team, with a breakdown of which game each score came in.'],
  ['📈', 'Form and league table', 'Last five results for both sides, head-to-head history, and the full league table with qualification places.'],
];

const STEPS = [
  ['1', 'Pick a league', 'NFL, the Champions League or one of Europe\'s top five leagues.'],
  ['2', 'Pick a match or team', 'Start from this week\'s matches or the table, then open any team.'],
  ['3', 'Compare before you bet', 'Read the win chance, form and stats side by side in one place.'],
];

const EXAMPLE = [
  ['Arsenal', '-160', '61.5%', '59.1%'],
  ['Draw', '+310', '24.4%', '23.4%'],
  ['Bournemouth', '+450', '18.2%', '17.5%'],
];

const eyebrow = { color: '#7cc0f2', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', fontSize: '0.75rem', mb: 1 };
const h2 = { fontWeight: 800, color: 'white', letterSpacing: '-0.02em', fontSize: { xs: '1.4rem', md: '1.75rem' }, mb: 3 };
const tile = { p: 3, borderRadius: 3, border: '1px solid rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.04)' };
const muted = { color: 'rgba(255,255,255,0.72)', fontSize: '0.92rem', lineHeight: 1.6 };

// Explains what the site shows and how a price becomes a win chance.
export default function HowItWorksPage({ onOpenLeague }) {
  return (
    <Container maxWidth="lg" sx={{ pb: 6 }}>
      <Box sx={{ pt: { xs: 4, md: 7 }, pb: { xs: 4, md: 6 }, maxWidth: 760 }}>
        <Typography sx={eyebrow}>How it works</Typography>
        <Typography variant="h3" component="h1" sx={{ color: 'white', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, fontSize: { xs: '2rem', md: '3rem' }, mb: 2 }}>From a bookmaker price to a real win chance.</Typography>
        <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: { xs: '1rem', md: '1.1rem' }, lineHeight: 1.6 }}>
          {APP_NAME} reads the prices, the form and the stats for a game and shows them as plain numbers you can compare in a minute.
        </Typography>
      </Box>

      <Typography component="h2" sx={h2}>Three steps</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: { xs: 2, md: 0 }, mb: 8 }}>
        {STEPS.map(([n, title, text], i) => (
          <Box key={n} sx={{ pr: { md: 4 }, pl: { md: i ? 4 : 0 }, borderLeft: { md: i ? '1px solid rgba(255,255,255,0.12)' : 'none' } }}>
            <Typography sx={{ color: '#4a9bdc', fontWeight: 800, fontSize: '2.2rem', lineHeight: 1, letterSpacing: '-0.03em', mb: 1.5 }}>0{n}</Typography>
            <Typography sx={{ color: 'white', fontWeight: 700, fontSize: '1.1rem', mb: 0.5 }}>{title}</Typography>
            <Typography sx={muted}>{text}</Typography>
          </Box>
        ))}
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '5fr 6fr' }, gap: { xs: 3, md: 6 }, alignItems: 'center', mb: 8 }}>
        <Box>
          <Typography sx={eyebrow}>The maths</Typography>
          <Typography component="h2" sx={{ ...h2, mb: 2 }}>How the win chance is worked out</Typography>
          <Typography sx={{ ...muted, fontSize: '1rem', mb: 1.5 }}>Each price implies a probability. Added together they come to more than 100%, and the extra is the bookmaker's margin.</Typography>
          <Typography sx={{ ...muted, fontSize: '1rem' }}>The three numbers are scaled back to 100%, so you see the chance the market is really pricing.</Typography>
        </Box>
        <Paper elevation={0} sx={{ p: { xs: 2.5, md: 3.5 }, borderRadius: 3, backgroundColor: '#fff', boxShadow: '0 20px 60px rgba(0,0,0,0.35)' }}>
          <Typography sx={{ fontWeight: 800, mb: 2 }}>Arsenal v Bournemouth</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr 1fr 1fr', rowGap: 1.5, alignItems: 'center' }}>
            {['Outcome', 'Price', 'Implied', 'Win chance'].map((h, i) => <Typography key={h} sx={{ fontSize: '0.7rem', fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.06em', textAlign: i ? 'right' : 'left', pb: 1, borderBottom: '1px solid #e6eef7' }}>{h}</Typography>)}
            {EXAMPLE.map(([name, price, implied, fair]) => (
              <React.Fragment key={name}>
                <Typography sx={{ fontWeight: 700 }}>{name}</Typography>
                <Typography sx={{ textAlign: 'right', color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}>{price}</Typography>
                <Typography sx={{ textAlign: 'right', color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}>{implied}</Typography>
                <Typography sx={{ textAlign: 'right', fontWeight: 800, color: '#1f6fb8', fontVariantNumeric: 'tabular-nums' }}>{fair}</Typography>
              </React.Fragment>
            ))}
            <Typography sx={{ fontWeight: 700, pt: 1.5, borderTop: '1px solid #e6eef7', gridColumn: '1 / 3' }}>Total</Typography>
            <Typography sx={{ textAlign: 'right', color: 'text.secondary', pt: 1.5, borderTop: '1px solid #e6eef7', fontVariantNumeric: 'tabular-nums' }}>104.1%</Typography>
            <Typography sx={{ textAlign: 'right', fontWeight: 800, color: '#1f6fb8', pt: 1.5, borderTop: '1px solid #e6eef7', fontVariantNumeric: 'tabular-nums' }}>100%</Typography>
          </Box>
        </Paper>
      </Box>

      <Typography component="h2" sx={h2}>What you get on every page</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: 2, mb: 7 }}>
        {FEATURES.map(([icon, title, text]) => (
          <Box key={title} sx={tile}>
            <Box sx={{ width: 40, height: 40, borderRadius: 2, mb: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#7cc0f2', backgroundColor: 'rgba(74,155,220,0.16)' }}><Ico e={icon} size={22} sx={{ mr: 0 }} /></Box>
            <Typography sx={{ color: 'white', fontWeight: 700, fontSize: '1.05rem', mb: 0.75 }}>{title}</Typography>
            <Typography sx={muted}>{text}</Typography>
          </Box>
        ))}
      </Box>

      <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
        <Button variant="contained" onClick={() => onOpenLeague('nfl')} sx={{ backgroundColor: '#4a9bdc', color: '#06101c', fontWeight: 800, px: 3, py: 1.1, '&:hover': { backgroundColor: '#6db3ea' } }}>Open NFL</Button>
        <Button variant="outlined" onClick={() => onOpenLeague('eng.1')} sx={{ color: 'white', borderColor: 'rgba(255,255,255,0.4)', fontWeight: 700, px: 3, py: 1.1, '&:hover': { borderColor: 'white', backgroundColor: 'rgba(255,255,255,0.08)' } }}>Open Soccer</Button>
      </Box>
    </Container>
  );
}
