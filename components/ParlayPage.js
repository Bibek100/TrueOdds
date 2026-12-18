import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Box, Container, LinearProgress, Typography } from '@mui/material';
import { C } from '../brand';
import { getNflLeaders, getUpcoming } from '../services/espn';
import { getPlayerProfile } from '../services/players';
import { playerLegs, FORM_GAMES } from '../utils/slips';
import { Leg, loadModel, LongShots, ModelNote, NearestNote, priceOf, SlipCard, SlipControls, slipsFor, useAppOdds, useSlipSettings, withAppOdds } from './Slips';

// Without a model file: this season's yardage leaders whose team plays this
// week, priced from their hit rate over recent games.
async function loadLegs(onProgress) {
  const model = await loadModel();
  if (model) return model;
  const [games, leaders] = await Promise.all([getUpcoming('nfl'), getNflLeaders()]);
  const gameOf = new Map();
  games.forEach((g) => { gameOf.set(g.home.id, g); gameOf.set(g.away.id, g); });
  const take = { passingYards: 14, rushingYards: 24, receivingYards: 36, totalTouchdowns: 30 };
  const seen = new Set();
  const players = [];
  leaders.lists.filter((l) => take[l.key]).forEach((l) => l.rows.slice(0, take[l.key]).forEach((r) => {
    if (!gameOf.has(r.teamId) || seen.has(r.id)) return;
    seen.add(r.id);
    players.push(r);
  }));

  const profiles = [];
  for (let i = 0; i < players.length; i += 6) {
    const batch = await Promise.all(players.slice(i, i + 6).map((r) => getPlayerProfile({ sport: 'nfl', id: r.id }).then((p) => ({ p, teamId: r.teamId })).catch(() => null)));
    profiles.push(...batch.filter(Boolean));
    onProgress(Math.min(1, (i + 6) / Math.max(1, players.length)));
  }

  const legs = [];
  profiles.forEach(({ p, teamId }) => {
    const g = gameOf.get(teamId);
    const opp = g.home.id === teamId ? g.away : g.home;
    playerLegs(p, g).forEach((l) => legs.push({ ...l, opponent: opp.abbr, home: g.home.id === teamId, date: g.date, teamLogo: (g.home.id === teamId ? g.home : g.away).logo }));
  });
  return { games, legs, source: 'form' };
}

