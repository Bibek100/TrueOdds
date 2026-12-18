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
  // A 2+ touchdowns leg moves with other legs the way a touchdown leg does.
  const isTd = (l) => l.td || l.stat === 'tds';
  if (a.playerId === b.playerId) {
    if (isTd(a) || isTd(b)) return 'same player: yards + TD';
    return new Set([a.stat, b.stat]).size === 2 && [a.stat, b.stat].every((x) => x === 'rec' || x === 'rec_yds') ? 'same player: yards + receptions' : 'same player: two yardage props';
  }
  if (!a.team || !b.team || a.team !== b.team) return 'opponents';
  const qb = a.position === 'QB' ? a : b.position === 'QB' ? b : null;
  if (qb) {
    const other = qb === a ? b : a;
    return other.stat === 'rec' || other.stat === 'rec_yds' ? 'QB + his receiver' : 'QB + team-mate (other)';
  }
  if (isTd(a) && isTd(b)) return 'two team-mates: both TD';
  if ((a.stat === 'rec' || a.stat === 'rec_yds') && (b.stat === 'rec' || b.stat === 'rec_yds')) return 'two team-mates: both receiving';
  return 'two team-mates: other';
}

// ---- Joint chance of a slip ------------------------------------------------
// Multiplying chances is right only for legs from different games. Legs in one
// game move together (the team's day, a player's yards and his own touchdown),
// so each leg is treated as a hidden normal variable that lands when it falls
// below its chance (each leg keeps exactly the model's chance), linked by a
// correlation per kind of pair measured from 2020-2025 games (rho in the
// prediction file). Two legs from one game: exact; three or more: simulation.

// Inverse of the standard normal distribution (Acklam's approximation).
export function normInv(p) {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const q = Math.min(Math.max(p, 1e-9), 1 - 1e-9);
  if (q < 0.02425) {
    const r = Math.sqrt(-2 * Math.log(q));
    return (((((c[0] * r + c[1]) * r + c[2]) * r + c[3]) * r + c[4]) * r + c[5]) / ((((d[0] * r + d[1]) * r + d[2]) * r + d[3]) * r + 1);
  }
  if (q > 1 - 0.02425) return -normInv(1 - q);
  const r = q - 0.5;
  const t = r * r;
  return (((((a[0] * t + a[1]) * t + a[2]) * t + a[3]) * t + a[4]) * t + a[5]) * r / (((((b[0] * t + b[1]) * t + b[2]) * t + b[3]) * t + b[4]) * t + 1);
}

// Chance two linked normals both fall below their cut points: P(both) when
// unlinked, plus the integral of the bivariate density over the link
// (20-point Gauss-Legendre).
const GL_X = [0.0765265211334973, 0.2277858511416451, 0.3737060887154195, 0.5108670019508271, 0.636053680726515, 0.7463319064601508, 0.8391169718222188, 0.9122344282513259, 0.9639719272779138, 0.9931285991850949];
const GL_W = [0.1527533871307258, 0.1491729864726037, 0.1420961093183820, 0.1316886384491766, 0.1181945319615184, 0.1019301198172404, 0.0832767415767048, 0.0626720483341091, 0.0406014298003869, 0.0176140071391521];
const normCdf = (z) => {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const y = 1 - 0.3989422804014327 * Math.exp(-z * z / 2) * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? y : 1 - y;
};
export function bothLand(pa, pb, rho) {
  if (!rho) return pa * pb;
  const h = normInv(pa);
  const k = normInv(pb);
  const dens = (r) => Math.exp(-(h * h - 2 * r * h * k + k * k) / (2 * (1 - r * r))) / (2 * Math.PI * Math.sqrt(1 - r * r));
  let sum = 0;
  for (let i = 0; i < GL_X.length; i += 1) {
    sum += GL_W[i] * (dens((rho / 2) * (1 + GL_X[i])) + dens((rho / 2) * (1 - GL_X[i])));
  }
  return Math.min(pa, pb, Math.max(0, normCdf(h) * normCdf(k) + (rho / 2) * sum));
}

// A fixed-seed random stream, so the same slip always shows the same chance.
function normals(seed) {
  let s = seed >>> 0;
  const uni = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return () => Math.sqrt(-2 * Math.log(uni() || 1e-12)) * Math.cos(2 * Math.PI * uni());
}

function cholesky(S) {
  const n = S.length;
  const L = S.map(() => new Array(n).fill(0));
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j <= i; j += 1) {
      let v = S[i][j];
      for (let k = 0; k < j; k += 1) v -= L[i][k] * L[j][k];
      if (i === j) {
        if (v <= 1e-9) return null;
        L[i][i] = Math.sqrt(v);
      } else L[i][j] = v / L[j][j];
    }
  }
  return L;
}

