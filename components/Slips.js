import React, { useState, useSyncExternalStore } from 'react';
import { Box, InputBase, Typography } from '@mui/material';
import { C } from '../brand';
import { buildSlips, decimalOf, dkLegs, longShots, marketOf, modelLegs, pricedLegs } from '../utils/slips';
import Segmented from './Segmented';
import { darkLogo } from '../utils/logos';
import { PlayerName } from './PlayerProfile';

// Shared by the Slip builder and the same-game parlay under each NFL game.

export const TARGETS = [1.5, 2, 3, 4, 5, 7, 10, 15, 20, 50];
export const BOOK_NAMES = { dk: 'DraftKings lines', draftkings: 'DraftKings', fanduel: 'FanDuel', betmgm: 'BetMGM', williamhill_us: 'Caesars', espnbet: 'ESPN BET', betrivers: 'BetRivers', fanatics: 'Fanatics', bet365: 'bet365' };
const americanText = (a) => (a > 0 ? `+${a}` : `${a}`);
const valueText = (v) => `${v >= 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)}%`;

// ---- Odds typed in from the reader's own sportsbook app ---------------------
// For props with no price in our feeds (touchdowns), the reader types the
// app's odds; they are kept on this device, per game and player.
const ODDS_KEY = 'trueodds.appOdds.v1';
let appOdds = (() => { try { return JSON.parse(localStorage.getItem(ODDS_KEY)) || {}; } catch { return {}; } })();
const oddsSubs = new Set();
export function setAppOdds(key, american) {
  appOdds = { ...appOdds };
  if (american == null) delete appOdds[key]; else appOdds[key] = american;
  try { localStorage.setItem(ODDS_KEY, JSON.stringify(appOdds)); } catch { /* private mode: keep in memory */ }
  oddsSubs.forEach((f) => f());
}
export const useAppOdds = () => useSyncExternalStore((cb) => { oddsSubs.add(cb); return () => oddsSubs.delete(cb); }, () => appOdds);
const oddsKey = (l) => `${l.gameId}:${l.playerId}:${l.td ? 'td' : l.id}`;

// Legs with a price where one is known: the feed's, or the app odds typed in.
// Legs still without a price are marked noPrice; slips are built from them by
// our chance, and their payout appears once the app's odds are typed.
export function withAppOdds(legs, odds) {
  return legs.map((l) => {
    if (l.price != null && !l.tdFair) return l;
    const a = odds[oddsKey(l)];
    if (a == null) return { ...l, noPrice: true, price: null };
    const dec = decimalOf(a);
    return { ...l, price: a, appPrice: true, approx: false, tdFair: false, noPrice: false, mult: dec, value: l.p * dec - 1 };
  });
}

// The legs to build from: one book's prices where known, or our legs.
export function legsFor(model, price) {
  if (!model) return [];
  return price && price !== 'fair' && model.priced ? model.priced(price) : model.legs;
}

