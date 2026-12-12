import React from 'react';
import { Alert, Box, Container, FormControl, MenuItem, Select, Skeleton, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { getNflRecords } from '../services/nflRecords';
import RaceTabs from './RaceTabs';

const BLUE = '#4a9bdc';
const eyebrow = { color: '#7cc0f2', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', fontSize: '0.75rem', mb: 1 };
const muted = { color: 'rgba(255,255,255,0.7)' };
const panel = { borderRadius: 3, border: '1px solid rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.04)' };
const h2 = { fontWeight: 800, color: 'white', letterSpacing: '-0.02em', fontSize: { xs: '1.4rem', md: '1.75rem' } };
const head = { ...muted, fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' };
const fmt = (n) => (n === null || n === undefined ? '–' : n.toLocaleString('en-US'));

function Names({ leaders }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      {leaders.map((p) => (
        <Box key={p.name + p.team} sx={{ minWidth: 0 }}>
          <Typography noWrap sx={{ color: 'white', fontWeight: 700, fontSize: '0.98rem', lineHeight: 1.25 }}>{p.name}</Typography>
          <Typography noWrap sx={{ ...muted, fontSize: '0.78rem', lineHeight: 1.25 }}>{p.team}</Typography>
        </Box>
      ))}
    </Box>
  );
}

// Who led the NFL in each category, every season on record.
export default function NflSeasonLeadersPage() {
  const [state, setState] = React.useState({ loading: true, data: null });
  const [season, setSeason] = React.useState(null);
  const [key, setKey] = React.useState('passYds');
  React.useEffect(() => {
    let cancelled = false;
    getNflRecords().then((data) => !cancelled && setState({ loading: false, data })).catch(() => !cancelled && setState({ loading: false, data: null }));
    return () => { cancelled = true; };
  }, []);
  const categories = state.data?.categories || [];
  const all = state.data?.seasons || {};
  const seasons = [...new Set(Object.values(all).flatMap((list) => list.map((r) => r.season)))].sort((a, b) => b - a);
  const picked = season ?? seasons[0];
  const category = categories.find((c) => c.key === key) || categories[0];
  const rows = [...(all[category?.key] || [])].sort((a, b) => b.season - a.season);

  return (
    <Container maxWidth="lg" sx={{ pb: 6 }}>
      <RaceTabs current="nfl-season-leaders" />
      <Box sx={{ pt: { xs: 3, md: 4 }, pb: { xs: 3, md: 4 }, maxWidth: 760 }}>
        <Typography sx={eyebrow}>NFL season by season</Typography>
        <Typography variant="h3" component="h1" sx={{ color: 'white', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, fontSize: { xs: '2rem', md: '3rem' }, mb: 2 }}>Who led the league, every season.</Typography>
        <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: { xs: '1rem', md: '1.1rem' }, lineHeight: 1.6 }}>
          The NFL's leader in passing, rushing, receiving and sacks for every season back to {seasons.length ? seasons[seasons.length - 1] : '1932'}.
        </Typography>
      </Box>

      {state.loading && <Skeleton role="progressbar" aria-label="Loading NFL seasons" variant="rounded" height={420} sx={{ bgcolor: 'rgba(255,255,255,0.08)', borderRadius: 3 }} />}
      {!state.loading && seasons.length === 0 && <Alert severity="info" sx={{ borderRadius: 3 }}>NFL season records are not available just now. Please try again later.</Alert>}

      {seasons.length > 0 && (
        <>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 2.5 }}>
            <Typography component="h2" sx={h2}>Pick a season</Typography>
            <FormControl size="small">
              <Select value={picked} onChange={(e) => setSeason(e.target.value)} inputProps={{ 'aria-label': 'Season' }} MenuProps={{ PaperProps: { sx: { maxHeight: 360 } } }} sx={{ minWidth: 120, color: 'white', fontWeight: 800, backgroundColor: 'rgba(255,255,255,0.07)', '& fieldset': { borderColor: 'rgba(255,255,255,0.25)' }, '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5) !important' }, '& .MuiSvgIcon-root': { color: 'white' } }}>
                {seasons.map((y) => <MenuItem key={y} value={y}>{y}</MenuItem>)}
              </Select>
            </FormControl>
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }, gap: 2, mb: 7 }}>
            {categories.map((c) => {
              const row = (all[c.key] || []).find((r) => r.season === picked);
              return (
                <Box key={c.key} sx={{ ...panel, p: 2.5 }}>
                  <Typography sx={{ ...head, mb: 1.5 }}>{c.label}</Typography>
                  {row ? (
                    <>
                      <Typography sx={{ color: 'white', fontWeight: 800, fontSize: '2rem', lineHeight: 1, letterSpacing: '-0.02em', mb: 1.25, fontVariantNumeric: 'tabular-nums' }}>{fmt(row.value)}</Typography>
                      <Names leaders={row.leaders} />
                    </>
                  ) : <Typography sx={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.9rem' }}>Not recorded this season.</Typography>}
                </Box>
              );
            })}
          </Box>

          <Typography component="h2" sx={{ ...h2, mb: 2 }}>Every season in one category</Typography>
          <ToggleButtonGroup size="small" exclusive value={category.key} onChange={(_, v) => v && setKey(v)} aria-label="Category" sx={{ mb: 3, flexWrap: { xs: 'nowrap', md: 'wrap' }, overflowX: { xs: 'auto', md: 'visible' }, maxWidth: '100%', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' }, '& .MuiToggleButton-root': { flexShrink: 0, whiteSpace: 'nowrap', color: 'rgba(255,255,255,0.75)', borderColor: 'rgba(255,255,255,0.2)', fontWeight: 700, px: 2, textTransform: 'none', '&.Mui-selected, &.Mui-selected:hover': { color: '#06101c', backgroundColor: BLUE } } }}>
            {categories.map((c) => <ToggleButton key={c.key} value={c.key}>{c.label}</ToggleButton>)}
          </ToggleButtonGroup>
          <Box sx={{ ...panel, px: { xs: 1.5, md: 2.5 }, py: 0.5, mb: 3 }}>
            {rows.map((row, i) => (
              <Box key={row.season} sx={{ display: 'grid', gridTemplateColumns: { xs: '56px 70px 1fr', md: '80px 110px 1fr' }, columnGap: 2, alignItems: 'center', py: 1.25, borderBottom: i < rows.length - 1 ? '1px solid rgba(255,255,255,0.08)' : 0 }}>
                <Typography sx={{ color: 'white', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{row.season}</Typography>
                <Typography sx={{ color: '#7cc0f2', fontWeight: 800, fontSize: '1.15rem', fontVariantNumeric: 'tabular-nums' }}>{fmt(row.value)}</Typography>
                <Names leaders={row.leaders} />
              </Box>
            ))}
          </Box>
          <Typography sx={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.8rem', lineHeight: 1.6, maxWidth: 820 }}>
            Regular-season leaders from Wikipedia's yearly lists, which cite Pro Football Reference. Players level on the same number are listed together. Sacks have been an official statistic only since 1982; earlier sack figures are unofficial counts. The season in progress is not listed until it ends.
          </Typography>
        </>
      )}
    </Container>
  );
}
