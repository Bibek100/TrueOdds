// Season top scorers before ESPN's records begin, read from Wikipedia's
// per-competition lists. Used only by the prepared-data job.
export const SCORER_LISTS = {
  'eng.1': 'List of English football first tier top scorers',
  'esp.1': 'Pichichi Trophy',
  'ita.1': 'Capocannoniere',
  'ger.1': 'List of Bundesliga top scorers by season',
  'fra.1': 'List of Ligue 1 top scorers',
  'uefa.champions': 'List of UEFA Champions League top scorers',
};

const clean = (t) => t.replace(/<ref[^>]*\/>/g, '').replace(/<ref[\s\S]*?<\/ref>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/\{\{(efn|refn|sfn)[^{}]*(\{\{[^{}]*\}\}[^{}]*)*\}\}/gi, '');
const FLAG = /^\{\{\s*(flag|flagicon|fba|fbaicon|flagu|flagcountry|[A-Z]{3})\b/;

// The names in one table cell: links and sortname templates, flags left out.
function names(cell) {
  const out = [];
  for (const m of cell.matchAll(/\{\{[^{}]*\}\}|\[\[[^\]]*\]\]/g)) {
    const raw = m[0];
    if (raw.startsWith('[[')) {
      if (/^\[\[(File|Image):/i.test(raw)) continue;
      const [target, shown] = raw.slice(2, -2).split('|');
      out.push((shown || target).trim());
    } else if (/^\{\{\s*sortname\|/i.test(raw)) {
      const [, first = '', last = ''] = raw.slice(2, -2).split('|');
      out.push(`${first} ${last}`.trim());
    } else if (FLAG.test(raw)) continue;
  }
  return out;
}

const whole = (cell) => {
  const text = cell.replace(/\{\{center\|(\d+)\}\}/i, '$1').replace(/^[^|]*\|(?!\|)/, '').replace(/'/g, '').trim();
  return /^\d{1,3}$/.test(text) ? Number(text) : null;
};

// Every season row of a list: the season's first year, the players, their clubs
// and the whole-number cells (goals is one of them; which one differs per list).
export function parseScorerList(wikitext) {
  const rows = [];
  let open = null;
  clean(wikitext).split('\n|-').forEach((raw) => {
    // A double bar inside a template is an empty field, not a cell boundary.
    const row = raw.replace(/\{\{[^{}]*\}\}/g, (m) => m.replace(/\|\|/g, '| |'));
    const cells = row.split(/\n[|!]/).slice(1).flatMap((c) => c.split(/\|\||!!/));
    if (!cells.length) return;
    const season = cells[0].match(/\b(19|20)(\d{2})[–-](?:\d{2}){1,2}\b/);
    const body = season ? cells.slice(1) : cells;
    const named = body.map(names).filter((n) => n.length);
    const ints = body.map(whole).filter((n) => n !== null);
    if (season) {
      // Both a player and a club must be read, or the season is left out.
      if (named.length < 2 || !ints.length) { open = null; return; }
      open = { season: Number(season[1] + season[2]), spans: /rowspan/i.test(cells[0]), players: [...named[0]], clubs: [...(named[1] || [])], ints };
      rows.push(open);
    } else if (open?.spans && named.length && ints.length) {
      // A further row under a season that spans several rows: a joint top scorer.
      open.players.push(...named[0]);
      open.clubs.push(...(named[1] || []));
    } else open = null;
  });
  // A season listed on several rows with the same numbers is a shared title;
  // a later table repeating the season is ignored.
  const first = new Map();
  rows.forEach((r, i) => {
    const seen = first.get(r.season);
    if (!seen) first.set(r.season, r);
    else if (rows[i - 1]?.season === r.season && seen.ints.join() === r.ints.join()) { seen.players.push(...r.players); seen.clubs.push(...r.clubs); }
  });
  return [...first.values()];
}

// Which whole-number cell holds the goals is worked out from seasons where the
// answer is already known. Returns null when the list does not agree with them
// often enough to be trusted.
export function calibrate(rows, known) {
  const overlap = rows.filter((r) => known.has(r.season));
  if (overlap.length < 8) return null;
  let best = null;
  for (let index = 0; index < 4; index++) {
    const hits = overlap.filter((r) => r.ints[index] === known.get(r.season)).length;
    if (!best || hits > best.hits) best = { index, hits };
  }
  return best.hits / overlap.length >= 0.7 ? { ...best, of: overlap.length } : null;
}