export const MARKETS = [
  ['td', 'Touchdown'],
  ['rec', 'Receptions'],
  ['rec_yds', 'Receiving yds'],
  ['rush_yds', 'Rushing yds'],
  ['pass_yds', 'Passing yds'],
];
const LEG_COUNTS = [['auto', 'Auto'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']];

// The choices behind a slip: payout, number of legs and markets.
export function useSlipSettings(initial = {}) {
  const [target, setTarget] = useState(initial.target ?? 3);
  const [legs, setLegs] = useState(initial.legs ?? 'auto');
  const [markets, setMarkets] = useState(initial.markets ?? MARKETS.map(([k]) => k));
  const [price, setPrice] = useState(null); // null: the first book with prices, else fair odds
  return { target, setTarget, legs, setLegs, markets, setMarkets, price, setPrice };
}

// Slips for the chosen settings. Only legs from the picked markets are used,
// and every picked market appears when the slip has room (a combined slip
// really is combined). Slips pay close to the chosen payout (up to 25% more).
// When the set number of legs cannot come that close (three touchdowns cannot
// pay as little as 3x), the closest slips above it are returned, marked
// nearest, so the page can say so.
export function slipsFor(legs, { target, legs: size, markets }, extra = {}) {
  const use = legs.filter((l) => markets.includes(marketOf(l)));
  const accept = (pick) => new Set(pick.map(marketOf)).size >= Math.min(markets.length, pick.length);
  const fixed = size === 'auto' ? {} : { minLegs: size, maxLegs: size };
  const near = buildSlips(use, target, { accept, ...fixed, ...extra });
  if (near.length || size === 'auto') return { slips: near, nearest: false };
  const above = buildSlips(use, target, { accept, ...fixed, ...extra, overshoot: Infinity, count: 12 })
    .sort((a, b) => a.mult - b.mult)
    .slice(0, extra.count || 3);
  return { slips: above, nearest: above.length > 0 };
}

// The line shown above slips that could not come close to the chosen payout.
export function NearestNote({ result, settings }) {
  if (!result.nearest) return null;
  const words = settings.markets.length === 1 ? MARKETS.find(([k]) => k === settings.markets[0])[1].toLowerCase() : 'leg';
  return (
    <Typography sx={{ color: C.gold, fontSize: '0.86rem', mb: 1.5 }}>
      {settings.legs} {words} legs cannot pay as little as {settings.target}×. These are the closest: the lowest payouts {settings.legs} legs can make with these markets. Pick fewer legs or a higher payout to match.
    </Typography>
  );
}

// Rows of buttons wrap on phones instead of running off the screen.
const WRAP = { flexWrap: { xs: 'wrap', sm: 'nowrap' }, '& .MuiToggleButton-root': { flexShrink: 0, whiteSpace: 'nowrap', color: 'rgba(255,255,255,0.78)', borderColor: 'rgba(255,255,255,0.2)', fontWeight: 700, px: { xs: 1.5, sm: 1.75 }, textTransform: 'none', '&.Mui-selected, &.Mui-selected:hover': { color: '#06101c', backgroundColor: C.skyLight } } };

function Control({ label, children }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography sx={{ color: C.muted, fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', mb: 0.5 }}>{label}</Typography>
      {children}
    </Box>
  );
}

// The price mode in use: what the reader picked, or the first book with prices.
export const priceOf = (settings, model) => settings.price || model?.books?.[0] || 'fair';

export function SlipControls({ settings, books = [] }) {
  const { target, setTarget, legs, setLegs, markets, setMarkets, setPrice } = settings;
  const price = settings.price || books[0] || 'fair';
  return (
    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-end' }}>
      {books.length > 1 && (
        <Control label="Prices">
          <Segmented label="Prices" value={price} onChange={setPrice} options={books.map((b) => [b, BOOK_NAMES[b] || b])} sx={WRAP} />
        </Control>
      )}
      <Control label="Payout">
        <Segmented label="Target payout" value={target} onChange={setTarget} options={TARGETS.map((t) => [t, `${t}×`])} sx={WRAP} />
      </Control>
      <Control label="Legs">
        <Segmented label="Number of legs" value={legs} onChange={setLegs} options={LEG_COUNTS} />
      </Control>
      <Control label="Markets (pick one or combine)">
        <Segmented multiple label="Markets" value={markets} onChange={setMarkets} options={MARKETS} sx={WRAP} />
      </Control>
    </Box>
  );
}

const num = { fontVariantNumeric: 'tabular-nums' };
export const x = (m) => `${m < 10 ? m.toFixed(2) : m.toFixed(1)}×`;
export const pctText = (p) => `${Math.round(p * 100)}%`;
const oneIn = (p) => (p >= 0.5 ? 'better than 1 in 2' : `about 1 in ${Math.round(1 / p)}`);
const kickoff = (iso) => new Date(iso).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' });
export const logoFor = (abbr) => (abbr ? `https://a.espncdn.com/i/teamlogos/nfl/500/${abbr.toLowerCase()}.png` : null);

// This week's chances from the TrueOdds model, when a fresh prediction file is
// published with the site (null otherwise). Games that have started are left out.
export async function loadModel() {
  try {
    const res = await fetch(`${process.env.PUBLIC_URL}/model/predictions.json`, { cache: 'no-cache' });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.players?.length || Date.now() - new Date(data.generatedAt).getTime() > 8 * 86400000) return null;
    const now = Date.now();
    const players = data.players.filter((p) => new Date(p.date).getTime() > now);
    if (!players.length) return null;
    const decorate = (l, p) => ({ ...l, opponent: p.opp, home: p.home, date: p.date, teamLogo: logoFor(p.teamAbbr), matchup: p.matchup });
    const legs = players.flatMap((p) => modelLegs(p).map((l) => decorate(l, p)));
    const byId = new Map(players.map((p) => [p.id, p]));
    const shots = longShots(players).map((l) => decorate(l, byId.get(l.playerId)));
    // Books that price at least one of these players, in the file's order.
    const has = new Set(players.flatMap((p) => Object.values(p.odds || {}).flatMap((lines) => Object.values(lines).flatMap((b) => Object.keys(b)))));
    const books = (data.books || []).filter((b) => has.has(b));
    if (players.some((p) => p.dk)) books.push('dk');
    const priced = (book) => players.flatMap((p) => (book === 'dk' ? dkLegs(p) : pricedLegs(p, book)).map((l) => decorate(l, p)));
    return { games: [...new Set(players.map((p) => p.game))], legs, books, priced, longShots: shots, source: 'model', tested: data.model?.tested || null, lift: data.rho ? { rho: data.rho } : data.lift || {} };
  } catch {
    return null;
  }
}

// Hit or miss in each recent game, oldest first.
function Pattern({ leg }) {
  return (
    <Box aria-label={`Cleared in ${leg.hits} of the last ${leg.n} games`} sx={{ display: 'flex', gap: '3px' }}>
      {leg.pattern.map((hit, i) => (
        <Box key={i} title={leg.values ? `${leg.values[i]}` : hit ? 'Scored' : 'No score'} sx={{ width: 9, height: 14, borderRadius: '2px', backgroundColor: hit ? C.good : 'transparent', border: `1px solid ${hit ? C.good : C.faint}` }} />
      ))}
    </Box>
  );
}

const POS_WORD = { QB: 'QBs', RB: 'RBs', WR: 'WRs', TE: 'TEs' };
const STAT_WORD = { pass_yds: 'passing yds', rush_yds: 'rushing yds', rec_yds: 'receiving yds', rec: 'receiving yds', td: 'TDs' };

// Why the model reads a leg as it does: the defence it faces and its team's
// expected points. Only clear effects are named (8% or more either way).
function Matchup({ leg }) {
  const m = leg.matchup;
  if (!m) return null;
  const key = leg.td ? 'td' : leg.stat === 'rec' ? 'rec_yds' : leg.stat;
  const v = m[key];
  const diff = typeof v === 'number' && v > 0 ? Math.round((v - 1) * 100) : 0;
  const parts = [];
  if (Math.abs(diff) >= 8) {
    parts.push(
      <Box component="span" key="d" sx={{ color: diff > 0 ? C.good : C.bad, fontWeight: 600 }}>
        {leg.opponent} defence allows {diff > 0 ? `+${diff}` : diff}% {STAT_WORD[key]} to {POS_WORD[leg.position] || 'this position'}
      </Box>,
    );
  }
  if (m.teamPoints) parts.push(<span key="t">projected {Math.round(m.teamPoints)}–{Math.round(m.oppPoints ?? 0)}</span>);
  if (m.questionable) parts.push(<Box component="span" key="q" sx={{ color: C.gold, fontWeight: 600 }}>listed questionable</Box>);
  if (m.qbOut && leg.position !== 'QB') parts.push(<Box component="span" key="qb" sx={{ color: C.gold, fontWeight: 600 }}>starting QB out</Box>);
  if (!parts.length) return null;
  return <Box sx={{ mt: 0.35, color: C.muted, fontSize: '0.74rem', display: 'flex', flexWrap: 'wrap', columnGap: 0.75 }}>{parts.map((p, i) => <React.Fragment key={i}>{i > 0 && <span>·</span>}{p}</React.Fragment>)}</Box>;
}

export function Leg({ leg, showGame = true }) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: '26px minmax(0, 1fr) auto', columnGap: 1.25, alignItems: 'center', py: 1.1, borderTop: `1px solid ${C.line}` }}>
      {leg.teamLogo ? <Box component="img" {...darkLogo(leg.teamLogo)} alt="" sx={{ width: 26, height: 26, objectFit: 'contain' }} /> : <span />}
      <Box sx={{ minWidth: 0 }}>
        <Typography noWrap sx={{ fontWeight: 700, fontSize: '0.92rem' }}>
          <PlayerName id={leg.playerId} name={leg.who} sport="nfl" />
          <Box component="span" sx={{ color: C.muted, fontWeight: 500 }}> · {leg.market}</Box>
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.4, color: C.muted, fontSize: '0.76rem', flexWrap: 'wrap' }}>
          <Pattern leg={leg} /><span>{leg.hits} of last {leg.n}</span>
          {showGame && <span>· {leg.home ? 'vs' : '@'} {leg.opponent} {kickoff(leg.date)}</span>}
        </Box>
        {leg.why
          ? <Box component="ul" sx={{ m: 0, mt: 0.4, pl: 2, color: C.skyLight, fontSize: '0.74rem', '& li': { mb: 0.1 } }}>{leg.why.map((w) => <li key={w}>{w}</li>)}</Box>
          : <Matchup leg={leg} />}
      </Box>
      <Box sx={{ textAlign: 'right', minWidth: 74 }}>
        {leg.price != null && !leg.appPrice ? (
          <Typography sx={{ fontWeight: 800, fontSize: '0.95rem', ...num }}>{leg.approx ? '≈ ' : ''}{americanText(leg.price)}</Typography>
        ) : (
          <OddsInput leg={leg} />
        )}
        <Typography sx={{ color: C.skyLight, fontSize: '0.74rem', fontWeight: 700, ...num }}>ours {pctText(leg.p)}</Typography>
        {leg.price != null && (
          <Typography sx={{ color: leg.value >= 0 ? C.good : C.bad, fontSize: '0.7rem', fontWeight: 700, ...num }}>{valueText(leg.value)} value</Typography>
        )}
      </Box>
    </Box>
  );
}

