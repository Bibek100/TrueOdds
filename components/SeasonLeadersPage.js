import React from 'react';
import { Alert, Box, Container, FormControl, MenuItem, Select, Skeleton, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { SOCCER_LEAGUES } from '../services/espn';
import { getSeasonLeaders } from '../services/seasons';
import { getLegends } from '../services/legends';
import RaceTabs from './RaceTabs';

const BLUE = '#4a9bdc';
const eyebrow = { color: '#7cc0f2', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', fontSize: '0.75rem', mb: 1 };
const muted = { color: 'rgba(255,255,255,0.7)' };
const panel = { borderRadius: 3, border: '1px solid rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.04)' };
const plain = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// Photos are held for the players on the goals list; everyone else shows their club crest.
const Faces = React.createContext(new Map());
function Badge({ person }) {
  const faces = React.useContext(Faces);
  const photo = faces.get(plain(person.name));
  if (photo) return <Box component="img" src={photo} alt="" loading="lazy" sx={{ width: 30, height: 30, borderRadius: '50%', objectFit: 'cover', objectPosition: 'top', flexShrink: 0, backgroundColor: '#1b2a41' }} />;
  return person.logo ? <Box component="img" src={person.logo} alt="" loading="lazy" sx={{ width: 22, height: 22, mx: '4px', objectFit: 'contain', flexShrink: 0 }} /> : <Box sx={{ width: 30, flexShrink: 0 }} />;
}

const head = { ...muted, fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' };

// One or more players level at the top of a season's list.
function Leaders({ list, unit }) {
  if (!list?.length) return <Typography sx={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.9rem' }}>Not recorded</Typography>;
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
      <Typography sx={{ color: 'white', fontWeight: 800, fontSize: '1.3rem', minWidth: 34, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }} aria-label={`${list[0].value} ${unit}`}>{list[0].value}</Typography>
      <Box sx={{ minWidth: 0, display: 'grid', rowGap: 0.5 }}>
        {list.map((p) => (
          <Box key={p.name + p.team} sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
            <Badge person={p} />
            <Box sx={{ minWidth: 0 }}>
              <Typography noWrap sx={{ color: 'white', fontWeight: 700, fontSize: '0.95rem', lineHeight: 1.2 }}>{p.name}</Typography>
              <Typography noWrap sx={{ ...muted, fontSize: '0.78rem', lineHeight: 1.2 }}>{[p.team, p.matches && `${p.matches} matches`].filter(Boolean).join(' · ')}</Typography>
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

// A ranked short list for one competition in one season.
function TopList({ title, list, leaders }) {
  const rows = list?.length ? list : leaders;
  return (
    <Box>
      <Typography sx={{ ...head, mb: 1 }}>{title}</Typography>
      {!rows?.length ? <Typography sx={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.9rem' }}>Not recorded</Typography> : rows.map((p, i) => (
        <Box key={p.name + p.team + i} sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.6, borderTop: i ? '1px solid rgba(255,255,255,0.06)' : 0 }}>
          <Badge person={p} />
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography noWrap sx={{ color: 'white', fontWeight: p.value === rows[0].value ? 800 : 600, fontSize: '0.92rem', lineHeight: 1.2 }}>{p.name}</Typography>
            <Typography noWrap sx={{ ...muted, fontSize: '0.76rem', lineHeight: 1.2 }}>{p.team}</Typography>
          </Box>
          <Typography sx={{ color: p.value === rows[0].value ? '#7cc0f2' : 'white', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{p.value}</Typography>
        </Box>
      ))}
    </Box>
  );
}

// The top scorer and top assist provider of every recorded season, by competition.
export default function SeasonLeadersPage() {
  const [state, setState] = React.useState({ loading: true, data: null });
  const [league, setLeague] = React.useState('eng.1');
  const [season, setSeason] = React.useState(null);
  const [faces, setFaces] = React.useState(new Map());
  React.useEffect(() => {
    let cancelled = false;
    getLegends().then((d) => !cancelled && setFaces(new Map((d.players || []).filter((p) => p.photo).map((p) => [plain(p.name), p.photo])))).catch(() => {});
    return () => { cancelled = true; };
  }, []);
  React.useEffect(() => {
    let cancelled = false;
    getSeasonLeaders().then((data) => !cancelled && setState({ loading: false, data })).catch(() => !cancelled && setState({ loading: false, data: null }));
    return () => { cancelled = true; };
  }, []);
  const rows = [...(state.data?.leagues?.[league] || [])].sort((a, b) => b.season - a.season);
  const first = rows[rows.length - 1];
  const all = state.data?.leagues || {};
  const seasons = [...new Set(Object.values(all).flatMap((list) => list.map((r) => r.season)))].sort((a, b) => b - a);
  const picked = season ?? seasons[0];
  const label = (y) => `${y}–${String(y + 1).slice(2)}`;

  return (
    <Faces.Provider value={faces}>
    <Container maxWidth="lg" sx={{ pb: 6 }}>
      <RaceTabs current="season-leaders" />
      <Box sx={{ pt: { xs: 3, md: 4 }, pb: { xs: 3, md: 4 }, maxWidth: 760 }}>
        <Typography sx={eyebrow}>Season by season</Typography>
        <Typography variant="h3" component="h1" sx={{ color: 'white', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, fontSize: { xs: '2rem', md: '3rem' }, mb: 2 }}>Top scorer and top assist, every season.</Typography>
        <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: { xs: '1rem', md: '1.1rem' }, lineHeight: 1.6 }}>
          Who finished each season with the most goals and the most assists, in the Champions League and Europe's five big leagues, back to 1970.
        </Typography>
      </Box>

      {seasons.length > 0 && (
        <Box sx={{ mb: 7 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 2.5 }}>
            <Typography component="h2" sx={{ fontWeight: 800, color: 'white', letterSpacing: '-0.02em', fontSize: { xs: '1.4rem', md: '1.75rem' } }}>Pick a season</Typography>
            <FormControl size="small">
              <Select value={picked} onChange={(e) => setSeason(e.target.value)} inputProps={{ 'aria-label': 'Season' }} MenuProps={{ PaperProps: { sx: { maxHeight: 360 } } }} sx={{ minWidth: 140, color: 'white', fontWeight: 800, backgroundColor: 'rgba(255,255,255,0.07)', '& fieldset': { borderColor: 'rgba(255,255,255,0.25)' }, '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5) !important' }, '& .MuiSvgIcon-root': { color: 'white' } }}>
                {seasons.map((y) => <MenuItem key={y} value={y}>{label(y)}</MenuItem>)}
              </Select>
            </FormControl>
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' }, gap: 2 }}>
            {Object.entries(SOCCER_LEAGUES).map(([slug, name]) => {
              const row = (all[slug] || []).find((r) => r.season === picked);
              return (
                <Box key={slug} sx={{ ...panel, p: 2.5 }}>
                  <Typography sx={{ color: 'white', fontWeight: 800, fontSize: '1.1rem', mb: 2 }}>{name}</Typography>
                  {row ? (
                    <Box sx={{ display: 'grid', rowGap: 2.5 }}>
                      <TopList title="Goals" list={row.scorerList} leaders={row.scorers} />
                      <TopList title="Assists" list={row.assistList} leaders={row.assists} />
                    </Box>
                  ) : <Typography sx={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.9rem' }}>No record for this season.</Typography>}
                </Box>
              );
            })}
          </Box>
        </Box>
      )}

      {rows.length > 0 && <Typography component="h2" sx={{ fontWeight: 800, color: 'white', letterSpacing: '-0.02em', fontSize: { xs: '1.4rem', md: '1.75rem' }, mb: 2 }}>Every season in one competition</Typography>}
      <ToggleButtonGroup size="small" exclusive value={league} onChange={(_, v) => v && setLeague(v)} aria-label="Competition" sx={{ mb: 3, flexWrap: { xs: 'nowrap', md: 'wrap' }, overflowX: { xs: 'auto', md: 'visible' }, maxWidth: '100%', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' }, '& .MuiToggleButton-root': { flexShrink: 0, whiteSpace: 'nowrap', color: 'rgba(255,255,255,0.75)', borderColor: 'rgba(255,255,255,0.2)', fontWeight: 700, px: 2, textTransform: 'none', '&.Mui-selected, &.Mui-selected:hover': { color: '#06101c', backgroundColor: BLUE } } }}>
        {Object.entries(SOCCER_LEAGUES).map(([slug, name]) => <ToggleButton key={slug} value={slug}>{name}</ToggleButton>)}
      </ToggleButtonGroup>

      {state.loading && <Skeleton role="progressbar" aria-label="Loading seasons" variant="rounded" height={420} sx={{ bgcolor: 'rgba(255,255,255,0.08)', borderRadius: 3 }} />}
      {!state.loading && rows.length === 0 && <Alert severity="info" sx={{ borderRadius: 3 }}>Season records are not available just now. Please try again later.</Alert>}

      {rows.length > 0 && (
        <>
          <Box sx={{ ...panel, px: { xs: 1.5, md: 2.5 }, py: 0.5, mb: 3 }}>
            <Box sx={{ display: { xs: 'none', md: 'grid' }, gridTemplateColumns: '110px 1fr 1fr', columnGap: 3, py: 1.5, borderBottom: '1px solid rgba(255,255,255,0.12)' }}>
              <Typography sx={head}>Season</Typography>
              <Typography sx={head}>Top scorer · goals</Typography>
              <Typography sx={head}>Most assists</Typography>
            </Box>
            {rows.map((row, i) => (
              <Box key={row.season} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '110px 1fr 1fr' }, columnGap: 3, rowGap: 1.25, alignItems: 'center', py: 1.75, borderBottom: i < rows.length - 1 ? '1px solid rgba(255,255,255,0.08)' : 0 }}>
                <Typography sx={{ color: 'white', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{row.label}{i === 0 && row.season >= new Date().getFullYear() - 1 ? <Box component="span" sx={{ ...muted, fontWeight: 600, fontSize: '0.75rem', display: 'block' }}>in progress</Box> : null}</Typography>
                <Box><Typography sx={{ ...head, display: { md: 'none' }, mb: 0.5 }}>Top scorer · goals</Typography><Leaders list={row.scorers} unit="goals" /></Box>
                <Box><Typography sx={{ ...head, display: { md: 'none' }, mb: 0.5 }}>Most assists</Typography><Leaders list={row.assists} unit="assists" /></Box>
              </Box>
            ))}
          </Box>
          <Typography sx={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.8rem', lineHeight: 1.6, maxWidth: 820 }}>
            Seasons from 2001–02 come from ESPN's records and show the top five where held. Earlier seasons, back to {first.label}, show the top scorer only, from Wikipedia's season lists; a season is left out when its row could not be read with certainty. Assists were not recorded before the early 2000s, so those seasons say so. Players level on the same number are listed together.
          </Typography>
        </>
      )}
    </Container>
    </Faces.Provider>
  );
}
