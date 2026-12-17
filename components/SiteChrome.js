import React from 'react';
import { Box, Container, Drawer, IconButton, Link, Popover, Typography } from '@mui/material';
import { Close, KeyboardArrowDown, Menu as MenuIcon } from '@mui/icons-material';
import { LEAGUES } from '../services/espn';
import SearchBox from './SearchBox';
import { GROUPS, RACE_PAGES } from './RaceTabs';
import { APP_NAME, C } from '../brand';

// Coaxis Sports Hub colours: near-black with a sky-blue glow.
export const PAGE_BACKGROUND = 'radial-gradient(1200px 560px at 50% -10%, rgba(31,111,184,0.26), transparent 68%), linear-gradient(180deg, #070b14 0%, #0a1120 100%)';

const plainLink = { display: 'inline-flex', alignItems: 'center', gap: 0.75, p: 0, border: 0, background: 'none', font: 'inherit', textDecoration: 'none', whiteSpace: 'nowrap', cursor: 'pointer' };
// The page you are on is marked by a line along the bottom edge of the bar.
const barLink = (on) => ({ ...plainLink, position: 'relative', height: '100%', px: 1.5, fontSize: '0.92rem', fontWeight: 600, color: on ? C.text : C.muted, transition: 'color 0.15s ease', '&:hover': { color: C.text }, '&:focus-visible': { outline: `2px solid ${C.sky}`, outlineOffset: -4, borderRadius: 1 }, '&::after': { content: '""', position: 'absolute', left: 12, right: 12, bottom: -1, height: 3, borderRadius: '3px 3px 0 0', backgroundColor: on ? C.sky : 'transparent' } });

function RecordLinks({ page, onPick }) {
  return GROUPS.map(([sport, tabs]) => (
    <Box key={sport} sx={{ minWidth: 220 }}>
      <Typography sx={{ color: C.text, fontWeight: 800, fontSize: '0.95rem', px: 1.5, mb: 0.5 }}>{sport}</Typography>
      {tabs.map(([key, label]) => <Box key={key} component="a" href={`#/${key}`} onClick={onPick} aria-current={page === key ? 'page' : undefined} sx={{ display: 'block', px: 1.5, py: 1, borderRadius: 1.5, textDecoration: 'none', fontSize: '0.92rem', fontWeight: 600, color: page === key ? C.skyLight : C.muted, '&:hover, &:focus-visible': { color: C.text, backgroundColor: 'rgba(124,192,242,0.12)', outline: 'none' } }}>{label}</Box>)}
    </Box>
  ));
}

