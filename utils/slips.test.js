import { smoothed, playerLegs, gameLegs, buildSlips, decimalFrom } from './slips';

const profile = (values, scored = []) => ({
  id: '1', name: 'Test Back', positionAbbr: 'RB', sport: 'nfl', canScore: true, team: null,
  main: { name: 'rushingYards', label: 'Rush yds' },
  games: values.map((v, i) => ({ id: String(i), main: v, scored: scored[i] || 0, stats: { rushingYards: String(v), receptions: String(3 + (i % 3)) } })),
});

test('short runs are pulled toward even', () => {
  expect(smoothed(8, 8)).toBe(0.9);
  expect(smoothed(7, 8)).toBeCloseTo(0.8);
  expect(smoothed(0, 8)).toBeCloseTo(0.1);
});

test('player legs pick lines the player has cleared most weeks', () => {
  const legs = playerLegs(profile([80, 72, 65, 90, 55, 70, 61, 40], [1, 0, 1, 1, 0, 1, 0, 1]), { id: 'g' });
  const steady = legs[0];
  expect(steady.market).toBe('55+ rushing yds');
  expect(steady.hits).toBe(7);
  expect(steady.pattern).toHaveLength(8);
  expect(legs.some((l) => l.market === 'Anytime touchdown')).toBe(true);
  expect(legs.some((l) => l.stat === 'receptions')).toBe(true);
  expect(playerLegs(profile([80, 70]), { id: 'g' })).toEqual([]);
});

test('game legs take the favourite with the margin removed', () => {
  const [leg] = gameLegs({ id: 'g', home: { name: 'Home' }, away: { name: 'Away' }, odds: { moneyline: { home: -200, away: 170 } } });
  expect(leg.who).toBe('Home');
  expect(leg.mult).toBeCloseTo(decimalFrom(-200));
  expect(leg.p).toBeGreaterThan(0.6);
  expect(leg.p).toBeLessThan(0.667);
});

test('slips reach the target with as few legs as they can', () => {
  const legs = Array.from({ length: 10 }, (_, i) => ({ id: `l${i}`, playerId: `p${i}`, gameId: `g${i % 5}`, p: 0.8 - i * 0.03, mult: 1 / (0.8 - i * 0.03) }));
  const [best] = buildSlips(legs, 2);
  expect(best.mult).toBeGreaterThanOrEqual(2 * 0.85); // within -15% of the target
  expect(best.mult).toBeLessThanOrEqual(2.5);
  const three = buildSlips(legs, 3);
  expect(three.length).toBeGreaterThan(0);
  three.forEach((s) => expect(s.mult).toBeGreaterThanOrEqual(3 * 0.85));
  expect(new Set(three.map((s) => s.legs.length)).size).toBe(1);
  const one = buildSlips([{ ...legs[0] }, { ...legs[1], playerId: 'p0' }], 1.2);
  expect(one).toEqual([]);
});

test('model legs use the model chance and keep the recent pattern', () => {
  const legs = require('./slips').modelLegs({
    id: '9', name: 'Model Receiver', pos: 'WR', game: 'g1',
    markets: { rec_yds: { lines: [40, 45, 50, 55, 60], p: [0.82, 0.74, 0.66, 0.57, 0.49] }, td: 0.31 },
    last8: { rec_yds: [30, 70, 55, 62, 41, 80, 48, 66], td: [0, 1, 0, 0, 1, 0, 0, 1] },
  });
  const steady = legs.find((l) => l.market === '45+ receiving yds');
  expect(steady.p).toBeCloseTo(0.74);
  expect(steady.hits).toBe(6);
  expect(legs.some((l) => l.market === '55+ receiving yds')).toBe(true);
  expect(legs.find((l) => l.td).hits).toBe(3);
});

test('linked legs raise the slip chance and a player may add his own touchdown', () => {
  const { buildSlips, slipChance } = require('./slips');
  const yards = { id: 'a', playerId: 'p1', gameId: 'g', team: 't', position: 'RB', stat: 'rush_yds', p: 0.6, mult: 1 / 0.6 };
  const td = { id: 'b', playerId: 'p1', gameId: 'g', team: 't', position: 'RB', td: true, p: 0.4, mult: 2.5 };
  const lift = { 'same player: yards + TD': 1.34 };
  expect(slipChance([yards, td], lift)).toBeCloseTo(0.3216);
  expect(slipChance([yards, td], {})).toBeCloseTo(0.24);
  const [best] = buildSlips([yards, td], 4, { lift, perGame: 8 });
  expect(best.legs.map((l) => l.id)).toEqual(['a', 'b']);
  const twoYards = { ...yards, id: 'c', stat: 'rec_yds' };
  expect(buildSlips([yards, twoYards], 2.5, { perGame: 8 })).toEqual([]);
});

test('a set leg count gives slips of exactly that size, and long shots need a reason', () => {
  const { buildSlips, longShots, marketOf } = require('./slips');
  const mk = (i, stat, p) => ({ id: `l${i}`, playerId: `p${i}`, gameId: `g${i}`, stat, p, mult: 1 / p });
  const legs = [mk(1, 'rec', 0.9), mk(2, 'rec_yds', 0.88), mk(3, 'rush_yds', 0.86), mk(4, 'rec', 0.84), mk(5, 'rec', 0.8)];
  expect(marketOf(legs[0])).toBe('rec');
  expect(marketOf({ td: true })).toBe('td');
  const [s] = buildSlips(legs, 1.5, { minLegs: 4, maxLegs: 4, overshoot: Infinity });
  expect(s.legs).toHaveLength(4);
  const player = (id, team, td, extra = {}) => ({ id, team, name: id, pos: 'WR', opp: 'X', game: 'g', markets: { td }, recent: { td: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1] }, matchup: { td: 1, freed: 0, teamPoints: 20, ...extra } });
  const shots = longShots([
    player('star', 't', 0.5), player('two', 't', 0.4),
    player('backup', 't', 0.18, { td: 1.3 }), player('quiet', 't', 0.12, { td: 1, teamPoints: 18 }),
  ]);
  expect(shots.map((l) => l.playerId)).toEqual(['backup']);
  expect(shots[0].why[0]).toMatch(/allows 30% more TDs/);
});

