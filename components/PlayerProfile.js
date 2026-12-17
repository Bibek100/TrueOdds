import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Alert, Box, Button, Dialog, IconButton, Skeleton, Typography, useMediaQuery } from '@mui/material';
import CloseRounded from '@mui/icons-material/CloseRounded';
import { C } from '../brand';
import { darkLogo } from '../utils/logos';
import { getPlayerProfile } from '../services/players';

// Any player name on the site can open this overlay: wrap the app in
// PlayerProvider, then render names with <PlayerName> (or call usePlayer()).
const Ctx = createContext(() => {});
export const usePlayer = () => useContext(Ctx);

const TONE = { W: C.good, L: C.bad, D: C.muted, T: C.muted };
const num = { fontVariantNumeric: 'tabular-nums' };
const fmt = (v, d = 0) => (v === null || v === undefined ? '–' : v.toLocaleString('en-US', { maximumFractionDigits: d }));
const day = (iso) => (iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '');

export function PlayerProvider({ children }) {
  const [who, setWho] = useState(null);
  const open = useCallback((p) => p?.id && setWho({ ...p, id: String(p.id) }), []);
  return (
    <Ctx.Provider value={open}>
      {children}
      <PlayerDialog who={who} onClose={() => setWho(null)} />
    </Ctx.Provider>
  );
}

// A player's name that opens their profile. Without an id it is plain text.
export function PlayerName({ id, name, sport, league, sx, children }) {
  const open = usePlayer();
  if (!id) return <Box component="span" sx={sx}>{children || name}</Box>;
  return (
    <Box
      component="button"
      type="button"
      onClick={(e) => { e.stopPropagation(); open({ id, name, sport, league }); }}
      aria-label={`${name}: open player profile`}
      sx={{ p: 0, m: 0, border: 0, background: 'none', color: 'inherit', font: 'inherit', fontWeight: 'inherit', textAlign: 'left', cursor: 'pointer', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'inherit', textDecoration: 'underline', textDecorationColor: 'transparent', textUnderlineOffset: 3, transition: 'text-decoration-color .15s', '&:hover, &:focus-visible': { textDecorationColor: C.skyLight, color: C.skyLight, outline: 'none' }, ...sx }}
    >
      {children || name}
    </Box>
  );
}

function Photo({ p, size }) {
  const [broken, setBroken] = useState(false);
  const initials = p.name.split(' ').map((w) => w[0]).slice(0, 2).join('');
  return (
    <Box sx={{ width: size, height: size, flexShrink: 0, borderRadius: '50%', overflow: 'hidden', display: 'grid', placeItems: 'center', backgroundColor: C.raised, border: `1px solid ${C.lineStrong}`, color: C.muted, fontWeight: 800, fontSize: size / 3 }}>
      {p.photo && !broken
        ? <Box component="img" src={p.photo} alt="" onError={() => setBroken(true)} sx={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }} />
        : initials}
    </Box>
  );
}

