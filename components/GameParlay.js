import React, { useEffect, useMemo, useState } from 'react';
import { Box, Typography } from '@mui/material';
import { C } from '../brand';
import { legsFor, loadModel, LongShots, NearestNote, priceOf, SlipCard, SlipControls, slipsFor, useAppOdds, useSlipSettings, withAppOdds } from './Slips';

// The best same-game parlays for one NFL game, from the TrueOdds model, in the
// same style as the Slip builder. It disappears once the game kicks off, and
// shows nothing when the week's model file is not published.
export default function GameParlay({ gameId, title }) {
  const [model, setModel] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const settings = useSlipSettings();
  const { target, legs: legCount, markets } = settings;

  useEffect(() => {
    let off = false;
    const load = () => loadModel().then((m) => !off && m && setModel(m)).catch(() => {});
    load();
    const tick = setInterval(() => setNow(Date.now()), 60 * 1000);
    const refresh = setInterval(load, 15 * 60 * 1000);
    return () => { off = true; clearInterval(tick); clearInterval(refresh); };
  }, []);

  const appOdds = useAppOdds();
  const legs = useMemo(
    () => {
      const live = (l) => String(l.gameId) === String(gameId) && new Date(l.date).getTime() > now;
      const priced = legsFor(model, priceOf(settings, model)).filter(live);
      return withAppOdds(priced.length ? priced : (model?.legs || []).filter(live), appOdds);
    },
    [model, gameId, now, settings.price, appOdds],
  );
  const result = useMemo(
    () => slipsFor(legs, { target, legs: legCount, markets }, { lift: model?.lift, perGame: 8, count: 2 }),
    [legs, target, legCount, markets, model],
  );
  const { slips } = result;
  const shots = useMemo(
    () => withAppOdds((model?.longShots || []).filter((l) => String(l.gameId) === String(gameId) && new Date(l.date).getTime() > now), appOdds),
    [model, gameId, now, appOdds],
  );

  if (!legs.length) return null;
  const kickoff = new Date(legs[0].date).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' });

  return (
    <Box component="section" aria-label="Best same-game parlay" sx={{ mt: 2.5, p: { xs: 2, md: 3 }, borderRadius: 3, backgroundColor: C.surface, border: `1px solid ${C.line}`, color: C.text }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap', mb: 2 }}>
        <Box>
          <Typography component="h3" sx={{ fontWeight: 800, fontSize: '1.25rem', letterSpacing: '-0.01em' }}>Best same-game parlay</Typography>
          <Typography sx={{ color: C.muted, fontSize: '0.86rem' }}>{title ? `${title} · ` : ''}{kickoff} · from the TrueOdds model. Gone at kick-off.</Typography>
        </Box>
      </Box>
      <Box sx={{ mb: 2 }}><SlipControls settings={settings} books={model?.books || []} /></Box>
      <NearestNote result={result} settings={settings} />
      {slips.length === 0
        ? <Typography sx={{ color: C.muted, fontSize: '0.9rem' }}>No {legCount === 'auto' ? '' : `${legCount}-leg `}slip with these markets reaches {target}× in this game. Try another payout, leg count or more markets.</Typography>
        : (
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: `repeat(${slips.length}, minmax(0, 1fr))` }, gap: 2 }}>
            {slips.map((s, i) => <SlipCard key={s.legs.map((l) => l.id).join()} slip={s} index={i} showGame={false} />)}
          </Box>
        )}
      {shots.length > 0 && (
        <Box sx={{ mt: 2.5 }}>
          <Typography sx={{ fontWeight: 800, fontSize: '1.05rem' }}>Long shots in this game</Typography>
          <Typography sx={{ color: C.muted, fontSize: '0.84rem', mb: 1.25 }}>Not the usual scorers, but the game points their way. Most will miss; the chance shown is the real one.</Typography>
          <LongShots legs={shots} lift={model?.lift} showGame={false} />
        </Box>
      )}
      <Typography sx={{ color: C.muted, fontSize: '0.76rem', mt: 1.5 }}>
        Prices are the sportsbook's (type touchdown odds from your app); chances are our model's. Information only, not betting advice.
      </Typography>
    </Box>
  );
}