function groupChance(group, rho, draws) {
  if (group.length === 1) return group[0].p;
  // An under lands when the over misses, so its links run the other way.
  const r = (a, b) => (rho[pairKind(a, b)] || 0) * (a.under ? -1 : 1) * (b.under ? -1 : 1);
  if (group.length === 2) return bothLand(group[0].p, group[1].p, r(group[0], group[1]));
  let S = group.map((a, i) => group.map((b, j) => (i === j ? 1 : r(a, b))));
  let L = cholesky(S);
  for (let tries = 0; !L && tries < 20; tries += 1) {
    S = S.map((row, i) => row.map((v, j) => (i === j ? 1 : v * 0.9)));
    L = cholesky(S);
  }
  const z = group.map((l) => normInv(l.p));
  const next = normals(group.length * 7919 + Math.round(group.reduce((s, l) => s + l.p, 0) * 1e6));
  const n = group.length;
  const e = new Array(n);
  let landed = 0;
  for (let t = 0; t < draws; t += 1) {
    for (let i = 0; i < n; i += 1) e[i] = next();
    let all = true;
    for (let i = 0; i < n && all; i += 1) {
      let x = 0;
      for (let k = 0; k <= i; k += 1) x += L[i][k] * e[k];
      if (x > z[i]) all = false;
    }
    if (all) landed += 1;
  }
  return landed / draws;
}

// Chance every leg lands. With measured links (rho) the joint chance above;
// without them (older prediction files), the product adjusted by pair lifts.
export function slipChance(legs, links = {}, { draws = 6000 } = {}) {
  const rho = links.rho;
  if (!rho) {
    let p = legs.reduce((s, l) => s * l.p, 1);
    for (let i = 0; i < legs.length; i += 1) {
      for (let j = i + 1; j < legs.length; j += 1) {
        const k = pairKind(legs[i], legs[j]);
        const f = links[k];
        if (k !== 'different games' && k !== 'opponents' && f && Math.abs(f - 1) >= 0.03) p *= f;
      }
    }
    return Math.min(p, Math.min(...legs.map((l) => l.p)));
  }
  const games = new Map();
  legs.forEach((l) => { if (!games.has(l.gameId)) games.set(l.gameId, []); games.get(l.gameId).push(l); });
  let p = 1;
  games.forEach((g) => { p *= groupChance(g, rho, draws); });
  return p;
}

