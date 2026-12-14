import { compareRows, rankOf } from './compare';

test('the better side gets the longer line, also where fewer is better', () => {
  const { rows, wins } = compareRows(
    [{ name: 'Points', value: '30' }, { name: 'Allowed', value: '10', lowerIsBetter: true }, { name: 'Sacks', value: '5' }],
    [{ name: 'Points', value: '10' }, { name: 'Allowed', value: '30', lowerIsBetter: true }, { name: 'Sacks', value: '5' }],
  );
  expect(rows.map((r) => r.better)).toEqual(['a', 'a', null]);
  expect(rows.map((r) => r.share)).toEqual([0.75, 0.75, 0.5]);
  expect(wins).toEqual({ a: 2, h: 0 });
});

test('ranks count best first and share ties', () => {
  expect(rankOf(20, [10, 20, 20, 30])).toBe(2);
  expect(rankOf(20, [10, 20, 20, 30], true)).toBe(2);
});
