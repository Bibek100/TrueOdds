// NFL career records and yearly leaders for the Races & records pages.
// Career and yearly leader tables come from Wikipedia's lists (which cite
// Pro Football Reference); each player's season-by-season totals, date of birth
// and photo come from ESPN, and the two are compared.
// Used only by the prepared-data job.
export const NFL_CATEGORIES = [
  { key: 'passYds', label: 'Passing yards', unit: 'yards', career: 'List of NFL career passing yards leaders', annual: 'List of NFL annual passing yards leaders', espn: ['passing', 'passingYards'], pick: 'max', teamRows: true },
  { key: 'passTD', label: 'Passing touchdowns', unit: 'touchdowns', career: 'List of NFL career passing touchdowns leaders', annual: 'List of NFL annual passing touchdowns leaders', espn: ['passing', 'passingTouchdowns'], pick: 'first', teamRows: true },
  { key: 'rushYds', label: 'Rushing yards', unit: 'yards', career: 'List of NFL career rushing yards leaders', annual: 'List of NFL annual rushing yards leaders', espn: ['rushing', 'rushingYards'], pick: 'max' },
  { key: 'rushTD', label: 'Rushing touchdowns', unit: 'touchdowns', career: 'List of NFL career rushing touchdowns leaders', annual: 'List of NFL annual rushing touchdowns leaders', espn: ['rushing', 'rushingTouchdowns'], pick: 'first' },
  { key: 'recYds', label: 'Receiving yards', unit: 'yards', career: 'List of NFL career receiving yards leaders', annual: 'List of NFL annual receiving yards leaders', espn: ['receiving', 'receivingYards'], pick: 'max' },
  { key: 'recTD', label: 'Receiving touchdowns', unit: 'touchdowns', career: 'List of NFL career receiving touchdowns leaders', annual: 'List of NFL annual receiving touchdowns leaders', espn: ['receiving', 'receivingTouchdowns'], pick: 'first' },
  { key: 'rec', label: 'Receptions', unit: 'receptions', career: 'List of NFL career receptions leaders', annual: 'List of NFL annual receptions leaders', espn: ['receiving', 'receptions'], pick: 'first' },
  { key: 'sacks', label: 'Sacks', unit: 'sacks', career: 'List of NFL career sacks leaders', annual: 'List of NFL annual sacks leaders', espn: ['defensive', 'sacks'], pick: 'first' },
];

