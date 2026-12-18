import React, { useState } from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import { C } from '../brand';
import { buildSlips, dkLegs, longShots, marketOf, modelLegs, pricedLegs } from '../utils/slips';
import Segmented from './Segmented';
import { darkLogo } from '../utils/logos';
import { PlayerName } from './PlayerProfile';

// Shared by the Slip builder and the same-game parlay under each NFL game.

export const TARGETS = [1.5, 2, 3, 4, 5, 7, 10, 15, 20, 50];
export const BOOK_NAMES = { dk: 'DraftKings lines', draftkings: 'DraftKings', fanduel: 'FanDuel', betmgm: 'BetMGM', williamhill_us: 'Caesars', espnbet: 'ESPN BET', betrivers: 'BetRivers', fanatics: 'Fanatics', bet365: 'bet365' };

// The legs to build from: one book's prices where known, or our legs.
export function legsFor(model, price) {
  if (!model) return [];
  return price && price !== 'fair' && model.priced ? model.priced(price) : model.legs;
}

export const MARKETS = [
  ['td', 'Touchdown'],
  ['tds', '2+ touchdowns'],
  ['rec', 'Receptions'],
  ['rec_yds', 'Receiving yds'],
  ['rush_yds', 'Rushing yds'],
  ['pass_yds', 'Passing yds'],
  ['car', 'Rush attempts'],
  ['rush_rec_yds', 'Rush + rec yds'],
  ['pass_cmp', 'Completions'],
  ['pass_att', 'Pass attempts'],
  ['pass_td', 'Passing TDs'],
];
const LEG_COUNTS = [[2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']];

// The choices behind a slip: number of legs and markets.
export function useSlipSettings(initial = {}) {
  const [target, setTarget] = useState(initial.target ?? 3);
  const [legs, setLegs] = useState(initial.legs ?? 2);
  const [markets, setMarkets] = useState(initial.markets ?? MARKETS.map(([k]) => k));
  const [price, setPrice] = useState(null); // null: the first book with prices, else fair odds
  return { target, setTarget, legs, setLegs, markets, setMarkets, price, setPrice };
}

// Slips for the chosen number of legs and markets, ranked by our chance that
// every leg lands. Only legs from the picked markets are used, and every
// picked market appears when the slip has room (a combined slip really is
// combined). No prices: the slips are the likeliest, whatever they pay.
export function slipsFor(legs, { legs: size, markets }, extra = {}) {
  const use = legs.filter((l) => markets.includes(marketOf(l)));
  const accept = (pick) => new Set(pick.map(marketOf)).size >= Math.min(markets.length, pick.length);
  const slips = buildSlips(use, 1, { accept, distinct: Math.min(markets.length, size), minLegs: size, maxLegs: size, overshoot: Infinity, undershoot: 0, ...extra });
  return { slips, nearest: false };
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
const WRAP = { flexWrap: 'wrap', rowGap: 0.5, '& .MuiToggleButton-root': { flexShrink: 0, whiteSpace: 'nowrap', color: 'rgba(255,255,255,0.78)', borderColor: 'rgba(255,255,255,0.2)', fontWeight: 700, px: { xs: 1.5, sm: 1.75 }, textTransform: 'none', '&.Mui-selected, &.Mui-selected:hover': { color: '#06101c', backgroundColor: C.skyLight } } };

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
  const { legs, setLegs, markets, setMarkets } = settings;
  return (
    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-end' }}>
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
    // Every less likely scorer, with or without a reason in this game: used with likelier scorers in the long-shot slips.
    const outsiders = longShots(players, { needReason: false }).map((l) => decorate(l, byId.get(l.playerId)));
    // Books that price at least one of these players, in the file's order.
    const has = new Set(players.flatMap((p) => Object.values(p.odds || {}).flatMap((lines) => Object.values(lines).flatMap((b) => Object.keys(b)))));
    const books = (data.books || []).filter((b) => has.has(b));
    if (players.some((p) => p.dk)) books.push('dk');
    const priced = (book) => players.flatMap((p) => (book === 'dk' ? dkLegs(p) : pricedLegs(p, book)).map((l) => decorate(l, p)));
    return { games: [...new Set(players.map((p) => p.game))], legs, books, priced, longShots: shots, outsiders, source: 'model', tested: data.model?.tested || null, lift: data.rho ? { rho: data.rho } : data.lift || {} };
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
// The defence figure each prop is read against.
const MATCHUP_KEY = { tds: 'td', rec: 'rec_yds', car: 'rush_yds', rush_rec_yds: 'rush_yds', pass_cmp: 'pass_yds', pass_att: 'pass_yds', pass_td: 'pass_yds' };

// Why the model reads a leg as it does: the defence it faces and its team's
// expected points. Only clear effects are named (8% or more either way).
function Matchup({ leg }) {
  const m = leg.matchup;
  if (!m) return null;
  const key = leg.td ? 'td' : MATCHUP_KEY[leg.stat] || leg.stat;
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
  const air = leg.td || ['rec', 'rec_yds', 'pass_yds', 'pass_cmp', 'pass_att', 'pass_td'].includes(leg.stat);
  const ground = leg.td || ['rush_yds', 'car', 'rush_rec_yds'].includes(leg.stat);
  if (air && m.dbOut > 0) parts.push(<Box component="span" key="db" sx={{ color: C.good, fontWeight: 600 }}>{leg.opponent} missing {m.dbOut} starting defensive back{m.dbOut > 1 ? 's' : ''}</Box>);
  if (ground && m.frontOut > 0) parts.push(<Box component="span" key="fr" sx={{ color: C.good, fontWeight: 600 }}>{leg.opponent} missing {m.frontOut} starter{m.frontOut > 1 ? 's' : ''} up front</Box>);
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
      <Box sx={{ textAlign: 'right' }}>
        <Typography sx={{ fontWeight: 800, fontSize: '1rem', color: C.skyLight, ...num }}>{pctText(leg.p)}</Typography>
        <Typography sx={{ color: C.muted, fontSize: '0.68rem' }}>our chance</Typography>
      </Box>
    </Box>
  );
}

export function SlipCard({ slip, index, showGame = true, label }) {
  const boost = slip.boost && slip.boost > 1.04 ? Math.round((slip.boost - 1) * 100) : 0;
  return (
    <Box component="article" aria-label={`Option ${index + 1}`} sx={{ borderRadius: 3, backgroundColor: C.surface, border: `1px solid ${index === 0 ? C.skyLight : C.line}`, overflow: 'hidden', minWidth: 0 }}>
      <Box sx={{ px: 2, py: 1.5, backgroundColor: C.raised }}>
        <Typography sx={{ color: index === 0 ? C.skyLight : C.muted, fontSize: '0.76rem', fontWeight: 700 }}>{label || (index === 0 ? 'Most likely to hit' : `Option ${index + 1}`)}{label ? '' : ` · ${slip.legs.length} legs`}</Typography>
        <Typography sx={{ fontWeight: 800, fontSize: '1.7rem', lineHeight: 1.1, letterSpacing: '-0.02em', ...num }}>
          {pctText(slip.p)}<Box component="span" sx={{ ml: 0.75, fontSize: '0.74rem', fontWeight: 600, letterSpacing: 0, color: C.muted }}>chance all land, {oneIn(slip.p)}</Box>
        </Typography>
      </Box>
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

// Slips in rows of three, likeliest first, with more on request. Goes back to
// the first row when the choices change (a new key from the parent).
export function SlipGrid({ slips, showGame = true, label }) {
  const [shown, setShown] = useState(3);
  const more = slips.length - shown;
  return (
    <>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: `repeat(${Math.min(slips.length, 3)}, minmax(0, 1fr))` }, gap: 2 }}>
        {slips.slice(0, shown).map((s, i) => <SlipCard key={s.legs.map((l) => l.id).join()} slip={s} index={i} showGame={showGame} label={label && `${label} · option ${i + 1} · ${s.legs.length} legs`} />)}
      </Box>
      {more > 0 && (
        <ButtonBase onClick={() => setShown((n) => n + 3)} sx={{ mt: 1.5, px: 2, py: 1, borderRadius: 2, border: `1px solid ${C.line}`, color: C.skyLight, fontWeight: 700, fontSize: '0.86rem' }}>
          Show more options ({more} more, lower chance)
        </ButtonBase>
      )}
    </>
  );
}

const MARKET_NAME = { pass_yds: 'Passing yds', rush_yds: 'Rushing yds', rec_yds: 'Receiving yds', rec: 'Receptions', car: 'Rush attempts', rush_rec_yds: 'Rush + rec yds', pass_cmp: 'Completions', pass_att: 'Pass attempts', pass_td: 'Passing TDs' };

// How the model did on games it never saw while learning, at the kind of lines
// the slips use: what it said against what happened.
export function ModelNote({ tested }) {
  const rows = Object.entries(tested || {});
  return (
    <Box sx={{ mb: 3, p: 2, borderRadius: 3, border: `1px solid ${C.lineStrong}`, backgroundColor: C.surface, display: 'flex', gap: 3, flexWrap: 'wrap', alignItems: 'center' }}>
      <Box sx={{ flex: '1 1 260px', minWidth: 0 }}>
        <Typography sx={{ fontWeight: 800, color: C.skyLight }}>TrueOdds model</Typography>
        <Typography sx={{ color: C.muted, fontSize: '0.86rem' }}>Our own model: an ensemble of seven machine-learning models (linear, four neural networks, a transformer that reads the last 10 games in order, and nearest neighbours). It learned from NFL games from 2019 to 2024, was tuned on 2025 and tested on this season's games, which it never saw while learning. Each week a small correction from this season's games already played keeps it in line. It reads each player's last 10 games and usage, the opposing defence against his position and role, who is missing on both teams, his home and away record, both teams' scoring over their last 10 games, and injuries. It uses no bookmaker odds or lines, so the chances are our own, not inflated.</Typography>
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
export function LongShots({ legs, outsiders = legs, anchors = [], lift, size = 2, showGame = true }) {
  const [open, setOpen] = useState(false);
  if (!legs.length && !outsiders.length) return null;
  if (!open) {
    return (
      <ButtonBase onClick={() => setOpen(true)} sx={{ px: 2, py: 1, borderRadius: 2, border: `1px solid ${C.line}`, color: C.muted, fontWeight: 700, fontSize: '0.84rem' }}>
        Show long shots ({outsiders.length} low-chance touchdown picks)
      </ButtonBase>
    );
  }
  // Long-shot slips with the chosen number of legs, likeliest first: every
  // one has at least one long shot, alone or next to likelier scorers (the
  // star and the back-up, say). The pool is the likeliest scorers and the
  // best long shots.
  const far = new Set(outsiders.map((l) => l.id));
  const pool = [
    ...[...outsiders].sort((a, b) => b.p - a.p).slice(0, 16).map((l) => ({ ...l, outsider: true })),
    ...anchors.filter((l) => l.td && !far.has(l.id)).sort((a, b) => b.p - a.p).slice(0, 12),
  ];
  const combos = buildSlips(pool, 1, { accept: (pick) => pick.some((l) => l.outsider), minLegs: size, maxLegs: size, overshoot: Infinity, undershoot: 0, perGame: 8, count: 12, reuse: 4, bandSize: Infinity, lift });
  return (
    <Box>
      {combos.length > 0
        ? <Box sx={{ mb: 2 }}><SlipGrid key={size} slips={combos} showGame={showGame} label="Long shot" /></Box>
        : <Typography sx={{ color: C.muted, fontSize: '0.86rem', mb: 1.5 }}>Not enough long shots for {size} legs here. Try fewer legs.</Typography>}
      {legs.length > 0 && (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' }, columnGap: 4, px: 2, borderRadius: 3, backgroundColor: C.surface, border: `1px solid ${C.line}` }}>
          {legs.slice(0, 10).map((l) => <Leg key={l.id} leg={l} showGame={showGame} />)}
        </Box>
      )}
    </Box>
  );
}
