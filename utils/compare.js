const num = (v) => parseFloat(String(v).replace(/,/g, '')) || 0;

// Pairs two teams' stats by name and works out, for each, who is better ('a',
// 'h' or null when level) and the first team's share of the line between them.
// Where fewer is better the share is turned round, so more line always means better.
export function compareRows(away, home) {
  const wins = { a: 0, h: 0 };
  const rows = away.map((a) => ({ a, h: home.find((x) => x.name === a.name) })).filter((r) => r.h).map(({ a, h }) => {
    const [av, hv] = [num(a.value), num(h.value)];
    const low = Boolean(a.lowerIsBetter);
    const better = av === hv ? null : (av > hv) !== low ? 'a' : 'h';
    if (better) wins[better] += 1;
    const total = Math.max(av, 0) + Math.max(hv, 0);
    const raw = total ? Math.max(av, 0) / total : 0.5;
    return { a, h, better, share: Math.min(0.95, Math.max(0.05, low ? 1 - raw : raw)) };
  });
  return { rows, wins };
}

// A team's place among all teams' values, best first; level teams share a place.
export const rankOf = (value, all, lowerIsBetter) => all.filter((v) => (lowerIsBetter ? v < value : v > value)).length + 1;
