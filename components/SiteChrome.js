import React from 'react';
import { Box, Button, Container, Link, Typography } from '@mui/material';
import { SOCCER_LEAGUES } from '../services/espn';
import SearchBox from './SearchBox';
import { RACE_PAGES } from './RaceTabs';
import { APP_NAME } from '../brand';

// Coaxis Sports Hub colours: near-black with a sky-blue glow.
export const PAGE_BACKGROUND = 'radial-gradient(1100px 620px at 12% -8%, rgba(74,155,220,0.34), transparent 62%), radial-gradient(900px 560px at 100% 4%, rgba(31,111,184,0.24), transparent 60%), linear-gradient(180deg, #0a0f1a 0%, #0d1626 100%)';

export function Logo({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.6)" strokeWidth="2" />
      <rect x="14" y="34" width="9" height="16" rx="2.5" fill="#fff" opacity=".75" />
      <rect x="27.5" y="24" width="9" height="26" rx="2.5" fill="#fff" opacity=".9" />
      <rect x="41" y="14" width="9" height="36" rx="2.5" fill="#fff" />
    </svg>
  );
}

// Top bar shown on every screen.
export function NavBar({ league, page, onHome, onOpenLeague, onSearchPick }) {
  const links = [
    ['Home', !league && !page, onHome],
    ['NFL', league === 'nfl', () => onOpenLeague('nfl')],
    ['Soccer', league in SOCCER_LEAGUES, () => onOpenLeague(league in SOCCER_LEAGUES ? league : 'eng.1')],
    ['Races & records', RACE_PAGES.includes(page), () => { window.location.hash = '#/race-to-1000'; }],
    ['Track record', page === 'accuracy', () => { window.location.hash = '#/accuracy'; }],
    ['How it works', page === 'how-it-works', () => { window.location.hash = '#/how-it-works'; }],
  ];
  return (
    <Box component="header" sx={{ position: 'sticky', top: 0, zIndex: 10, backgroundColor: 'rgba(8, 12, 22, 0.82)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
      <Container maxWidth="lg" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: { xs: 'wrap', md: 'nowrap' }, columnGap: 2, rowGap: 1, py: 1 }}>
        <Box onClick={onHome} sx={{ display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer', color: 'white', minWidth: 0 }}>
          <Box component="img" src={`${process.env.PUBLIC_URL}/coaxis-logo.png`} alt="Coaxis Sports Hub" sx={{ width: 40, height: 40, objectFit: 'contain' }} />
          <Box sx={{ lineHeight: 1 }}>
            <Typography sx={{ fontWeight: 800, fontSize: '1.05rem', letterSpacing: '-0.01em', whiteSpace: 'nowrap', lineHeight: 1.15 }}>{APP_NAME}</Typography>
            <Typography sx={{ display: { xs: 'none', sm: 'block' }, fontSize: '0.68rem', fontWeight: 600, color: 'rgba(255,255,255,0.6)', whiteSpace: 'nowrap', lineHeight: 1.15 }}>by Coaxis Sports Hub</Typography>
          </Box>
        </Box>
        <Box sx={{ order: { xs: 2, md: 0 }, flex: { xs: 1, md: 'none' }, minWidth: 0, width: { md: 280 }, ml: { md: 'auto' } }}>
          <SearchBox onPick={onSearchPick} />
        </Box>
        <Box component="nav" sx={{ display: 'flex', gap: 0.5, overflowX: 'auto', order: { xs: 4, md: 0 }, width: { xs: '100%', md: 'auto' }, scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' }, maskImage: { xs: 'linear-gradient(90deg, #000 88%, transparent)', md: 'none' } }}>
          {links.map(([label, active, onClick]) => (
            <Button key={label} size="small" onClick={onClick} aria-current={active ? 'page' : undefined} sx={{ color: 'white', fontWeight: 700, px: { xs: 1, sm: 2 }, whiteSpace: 'nowrap', flexShrink: 0, borderRadius: 2, backgroundColor: active ? 'rgba(74,155,220,0.28)' : 'transparent', '&:hover': { backgroundColor: 'rgba(255,255,255,0.14)' } }}>
              {label}
            </Button>
          ))}
        </Box>
      </Container>
    </Box>
  );
}

const linkSx = { color: 'white', fontWeight: 700, textDecorationColor: 'rgba(255,255,255,0.6)' };

export function Footer() {
  return (
    <Box component="footer" sx={{ borderTop: '1px solid rgba(255,255,255,0.18)', mt: 4, py: 3 }}>
      <Container maxWidth="lg">
        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.9)', textAlign: 'center' }}>
          Scores, stats and odds come from ESPN's public feeds. This site is not affiliated with ESPN or any bookmaker.
        </Typography>
        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.9)', textAlign: 'center', mt: 0.5 }}>
          Information only, not betting advice. For adults of legal betting age where you live. Bet only what you can afford to lose.
        </Typography>
        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.9)', textAlign: 'center', mt: 1.5 }}>
          Gambling problem? In the US call or text 1-800-GAMBLER
          {' · '}<Link href="https://www.ncpgambling.org/help-treatment/" target="_blank" rel="noopener" sx={linkSx}>National Council on Problem Gambling</Link>
          {' · '}<Link href="https://www.begambleaware.org/" target="_blank" rel="noopener" sx={linkSx}>BeGambleAware (UK)</Link>
        </Typography>
        <Typography variant="body2" sx={{ textAlign: 'center', mt: 1.5 }}>
          <Box component="span" sx={{ color: 'rgba(255,255,255,0.7)' }}>{APP_NAME} is a Coaxis Sports Hub product{'  ·  '}</Box><Link href="#/privacy" sx={linkSx}>Privacy</Link>{'  ·  '}<Link href="#/terms" sx={linkSx}>Terms</Link>
        </Typography>
      </Container>
    </Box>
  );
}
