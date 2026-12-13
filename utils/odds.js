// Odds helpers. All prices are American odds (+120, -155).

export function toNumber(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const s = String(v).trim().toUpperCase();
  if (s === 'EVEN' || s === 'EV') return 100;
  const n = parseFloat(s.replace(/[^0-9.+-]/g, ''));
  return Number.isFinite(n) ? n : null;
}

export function formatPrice(n) {
  if (n === null || n === undefined) return '–';
  const r = Math.round(n);
  return r > 0 ? `+${r}` : `${r}`;
}

export function formatLine(n) {
  if (n === null || n === undefined) return '–';
  if (n === 0) return 'PK';
  return n > 0 ? `+${n}` : `${n}`;
}

// Probability a price implies, including the bookmaker's margin.
export function impliedProb(price) {
  if (price === null || price === undefined || price === 0) return null;
  return price > 0 ? 100 / (price + 100) : -price / (-price + 100);
}

// Remove the bookmaker's margin so the outcomes add up to 100%.
export function fairProbs(prices) {
  const raw = prices.map(impliedProb);
  if (raw.some((p) => p === null)) return prices.map(() => null);
  const sum = raw.reduce((a, b) => a + b, 0);
  return raw.map((p) => p / sum);
}

export function pct(p, digits = 0) {
  if (p === null || p === undefined) return '–';
  return `${(p * 100).toFixed(digits)}%`;
}

// Normalise an ESPN odds object (scoreboard or summary shape) into one shape.
export function normalizeOdds(o) {
  if (!o) return null;
  const pick = (...vals) => {
    for (const v of vals) {
      const n = toNumber(v);
      if (n !== null) return n;
    }
    return null;
  };
  const ml = o.moneyline || {};
  const ps = o.pointSpread || {};
  const tot = o.total || {};
  const odds = {
    provider: o.provider?.displayName || o.provider?.name || null,
    details: o.details || null,
    moneyline: {
      home: pick(ml.home?.close?.odds, o.homeTeamOdds?.moneyLine),
      away: pick(ml.away?.close?.odds, o.awayTeamOdds?.moneyLine),
      draw: pick(ml.draw?.close?.odds, o.drawOdds?.moneyLine),
      homeOpen: pick(ml.home?.open?.odds),
      awayOpen: pick(ml.away?.open?.odds),
      drawOpen: pick(ml.draw?.open?.odds),
    },
    spread: {
      home: pick(ps.home?.close?.line, o.spread),
      homePrice: pick(ps.home?.close?.odds, o.homeTeamOdds?.spreadOdds),
      awayPrice: pick(ps.away?.close?.odds, o.awayTeamOdds?.spreadOdds),
      homeOpen: pick(ps.home?.open?.line),
    },
    total: {
      line: pick(o.overUnder, tot.over?.close?.line),
      overPrice: pick(tot.over?.close?.odds, o.overOdds),
      underPrice: pick(tot.under?.close?.odds, o.underOdds),
      open: pick(tot.over?.open?.line),
    },
  };
  odds.spread.away = odds.spread.home === null ? null : -odds.spread.home;
  const has = odds.moneyline.home !== null || odds.spread.home !== null || odds.total.line !== null;
  return has ? odds : null;
}

// Money returned by a winning bet, stake included.
export function payout(price, stake) {
  return stake * (price > 0 ? 1 + price / 100 : 1 + 100 / -price);
}

// The American price that exactly matches a probability, with no margin in it.
export function priceFor(p) {
  if (!(p > 0 && p < 1)) return null;
  return p >= 0.5 ? (-100 * p) / (1 - p) : (100 * (1 - p)) / p;
}