// The best slips that reach a target multiplier. Fewer legs come first (every
// leg is another thing that has to go right), then the higher chance; with
// legs set, only slips of exactly that many legs. accept(legs) can demand a
// mix, such as at least one touchdown leg. A player may give one yardage leg
// and his own touchdown, never two yardage legs.
export function buildSlips(allLegs, target, { count = 3, minLegs = 2, maxLegs = 8, overshoot = 1.25, undershoot = 0.85, accept = () => true, lift = {}, perGame = 2, reuse = 3, distinct = 0, bandSize = 14 } = {}) {
  // Candidates from every size of leg, so big payouts and touchdown legs are
  // in reach, not only the safest short-priced lines.
  const band = (l) => `${l.td ? 'td' : 'prop'}-${l.mult < 1.3 ? 0 : l.mult < 1.7 ? 1 : l.mult < 2.5 ? 2 : 3}`;
  const bands = new Map();
  [...allLegs].sort((x, y) => y.p - x.p).forEach((l) => {
    const k = band(l);
    if (!bands.has(k)) bands.set(k, []);
    if (bands.get(k).length < bandSize) bands.get(k).push(l);
  });
  const all = [...bands.values()].flat().sort((x, y) => y.p - x.p);
  if (!all.length) return [];
  let legs = all;
  // A slip counts for a payout if it lands within -15% / +25% of it.
  const lo = target * undershoot;
  const hi = target * overshoot;
  const best = Math.max(...legs.map((l) => l.mult));
  for (let size = minLegs; size <= maxLegs; size += 1) {
    if (best ** size < lo) continue;
    // Options should differ: a leg may appear in at most `reuse` of them. The
    // search runs again without the legs already used up, until there are
    // `count` options or nothing more can be built.
    const out = [];
    const used = new Map();
    legs = all;
    for (let round = 0; round < 6 && out.length < count; round += 1) {
    const found = [];
    const pick = [];
    const players = new Map(); // playerId -> { td } for the legs already picked
    const games = new Map();
    const kinds = new Map(); // market -> legs picked from it; `distinct` markets are needed in all
    let budget = 300000;
    const walk = (start, mult) => {
      if (found.length > 400 || budget-- <= 0) return;
      if (pick.length === size) {
        if (mult >= lo && accept(pick)) {
          found.push({ legs: [...pick], mult, plain: pick.reduce((s, l) => s * l.p, 1) });
        }
        return;
      }
      // Even the biggest legs left cannot reach the target from here.
      if (mult * best ** (size - pick.length) < lo) return;
      for (let i = start; i < legs.length; i += 1) {
        const l = legs[i];
        const m = mult * l.mult;
        if (m > hi) continue;
        const had = players.get(l.playerId);
        if (had && (had.td || !l.td)) continue;
        if ((games.get(l.gameId) || 0) >= perGame) continue;
        const kind = marketOf(l);
        // Not enough legs left to reach the number of different markets asked for.
        if (kinds.size + (kinds.has(kind) ? 0 : 1) + (size - pick.length - 1) < Math.min(distinct, size)) continue;
        kinds.set(kind, (kinds.get(kind) || 0) + 1);
        pick.push(l);
        if (l.playerId) players.set(l.playerId, { td: Boolean(had?.td || l.td) });
        games.set(l.gameId, (games.get(l.gameId) || 0) + 1);
        walk(i + 1, m);
        pick.pop();
        if (kinds.get(kind) > 1) kinds.set(kind, kinds.get(kind) - 1); else kinds.delete(kind);
        if (l.playerId) { if (had) players.set(l.playerId, had); else players.delete(l.playerId); }
        games.set(l.gameId, games.get(l.gameId) - 1);
      }
    };
    walk(0, 1);
    if (!found.length) break;
    // The joint chance is costly to work out, so only the likeliest slips by
    // plain multiplication get it, first as a quick estimate to rank them;
    // the options that are kept get the full calculation below.
    const ranked = found.sort((x, y) => y.plain - x.plain).slice(0, 60).map((s) => ({ ...s, p: slipChance(s.legs, lift, { draws: 1200 }) })).sort((x, y) => y.p - x.p);
    for (const s of ranked) {
      // Each option should be a real alternative, not the same slip with one leg swapped.
      const ids = new Set(s.legs.map((l) => l.id));
      const similar = out.some((o) => o.legs.filter((l) => ids.has(l.id)).length > Math.max(1, Math.floor(size / 2)));
      if (similar || s.legs.some((l) => (used.get(l.id) || 0) >= reuse)) continue;
      out.push(s);
      s.legs.forEach((l) => used.set(l.id, (used.get(l.id) || 0) + 1));
      if (out.length === count) break;
    }
    // Search again without the legs that are used up; if none are, without
    // any leg already in an option, so the next options are new ones.
    let left = legs.filter((l) => (used.get(l.id) || 0) < reuse);
    if (left.length === legs.length) left = legs.filter((l) => !used.has(l.id));
    if (left.length === legs.length) break;
    legs = left;
    }
    if (out.length) {
      return out.map((s) => { const p = slipChance(s.legs, lift); return { legs: s.legs, mult: s.mult, p, boost: p / s.plain }; }).sort((x, y) => y.p - x.p);
    }
  }
  return [];
}

// Legs from the TrueOdds model's prediction file (one player's entry). The
// chance is the model's; the last ten games are shown as context only. Each
// market offers a safe, a steady and a bolder line.
// [market, label, lowest line worth offering]: below these a bookmaker would not bother.
const MODEL_MARKETS = [
  ['pass_yds', 'passing yds', 150], ['rush_yds', 'rushing yds', 20], ['rec_yds', 'receiving yds', 20], ['rec', 'receptions', 2],
  ['car', 'rush attempts', 8], ['rush_rec_yds', 'rush + rec yds', 30], ['pass_cmp', 'completions', 12], ['pass_att', 'pass attempts', 20], ['pass_td', 'passing TDs', 1],
];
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
  // Two or more touchdowns: rare for anyone, so it is offered from 8%.
  const many = player.markets?.tds;
  const k = many ? many.lines.indexOf(2) : -1;
  if (k >= 0 && many.p[k] >= 0.08) {
    const vals = (player.recent || player.last8)?.tds || [];
    const p = many.p[k];
    legs.push({ ...base, id: `${player.id}-tds-2`, stat: 'tds', market: '2+ touchdowns', p, mult: 1 / p, hits: vals.filter((v) => v >= 2).length, n: vals.length, pattern: vals.map((v) => v >= 2), values: vals });
  }
  return legs;
}