// Suggested NFL player-prop slips for a chosen payout: from the TrueOdds model
// when its weekly file is published, otherwise from players' recent hit rates.
export default function ParlayPage() {
  const [state, setState] = useState({ loading: true, progress: 0 });
  const settings = useSlipSettings();
  const { target, legs: legCount } = settings;

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let off = false;
    loadLegs((progress) => !off && setState((s) => ({ ...s, progress })))
      .then((data) => !off && setState({ data }))
      .catch(() => !off && setState({ error: true }));
    // Live: every minute games that have kicked off drop out; every 15 minutes
    // the latest predictions are fetched again (kept only if the fetch works).
    const tick = setInterval(() => setNow(Date.now()), 60 * 1000);
    const refresh = setInterval(() => {
      loadLegs(() => {}).then((data) => !off && data?.legs?.length && setState({ data })).catch(() => {});
    }, 15 * 60 * 1000);
    return () => { off = true; clearInterval(tick); clearInterval(refresh); };
  }, []);

  const loaded = state.data;
  // Only games still to kick off.
  const data = useMemo(() => {
    if (!loaded) return null;
    const live = (l) => new Date(l.date).getTime() > now;
    const legs = loaded.legs.filter(live);
    return { ...loaded, legs, longShots: (loaded.longShots || []).filter(live), games: [...new Set(legs.map((l) => l.gameId))] };
  }, [loaded, now]);
  const { markets } = settings;
  const price = priceOf(settings, data);
  const appOdds = useAppOdds();
  // Legs at the chosen book's real prices, or the model's fair prices.
  const pool = useMemo(() => {
    if (!data) return [];
    const legs = price === 'fair' || !data.priced ? data.legs : data.priced(price).filter((l) => new Date(l.date).getTime() > now);
    return withAppOdds(legs, appOdds);
  }, [data, price, now, appOdds]);
  const shots = useMemo(() => withAppOdds(data?.longShots || [], appOdds), [data, appOdds]);
  const result = useMemo(() => (data ? slipsFor(pool, { target, legs: legCount, markets }, { lift: data.lift }) : { slips: [] }), [data, pool, target, legCount, markets]);
  const { slips } = result;
  const strongest = useMemo(() => [...(data?.legs || [])].sort((a, b) => b.p - a.p).slice(0, 12), [data]);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 }, color: C.text }}>
      <Typography variant="h3" component="h1" sx={{ fontWeight: 800, color: C.text, mb: 1, fontSize: { xs: '2rem', md: '2.8rem' }, letterSpacing: '-0.03em' }}>Slip builder</Typography>
      <Typography sx={{ color: C.muted, maxWidth: 760, mb: 3 }}>
        Pick a payout, how many legs and which markets, alone or combined, and get the likeliest NFL player-prop parlays for this week.
      </Typography>
      {data?.source === 'model' && <ModelNote tested={data.tested} />}

      <Box sx={{ mb: 3 }}><SlipControls settings={settings} books={data?.books || []} /></Box>

      {state.loading && (
        <Box sx={{ maxWidth: 480 }}>
          <Typography sx={{ color: C.muted, mb: 1, fontSize: '0.9rem' }}>Reading recent games for this week's players…</Typography>
          <LinearProgress variant="determinate" value={Math.round(state.progress * 100)} sx={{ height: 6, borderRadius: 3, backgroundColor: C.raised, '& .MuiLinearProgress-bar': { backgroundColor: C.sky } }} />
        </Box>
      )}
      {state.error && <Alert severity="error" sx={{ borderRadius: 2 }}>Could not load this week's games. Try again in a moment.</Alert>}
      {data && data.games.length === 0 && <Alert severity="info" sx={{ borderRadius: 2 }}>Every game this week has kicked off. New slips appear when next week's games are added.</Alert>}
      {data && data.games.length > 0 && (
        <Typography sx={{ color: C.muted, fontSize: '0.84rem', mb: 1.5 }}>
          {data.games.length} {data.games.length === 1 ? 'game' : 'games'} still to play. Games drop out of the slips the moment they kick off.
        </Typography>
      )}

      {data && data.games.length > 0 && (
        <>
          <NearestNote result={result} settings={settings} />
          {slips.length === 0
            ? <Alert severity="info" sx={{ borderRadius: 2 }}>No {legCount === 'auto' ? '' : `${legCount}-leg `}slip with these markets reaches {target}× without stretching. Try another payout, leg count or more markets.</Alert>
            : (
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: `repeat(${Math.min(slips.length, 3)}, minmax(0, 1fr))` }, gap: 2 }}>
                {slips.map((s, i) => <SlipCard key={s.legs.map((l) => l.id).join()} slip={s} index={i} />)}
              </Box>
            )}

          <Box sx={{ mt: 2, p: 2, borderRadius: 2, border: `1px solid ${C.line}`, backgroundColor: 'rgba(15,24,41,0.6)' }}>
            <Typography sx={{ fontWeight: 700, fontSize: '0.9rem', mb: 0.5 }}>How to read this</Typography>
            <Typography component="ul" sx={{ color: C.muted, fontSize: '0.86rem', m: 0, pl: 2.5, '& li': { mb: 0.4 } }}>
              {data.source === 'model'
                ? <li><b>Prices are the sportsbook's; every prediction is ours.</b> "Ours" is the TrueOdds model's chance, from each player's last {FORM_GAMES} games and usage, the opposing defence against his position, both teams' recent scoring, home or away, and injuries. The green and grey marks show his last {FORM_GAMES} games against the same line.</li>
                : <li><b>Player legs are priced from form, not by a bookmaker.</b> A player who cleared a line in 7 of his last {FORM_GAMES} games reads as about an 80% chance; short runs are pulled toward 50% so they are not overtrusted. A bookmaker will usually pay less than the multiplier shown.</li>}
              <li><b>Touchdown odds: type them from your app.</b> Our feed has no touchdown prices, so each touchdown leg has a box for the app's odds (for example −290 or +105). The payout and value then update; they are kept on this device.</li>
              <li><b>Our chance all land</b> counts how legs move together. Legs from different games are independent. Legs from the same game are not: a player's yards and his own touchdown, or a quarterback and his receiver, tend to land together, while two team-mates rarely both score. Those links are measured from 2020 to 2025 games, the way sportsbooks price same-game parlays; the app reprices same-game parlays itself, so compare its total with the break-even shown.</li>
              {price === 'dk' && <li><b>DraftKings lines.</b> The lines are DraftKings' own, from ESPN; ESPN does not carry the prices, so each leg is shown at the usual ≈ −115 (break-even 53.5%). The model picks the over or the under. At DraftKings' lines the books know more than any model, so the chances are corrected by how the model did at those lines: on 2026 games it never saw, the side it picked won 53–57% of the time. Treat any value as small, and check the app's real price.</li>}
              <li>{data.source === 'model' ? 'The model reads the injury report, but late news such as inactives and weather can still change things.' : 'Form does not account for injuries, weather or game plans.'} Check team news before kick-off.</li>
            </Typography>
          </Box>

          {data.longShots?.length > 0 && (
            <Box component="section" aria-label="Long shots" sx={{ mt: 5 }}>
              <Typography component="h2" sx={{ fontWeight: 800, fontSize: '1.35rem', mb: 0.5 }}>Long shots: touchdowns the game sets up</Typography>
              <Typography sx={{ color: C.muted, fontSize: '0.9rem', mb: 1.5, maxWidth: 820 }}>
                The hardest legs. These players are not their team's usual scorers, but something in this game points their way: a defence that gives up touchdowns to their position, touches freed by injured team-mates, or a high projected score. Most of these will miss; the chance shown is the real one.
              </Typography>
              <LongShots legs={shots} lift={data.lift} />
            </Box>
          )}

          {strongest.length > 0 && (
            <Box component="section" aria-label="Steadiest player legs" sx={{ mt: 4 }}>
              <Typography component="h2" sx={{ fontWeight: 800, fontSize: '1.35rem', mb: 0.5 }}>Steadiest player legs this week</Typography>
              <Typography sx={{ color: C.muted, fontSize: '0.9rem', mb: 1.5 }}>The lines players have cleared most often lately. Click a name for the full profile.</Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' }, columnGap: 4, px: 2, borderRadius: 3, backgroundColor: C.surface, border: `1px solid ${C.line}` }}>
                {strongest.map((l) => <Leg key={l.id} leg={l} />)}
              </Box>
            </Box>
          )}
        </>
      )}

      <Typography sx={{ color: C.muted, fontSize: '0.8rem', mt: 4 }}>
        Information only, not betting advice. For adults of legal betting age where you live. Bet only what you can afford to lose. If gambling stops being fun, call 1-800-GAMBLER.
      </Typography>
    </Container>
  );
}
