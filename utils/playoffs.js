// The playoff round as today's standings would make it.

// NFL first round, one conference: the top team rests, then 2nd v 7th, 3rd v 6th
// and 4th v 5th, the higher place at home. teams need { seed }.
export function nflRound(teams) {
  const at = (n) => teams.find((t) => t.seed === n);
  const games = [[2, 7], [3, 6], [4, 5]].map(([home, away]) => ({ home: at(home), away: at(away) }));
  if (!at(1) || games.some((g) => !g.home || !g.away)) return null;
  return { rests: at(1), games };
}

// Champions League: places 9 to 24 play for eight spots in the last 16. UEFA pairs
// neighbouring places and a draw decides who meets whom inside each group, so each
// group is two seeded teams, two unseeded ones and the two top-eight teams waiting.
export function uclRound(teams) {
  const at = (n) => teams.find((t) => t.table?.position === n);
  const groups = [
    [[15, 16], [17, 18], [1, 2]],
    [[13, 14], [19, 20], [3, 4]],
    [[11, 12], [21, 22], [5, 6]],
    [[9, 10], [23, 24], [7, 8]],
  ].map(([seeded, unseeded, waiting]) => ({ seeded: seeded.map(at), unseeded: unseeded.map(at), waiting: waiting.map(at) }));
  return groups.every((g) => [...g.seeded, ...g.unseeded, ...g.waiting].every(Boolean)) ? groups : null;
}

const slot = (place, team, label) => ({ place, team, label });
const text = (t) => ({ text: t });

// One NFL conference as a bracket, drawn as if the better-placed teams win. The top
// team always meets the lowest-placed team left, so the real lines can differ.
export function nflHalf(name, teams, label) {
  const round = nflRound(teams);
  if (!round) return null;
  const s = (t) => slot(t.seed, t, label(t));
  const [g27, g36, g45] = round.games.map((g) => ({ key: `${name}${g.home.seed}`, slots: [s(g.home), s(g.away)] }));
  return {
    name,
    root: {
      key: `${name}-final`, slots: [text(`${name} winner 1`), text(`${name} winner 2`)],
      from: [
        { key: `${name}-top`, slots: [s(round.rests), text('Winner 4 v 5')], from: [g45] },
        { key: `${name}-low`, slots: [text('Winner 2 v 7'), text('Winner 3 v 6')], from: [g27, g36] },
      ],
    },
  };
}

// The Champions League as a bracket. Each side holds one team of every pair of places
// (1 or 2, 3 or 4, ...) and a draw settles which, so this is one possible draw.
export function uclHalves(teams) {
  if (!uclRound(teams)) return null;
  const s = (n) => { const t = teams.find((x) => x.table.position === n); return slot(n, t, t.abbr || t.name); };
  const last16 = (top) => ({ key: `r${top}`, slots: [s(top), text(`${17 - top} or ${16 + top}`)], from: [{ key: `p${top}`, slots: [s(17 - top), s(16 + top)] }] });
  const side = (key, [a, b, c, d]) => ({
    root: {
      key, slots: [text('Not known yet'), text('Not known yet')],
      from: [[a, b], [c, d]].map((pair) => ({ key: `${key}${pair[0]}`, slots: [text('Not known yet'), text('Not known yet')], from: pair.map(last16) })),
    },
  });
  return [side('left', [1, 8, 4, 5]), side('right', [2, 7, 3, 6])];
}