// Top bar on every screen: site pages and search above, competitions below.
export function NavBar({ league, page, onSearchPick }) {
  const [anchor, setAnchor] = React.useState(null);
  const [drawer, setDrawer] = React.useState(false);
  const strip = React.useRef(null);
  // On a phone the strip is wider than the screen: bring the chosen competition into view.
  React.useEffect(() => {
    const on = strip.current?.querySelector('[aria-current]');
    if (on) strip.current.scrollLeft = on.offsetLeft - strip.current.offsetLeft - 16;
  }, [league]);
  const pages = [['Home', '#/', !league && !page], ['Slip builder', '#/parlays', page === 'parlays'], ['Track record', '#/accuracy', page === 'accuracy'], ['How it works', '#/how-it-works', page === 'how-it-works']];
  const onRecords = RACE_PAGES.includes(page);
  const link = ([label, href, on]) => <Box key={label} component="a" href={href} aria-current={on ? 'page' : undefined} sx={barLink(on)}>{label}</Box>;
  return (
    <Box component="header" sx={{ position: 'sticky', top: 0, zIndex: 20, backgroundColor: 'rgba(7,11,20,0.94)', backdropFilter: 'blur(14px)' }}>
      <Box sx={{ borderBottom: `1px solid ${C.line}` }}>
        <Container maxWidth="lg" sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.25, md: 3 }, height: { xs: 60, md: 68 } }}>
          <Box component="a" href="#/" aria-label={`${APP_NAME} home`} sx={{ display: 'flex', alignItems: 'center', gap: 1.25, color: C.text, textDecoration: 'none', flexShrink: 0 }}>
            <Box component="img" src={`${process.env.PUBLIC_URL}/coaxis-logo.png`} alt="" sx={{ width: { xs: 36, md: 44 }, height: { xs: 36, md: 44 }, objectFit: 'contain' }} />
            <Box>
              <Typography sx={{ fontWeight: 800, fontSize: { xs: '1.1rem', md: '1.3rem' }, letterSpacing: '-0.03em', lineHeight: 1.1 }}>{APP_NAME.slice(0, 4)}<Box component="span" sx={{ color: C.skyLight }}>{APP_NAME.slice(4)}</Box></Typography>
              <Typography sx={{ display: { xs: 'none', sm: 'block' }, fontSize: '0.7rem', fontWeight: 500, color: C.muted, lineHeight: 1.2 }}>Coaxis Sports Hub</Typography>
            </Box>
          </Box>
          <Box component="nav" aria-label="Site" sx={{ display: { xs: 'none', md: 'flex' }, height: '100%', alignItems: 'center' }}>
            {link(pages[0])}
            <Box component="button" type="button" aria-haspopup="true" aria-expanded={Boolean(anchor)} onClick={(e) => setAnchor(e.currentTarget)} sx={barLink(onRecords)}>Records<KeyboardArrowDown sx={{ fontSize: 18, transition: 'transform 0.15s ease', transform: anchor ? 'rotate(180deg)' : 'none' }} /></Box>
            {pages.slice(1).map(link)}
          </Box>
          <Box sx={{ flex: { xs: 1, md: '0 1 320px' }, minWidth: 0, ml: { md: 'auto' } }}><SearchBox onPick={onSearchPick} /></Box>
          <IconButton aria-label="Open menu" onClick={() => setDrawer(true)} sx={{ display: { md: 'none' }, color: C.text, mr: -1 }}><MenuIcon /></IconButton>
        </Container>
      </Box>

      <Box sx={{ borderBottom: `1px solid ${C.line}`, backgroundColor: 'rgba(22,35,58,0.45)' }}>
        <Container maxWidth="lg">
          <Box ref={strip} component="nav" aria-label="Competitions" sx={{ display: 'flex', height: 46, mx: -1.5, overflowX: 'auto', overflowY: 'hidden', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
            {Object.entries(LEAGUES).map(([slug, l]) => (
              <Box key={slug} component="a" href={`#/league/${slug}`} aria-current={league === slug ? 'page' : undefined} sx={{ ...barLink(league === slug), fontSize: '0.86rem', flexShrink: 0 }}>
                <Box component="img" src={l.logo} alt="" sx={{ width: 20, height: 20, objectFit: 'contain' }} />{l.name}
              </Box>
            ))}
          </Box>
        </Container>
      </Box>

      <Popover open={Boolean(anchor)} anchorEl={anchor} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }} slotProps={{ paper: { sx: { p: 2, mt: 0.5, borderRadius: 2.5, backgroundColor: C.raised, backgroundImage: 'none', border: `1px solid ${C.lineStrong}`, boxShadow: '0 24px 60px rgba(0,0,0,0.6)' } } }}>
        <Box component="nav" aria-label="Records" sx={{ display: 'flex', gap: 2 }}><RecordLinks page={page} onPick={() => setAnchor(null)} /></Box>
      </Popover>
      <Drawer anchor="right" open={drawer} onClose={() => setDrawer(false)} slotProps={{ paper: { sx: { width: 300, maxWidth: '88vw', p: 2, backgroundColor: C.surface, backgroundImage: 'none' } } }}>
        <IconButton aria-label="Close menu" onClick={() => setDrawer(false)} sx={{ alignSelf: 'flex-end', color: C.text }}><Close /></IconButton>
        <Box component="nav" aria-label="Site" sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <Box>{pages.map(([label, href, on]) => <Box key={label} component="a" href={href} onClick={() => setDrawer(false)} aria-current={on ? 'page' : undefined} sx={{ display: 'block', px: 1.5, py: 1.25, fontSize: '1.05rem', fontWeight: 700, textDecoration: 'none', color: on ? C.skyLight : C.text }}>{label}</Box>)}</Box>
          <RecordLinks page={page} onPick={() => setDrawer(false)} />
        </Box>
      </Drawer>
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