// A small box for the app's odds (e.g. -290 or +105).
function OddsInput({ leg }) {
  const key = oddsKey(leg);
  const [text, setText] = useState(leg.appPrice ? americanText(leg.price) : '');
  const commit = () => {
    const v = parseInt(String(text).replace(/[^0-9+-]/g, ''), 10);
    if (!text.trim()) setAppOdds(key, null);
    else if (Number.isFinite(v) && Math.abs(v) >= 100) { setAppOdds(key, v); setText(americanText(v)); }
  };
  return (
    <InputBase
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      placeholder="app odds"
      inputProps={{ 'aria-label': `App odds for ${leg.who} ${leg.market}`, inputMode: 'text', style: { textAlign: 'right' } }}
      sx={{ width: 74, px: 0.75, py: 0.1, borderRadius: 1, border: `1px solid ${leg.appPrice ? C.skyLight : C.lineStrong}`, color: C.text, fontWeight: 800, fontSize: '0.9rem', ...num, '& input::placeholder': { color: C.muted, opacity: 1, fontWeight: 500, fontSize: '0.78rem' } }}
    />
  );
}

export function SlipCard({ slip, index, showGame = true, label }) {
  const boost = slip.boost && slip.boost > 1.04 ? Math.round((slip.boost - 1) * 100) : 0;
  const missing = slip.legs.filter((l) => l.price == null).length;
  const sameGame = new Set(slip.legs.map((l) => l.gameId)).size < slip.legs.length;
  const typed = slip.legs.some((l) => l.appPrice);
  const approx = slip.legs.some((l) => l.approx);
  const breakEven = slip.p > 0 ? 1 / slip.p : null;
  const value = slip.p * slip.mult - 1;
  const source = [approx && '≈ DraftKings lines', typed && 'your app odds'].filter(Boolean).join(' + ');
  return (
    <Box component="article" aria-label={`Option ${index + 1}`} sx={{ borderRadius: 3, backgroundColor: C.surface, border: `1px solid ${index === 0 ? C.skyLight : C.line}`, overflow: 'hidden', minWidth: 0 }}>
      <Box sx={{ px: 2, py: 1.5, backgroundColor: C.raised, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 2 }}>
        <Box>
          <Typography sx={{ color: index === 0 ? C.skyLight : C.muted, fontSize: '0.76rem', fontWeight: 700 }}>{label || (index === 0 ? 'Best option' : `Option ${index + 1}`)}{label ? '' : ` · ${slip.legs.length} legs`}</Typography>
          <Typography sx={{ fontWeight: 800, fontSize: '1.7rem', lineHeight: 1.1, letterSpacing: '-0.02em', ...num }}>
            {pctText(slip.p)}<Box component="span" sx={{ ml: 0.75, fontSize: '0.72rem', fontWeight: 600, letterSpacing: 0, color: C.muted }}>our chance all land, {oneIn(slip.p)}</Box>
          </Typography>
        </Box>
        <Box sx={{ textAlign: 'right' }}>
          {missing === 0 ? (
            <>
              <Typography sx={{ fontWeight: 800, fontSize: '1.1rem', ...num }}>{x(slip.mult)}</Typography>
              <Typography sx={{ color: C.muted, fontSize: '0.72rem' }}>payout{sameGame ? ' before same-game adjustment' : ''}</Typography>
              <Typography sx={{ color: C.muted, fontSize: '0.68rem' }}>{source}</Typography>
            </>
          ) : (
            <Typography sx={{ color: C.gold, fontSize: '0.74rem', fontWeight: 600, maxWidth: 150 }}>Type the app's odds for {missing === 1 ? 'the marked leg' : `${missing} legs`} to see the payout</Typography>
          )}
        </Box>
      </Box>
      {missing === 0 && (
        <Typography sx={{ px: 2, py: 0.75, fontSize: '0.76rem', fontWeight: 600, borderBottom: `1px solid ${C.line}`, color: sameGame ? C.gold : value >= 0 ? C.good : C.bad }}>
          {sameGame
            ? `Same-game parlay: the app reprices these legs together, usually lower. Worth it only if the app's total pays at least ${x(breakEven)}.`
            : value >= 0
              ? `Good value: the payout is ${valueText(value)} more than our chance needs (break-even ${x(breakEven)}).`
              : `Poor value: the payout is ${valueText(value).slice(1)} less than our chance needs (break-even ${x(breakEven)}).`}
        </Typography>
      )}
      {boost > 0 && (
        <Typography sx={{ px: 2, py: 0.75, fontSize: '0.76rem', color: C.good, fontWeight: 600, borderBottom: `1px solid ${C.line}`, backgroundColor: 'rgba(61,220,145,0.06)' }}>
          These legs tend to land together: +{boost}% chance over treating them as separate.
        </Typography>
      )}
      <Box sx={{ px: 2, pb: 0.5, '& > :first-of-type': { borderTop: boost > 0 ? 0 : undefined } }}>
        {slip.legs.map((l) => <Leg key={l.id} leg={l} showGame={showGame} />)}
      </Box>
    </Box>
  );
}

