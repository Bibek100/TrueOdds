import { payout, priceFor, fairProbs, formatLine, formatPrice, impliedProb, normalizeOdds, toNumber } from './odds';

test('reads American prices', () => {
  expect(toNumber('+120')).toBe(120);
  expect(toNumber('-155')).toBe(-155);
  expect(toNumber('EVEN')).toBe(100);
  expect(toNumber('o48.5')).toBe(48.5);
  expect(toNumber(null)).toBeNull();
});

test('formats prices and lines', () => {
  expect(formatPrice(120)).toBe('+120');
  expect(formatPrice(-155)).toBe('-155');
  expect(formatLine(2.5)).toBe('+2.5');
  expect(formatLine(0)).toBe('PK');
});

test('implied probability', () => {
  expect(impliedProb(100)).toBeCloseTo(0.5);
  expect(impliedProb(-200)).toBeCloseTo(2 / 3);
  expect(impliedProb(300)).toBeCloseTo(0.25);
});

test('fair probabilities add up to one', () => {
  const probs = fairProbs([-155, 370, 340]);
  expect(probs.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  expect(probs[0]).toBeGreaterThan(probs[1]);
});

test('normalises scoreboard and summary shapes', () => {
  const scoreboard = normalizeOdds({
    provider: { name: 'DraftKings' },
    overUnder: 48.5,
    spread: 2.5,
    moneyline: { home: { close: { odds: '+120' }, open: { odds: '-115' } }, away: { close: { odds: '-142' } } },
    pointSpread: { home: { close: { line: '+2.5', odds: '-103' } }, away: { close: { line: '-2.5', odds: '-117' } } },
    total: { over: { close: { line: 'o48.5', odds: '-111' } }, under: { close: { line: 'u48.5', odds: '-108' } } },
  });
  expect(scoreboard.moneyline).toMatchObject({ home: 120, away: -142, draw: null, homeOpen: -115 });
  expect(scoreboard.spread).toMatchObject({ home: 2.5, away: -2.5, homePrice: -103 });
  expect(scoreboard.total).toMatchObject({ line: 48.5, overPrice: -111, underPrice: -108 });

  const summary = normalizeOdds({
    overUnder: 3.5,
    spread: -0.5,
    overOdds: 125,
    underOdds: -155,
    homeTeamOdds: { moneyLine: -155 },
    awayTeamOdds: { moneyLine: 370 },
    drawOdds: { moneyLine: 340 },
  });
  expect(summary.moneyline).toMatchObject({ home: -155, away: 370, draw: 340 });
  expect(normalizeOdds(null)).toBeNull();
  expect(normalizeOdds({})).toBeNull();
});

test('returns and fair prices', () => {
  expect(payout(120, 10)).toBeCloseTo(22);
  expect(payout(-200, 10)).toBeCloseTo(15);
  expect(priceFor(0.5)).toBeCloseTo(-100);
  expect(priceFor(0.25)).toBeCloseTo(300);
  // A bet at the fair price neither wins nor loses on average.
  [0.2, 0.5, 0.73].forEach((p) => expect(p * payout(priceFor(p), 10)).toBeCloseTo(10));
});
