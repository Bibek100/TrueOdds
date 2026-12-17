// Parlay ("slip") building from recent form and bookmaker prices.
//
// A leg is one outcome: { id, kind: 'player' | 'game', gameId, playerId?,
// who, market, p, mult, source: 'form' | 'book', hits?, n?, pattern? }.
// p is our chance estimate; mult is the decimal multiplier the leg adds.
// Form legs are priced fairly from p (mult = 1 / p). Bookmaker legs use the
// bookmaker's own price, which carries its margin.

export const FORM_GAMES = 10; // how many recent games a pattern looks at
const MIN_GAMES = 5;
const MAX_P = 0.9; // no leg is treated as a sure thing

// Chance from a hit count, pulled toward 50% so a short run is not overtrusted:
// 7 of 8 reads as 80%, not 88%.
export const smoothed = (hits, n) => Math.min(MAX_P, (hits + 1) / (n + 2));

export const decimalFrom = (american) => (american > 0 ? 1 + american / 100 : 1 + 100 / -american);

// The props offered per position: [stat name in the game log, label, step].
const PROPS = {
  QB: [['passingYards', 'passing yds', 10]],
  RB: [['rushingYards', 'rushing yds', 5], ['receptions', 'receptions', 1]],
  FB: [['rushingYards', 'rushing yds', 5], ['receptions', 'receptions', 1]],
  WR: [['receivingYards', 'receiving yds', 5], ['receptions', 'receptions', 1]],
  TE: [['receivingYards', 'receiving yds', 5], ['receptions', 'receptions', 1]],
};
const statNum = (v) => {
  const n = parseFloat(String(v ?? '').replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
};

// Player legs from one profile (see services/players.js) for one upcoming game.
// For each prop it offers a steady line and, when different, a bolder one;
// non-quarterbacks can also get an anytime touchdown leg.
export function playerLegs(profile, game) {
  if (!profile?.games) return [];
  const recent = profile.games.slice(0, FORM_GAMES);
  const n = recent.length;
  if (n < MIN_GAMES) return [];
  const base = { kind: 'player', source: 'form', gameId: game.id, playerId: profile.id, who: profile.name, n, team: profile.team?.id || null, position: profile.positionAbbr };
  const legs = [];
  (PROPS[profile.positionAbbr] || []).forEach(([stat, label, step]) => {
    const values = recent.map((g) => statNum(g.stats?.[stat]));
    if (values.some((v) => v === null)) return;
    const top = Math.max(...values);
    const ladder = [];
    for (let t = step; t <= top; t += step) {
      const hits = values.filter((v) => v >= t).length;
      ladder.push({ t, hits, p: smoothed(hits, n) });
    }
    const highest = (min) => [...ladder].reverse().find((x) => x.p >= min);
    const seen = new Set();
    [highest(0.78), highest(0.62)].filter(Boolean).forEach((x) => {
      if (seen.has(x.t)) return;
      seen.add(x.t);
      legs.push({
        ...base,
        id: `${profile.id}-${stat}-${x.t}`,
        stat,
        market: `${x.t}+ ${label}`,
        p: x.p,
        mult: 1 / x.p,
        hits: x.hits,
        pattern: values.map((v) => v >= x.t).reverse(),
        values: [...values].reverse(),
      });
    });
  });
  if (profile.canScore && profile.sport === 'nfl' && profile.positionAbbr !== 'QB') {
    const hits = recent.filter((g) => g.scored > 0).length;
    const p = smoothed(hits, n);
    if (p >= 0.3) {
      legs.push({ ...base, id: `${profile.id}-td`, td: true, market: 'Anytime touchdown', p, mult: 1 / p, hits, pattern: recent.map((g) => g.scored > 0).reverse() });
    }
  }
  return legs;
}

// The favourite to win, at the bookmaker's price, with the margin removed from
// the chance. Games without a moneyline give no leg.
export function gameLegs(game) {
  const ml = game.odds?.moneyline;
  if (!ml || ml.home === null || ml.away === null) return [];
  const imp = (a) => (a > 0 ? 100 / (a + 100) : -a / (-a + 100));
  const h = imp(ml.home);
  const a = imp(ml.away);
  const fav = h >= a ? 'home' : 'away';
  const team = game[fav];
  const p = (fav === 'home' ? h : a) / (h + a);
  return [{
    id: `${game.id}-ml-${fav}`,
    kind: 'game',
    source: 'book',
    gameId: game.id,
    who: team.name || team.displayName || team.abbreviation,
    team: { logo: team.logo, name: team.name },
    market: 'To win',
    price: ml[fav],
    provider: game.odds.provider,
    p,
    mult: decimalFrom(ml[fav]),
  }];
}

// Which market a leg belongs to, for the market filters on the page.
const STAT_MARKET = { pass_yds: 'pass_yds', passingYards: 'pass_yds', rush_yds: 'rush_yds', rushingYards: 'rush_yds', rec_yds: 'rec_yds', receivingYards: 'rec_yds', rec: 'rec', receptions: 'rec' };
export const marketOf = (leg) => (leg.td ? 'td' : STAT_MARKET[leg.stat] || leg.stat);

// The kind of pair two legs make, as measured by the model's correlate step.
export function pairKind(a, b) {
  if (a.gameId !== b.gameId) return 'different games';
  if (a.playerId === b.playerId) {
    if (a.td || b.td) return 'same player: yards + TD';
    return new Set([a.stat, b.stat]).size === 2 && [a.stat, b.stat].every((x) => x === 'rec' || x === 'rec_yds') ? 'same player: yards + receptions' : 'same player: two yardage props';
  }
  if (!a.team || !b.team || a.team !== b.team) return 'opponents';
  const qb = a.position === 'QB' ? a : b.position === 'QB' ? b : null;
  if (qb) {
    const other = qb === a ? b : a;
    return other.stat === 'rec' || other.stat === 'rec_yds' ? 'QB + his receiver' : 'QB + team-mate (other)';
  }
  if (a.td && b.td) return 'two team-mates: both TD';
  if ((a.stat === 'rec' || a.stat === 'rec_yds') && (b.stat === 'rec' || b.stat === 'rec_yds')) return 'two team-mates: both receiving';
  return 'two team-mates: other';
}

// Chance that every leg lands: the legs' chances multiplied, then adjusted for
// each same-game pair by how often such pairs landed together in testing.
// Small measured effects (within 3%) are treated as none.
export function slipChance(legs, lift = {}) {
  let p = legs.reduce((s, l) => s * l.p, 1);
  for (let i = 0; i < legs.length; i += 1) {
    for (let j = i + 1; j < legs.length; j += 1) {
      const k = pairKind(legs[i], legs[j]);
      const f = lift[k];
      if (k !== 'different games' && k !== 'opponents' && f && Math.abs(f - 1) >= 0.03) p *= f;
    }
  }
  return Math.min(p, Math.min(...legs.map((l) => l.p)));
}

// The best slips that reach a target multiplier. Fewer legs come first (every
// leg is another thing that has to go right), then the higher chance; with
// legs set, only slips of exactly that many legs. accept(legs) can demand a
// mix, such as at least one touchdown leg. A player may give one yardage leg
// and his own touchdown, never two yardage legs.
export function buildSlips(allLegs, target, { count = 3, minLegs = 2, maxLegs = 8, overshoot = 1.25, accept = () => true, lift = {}, perGame = 2 } = {}) {
  // Candidates from every size of leg, so big payouts and touchdown legs are
  // in reach, not only the safest short-priced lines.
  const band = (l) => `${l.td ? 'td' : 'prop'}-${l.mult < 1.3 ? 0 : l.mult < 1.7 ? 1 : l.mult < 2.5 ? 2 : 3}`;
  const bands = new Map();
  [...allLegs].sort((x, y) => y.p - x.p).forEach((l) => {
    const k = band(l);
    if (!bands.has(k)) bands.set(k, []);
    if (bands.get(k).length < 14) bands.get(k).push(l);
  });
  const legs = [...bands.values()].flat().sort((x, y) => y.p - x.p);
  if (!legs.length) return [];
  const hi = target * overshoot;
  const best = Math.max(...legs.map((l) => l.mult));
  for (let size = minLegs; size <= maxLegs; size += 1) {
    if (best ** size < target) continue;
    const found = [];
    const pick = [];
    const players = new Map(); // playerId -> { td } for the legs already picked
    const games = new Map();
    let budget = 300000;
    const walk = (start, mult) => {
      if (found.length > 400 || budget-- <= 0) return;
      if (pick.length === size) {
        if (mult >= target && accept(pick)) {
          const plain = pick.reduce((s, l) => s * l.p, 1);
          const p = slipChance(pick, lift);
          found.push({ legs: [...pick], mult, p, boost: p / plain });
        }
        return;
      }
      // Even the biggest legs left cannot reach the target from here.
      if (mult * best ** (size - pick.length) < target) return;
      for (let i = start; i < legs.length; i += 1) {
        const l = legs[i];
        const m = mult * l.mult;
        if (m > hi) continue;
        const had = players.get(l.playerId);
        if (had && (had.td || !l.td)) continue;
        if ((games.get(l.gameId) || 0) >= perGame) continue;
        pick.push(l);
        if (l.playerId) players.set(l.playerId, { td: Boolean(had?.td || l.td) });
        games.set(l.gameId, (games.get(l.gameId) || 0) + 1);
        walk(i + 1, m);
        pick.pop();
        if (l.playerId) { if (had) players.set(l.playerId, had); else players.delete(l.playerId); }
        games.set(l.gameId, games.get(l.gameId) - 1);
      }
    };
    walk(0, 1);
    if (found.length) {
      found.sort((x, y) => y.p - x.p);
      const out = [];
      for (const s of found) {
        // Each option should be a real alternative, not the same slip with one leg swapped.
        const ids = new Set(s.legs.map((l) => l.id));
        const similar = out.some((o) => o.legs.filter((l) => ids.has(l.id)).length > Math.max(1, Math.floor(size / 2)));
        if (!similar) out.push(s);
        if (out.length === count) break;
      }
      return out;
    }
  }
  return [];
}

// Legs from the TrueOdds model's prediction file (one player's entry). The
// chance is the model's; the last ten games are shown as context only. Each
// market offers a safe, a steady and a bolder line.
// [market, label, lowest line worth offering]: below these a bookmaker would not bother.
const MODEL_MARKETS = [['pass_yds', 'passing yds', 150], ['rush_yds', 'rushing yds', 20], ['rec_yds', 'receiving yds', 20], ['rec', 'receptions', 2]];
export function modelLegs(player) {
  const base = { kind: 'player', source: 'model', gameId: player.game, playerId: player.id, who: player.name, position: player.pos, team: player.team };
  const legs = [];
  MODEL_MARKETS.forEach(([key, label, floor]) => {
    const m = player.markets?.[key];
    if (!m) return;
    const vals = (player.recent || player.last8)?.[key] || [];
    const seen = new Set();
    [0.85, 0.7, 0.55].forEach((min) => {
      let i = -1;
      m.p.forEach((q, k) => { if (q >= min && m.lines[k] >= floor) i = k; });
      if (i < 0 || seen.has(m.lines[i])) return;
      seen.add(m.lines[i]);
      const line = m.lines[i];
      const p = Math.min(0.95, m.p[i]);
      legs.push({
        ...base, id: `${player.id}-${key}-${line}`, stat: key, market: `${line}+ ${label}`, p, mult: 1 / p,
        hits: vals.filter((v) => v >= line).length, n: vals.length, pattern: vals.map((v) => v >= line), values: vals,
      });
    });
  });
  const td = player.markets?.td;
  if (typeof td === 'number' && td >= 0.2) {
    const vals = (player.recent || player.last8)?.td || [];
    const p = Math.min(0.95, td);
    legs.push({ ...base, id: `${player.id}-td`, td: true, market: 'Anytime touchdown', p, mult: 1 / p, hits: vals.filter(Boolean).length, n: vals.length, pattern: vals.map(Boolean) });
  }
  return legs;
}

// Long shots: touchdown scorers the game sets up who are not their team's
// usual threats. A player qualifies when his chance is modest (8% to 30%), he
// is not one of his team's two likeliest scorers, and at least one thing in
// this game points his way: a defence that gives up touchdowns to his
// position, usage freed by injured team-mates, a high projected score, or a
// chance well above his own recent scoring rate.
export function longShots(players) {
  const byTeam = new Map();
  players.forEach((p) => {
    if (typeof p.markets?.td !== 'number') return;
    if (!byTeam.has(p.team)) byTeam.set(p.team, []);
    byTeam.get(p.team).push(p);
  });
  const usual = new Set();
  byTeam.forEach((list) => [...list].sort((a, b) => b.markets.td - a.markets.td).slice(0, 2).forEach((p) => usual.add(p.id)));
  const legs = [];
  players.forEach((p) => {
    const td = p.markets?.td;
    if (typeof td !== 'number' || td < 0.08 || td >= 0.3 || usual.has(p.id)) return;
    const vals = (p.recent || p.last8)?.td || [];
    const rate = (vals.filter(Boolean).length + 0.5) / (vals.length + 3);
    const m = p.matchup || {};
    const why = [];
    if (m.td >= 1.15) why.push(`${p.opp} allows ${Math.round((m.td - 1) * 100)}% more TDs to ${p.pos}s than average`);
    if (m.freed >= 0.1) why.push(`team-mates out free up ${Math.round(m.freed * 100)}% of the team's touches`);
    if (m.teamPoints >= 26) why.push(`team projected for ${Math.round(m.teamPoints)} pts`);
    if (td >= rate * 1.4) { const k = vals.filter(Boolean).length; why.push(`chance well above his usual scoring rate (${k} ${k === 1 ? 'TD' : 'TDs'} in last ${vals.length})`); }
    if (!why.length) return;
    legs.push({
      kind: 'player', source: 'model', gameId: p.game, playerId: p.id, who: p.name, position: p.pos, team: p.team,
      id: `${p.id}-td`, td: true, market: 'Anytime touchdown', p: td, mult: 1 / td, why,
      hits: vals.filter(Boolean).length, n: vals.length, pattern: vals.map(Boolean), matchup: p.matchup,
    });
  });
  return legs.sort((a, b) => b.p - a.p);
}