const clean = (t) => t.replace(/<ref[^>]*\/>/g, '').replace(/<ref[\s\S]*?<\/ref>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/\{\{(efn|refn|sfn)[^{}]*(\{\{[^{}]*\}\}[^{}]*)*\}\}/gi, '');
const cellsOf = (row) => row.replace(/\{\{[^{}]*\}\}/g, (m) => m.replace(/\|\|/g, '| |')).split(/\n[|!]/).slice(1).flatMap((c) => c.split(/\|\||!!/));
const strip = (cell) => cell.replace(/^\s*((scope|style|rowspan|colspan|class|align|data-sort-value)\s*=\s*("[^"]*"|[^|\s]+)\s*)+\|/i, '').trim();

// The first person named in a cell, with the page title their name links to.
function person(cell) {
  const sort = cell.match(/\{\{\s*sortname\|([^{}]*)\}\}/i);
  if (sort) {
    const [first = '', last = '', link = ''] = sort[1].split('|').map((x) => x.trim());
    const name = `${first} ${last}`.trim();
    return { name, title: link && !/^nolink/i.test(link) ? (link.includes(' ') ? link : `${name} (${link})`) : name };
  }
  const link = cell.match(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/);
  return link && !/^(File|Image):/i.test(link[1]) ? { name: (link[2] || link[1]).trim(), title: link[1].trim() } : null;
}

const number = (cell) => {
  const text = strip(cell).replace(/\{\{nts\|([\d,.]+)\}\}/i, '$1').replace(/'/g, '').replace(/,/g, '').trim();
  return /^\d+(\.\d+)?$/.test(text) ? Number(text) : null;
};

// Rows of a career-leaders list: rank, player, the listed total and whether the player is still active.
// teamRows: in the passing lists a row with no rank is another team for the
// player above, not another player.
export function parseCareerList(wikitext, pick, teamRows = false) {
  const text = clean(wikitext);
  const start = text.search(/\{\|\s*class="wikitable sortable/);
  const out = [];
  let last = null;
  text.slice(start, text.indexOf('\n|}', start)).split('\n|-').forEach((row) => {
    const cells = cellsOf(row);
    if (cells.length < 2) return;
    const rank = /^\d{1,3}$/.test(strip(cells[0])) ? Number(strip(cells[0])) : null;
    const who = cells.map(person).find(Boolean);
    if (!who || /\b(season|NFL|Football|Hall of Fame)\b/.test(who.name)) return;
    const nums = (rank !== null ? cells.slice(1) : cells).map(number).filter((n) => n !== null);
    let value = nums.length ? (pick === 'max' ? Math.max(...nums) : nums[0]) : null;
    // A row with no rank and no total of its own shares the row above (a tie).
    if (rank === null) { if (teamRows || value !== null || !last || /NFL year|NFL season/i.test(cells[0])) return; value = last.value; }
    if (value === null) return;
    last = { rank: rank ?? last.rank, name: who.name, title: who.title, value, active: /cfecec/i.test(row), hof: /ffb|ffff99|ff9\b/i.test(row) };
    out.push(last);
  });
  return out;
}

// Rows of a yearly-leaders list: the season and whoever led it (more than one when tied).
export function parseAnnualList(wikitext) {
  const text = clean(wikitext);
  const seasons = new Map();
  let open = null;
  text.split('\n|-').forEach((row) => {
    const cells = cellsOf(row);
    if (cells.length < 3) return;
    const year = cells[0].match(/\{\{NFL year\|(\d{4})|\[\[(\d{4}) (?:NFL|AFL|APFA) season/i);
    const body = year ? cells.slice(1) : cells;
    const who = body.map(person).find(Boolean);
    const teamCell = body.find((c) => /\[\[\d{4} [^\]|]* season\|/.test(c));
    const team = teamCell?.match(/\[\[\d{4} [^\]|]* season\|([^\]]+)\]\]/)?.[1] || '';
    const nums = body.map(number).filter((n) => n !== null);
    if (year) {
      const season = Number(year[1] || year[2]);
      if (!who || !nums.length || seasons.has(season)) { open = null; return; }
      open = { season, value: nums[0], spans: /rowspan/i.test(cells[0]), leaders: [{ name: who.name, team }] };
      seasons.set(season, open);
    } else if (open?.spans && who) open.leaders.push({ name: who.name, team });
    else open = null;
  });
  return [...seasons.values()].map(({ spans, ...row }) => row).sort((a, b) => a.season - b.season);
}

const json = async (url) => { const res = await fetch(url); if (!res.ok) throw new Error(`${res.status} ${url}`); return res.json(); };

async function readNflPlayer(id) {
  const base = `https://site.web.api.espn.com/apis/common/v3/sports/football/nfl/athletes/${id}`;
  const { athlete = {} } = await json(base);
  const stats = await json(`${base}/stats`);
  const seasons = {};
  const totals = {};
  NFL_CATEGORIES.forEach((cat) => {
    const group = (stats.categories || []).find((c) => c.name === cat.espn[0]);
    const index = group ? (group.names || []).indexOf(cat.espn[1]) : -1;
    if (index < 0) return;
    const num = (v) => Number(String(v).replace(/,/g, '')) || 0;
    seasons[cat.key] = {};
    (group.statistics || []).forEach((row) => { const y = row.season?.year; if (y) seasons[cat.key][y] = (seasons[cat.key][y] || 0) + num(row.stats[index]); });
    totals[cat.key] = num(group.totals?.[index]);
  });
  const dob = (athlete.displayDOB || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  return {
    espnId: id,
    born: dob ? `${dob[3]}-${dob[2].padStart(2, '0')}-${dob[1].padStart(2, '0')}` : (athlete.dateOfBirth || '').slice(0, 10) || null,
    team: athlete.active ? athlete.team?.displayName || null : null,
    position: athlete.position?.abbreviation || null,
    photo: athlete.headshot?.href || null,
    seasons, totals,
  };
}

// ESPN's record for one player: who they are and their totals in every season.
// Several players can share a name, so a record is accepted only when one of
// its career totals matches the figure the list gives for that player
// (`expect` maps a category key to that figure). Returns null when none does.
export async function fetchNflPlayer(name, known = {}, expect = {}) {
  const matches = (record) => Object.entries(expect).some(([key, value]) => record.totals[key] !== undefined && Math.abs(record.totals[key] - value) <= Math.max(1, value * 0.02));
  let ids = known.espnId ? [known.espnId] : [];
  if (!ids.length) {
    const found = await json(`https://site.web.api.espn.com/apis/search/v2?${new URLSearchParams({ query: name, limit: '10', type: 'player' })}`);
    const plain = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f.' ]/g, '').toLowerCase();
    ids = (found.results || []).flatMap((r) => r.contents || []).filter((c) => /football/i.test(c.sport || '') && /l:28~/.test(c.uid || '') && plain(c.displayName) === plain(name)).map((c) => c.uid.match(/a:(\d+)/)?.[1]).filter(Boolean);
  }
  for (const id of ids.slice(0, 5)) {
    const record = await readNflPlayer(id).catch(() => null);
    if (record && matches(record)) return record;
  }
  return null;
}