// The main number over the latest games, oldest on the left, one bar a game.
// Games where the player scored carry a green badge with the count.
function FormChart({ p }) {
  const games = p.games.filter((g) => g.main !== null).slice(0, 10).reverse();
  if (games.length < 2) return null;
  const max = Math.max(...games.map((g) => g.main), 1);
  const H = 120;
  return (
    <Box component="section" aria-label="Recent form" sx={{ mt: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap', mb: 1.5 }}>
        <Typography component="h3" sx={{ fontWeight: 800, fontSize: '1rem' }}>Form: {p.main.label}, last {games.length} games</Typography>
        <Typography sx={{ color: C.muted, fontSize: '0.84rem', ...num }}>
          Last 5 avg <Box component="b" sx={{ color: C.text }}>{fmt(p.last5, 1)}</Box> · Season avg <Box component="b" sx={{ color: C.text }}>{fmt(p.seasonAvg, 1)}</Box>
        </Typography>
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${games.length}, minmax(0, 1fr))`, gap: { xs: 0.5, sm: 1 }, alignItems: 'end' }}>
        {games.map((g) => (
          <Box key={g.id} title={`${day(g.date)} ${g.home ? 'vs' : '@'} ${g.opponent}: ${fmt(g.main)} ${p.main.label.toLowerCase()}${g.scored ? `, ${g.scored} ${p.scoreWord}${g.scored > 1 ? 's' : ''}` : ''}`} sx={{ minWidth: 0, textAlign: 'center' }}>
            <Box sx={{ height: 18, mb: 0.25 }}>
              {g.scored > 0 && <Box component="span" sx={{ display: 'inline-block', minWidth: 18, px: 0.4, borderRadius: 1, backgroundColor: C.good, color: C.ink, fontSize: '0.7rem', fontWeight: 800, lineHeight: '16px' }}>{g.scored}</Box>}
            </Box>
            <Typography sx={{ fontSize: '0.74rem', fontWeight: 700, ...num, mb: 0.25 }}>{fmt(g.main)}</Typography>
            <Box sx={{ height: H, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
              <Box sx={{ width: '62%', maxWidth: 26, height: `${Math.max(2, (Math.max(0, g.main) / max) * H)}px`, borderRadius: '4px 4px 0 0', backgroundColor: C.sky }} />
            </Box>
            <Box sx={{ borderTop: `1px solid ${C.lineStrong}`, pt: 0.5 }}>
              <Typography noWrap sx={{ fontSize: '0.7rem', fontWeight: 700 }}>{g.opponent}</Typography>
              <Typography noWrap sx={{ fontSize: '0.66rem', fontWeight: 700, color: TONE[g.result] || C.muted }}>{g.result || ''}</Typography>
            </Box>
          </Box>
        ))}
      </Box>
      <Typography sx={{ color: C.muted, fontSize: '0.76rem', mt: 1 }}>
        Oldest on the left.{p.canScore ? ` A green badge shows the ${p.scoreWord === 'TD' ? 'touchdowns' : 'goals'} scored in that game.` : ''}
      </Typography>
    </Box>
  );
}

function GameLog({ p }) {
  if (!p.games.length) return null;
  const soccer = p.sport !== 'nfl';
  const cell = { px: 1, py: 0.75, borderBottom: `1px solid ${C.line}`, whiteSpace: 'nowrap', fontSize: '0.84rem', textAlign: 'right', ...num };
  return (
    <Box component="section" aria-label="Game log" sx={{ mt: 3 }}>
      <Typography component="h3" sx={{ fontWeight: 800, fontSize: '1rem', mb: 1 }}>Every game this season</Typography>
      <Box sx={{ overflowX: 'auto', border: `1px solid ${C.line}`, borderRadius: 2, scrollbarWidth: 'thin', scrollbarColor: `${C.faint} transparent` }}>
        <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', '& tbody tr:last-of-type td': { borderBottom: 0 }, '& tbody tr:hover': { backgroundColor: C.raised } }}>
          <Box component="thead" sx={{ backgroundColor: C.raised }}>
            <tr>
              <Box component="th" sx={{ ...cell, textAlign: 'left', color: C.muted, fontWeight: 600 }}>{soccer ? 'Date' : 'Wk'}</Box>
              <Box component="th" sx={{ ...cell, textAlign: 'left', color: C.muted, fontWeight: 600 }}>Opponent</Box>
              <Box component="th" sx={{ ...cell, textAlign: 'left', color: C.muted, fontWeight: 600 }}>Result</Box>
              {p.columns.map((c) => <Box component="th" key={c.name} sx={{ ...cell, color: C.muted, fontWeight: 600 }}>{c.label}</Box>)}
            </tr>
          </Box>
          <tbody>
            {p.games.map((g) => (
              <tr key={g.id}>
                <Box component="td" sx={{ ...cell, textAlign: 'left', color: C.muted }}>{soccer || !g.week ? day(g.date) : g.week}</Box>
                <Box component="td" sx={{ ...cell, textAlign: 'left' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                    <Box component="span" sx={{ color: C.muted, width: 18 }}>{g.home ? 'vs' : '@'}</Box>
                    {g.opponentLogo && <Box component="img" {...darkLogo(g.opponentLogo)} alt="" loading="lazy" sx={{ width: 18, height: 18, objectFit: 'contain' }} />}
                    <Box component="span" sx={{ fontWeight: 700 }}>{g.opponent}</Box>
                    {soccer && g.competition && <Box component="span" sx={{ color: C.muted, fontSize: '0.74rem' }}>{g.competition}</Box>}
                  </Box>
                </Box>
                <Box component="td" sx={{ ...cell, textAlign: 'left', fontWeight: 700, color: TONE[g.result] || C.muted }}>{g.result} {g.score}</Box>
                {p.columns.map((c) => <Box component="td" key={c.name} sx={{ ...cell, fontWeight: c.name === p.main?.name ? 700 : 400 }}>{g.stats[c.name] ?? '–'}</Box>)}
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
    </Box>
  );
}

function PlayerDialog({ who, onClose }) {
  const phone = useMediaQuery((t) => t.breakpoints.down('sm'));
  const [state, setState] = useState({ loading: true });

  useEffect(() => {
    if (!who) return undefined;
    let off = false;
    setState({ loading: true });
    getPlayerProfile(who)
      .then((data) => !off && setState({ data }))
      .catch(() => !off && setState({ error: true }));
    return () => { off = true; };
  }, [who]);

  const p = state.data;
  const teamHref = useMemo(() => (p?.team ? `#/league/${p.league}/team/${p.team.id}` : null), [p]);

  return (
    <Dialog
      open={Boolean(who)}
      onClose={onClose}
      fullScreen={phone}
      maxWidth="md"
      fullWidth
      aria-labelledby="player-title"
      slotProps={{ paper: { sx: { backgroundColor: C.ink, backgroundImage: 'none', color: C.text, border: { sm: `1px solid ${C.lineStrong}` }, borderRadius: { xs: 0, sm: 3 } } }, backdrop: { sx: { backgroundColor: 'rgba(3,8,18,0.72)', backdropFilter: 'blur(3px)' } } }}
    >
      <Box sx={{ position: 'sticky', top: 0, zIndex: 1, display: 'flex', alignItems: 'center', gap: 2, px: { xs: 2, sm: 3 }, py: 2, backgroundColor: C.surface, borderBottom: `1px solid ${C.line}` }}>
        {p ? <Photo p={p} size={phone ? 64 : 84} /> : <Skeleton variant="circular" width={phone ? 64 : 84} height={phone ? 64 : 84} />}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography id="player-title" component="h2" sx={{ fontWeight: 800, fontSize: { xs: '1.25rem', sm: '1.6rem' }, lineHeight: 1.15, letterSpacing: '-0.02em' }}>{p?.name || who?.name}</Typography>
          {p && (
            <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 0.75, mt: 0.5, color: C.muted, fontSize: '0.9rem' }}>
              {p.team?.logo && <Box component="img" {...darkLogo(p.team.logo)} alt="" sx={{ width: 20, height: 20, objectFit: 'contain' }} />}
              <span>{[p.jersey && `#${p.jersey}`, p.position, p.team?.name].filter(Boolean).join(' · ')}</span>
              {p.status && <Box component="span" sx={{ ml: 0.5, px: 0.75, borderRadius: 1, border: `1px solid ${C.bad}`, color: C.bad, fontSize: '0.74rem', fontWeight: 700 }}>{p.status}</Box>}
            </Box>
          )}
        </Box>
        <IconButton onClick={onClose} aria-label="Close player profile" sx={{ color: C.text, alignSelf: 'flex-start', border: `1px solid ${C.line}` }}><CloseRounded /></IconButton>
      </Box>

      <Box sx={{ px: { xs: 2, sm: 3 }, py: 2.5, overflowY: 'auto' }}>
        {state.loading && <><Skeleton height={28} width="60%" /><Skeleton variant="rounded" height={84} sx={{ mt: 2 }} /><Skeleton variant="rounded" height={180} sx={{ mt: 3 }} /></>}
        {state.error && <Alert severity="error" sx={{ borderRadius: 2 }}>Could not load this player's profile. Try again in a moment.</Alert>}
        {p && (
          <>
            {p.bio.length > 0 && <Typography sx={{ color: C.muted, fontSize: '0.88rem' }}>{p.bio.join(' · ')}</Typography>}

            {p.summary.length > 0 && (
              <Box component="section" aria-label="Season so far" sx={{ mt: 2 }}>
                {p.season && <Typography sx={{ color: C.muted, fontSize: '0.78rem', fontWeight: 600, mb: 0.75 }}>{p.season}</Typography>}
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: `repeat(${p.summary.length}, minmax(0, 1fr))` }, gap: 1 }}>
                  {p.summary.map((s) => (
                    <Box key={s.label} sx={{ p: 1.5, borderRadius: 2, backgroundColor: C.surface, border: `1px solid ${C.line}` }}>
                      <Typography noWrap sx={{ color: C.muted, fontSize: '0.78rem', fontWeight: 600 }}>{s.label}</Typography>
                      <Typography sx={{ fontWeight: 800, fontSize: '1.5rem', lineHeight: 1.2, ...num }}>{s.value}</Typography>
                      {s.rank && <Typography sx={{ color: C.skyLight, fontSize: '0.76rem', fontWeight: 700 }}>{s.rank} in the {p.sport === 'nfl' ? 'NFL' : 'league'}</Typography>}
                    </Box>
                  ))}
                </Box>
              </Box>
            )}

            {p.main && <FormChart p={p} />}
            <GameLog p={p} />
            {!p.games.length && <Typography sx={{ color: C.muted, mt: 3 }}>No games played this season yet.</Typography>}

            {teamHref && (
              <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
                <Button href={teamHref} onClick={onClose} variant="outlined" sx={{ borderColor: C.lineStrong, color: C.text, fontWeight: 700, borderRadius: 2 }}>{p.team.name} team page ›</Button>
              </Box>
            )}
          </>
        )}
      </Box>
    </Dialog>
  );
}
