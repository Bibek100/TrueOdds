// Career goal totals for the "Race to 1,000" page.
// Goals come from Wikipedia's list of footballers with 500 or more goals
// (top-level matches only), photos and birth dates from Wikipedia and Wikidata,
// and this season's goals and assists for active players from ESPN.
// Runs in the browser and in the prepared-data job.
const WIKI = 'https://en.wikipedia.org/w/api.php';
const WIKIDATA = 'https://www.wikidata.org/w/api.php';
const ESPN = 'https://site.web.api.espn.com/apis';
const PAGE = 'List of footballers with 500 or more goals';
export const TARGET = 1000;
export const ASSIST_TARGET = 500;

// Well-known current players who are not yet on the 500-goal list. Their totals
// are read from the career statistics tables on their own Wikipedia pages.
const POPULAR = ['Kylian Mbappé', 'Erling Haaland', 'Lamine Yamal', 'Neymar', 'Mohamed Salah', 'Vinícius Júnior', 'Jude Bellingham', 'Antoine Griezmann', 'Kevin De Bruyne', 'Son Heung-min', 'Lautaro Martínez', 'Victor Osimhen', 'Ousmane Dembélé', 'Bukayo Saka', 'Julián Álvarez', 'Romelu Lukaku', 'Edinson Cavani', 'Pierre-Emerick Aubameyang', 'Thomas Müller', 'Luka Modrić', 'Cole Palmer', 'Alexander Isak', 'Viktor Gyökeres', 'Jamal Musiala', 'Florian Wirtz', 'Raphinha', 'Olivier Giroud', 'Ángel Di María', 'Sadio Mané', 'Marcus Rashford'];
const chunks = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));

