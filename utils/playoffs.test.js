import { nflHalf, nflRound, uclHalves, uclRound } from './playoffs';

test('NFL: the top seed rests and the rest pair high against low', () => {
  const round = nflRound([7, 3, 1, 5, 2, 6, 4, 8].map((seed) => ({ seed })));
  expect(round.rests.seed).toBe(1);
  expect(round.games.map((g) => [g.home.seed, g.away.seed])).toEqual([[2, 7], [3, 6], [4, 5]]);
  expect(nflRound([{ seed: 1 }])).toBeNull();
});

test('Champions League: places 1 to 24 each appear once', () => {
  const groups = uclRound(Array.from({ length: 36 }, (_, i) => ({ table: { position: i + 1 } })));
  const places = groups.flatMap((g) => [...g.seeded, ...g.unseeded, ...g.waiting]).map((t) => t.table.position).sort((a, b) => a - b);
  expect(places).toEqual(Array.from({ length: 24 }, (_, i) => i + 1));
  expect(uclRound([])).toBeNull();
});

test('brackets hold every qualified team once, and the top two can only meet in the final', () => {
  const collect = (m) => [...m.slots.filter((s) => s.team).map((s) => s.place), ...(m.from || []).flatMap(collect)];
  const halves = uclHalves(Array.from({ length: 36 }, (_, i) => ({ abbr: `T${i + 1}`, table: { position: i + 1 } })));
  const [left, right] = halves.map((h) => collect(h.root));
  expect([...left, ...right].sort((a, b) => a - b)).toEqual(Array.from({ length: 24 }, (_, i) => i + 1));
  expect(left).toContain(1);
  expect(right).toContain(2);
  const afc = nflHalf('AFC', [1, 2, 3, 4, 5, 6, 7].map((seed) => ({ seed })), (t) => `S${t.seed}`);
  expect(collect(afc.root).sort()).toEqual([1, 2, 3, 4, 5, 6, 7]);
});