// Long shots: touchdown scorers the game sets up who are not their team's
// usual threats. A player qualifies when his chance is modest (8% to 30%), he
// is not one of his team's two likeliest scorers, and at least one thing in
// this game points his way: a defence that gives up touchdowns to his
// position, usage freed by injured team-mates, a high projected score, or a
// chance well above his own recent scoring rate.
export function longShots(players, { needReason = true } = {}) {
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
    if (needReason && !why.length) return;
    legs.push({
      kind: 'player', source: 'model', gameId: p.game, playerId: p.id, who: p.name, position: p.pos, team: p.team,
      id: `${p.id}-td`, td: true, market: 'Anytime touchdown', p: td, mult: 1 / td, why,
      hits: vals.filter(Boolean).length, n: vals.length, pattern: vals.map(Boolean), matchup: p.matchup,
    });
  });
  return legs.sort((a, b) => b.p - a.p);
}

// ---- Real sportsbook prices ------------------------------------------------
// The model's chance with the price one book actually pays (from the
// prediction file's odds, The Odds API). A parlay is placed at one book, so
// every leg of a slip uses the same book. value = chance x price - 1: above 0
// the book pays more than the model's chance is worth.
export const decimalOf = (american) => (american > 0 ? 1 + american / 100 : 1 + 100 / -american);
const MARKET_LABEL = { pass_yds: 'passing yds', rush_yds: 'rushing yds', rec_yds: 'receiving yds', rec: 'receptions' };

export function pricedLegs(player, book) {
  const odds = player.odds;
  if (!odds || !book) return [];
  const base = { kind: 'player', source: 'model', gameId: player.game, playerId: player.id, who: player.name, position: player.pos, team: player.team };
  const recent = player.recent || player.last8 || {};
  const legs = [];
  Object.entries(odds).forEach(([key, lines]) => {
    if (key === 'td') {
      const price = lines.td?.[book];
      const p = player.markets?.td;
      if (price == null || typeof p !== 'number') return;
      const vals = recent.td || [];
      const dec = decimalOf(price);
      legs.push({ ...base, id: `${player.id}-td-${book}`, td: true, market: 'Anytime touchdown', p: Math.min(0.95, p), mult: dec, price, book,
        value: p * dec - 1, hits: vals.filter(Boolean).length, n: vals.length, pattern: vals.map(Boolean) });
      return;
    }
    const m = player.markets?.[key];
    if (!m) return;
    Object.entries(lines).forEach(([line, books]) => {
      const price = books[book];
      const i = m.lines.indexOf(Number(line));
      if (price == null || i < 0) return;
      const p = Math.min(0.95, m.p[i]);
      const floor = MODEL_MARKETS.find(([k]) => k === key)?.[2] || 0;
      if (p < 0.25 || Number(line) < floor) return;
      const vals = recent[key] || [];
      const t = Number(line);
      const dec = decimalOf(price);
      legs.push({ ...base, id: `${player.id}-${key}-${line}-${book}`, stat: key, market: `${line}+ ${MARKET_LABEL[key]}`, p, mult: dec, price, book,
        value: p * dec - 1, hits: vals.filter((v) => v >= t).length, n: vals.length, pattern: vals.map((v) => v >= t), values: vals });
    });
  });
  return legs;
}

// DraftKings' main lines from ESPN (lines only; main prop lines are priced
// close to -115 each side, shown as an estimate). For each line the model
// picks the side it favours, over or under. Touchdowns have no DraftKings
// price in ESPN's feed, so they keep the model's fair odds and say so.
export const DK_PRICE = -115;
export function dkLegs(player) {
  const base = { kind: 'player', source: 'model', gameId: player.game, playerId: player.id, who: player.name, position: player.pos, team: player.team, book: 'dk' };
  const recent = player.recent || player.last8 || {};
  const legs = [];
  Object.entries(player.dk || {}).forEach(([key, { line, over }]) => {
    const under = over < 0.5;
    const p = Math.min(0.95, under ? 1 - over : over);
    const vals = recent[key] || [];
    const hit = (v) => (under ? v < line : v > line);
    const dec = decimalOf(DK_PRICE);
    legs.push({ ...base, id: `${player.id}-${key}-dk`, stat: key, under, approx: true,
      market: `${under ? 'Under' : 'Over'} ${line} ${MARKET_LABEL[key]}`, p, mult: dec, price: DK_PRICE, value: p * dec - 1,
      hits: vals.filter(hit).length, n: vals.length, pattern: vals.map(hit), values: vals });
  });
  const td = player.markets?.td;
  if (typeof td === 'number' && td >= 0.2) {
    const vals = recent.td || [];
    legs.push({ ...base, id: `${player.id}-td-dk`, td: true, tdFair: true, market: 'Anytime touchdown', p: Math.min(0.95, td), mult: 1 / Math.min(0.95, td),
      hits: vals.filter(Boolean).length, n: vals.length, pattern: vals.map(Boolean) });
  }
  return legs;
}