test('slips have the chosen number of legs, likeliest first', () => {
  const { slipsFor } = require('../components/Slips');
  const td = (i, p) => ({ id: `t${i}`, playerId: `p${i}`, gameId: `g${i}`, td: true, p, mult: 1 / p });
  const legs = [td(1, 0.3), td(2, 0.6), td(3, 0.5), td(4, 0.45)];
  const two = slipsFor(legs, { legs: 2, markets: ['td'] });
  two.slips.forEach((s) => expect(s.legs).toHaveLength(2));
  expect(two.slips[0].legs.map((l) => l.id).sort()).toEqual(['t2', 't3']);
  expect(two.slips.map((s) => s.p)).toEqual([...two.slips.map((s) => s.p)].sort((a, b) => b - a));
  const three = slipsFor(legs, { legs: 3, markets: ['td'] });
  expect(three.slips[0].legs.map((l) => l.id).sort()).toEqual(['t2', 't3', 't4']);
});

test('joint chance: exact for different games, linked within a game', () => {
  const { slipChance, bothLand, normInv } = require('./slips');
  expect(normInv(0.5)).toBeCloseTo(0, 6);
  expect(normInv(0.975)).toBeCloseTo(1.959964, 4);
  // Independent normals: plain product. Perfectly linked: the smaller chance.
  expect(bothLand(0.6, 0.4, 0)).toBeCloseTo(0.24, 6);
  expect(bothLand(0.5, 0.5, 0.5)).toBeCloseTo(1 / 3, 3); // 1/4 + asin(0.5)/(2*pi)
  const yards = { id: 'a', playerId: 'p1', gameId: 'g', team: 't', position: 'RB', stat: 'rush_yds', p: 0.6 };
  const td = { id: 'b', playerId: 'p1', gameId: 'g', team: 't', position: 'RB', td: true, p: 0.4 };
  const other = { id: 'c', playerId: 'p2', gameId: 'h', team: 'u', position: 'WR', stat: 'rec', p: 0.7 };
  const rho = { 'same player: yards + TD': 0.3 };
  expect(slipChance([yards, other], { rho })).toBeCloseTo(0.42, 6);
  const linked = slipChance([yards, td], { rho });
  expect(linked).toBeGreaterThan(0.24);
  expect(linked).toBeLessThan(0.4);
  // Three legs from one game: simulation lands near the exact pair times the third when the third is unlinked.
  const third = { id: 'd', playerId: 'p3', gameId: 'g', team: 'v', position: 'WR', stat: 'rec', p: 0.5 };
  expect(slipChance([yards, td, third], { rho }, { draws: 40000 })).toBeCloseTo(linked * 0.5, 2);
});

test('DraftKings lines: the model picks the side, and an under runs against an over', () => {
  const { dkLegs, slipChance } = require('./slips');
  const player = { id: 'k', name: 'K', pos: 'TE', team: 't', game: 'g', markets: { td: 0.36 },
    recent: { rec: [3, 6, 2, 4, 5, 3, 7, 4, 2, 5], rec_yds: [30, 70, 20, 45, 60, 40, 80, 50, 25, 55], td: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0] },
    dk: { rec: { line: 4.5, over: 0.39 }, rec_yds: { line: 54.5, over: 0.58 } } };
  const legs = dkLegs(player);
  const rec = legs.find((l) => l.stat === 'rec');
  expect(rec.under).toBe(true);
  expect(rec.p).toBeCloseTo(0.61, 6);
  expect(rec.market).toBe('Under 4.5 receptions');
  expect(rec.hits).toBe(6); // games under 4.5
  const yds = legs.find((l) => l.stat === 'rec_yds');
  expect(yds.under).toBe(false);
  expect(legs.find((l) => l.td).tdFair).toBe(true);
  // Same player, under receptions with over receiving yards: strongly opposed, so less likely together.
  const rho = { 'same player: two yardage props': 0.27 };
  const r = { ...rec, stat: 'rec', playerId: 'k', gameId: 'g' };
  const y = { ...yds, stat: 'rush_yds', playerId: 'k', gameId: 'g' };
  expect(slipChance([r, y], { rho })).toBeLessThan(r.p * y.p);
});

test('options differ: a leg appears in at most three of them', () => {
  const legs = Array.from({ length: 16 }, (_, i) => ({ id: `l${i}`, playerId: `p${i}`, gameId: `g${i}`, stat: 'rec', p: 0.9 - i * 0.01, mult: 1 / (0.9 - i * 0.01) }));
  const slips = buildSlips(legs, 1, { minLegs: 2, maxLegs: 2, overshoot: Infinity, undershoot: 0, count: 12 });
  expect(slips).toHaveLength(12);
  const uses = {};
  slips.forEach((s) => s.legs.forEach((l) => { uses[l.id] = (uses[l.id] || 0) + 1; }));
  expect(Math.max(...Object.values(uses))).toBeLessThanOrEqual(3);
  expect(slips.map((s) => s.p)).toEqual([...slips.map((s) => s.p)].sort((a, b) => b - a));
});