const api = async (base, params) => {
  // Outside a browser, Wikipedia asks automated readers to say who they are.
  const options = typeof window === 'undefined' ? { headers: { 'User-Agent': 'TrueOddsDataJob/1.0 (scheduled sports data job)' } } : undefined;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${base}?${new URLSearchParams({ ...params, format: 'json', origin: '*' })}`, options);
    if (res.ok) return res.json();
    if (res.status !== 429 || attempt === 4) throw new Error(`${base} ${res.status}`);
    // Asked to slow down: wait as long as the server says, then try again.
    const wait = Math.min(Number(res.headers.get('retry-after')) || 10 * attempt, 90);
    await new Promise((r) => setTimeout(r, wait * 1000));
  }
};

const num = (cell) => {
  const m = String(cell || '').replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, '$1').replace(/[',]/g, '').match(/\d+/);
  return m ? Number(m[0]) : null;
};

function rows(section) {
  return section.split('\n|-').map((r) => r.trim()).filter((r) => r.startsWith('|') && r.includes('[[') && r.split('||').length >= 6).map((r) => {
    const cells = r.replace(/\{\{efn\|[^{}]*(\{\{[^{}]*\}\}[^{}]*)*\}\}/g, '').split('||');
    const link = cells[1].match(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/);
    if (!link) return null;
    const flags = [...cells[1].matchAll(/\{\{fbicon\|([^|}]+)/g)].map((m) => m[1]);
    return { cells, title: link[1], name: link[2] || link[1], country: flags[flags.length - 1] || '' };
  }).filter(Boolean);
}

export function parseGoalsList(wikitext) {
  const a = wikitext.indexOf('==Footballers with 500');
  const b = wikitext.indexOf('==RSSSF list==');
  const end = wikitext.indexOf('== See also ==');
  if (a < 0 || b < 0) throw new Error('Goals list layout changed');
  const matches = new Map(rows(wikitext.slice(b, end < 0 ? undefined : end)).map(({ cells, title }) => [title, num(cells[3])]));
  return rows(wikitext.slice(a, b)).map(({ cells, ...p }) => {
    const span = (cells[8] || '').match(/(\d{4})\s*[–-]\s*(\d{4}|present)/);
    return {
      ...p,
      league: num(cells[2]), cup: num(cells[3]), continental: num(cells[4]), club: num(cells[5]), international: num(cells[6]),
      goals: num(cells[7]),
      from: span ? Number(span[1]) : null,
      to: span && span[2] !== 'present' ? Number(span[2]) : null,
      active: Boolean(span && span[2] === 'present'),
      matches: matches.get(p.title) ?? null,
    };
  }).filter((p) => p.goals).sort((x, y) => y.goals - x.goals).map((p, i) => ({ ...p, rank: i + 1 }));
}

const ageOn = (born, when = new Date()) => {
  if (!born) return null;
  const b = new Date(born);
  let age = when.getUTCFullYear() - b.getUTCFullYear();
  if (when.getUTCMonth() < b.getUTCMonth() || (when.getUTCMonth() === b.getUTCMonth() && when.getUTCDate() < b.getUTCDate())) age--;
  return age;
};

// The senior national team named last in the page's infobox, e.g. "Gabon".
export function parseCountry(wikitext) {
  const teams = [...wikitext.matchAll(/\|\s*national_?team(\d+)\s*=\s*([^\n]*)/g)].sort((x, y) => Number(y[1]) - Number(x[1]));
  const senior = teams.map((m) => m[2]).find((t) => t.trim() && !/under-|U-?\d\d|U\d\d|Olympic|youth|\bB\b/i.test(t));
  if (!senior) return '';
  const link = senior.match(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/);
  return (link ? link[2] || link[1] : senior).replace(/ (men's )?national (football|soccer) team/i, '').replace(/[\[\]']/g, '').trim();
}

const cleanText = (t) => t.replace(/<ref[^>]*\/>/g, '').replace(/<ref[\s\S]*?<\/ref>/g, '').replace(/\{\{(efn|refn|sfn)[^{}]*(\{\{[^{}]*\}\}[^{}]*)*\}\}/gi, '').replace(/<!--[\s\S]*?-->/g, '');
const numbersIn = (row) => [...row.replace(/(col|row)span\s*=\s*"?\d+"?/gi, '').replace(/\[\[[^\]]*\]\]/g, '').replace(/(\d),(\d{3})/g, '$1$2').matchAll(/(?<![\w.])(\d{1,4})(?![\w.%])/g)].map((m) => Number(m[1]));

// The international table can list youth teams above the senior side. This
// returns the senior team's yearly rows and its own total row.
function seniorBlock(sec) {
  const at = sec.search(/={3,4}\s*International[^=\n]*={3,4}/i);
  if (at < 0) return null;
  const rest = sec.slice(at);
  const rows = rest.slice(rest.indexOf('{|'), rest.indexOf('\n|}')).split('\n|-');
  const isTotal = (r) => /\bTotal\b/.test(r) && !/Career total/i.test(r) && numbersIn(r).length >= 2;
  let start = rows.findIndex((r) => /\[\[[^\]|]*national (football|soccer) team(\||\]\])/i.test(r) && !/\[\[[^\]|]*(under-|Olympic|\bB\b)[^\]|]*national/i.test(r));
  let end = start >= 0 ? rows.findIndex((r, i) => i > start && isTotal(r)) : -1;
  if (start < 0 || end < 0) {
    // One team only: every row above the last total row.
    end = rows.map(isTotal).lastIndexOf(true);
    start = 0;
    if (end < 0) return null;
  }
  return { rows: rows.slice(start, end), total: numbersIn(rows[end]).slice(-2) };
}

// Reads the "Career total" row of the club table and the senior team's total
// row of the international table. Returns null when either is missing.
export function parseCareerTotals(wikitext) {
  const text = cleanText(wikitext);
  const start = text.search(/==\s*Career statistics\s*==/i);
  if (start < 0) return null;
  const sec = text.slice(start);
  const at = sec.search(/Career totals?/i);
  if (at < 0) return null;
  const club = numbersIn(sec.slice(at, sec.indexOf('\n|}', at)).split('\n|-')[0]);
  const senior = seniorBlock(sec);
  if (!senior) return null;
  const [clubApps, clubGoals] = club.slice(-2);
  const [intApps, intGoals] = senior.total;
  const ok = [clubApps, clubGoals, intApps, intGoals].every((n) => Number.isFinite(n)) && clubApps >= 20 && clubGoals <= clubApps * 1.5 && intGoals <= intApps * 1.5;
  return ok ? { club: clubGoals, international: intGoals, goals: clubGoals + intGoals, matches: clubApps + intApps } : null;
}

// One row of a statistics table: the season or year it covers and its last two
// whole-number cells (appearances, goals). Total rows return null.
function seasonRow(row) {
  if (/Total/i.test(row)) return null;
  const bare = row.replace(/(col|row)span\s*=\s*"?\d+"?/gi, '');
  const season = bare.match(/\b((?:19|20)\d{2})(?:\s*[–-]\s*(\d{2,4}))?\b/);
  if (!season) return null;
  let year = Number(season[1]);
  if (season[2]) year = season[2].length === 4 ? Number(season[2]) : Math.floor(year / 100) * 100 + Number(season[2]) + (Number(season[2]) < year % 100 ? 100 : 0);
  const cells = bare.replace(/\[\[[^\]]*\]\]/g, '').replace(/\{\{[^{}]*\}\}/g, '').split(/\|\||\n[|!]|!!/).map((c) => c.replace(/^[^|]*\|(?!\|)/, '').replace(/'/g, '').trim());
  const whole = cells.filter((c) => /^\d{1,3}$/.test(c)).map(Number);
  return whole.length >= 2 ? { year, goals: whole[whole.length - 1] } : null;
}

// Goals scored in each year, from the season rows of the club table and the
// yearly rows of the senior international table. Returned only when the rows
// add up to the totals printed on the page, so a misread table is never drawn.
export function parseGoalsByYear(wikitext, totals) {
  const text = cleanText(wikitext);
  const sec = text.slice(Math.max(text.search(/==\s*Career statistics\s*==/i), 0));
  const clubEnd = sec.search(/Career totals?/i);
  const senior = seniorBlock(sec);
  if (clubEnd < 0 || !senior) return null;
  const groups = [[sec.slice(sec.indexOf('{|'), clubEnd).split('\n|-'), totals.club], [senior.rows, totals.international]];
  const byYear = {};
  for (const [rows, expected] of groups) {
    const seasons = rows.map(seasonRow).filter(Boolean);
    if (seasons.reduce((sum, r) => sum + r.goals, 0) !== expected) return null;
    seasons.forEach((r) => { byYear[r.year] = (byYear[r.year] || 0) + r.goals; });
  }
  return byYear;
}

// Season-by-season goals for the active players on the 500 list, from their own pages.
async function addCurves(players) {
  const active = players.filter((p) => p.active && !p.under500);
  if (!active.length) return;
  const q = await api(WIKI, { action: 'query', titles: active.map((p) => p.title).join('|'), prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1', formatversion: '2' });
  (q.query?.pages || []).forEach((pg) => {
    const text = pg.revisions?.[0]?.slots?.main?.content || '';
    const totals = parseCareerTotals(text);
    const player = active.find((p) => p.title === pg.title);
    if (player && totals) player.byYear = parseGoalsByYear(text, totals);
  });
}

async function fetchPopular(skip) {
  const out = [];
  for (const titles of chunks(POPULAR.filter((t) => !skip.has(t)), 10)) {
    const q = await api(WIKI, { action: 'query', titles: titles.join('|'), prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1', formatversion: '2' });
    (q.query?.pages || []).forEach((pg) => {
      const text = pg.revisions?.[0]?.slots?.main?.content || '';
      const totals = parseCareerTotals(text);
      if (totals) out.push({ byYear: parseGoalsByYear(text, totals), title: pg.title, name: pg.title.replace(/ \(.*\)$/, ''), country: parseCountry(text), league: null, cup: null, continental: null, ...totals, from: null, to: null, active: true, under500: true });
    });
  }
  return out;
}

async function addProfiles(all) {
  for (const players of chunks(all, 45)) await addProfileBatch(players);
}

async function addProfileBatch(players) {
  const q = await api(WIKI, { action: 'query', titles: players.map((p) => p.title).join('|'), prop: 'pageimages|pageprops', piprop: 'thumbnail', pithumbsize: '240', pilimit: '50', ppprop: 'wikibase_item', redirects: '1', formatversion: '2' });
  const renamed = new Map((q.query.redirects || []).map((r) => [r.to, r.from]));
  const byTitle = new Map(q.query.pages.map((pg) => [renamed.get(pg.title) || pg.title, pg]));
  const ids = [...byTitle.values()].map((pg) => pg.pageprops?.wikibase_item).filter(Boolean);
  const wd = ids.length ? await api(WIKIDATA, { action: 'wbgetentities', ids: ids.join('|'), props: 'claims' }) : { entities: {} };
  players.forEach((p) => {
    const pg = byTitle.get(p.title);
    const claims = wd.entities?.[pg?.pageprops?.wikibase_item]?.claims || {};
    const time = claims.P569?.[0]?.mainsnak?.datavalue?.value?.time;
    p.photo = pg?.thumbnail?.source || null;
    p.born = time ? time.slice(1, 11) : null;
    p.age = p.active ? ageOn(p.born) : null;
  });
}

// Achievements are counted from Wikipedia's own winner tables.
const section = async (page, index) => (await api(WIKI, { action: 'parse', page, section: String(index), prop: 'wikitext', redirects: '1', formatversion: '2' })).parse.wikitext;
const plain = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const rowFor = (text, title) => text.slice(Math.max(text.indexOf('{|'), 0)).split('\n|-').find((r) => new RegExp('\\[\\[' + title.replace(/[.*+?^${}()|[\]\\]/g, '\\async function addSeason(player) {') + '(\\||\\]\\])').test(r.split('\n')[1] || r));

async function addAwards(players) {
  // One request at a time, to stay well inside Wikipedia's limits.
  const worldCup = await section('List of FIFA World Cup winning players', 1).catch(() => '');
  const ballon = await section("Ballon d'Or", 4).catch(() => '');
  const shoe = await section('European Golden Shoe', 2).catch(() => '');
  const shoeNames = [...shoe.split(/\n===/)[0].matchAll(/\{\{sortname\|([^|}]+)\|([^|}]+)/g)].map((m) => plain(`${m[1]} ${m[2]}`));
  players.forEach((p) => {
    const wc = Number(rowFor(worldCup, p.title)?.match(/\n\|\s*'''(\d)'''/)?.[1] || 0);
    const bdo = Number(rowFor(ballon, p.title)?.match(/\n\|\s*(\d+)\s*\(/)?.[1] || 0);
    const egs = shoeNames.filter((n) => n === plain(p.name)).length;
    p.awards = [['World Cup', wc], ["Ballon d'Or", bdo], ['European Golden Shoe', egs]].filter(([, n]) => n > 0).map(([label, count]) => ({ label, count }));
  });
}

async function addSeason(player) {
  try {
    const found = await (await fetch(`${ESPN}/search/v2?${new URLSearchParams({ query: player.name, limit: '5', type: 'player' })}`)).json();
    const hit = (found.results || []).flatMap((r) => r.contents || []).find((c) => /soccer/i.test(c.sport || c.defaultLeagueSlug || c.link?.web || ''));
    const id = hit?.uid?.match(/a:(\d+)/)?.[1];
    if (!id) return;
    const { athlete } = await (await fetch(`${ESPN}/common/v3/sports/soccer/all/athletes/${id}`)).json();
    const stat = (name) => (athlete?.statsSummary?.statistics || []).find((s) => s.name === name)?.value ?? null;
    player.espnId = id;
    player.team = athlete?.team?.displayName || null;
    player.season = { label: (athlete?.statsSummary?.displayName || '').replace(/ Stats$/, ''), goals: stat('totalGoals'), assists: stat('goalAssists'), shots: stat('totalShots') };
  } catch { /* the page works without this season's numbers */ }
}

// Pre-season and exhibition club matches are left out of career records.
const EXHIBITION = /^club\.friendly|joan_gamper|champs_cup|audi_cup|emirates_cup|preseason|all_star|trofeo|legends/i;
const CORE = 'https://sports.core.api.espn.com/v2/sports/soccer';

// A player's whole career as ESPN recorded it: one entry per competition and
// season with matches, goals and assists. Seasons already held from an earlier
// run are reused unless they are recent enough to still be changing.
export async function fetchCareer(espnId, held = {}, pool = 6) {
  const thisYear = new Date().getFullYear();
  const log = await (await fetch(`${CORE}/athletes/${espnId}/statisticslog?limit=300`)).json();
  const jobs = [];
  (log.entries || []).forEach((entry) => (entry.statistics || []).filter((st) => st.type === 'total' && st.statistics?.$ref).forEach((st) => {
    const m = st.statistics.$ref.match(/leagues\/([^/]+)\/seasons\/(\d+)\/types\/(\d+)/);
    if (m && !EXHIBITION.test(m[1])) jobs.push({ key: `${m[1]} ${m[2]} ${m[3]}`, league: m[1], year: Number(m[2]), ref: st.statistics.$ref.replace('http://', 'https://') });
  }));
  const seasons = {};
  let next = 0;
  let failed = 0;
  await Promise.all(Array.from({ length: pool }, async () => {
    while (next < jobs.length) {
      const job = jobs[next++];
      if (held[job.key] && job.year < thisYear - 1) { seasons[job.key] = held[job.key]; continue; }
      try {
        const d = await (await fetch(job.ref)).json();
        const stat = {};
        (d.splits?.categories || []).forEach((c) => c.stats.forEach((x) => { stat[x.name] = x.value; }));
        seasons[job.key] = [stat.appearances || 0, stat.totalGoals || 0, stat.goalAssists || 0];
      } catch { if (held[job.key]) seasons[job.key] = held[job.key]; else failed++; }
    }
  }));
  // An incomplete read would understate the totals, so it is not used.
  if (failed > 0 || jobs.length === 0) return null;
  const byYear = {};
  let matches = 0, goals = 0, assists = 0;
  Object.entries(seasons).forEach(([key, [m, g, a]]) => {
    const [league, year] = key.split(' ');
    // European club seasons are filed under the year they start; they are counted in the year they end.
    const calendar = /^(fifa|conmebol|concacaf|usa|uefa\.euro|afc\.cup|caf\.nations|bra|arg|mex|jpn)\b/.test(league) ? Number(year) : Number(year) + 1;
    byYear[calendar] = (byYear[calendar] || 0) + a;
    matches += m; goals += g; assists += a;
  });
  return { matches, goals, assists, byYear, seasons };
}

// ESPN did not record assists in every league and season. A league season
// counts as not recorded for a player only when two things agree: the player
// has no assist at all from eight or more matches, and the league's own leader
// list for that season is not a full one (a top scorer under 15 goals or a top
// provider under 6 assists). Returns how many matches that covers, so the page
// can say the total is a minimum. `cache` is kept
// between runs because a finished season never changes.
export async function assistCoverage(career, cache = {}) {
  const thisYear = new Date().getFullYear();
  let untracked = 0;
  const years = [];
  for (const [key, [matches, , assists]] of Object.entries(career.seasons || {})) {
    const [league, year] = key.split(' ');
    if (matches < 8 || assists > 0 || Number(year) >= thisYear - 1 || !/^[a-z]{3}\.1$/.test(league)) continue;
    const id = `${league} ${year}`;
    if (cache[id] === undefined) {
      try {
        const d = await (await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${league}/statistics?season=${year}`)).json();
        const top = (name) => (d.stats || []).find((c) => c.name === name)?.leaders?.[0]?.value || 0;
        cache[id] = top('goalsLeaders') >= 15 && top('assistsLeaders') >= 6 ? 1 : 0;
      } catch { continue; }
    }
    if (cache[id] === 0) { untracked += matches; years.push(Number(year)); }
  }
  return { untracked, untrackedYears: [...new Set(years)].sort((a, b) => a - b) };
}

// extended adds the popular players below 500 goals: about four large extra
// requests, so the prepared-data job asks for it and a browser does not.
export async function fetchLegends({ extended = false } = {}) {
  const list = await api(WIKI, { action: 'parse', page: PAGE, prop: 'wikitext', redirects: '1', formatversion: '2' });
  let players = parseGoalsList(list.parse.wikitext);
  if (extended) {
    const extra = await fetchPopular(new Set(players.map((p) => p.title))).catch(() => []);
    await addCurves(players).catch((err) => console.warn('curves:', err.message));
    players = [...players, ...extra].sort((x, y) => y.goals - x.goals).map((p, i) => ({ ...p, rank: i + 1 }));
  }
  players.forEach((p) => { p.awards = []; });
  await addProfiles(players).catch((err) => console.warn('profiles:', err.message));
  await addAwards(players).catch((err) => console.warn('awards:', err.message));
  await Promise.all(players.filter((p) => p.active).map(addSeason));
  return { generatedAt: new Date().toISOString(), players };
}