const MARKET_NAME = { pass_yds: 'Passing yds', rush_yds: 'Rushing yds', rec_yds: 'Receiving yds', rec: 'Receptions' };

// How the model did on games it never saw while learning, at the kind of lines
// the slips use: what it said against what happened.
export function ModelNote({ tested }) {
  const rows = Object.entries(tested || {});
  return (
    <Box sx={{ mb: 3, p: 2, borderRadius: 3, border: `1px solid ${C.lineStrong}`, backgroundColor: C.surface, display: 'flex', gap: 3, flexWrap: 'wrap', alignItems: 'center' }}>
      <Box sx={{ flex: '1 1 260px', minWidth: 0 }}>
        <Typography sx={{ fontWeight: 800, color: C.skyLight }}>TrueOdds model</Typography>
        <Typography sx={{ color: C.muted, fontSize: '0.86rem' }}>Our own model: an ensemble of six machine-learning models (linear, neural networks, a transformer that reads the last 10 games in order, and nearest neighbours), trained on NFL games from 2019 to 2025 and tested on this season's games, which it never saw while learning. It reads each player's last 10 games and usage, the opposing defence against his position, both teams' scoring over their last 10 games, home or away, and injuries. It uses no bookmaker odds or lines, so the chances are raw, not inflated.</Typography>
      </Box>
      {rows.length > 0 && (
        <Box component="table" sx={{ borderCollapse: 'collapse', fontSize: '0.82rem', ...num, '& td, & th': { px: 1.25, py: 0.4, textAlign: 'right', borderBottom: `1px solid ${C.line}` }, '& th': { color: C.muted, fontWeight: 600 }, '& td:first-of-type, & th:first-of-type': { textAlign: 'left' }, '& tr:last-of-type td': { borderBottom: 0 } }}>
          <thead><tr><th>Tested legs</th><th>Model said</th><th>Happened</th><th>Hit rate said</th></tr></thead>
          <tbody>
            {rows.map(([k, v]) => (
              <tr key={k}><td>{MARKET_NAME[k] || k}</td><td style={{ fontWeight: 700 }}>{pctText(v.model_said)}</td><td style={{ fontWeight: 700 }}>{pctText(v.happened)}</td><td style={{ color: C.muted }}>{pctText(v.hit_rate_said)}</td></tr>
            ))}
          </tbody>
        </Box>
      )}
    </Box>
  );
}

// The hardest legs: touchdowns from players who are not the usual scorers, set
// up by this game. Shown with the reasons, and as the likeliest 2- and 3-leg
// combinations of them.
export function LongShots({ legs, lift, showGame = true }) {
  if (!legs.length) return null;
  const combos = [2, 3]
    .map((n) => buildSlips(legs, 1, { minLegs: n, maxLegs: n, overshoot: Infinity, perGame: 8, count: 1, lift })[0])
    .filter(Boolean);
  return (
    <Box>
      {combos.length > 0 && (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: `repeat(${combos.length}, minmax(0, 1fr))` }, gap: 2, mb: 2 }}>
          {combos.map((s, i) => <SlipCard key={s.legs.map((l) => l.id).join()} slip={s} index={i} label={`Long shot · ${s.legs.length} touchdowns`} showGame={showGame} />)}
        </Box>
      )}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' }, columnGap: 4, px: 2, borderRadius: 3, backgroundColor: C.surface, border: `1px solid ${C.line}` }}>
        {legs.slice(0, 10).map((l) => <Leg key={l.id} leg={l} showGame={showGame} />)}
      </Box>
    </Box>
  );
}
