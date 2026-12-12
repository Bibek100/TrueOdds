// Prepared-data job. Fetches from ESPN once, on a schedule, and writes small
// JSON files in the app's own shape so a browser needs a few requests, not hundreds.
//
//   node scripts/snapshot.mjs <outputDir>
//
// Files written:
//   nfl/teams.json        team list, records, which teams feed the league leaders
//   nfl/team-<id>.json    one team's season, week by week
//   nfl/leaders.json      weekly data for the top teams (league leader tables)
//   news.json             headlines from several outlets, with stories many outlets cover marked as trending
//   highlights.json       full match highlights from official YouTube channels
//   legends.json          career goal totals for the Race to 1,000 page, with each player's total over time
//   nfl-records.json      NFL career leaders and yearly leaders in eight categories
//   seasons.json          top scorer and top assist provider of each season, per competition
//   predictions.json      every game's pre-kickoff win chances and, later, the result
//   accuracy.json         how often the favourite won, overall and by confidence band
//
// Finished games never change, so their stats are reused from the previous run.
import fs from 'node:fs/promises';
import path from 'node:path';
import { extractPlayerStatsByCategory } from '../utils/helpers.js';
import { fairProbs, normalizeOdds } from '../utils/odds.js';
import { fetchLegends, fetchCareer, assistCoverage } from '../utils/legends.js';
import { SCORER_LISTS, parseScorerList, calibrate } from '../utils/scorerLists.js';
import { NFL_CATEGORIES, parseCareerList, parseAnnualList, fetchNflPlayer } from '../utils/nflRecords.js';

const SITE = 'https://site.api.espn.com/apis/site/v2/sports';
const NFL_WEEKS = 18;
const LEADER_TEAMS = 15;
const SOCCER = { 'uefa.champions': 'Champions League', 'eng.1': 'Premier League', 'esp.1': 'La Liga', 'ita.1': 'Serie A', 'ger.1': 'Bundesliga', 'fra.1': 'Ligue 1' };
const BANDS = [[0.33, 0.45], [0.45, 0.55], [0.55, 0.65], [0.65, 0.75], [0.75, 1.01]];

const outDir = path.resolve(process.argv[2] || 'snapshot-out');
const now = new Date();
let requests = 0;

async function getJson(url, tries = 3) {
  for (let attempt = 1; ; attempt++) {
    try {
      requests++;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${res.status} for ${url}`);
      return await res.json();
    } catch (err) {
      if (attempt >= tries) throw err;
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
}

// Run tasks a few at a time so ESPN is not hit with a burst.
async function pooled(items, limit, task) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await task(items[i], i);
    }
  }));
  return results;
}

async function readJson(file, fallback) {
  try { return JSON.parse(await fs.readFile(path.join(outDir, file), 'utf8')); } catch { return fallback; }
}
async function writeJson(file, data) {
  const full = path.join(outDir, file);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, JSON.stringify(data));
}
const ymd = (d) => `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;

// ---------- Win chances from a scoreboard event ----------

function prediction(event, league) {
  const comp = event.competitions?.[0];
  const home = comp?.competitors?.find((c) => c.homeAway === 'home');
  const away = comp?.competitors?.find((c) => c.homeAway === 'away');
  const odds = normalizeOdds((comp?.odds || []).find(Boolean));
  const ml = odds?.moneyline;
  if (!home || !away || !ml || ml.home === null || ml.away === null) return null;
  const threeWay = ml.draw !== null && ml.draw !== undefined;
  const fair = fairProbs(threeWay ? [ml.home, ml.draw, ml.away] : [ml.home, ml.away]);
  if (fair.some((p) => p === null)) return null;
  const probs = threeWay ? { home: fair[0], draw: fair[1], away: fair[2] } : { home: fair[0], draw: null, away: fair[1] };
  const favourite = Object.entries(probs).filter(([, p]) => p !== null).sort((a, b) => b[1] - a[1])[0];
  return {
    id: String(event.id),
    league,
    date: event.date,
    home: home.team.displayName,
    away: away.team.displayName,
    probs,
    favourite: favourite[0],
    favouriteProb: favourite[1],
    capturedAt: now.toISOString(),
    result: null,
    score: null,
  };
}

function outcome(event) {
  const comp = event.competitions?.[0];
  if (!comp?.status?.type?.completed) return null;
  const home = comp.competitors.find((c) => c.homeAway === 'home');
  const away = comp.competitors.find((c) => c.homeAway === 'away');
  const h = parseInt(home?.score, 10);
  const a = parseInt(away?.score, 10);
  if (!Number.isFinite(h) || !Number.isFinite(a)) return null;
  return { result: h > a ? 'home' : a > h ? 'away' : 'draw', score: `${h}-${a}` };
}

// Record pre-kickoff chances, and fill in the result once the game is over.
function track(log, event, league) {
  const id = String(event.id);
  const state = event.competitions?.[0]?.status?.type?.state;
  if (state === 'pre') {
    const p = prediction(event, league);
    if (p) log[id] = p;
  } else if (log[id] && !log[id].result) {
    const done = outcome(event);
    if (done) Object.assign(log[id], done);
  }
}

// ---------- NFL ----------

async function snapshotNfl(log) {
  const weeks = await pooled(Array.from({ length: NFL_WEEKS }, (_, i) => i + 1), 4, async (week) => {
    const data = await getJson(`${SITE}/football/nfl/scoreboard?week=${week}&seasontype=2`).catch(() => ({ events: [] }));
    return { week, events: data.events || [] };
  });

  const teams = new Map();
  weeks.forEach(({ events }) => events.forEach((event) => {
    track(log, event, 'NFL');
    event.competitions?.[0]?.competitors?.forEach((c) => {
      if (!teams.has(c.team.id)) teams.set(c.team.id, { id: c.team.id, name: c.team.displayName, abbreviation: c.team.abbreviation, logo: c.team.logo || null });
    });
  }));
  if (teams.size === 0) throw new Error('NFL scoreboards returned no teams');

  // Stats already saved for finished games: gameId -> teamId -> { passing, rushing, receiving }
  const saved = new Map();
  await Promise.all([...teams.keys()].map(async (teamId) => {
    const prev = await readJson(`nfl/team-${teamId}.json`, null);
    (prev?.weeklyData || []).forEach((w) => {
      if (w.gameStatus !== 'post' || !w.gameId) return;
      if (!saved.has(w.gameId)) saved.set(w.gameId, new Map());
      saved.get(w.gameId).set(teamId, { passing: w.passing, rushing: w.rushing, receiving: w.receiving });
    });
  }));

  const finished = weeks.flatMap(({ events }) => events.filter((e) => e.competitions?.[0]?.status?.type?.state === 'post'));
  const toFetch = finished.filter((e) => (saved.get(e.id)?.size || 0) < 2);
  await pooled(toFetch, 4, async (event) => {
    try {
      const summary = await getJson(`${SITE}/football/nfl/summary?event=${event.id}`);
      const byTeam = new Map();
      event.competitions[0].competitors.forEach((c) => byTeam.set(c.team.id, extractPlayerStatsByCategory(summary, c.team.id)));
      saved.set(event.id, byTeam);
    } catch (err) {
      console.warn(`summary ${event.id} failed: ${err.message}`);
    }
  });

  // Records from the standings.
  const records = new Map();
  try {
    const standings = await getJson('https://site.api.espn.com/apis/v2/sports/football/nfl/standings?level=3');
    (standings.children || []).forEach((conf) => (conf.children || []).forEach((div) => (div.standings?.entries || []).forEach((entry) => {
      const stat = (n) => entry.stats.find((s) => s.name === n)?.value || 0;
      const [w, l, t] = [stat('wins'), stat('losses'), stat('ties')];
      records.set(entry.team.id, { record: t > 0 ? `${w}-${l}-${t}` : `${w}-${l}`, winPct: stat('winPercent'), wins: w });
    })));
  } catch (err) {
    console.warn(`standings failed: ${err.message}`);
  }

  const emptyWeek = (week) => ({ week, opponent: 'BYE', gameStatus: 'bye', passing: [], rushing: [], receiving: [] });
  const season = new Map();
  for (const team of teams.values()) {
    let previewAttached = false;
    const weeklyData = weeks.map(({ week, events }) => {
      const game = events.find((e) => e.competitions?.[0]?.competitors?.some((c) => c.team.id === team.id));
      if (!game) return emptyWeek(week);
      const comp = game.competitions[0];
      const state = comp.status?.type?.state || 'unknown';
      const mine = comp.competitors.find((c) => c.team.id === team.id);
      const opp = comp.competitors.find((c) => c.team.id !== team.id);
      const base = { week, gameId: game.id, gameStatus: state, opponent: opp?.team.abbreviation || 'TBD', opponentName: opp?.team.displayName || 'TBD', date: game.date };
      if (state === 'post') {
        const stats = saved.get(game.id)?.get(team.id) || { passing: [], rushing: [], receiving: [] };
        return { ...base, teamScore: mine?.score || '0', opponentScore: opp?.score || '0', result: mine?.winner ? 'W' : opp?.winner ? 'L' : 'T', ...stats };
      }
      // Only the next game carries the full event: the matchup preview needs it.
      const withEvent = state === 'pre' && !previewAttached;
      if (withEvent) previewAttached = true;
      return { ...base, ...(withEvent ? { gameData: game } : {}), passing: [], rushing: [], receiving: [] };
    }).map((w) => ({ ...w, teamRanking: null, teamRecord: records.get(team.id)?.record || null }));
    season.set(team.id, weeklyData);
    await writeJson(`nfl/team-${team.id}.json`, { generatedAt: now.toISOString(), teamId: team.id, weeklyData });
  }

  const ranked = [...teams.values()].sort((a, b) => (records.get(b.id)?.winPct || 0) - (records.get(a.id)?.winPct || 0) || (records.get(b.id)?.wins || 0) - (records.get(a.id)?.wins || 0));
  const leaderIds = ranked.slice(0, LEADER_TEAMS).map((t) => t.id);
  await writeJson('nfl/teams.json', {
    generatedAt: now.toISOString(),
    teams: [...teams.values()].sort((a, b) => a.name.localeCompare(b.name)).map((t) => ({ ...t, record: records.get(t.id)?.record || null })),
    leaderTeamIds: leaderIds,
  });
  await writeJson('nfl/leaders.json', {
    generatedAt: now.toISOString(),
    teams: leaderIds.map((id) => ({ teamName: teams.get(id).name, teamId: id, weeklyData: season.get(id).filter((w) => w.gameStatus === 'post') })),
  });
  console.log(`NFL: ${teams.size} teams, ${finished.length} finished games, ${toFetch.length} summaries fetched`);
}

// ---------- Soccer (win chances and results only; pages still read live) ----------

async function snapshotSoccer(log) {
  // Days to look at: the coming week, plus any past day with a game still waiting for a result.
  const days = new Map(Object.keys(SOCCER).map((slug) => [slug, new Set()]));
  for (const slug of days.keys()) {
    for (let i = 0; i < 8; i++) days.get(slug).add(ymd(new Date(now.getTime() + i * 86400000)));
  }
  const slugByName = Object.fromEntries(Object.entries(SOCCER).map(([slug, name]) => [name, slug]));
  Object.values(log).forEach((g) => {
    const slug = slugByName[g.league];
    if (slug && !g.result && new Date(g.date) < now) days.get(slug).add(ymd(new Date(g.date)));
  });
  const jobs = [...days.entries()].flatMap(([slug, set]) => [...set].map((day) => ({ slug, day })));
  await pooled(jobs, 4, async ({ slug, day }) => {
    const data = await getJson(`${SITE}/soccer/${slug}/scoreboard?limit=200&dates=${day}`).catch(() => ({ events: [] }));
    (data.events || []).forEach((event) => track(log, event, SOCCER[slug]));
  });
  console.log(`Soccer: ${jobs.length} match days checked`);
}

// ---------- News from several outlets ----------

const FEEDS = {
  nfl: [
    ['CBS Sports', 'https://www.cbssports.com/rss/headlines/nfl/'],
    ['NBC ProFootballTalk', 'https://profootballtalk.nbcsports.com/feed/'],
    ['Yahoo Sports', 'https://sports.yahoo.com/nfl/rss/'],
    ['The Guardian', 'https://www.theguardian.com/sport/nfl/rss'],
    ['BBC Sport', 'https://feeds.bbci.co.uk/sport/american-football/rss.xml'],
  ],
  soccer: [
    ['BBC Sport', 'https://feeds.bbci.co.uk/sport/football/rss.xml'],
    ['The Guardian', 'https://www.theguardian.com/football/rss'],
    ['Sky Sports', 'https://www.skysports.com/rss/12040'],
    ['CBS Sports', 'https://www.cbssports.com/rss/headlines/soccer/'],
  ],
};
const ESPN_NEWS = { nfl: 'football/nfl', soccer: 'soccer/all' };
// Not news: weekly fantasy lists, viewing guides and sportsbook adverts.
const SKIP = /fantasy|rankings|how to watch|where to watch|promo code|bonus code|best bets|odds, picks|picks, odds|parlay|podcast|newsletter|quiz|live:|as it happens/i;
const STOP = new Set('the a an and or of to in on for with at by from as is are was were be been after before over under into out up down off his her their its it this that these those who what when why how says say said will would could can not no new vs v amid than then more most has have had he she they you we our your about against during while week game games season team teams player players news report reports sources live latest'.split(' '));

const decode = (t) => String(t || '')
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, '')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim();

function parseFeed(xml, source) {
  return (xml.match(/<item[\s>][\s\S]*?<\/item>/g) || []).map((item) => {
    const tag = (name) => decode((item.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`)) || [])[1]);
    // Pick the picture closest to card width when a feed offers several sizes.
    const pictures = [...item.matchAll(/<(?:media:thumbnail|media:content|enclosure)\b([^>]*)>/g)].map((m) => ({
      url: decode((m[1].match(/url="([^"]+)"/) || [])[1]),
      width: parseInt((m[1].match(/width="(\d+)"/) || [])[1], 10) || 600,
      video: /type="video/.test(m[1]),
    })).filter((p) => p.url && !p.video).sort((a, b) => Math.abs(a.width - 600) - Math.abs(b.width - 600));
    const published = new Date(tag('pubDate'));
    return { headline: tag('title'), url: tag('link'), image: pictures[0]?.url || null, published: Number.isNaN(published.getTime()) ? null : published.toISOString(), source };
  });
}

const keywords = (headline) => new Set(headline.toLowerCase().replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).map((w) => w.replace(/'s$|'$/g, '')).filter((w) => w.length > 2 && !STOP.has(w)));

// Group headlines about the same story: enough shared key words between two outlets.
function rankStories(stories, limit) {
  const recent = stories
    .filter((x) => x.headline && /^https?:/.test(x.url) && !SKIP.test(x.headline) && x.published && now - new Date(x.published) < 48 * 3600000)
    .map((x) => ({ ...x, words: keywords(x.headline) }));
  const group = recent.map((_, i) => i);
  const find = (i) => (group[i] === i ? i : (group[i] = find(group[i])));
  for (let i = 0; i < recent.length; i++) {
    for (let j = i + 1; j < recent.length; j++) {
      const shared = [...recent[i].words].filter((w) => recent[j].words.has(w)).length;
      const smaller = Math.min(recent[i].words.size, recent[j].words.size);
      if (shared >= 3 && shared / smaller >= 0.5) group[find(i)] = find(j);
    }
  }
  const clusters = new Map();
  recent.forEach((x, i) => {
    const key = find(i);
    if (!clusters.has(key)) clusters.set(key, []);
    clusters.get(key).push(x);
  });
  const ranked = [...clusters.values()].map((items) => {
    const outlets = [...new Set(items.map((x) => x.source))];
    const lead = [...items].sort((a, b) => (b.image ? 1 : 0) - (a.image ? 1 : 0) || new Date(b.published) - new Date(a.published))[0];
    const newest = items.map((x) => x.published).sort().pop();
    return { headline: lead.headline, url: lead.url, image: lead.image, published: newest, source: lead.source, outlets };
  }).sort((a, b) => (b.outlets.length > 1) - (a.outlets.length > 1) || (b.outlets.length > 1 ? b.outlets.length - a.outlets.length : 0) || new Date(b.published) - new Date(a.published));
  // Stop one outlet from filling the list.
  const perSource = new Map();
  return ranked.filter((x) => {
    const n = (perSource.get(x.source) || 0) + 1;
    perSource.set(x.source, n);
    return x.outlets.length > 1 || n <= 4;
  }).slice(0, limit);
}

async function snapshotNews() {
  const news = { generatedAt: now.toISOString() };
  for (const sport of Object.keys(FEEDS)) {
    const lists = await pooled(FEEDS[sport], 3, async ([source, url]) => {
      try {
        requests++;
        const res = await fetch(url, { headers: { Accept: 'application/rss+xml, application/xml, text/xml' } });
        if (!res.ok) throw new Error(String(res.status));
        return parseFeed(await res.text(), source);
      } catch (err) {
        console.warn(`feed ${source} (${sport}) failed: ${err.message}`);
        return [];
      }
    });
    const espn = await getJson(`${SITE}/${ESPN_NEWS[sport]}/news?limit=30`).then((d) => (d.articles || [])
      .filter((a) => !a.premium && a.type !== 'Media' && a.links?.web?.href)
      .map((a) => ({ headline: a.headline, url: a.links.web.href, image: (a.images || []).find((i) => i.type === 'header')?.url || a.images?.[0]?.url || null, published: a.published, source: 'ESPN' })))
      .catch(() => []);
    news[sport] = rankStories([...lists.flat(), ...espn], 18);
    console.log(`News ${sport}: ${news[sport].length} stories, ${news[sport].filter((x) => x.outlets.length > 1).length} trending`);
  }
  if (news.nfl.length + news.soccer.length > 0) await writeJson('news.json', news);
}

// ---------- Accuracy summary ----------

function summarise(log) {
  const settled = Object.values(log).filter((g) => g.result).sort((a, b) => new Date(b.date) - new Date(a.date));
  const tally = (games) => ({ games: games.length, favouriteWon: games.filter((g) => g.result === g.favourite).length });
  const leagues = [...new Set(settled.map((g) => g.league))].sort();
  return {
    generatedAt: now.toISOString(),
    trackingSince: Object.values(log).map((g) => g.capturedAt).sort()[0] || null,
    pending: Object.values(log).filter((g) => !g.result).length,
    overall: tally(settled),
    byLeague: leagues.map((league) => ({ league, ...tally(settled.filter((g) => g.league === league)) })),
    // If the win chances are honest, favourites in the 55-65% band should win about 60% of the time.
    byConfidence: BANDS.map(([from, to]) => {
      const games = settled.filter((g) => g.favouriteProb >= from && g.favouriteProb < to);
      const expected = games.length ? games.reduce((sum, g) => sum + g.favouriteProb, 0) / games.length : null;
      return { from, to: Math.min(to, 1), expected, ...tally(games) };
    }),
    recent: settled.slice(0, 25).map(({ league, date, home, away, favourite, favouriteProb, result, score }) => ({ league, date, home, away, favourite, favouriteProb, result, score })),
  };
}

// ---------- Run ----------
// Full match highlights from official YouTube channels. Each channel's public
// feed lists its latest long videos (no Shorts); we keep the match highlights.
const YT = [
  ['NFL', 'UCDVYQ4Zhbm3S2dlz7P1GBDg', 'nfl'],
  ['NBC Sports', 'UCqZQlzSHbVJrwrn5XvzrzcA', null],
  ['ESPN FC', 'UC6c1z7bA__85CIWZ_jpCK-Q', null],
  ['CBS Sports Golazo', 'UCET00YnetHT7tOpu12v8jxg', null],
  ['Bundesliga', 'UC6UL29enLNe4mqwTfAyeNuw', 'ger.1'],
  ['Serie A', 'UCBJeMCIeLQos7wacox4hmLQ', 'ita.1'],
];
const YT_LEAGUE = [[/champions league|\bucl\b/i, 'uefa.champions'], [/premier league/i, 'eng.1'], [/la ?liga/i, 'esp.1'], [/bundesliga/i, 'ger.1'], [/serie a/i, 'ita.1'], [/ligue 1/i, 'fra.1']];
const YT_KEEP = /highlights|resumen|full game/i;
const YT_SKIP = /women|\bwsl\b|nwsl|\bU-?\d\d\b|preview|reaction|press conference|primavera|classic|cinematic|ampliado|enilive|all highlights/i;
// "INSANE First Half! | DORTMUND - AUGSBURG | Highlights | Matchday 13" -> "Dortmund - Augsburg"
const matchName = (title) => {
  const parts = title.split('|').map((p) => p.trim()).filter((p) => !/matchday|season|20\d\d/i.test(p));
  const part = parts.find((p) => /\bvs?\b\.?\s/i.test(p)) || parts.find((p) => p === p.toUpperCase() && /\S ?[-–] ?\S/.test(p)) || title.split('|')[0].trim();
  const name = part.replace(/^.*\bvs?\b.*?[!?\p{Extended_Pictographic}]\s*(?=.*\bvs?\b)/iu, '').replace(/[:\-–]?\s*(extended |game )?highlights.*$/i, '').replace(/\s*full game.*$/i, '').replace(/[^\p{L}\p{N} .,'&()\-–]/gu, '').replace(/\s+/g, ' ').trim();
  return name === name.toUpperCase() ? name.toLowerCase().replace(/(^|[\s\-–(])\p{L}/gu, (c) => c.toUpperCase()).replace(/\b(Fc|Sv|Sc|Rb|Vfb|Vfl|Tsg|Hsv|Cf|Ud|Ac|As|Ssc)\b/g, (c) => c.toUpperCase()) : name;
};
const matchKey = (v) => v.league + ':' + v.headline.toLowerCase().normalize('NFD').replace(/[^a-z ]/g, ' ').split(/\s+/).filter((w) => w.length > 3 && !/^(borussia|eintracht|real|club|city|united)$/.test(w)).sort().slice(0, 4).join(' ');
const HIGHLIGHT_DAYS = 10;
const HIGHLIGHT_MAX = 40;

async function snapshotHighlights() {
  const prev = await readJson('highlights.json', { nfl: [], soccer: [] });
  const found = (await pooled(YT, 3, async ([source, channel, fixed]) => {
    try {
      requests++;
      const res = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=UULF${channel.slice(2)}`);
      if (!res.ok) throw new Error(String(res.status));
      const xml = await res.text();
      return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => {
        const id = e.match(/<yt:videoId>([^<]+)/)?.[1];
        const title = decode(e.match(/<title>([^<]+)/)?.[1]);
        const league = fixed || YT_LEAGUE.find(([re]) => re.test(title))?.[1];
        if (!id || !league || !YT_KEEP.test(title) || YT_SKIP.test(title)) return null;
        const headline = matchName(title);
        const tag = /full game/i.test(title) ? 'Full game' : /extended/i.test(title) ? 'Extended highlights' : 'Full highlights';
        return { id, headline, long: tag !== 'Full highlights', url: `https://www.youtube.com/watch?v=${id}`, image: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, published: e.match(/<published>([^<]+)/)?.[1] || null, source, league, tag };
      }).filter(Boolean);
    } catch (err) {
      console.warn(`highlights ${source} failed: ${err.message}`);
      return [];
    }
  })).flat();
  const cutoff = now.getTime() - HIGHLIGHT_DAYS * 24 * 60 * 60 * 1000;
  const out = { generatedAt: now.toISOString() };
  for (const sport of ['nfl', 'soccer']) {
    const seen = new Set();
    const games = new Set();
    out[sport] = [...found.filter((v) => (v.league === 'nfl') === (sport === 'nfl')), ...(prev[sport] || [])]
      .filter((v) => !seen.has(v.id) && seen.add(v.id) && new Date(v.published).getTime() > cutoff)
      // one video per match: the longer cut wins
      .sort((a, b) => Number(b.long) - Number(a.long))
      .filter((v) => sport === 'nfl' || (!games.has(matchKey(v)) && games.add(matchKey(v))))
      .sort((a, b) => new Date(b.published) - new Date(a.published))
      .slice(0, HIGHLIGHT_MAX);
    console.log(`Highlights ${sport}: ${out[sport].length}`);
  }
  if (out.nfl.length + out.soccer.length > 0) await writeJson('highlights.json', out);
}

// Career goals. Each player's total is also logged by date, so the page can
// draw how the race has moved since the job started.
async function snapshotLegends() {
  const prev = await readJson('legends.json', { history: {} });
  // Career totals move slowly: refresh a few times a day, not every run.
  if (prev.generatedAt && now.getTime() - new Date(prev.generatedAt).getTime() < 6 * 60 * 60 * 1000 && !process.argv.includes('--only=legends')) return;
  const data = await fetchLegends({ extended: true });
  requests += 3 + data.players.filter((p) => p.active).length * 2;
  // A source that failed this run must not wipe what an earlier run found.
  const before = new Map((prev.players || []).map((p) => [p.title, p]));
  data.players.forEach((p) => {
    const old = before.get(p.title);
    if (!old) return;
    for (const key of ['photo', 'born', 'team', 'season', 'byYear', 'espnId', 'career']) if (!p[key] && old[key]) p[key] = old[key];
    if (p.active && (p.age === null || p.age === undefined) && p.born) p.age = Math.floor((now - new Date(p.born)) / (365.2425 * 24 * 60 * 60 * 1000));
    if (!p.awards?.length && old.awards?.length) p.awards = old.awards;
  });
  // Career assists, from ESPN's season-by-season record. Refreshed once a day.
  const careersAge = prev.careersAt ? now.getTime() - new Date(prev.careersAt).getTime() : Infinity;
  let careersAt = prev.careersAt || null;
  const tracking = prev.tracking || {};
  if (careersAge > 20 * 60 * 60 * 1000 || process.argv.includes('--careers')) {
    for (const p of data.players.filter((x) => x.active && x.espnId)) {
      const career = await fetchCareer(p.espnId, p.career?.seasons || {}).catch(() => null);
      if (career) p.career = { ...career, ...(await assistCoverage(career, tracking)) };
      requests += 40;
    }
    careersAt = now.toISOString();
    console.log(`Careers: ${data.players.filter((p) => p.career).length} players, most assists ${data.players.filter((p) => p.career).sort((a, b) => b.career.assists - a.career.assists).slice(0, 3).map((p) => `${p.name} ${p.career.assists}`).join(', ')}`);
  }
  const day = now.toISOString().slice(0, 10);
  const history = prev.history || {};
  data.players.filter((p) => p.active).forEach((p) => {
    const log = history[p.title] || (history[p.title] = []);
    const last = log[log.length - 1];
    if (!last || last[1] !== p.goals) log.push([day, p.goals]);
  });
  console.log(`Legends: ${data.players.length} players, leader ${data.players[0]?.name} ${data.players[0]?.goals}`);
  await writeJson('legends.json', { ...data, careersAt, tracking, history });
}

// Top scorer and top assist provider of every season ESPN holds, per competition.
// A finished season never changes, so only the two most recent are fetched again.
async function snapshotSeasonLeaders() {
  const prev = await readJson('seasons.json', { leagues: {} });
  const thisYear = now.getUTCFullYear();
  const leagues = {};
  const person = (l) => ({ name: l.athlete?.displayName || 'Unknown', team: l.athlete?.team?.displayName || '', logo: l.athlete?.team?.logos?.[0]?.href || null, value: l.value, matches: (l.athlete?.statistics || []).find((x) => x.name === 'appearances')?.value ?? null });
  // The leaders (everyone level on the top number) and the top five.
  const top = (data, name) => {
    const list = (data.stats || []).find((c) => c.name === name)?.leaders || [];
    if (!list.length || !list[0].value) return [null, null];
    return [list.filter((l) => l.value === list[0].value).slice(0, 4).map(person), list.slice(0, 5).map(person)];
  };
  for (const slug of Object.keys(SOCCER)) {
    const held = new Map((prev.leagues?.[slug] || []).map((row) => [row.season, row]));
    const rows = [];
    for (let season = 2001; season <= thisYear; season++) {
      if ((held.get(season)?.scorerList || held.get(season)?.source === 'wikipedia') && season < thisYear - 1) { rows.push(held.get(season)); continue; }
      requests++;
      const data = await getJson(`${SITE}/soccer/${slug}/statistics?season=${season}`, 2).catch(() => null);
      if (!data) { if (held.has(season)) rows.push(held.get(season)); continue; }
      const [scorers, scorerList] = top(data, 'goalsLeaders');
      const [assists, assistList] = top(data, 'assistsLeaders');
      if (scorers || assists) rows.push({ season, label: `${season}–${String(season + 1).slice(2)}`, scorers, assists, scorerList, assistList });
    }
    leagues[slug] = rows;
  }

  // Wikipedia's season top-scorer lists are the reference for who won each
  // season. They supply the seasons before ESPN's records begin, and every ESPN
  // season is checked against them: where the two disagree on the winning
  // total, ESPN's season is incomplete, so the list's winner is shown instead
  // and ESPN's top five and assists for that season are dropped.
  let listed = prev.listed || {};
  const listAge = prev.listedAt ? now.getTime() - new Date(prev.listedAt).getTime() : Infinity;
  let listedAt = prev.listedAt || null;
  if (Object.keys(SOCCER).some((slug) => !listed[slug]) || listAge > 30 * 24 * 60 * 60 * 1000) {
    try {
      requests++;
      const res = await fetch(`https://en.wikipedia.org/w/api.php?${new URLSearchParams({ action: 'query', titles: Object.values(SCORER_LISTS).join('|'), prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1', format: 'json', formatversion: '2' })}`, { headers: { 'User-Agent': 'TrueOddsDataJob/1.0 (scheduled sports data job)' } });
      if (!res.ok && !process.env.SCORER_LISTS_FILE) throw new Error(String(res.status));
      // A saved copy of the same response can stand in when Wikipedia asks the job to slow down.
      const pages = (res.ok ? await res.json() : JSON.parse(await fs.readFile(process.env.SCORER_LISTS_FILE, 'utf8'))).query?.pages || [];
      const fresh = {};
      for (const slug of Object.keys(SOCCER)) {
        const text = pages.find((p) => p.title === SCORER_LISTS[slug])?.revisions?.[0]?.slots?.main?.content;
        if (!text) continue;
        const rows = parseScorerList(text);
        const known = new Map(leagues[slug].filter((r) => r.scorers && r.season < thisYear - 1).map((r) => [r.season, r.scorers[0].value]));
        const fit = calibrate(rows, known);
        if (!fit) { console.warn(`scorer list ${slug}: does not agree with known seasons, left out`); continue; }
        fresh[slug] = Object.fromEntries(rows.filter((r) => r.season >= 1970 && Number.isFinite(r.ints[fit.index])).map((r) => [r.season, { value: r.ints[fit.index], players: r.players.map((n) => n.replace(/\s*\(\d+\)$/, '')), clubs: r.clubs }]));
        console.log(`Scorer list ${slug}: ${Object.keys(fresh[slug]).length} seasons, agreed with ESPN on ${fit.hits} of ${fit.of}`);
      }
      if (Object.keys(fresh).length) { listed = { ...listed, ...fresh }; listedAt = now.toISOString(); }
    } catch (err) { console.warn(`scorer lists failed: ${err.message}`); }
  }
  const fromList = (season, entry) => ({
    season, label: `${season}–${String(season + 1).slice(2)}`, source: 'wikipedia',
    scorers: entry.players.map((name, i) => ({ name, team: entry.clubs[i] || entry.clubs[0] || '', logo: null, value: entry.value, matches: null })),
    assists: null, scorerList: null, assistList: null,
  });
  let replaced = 0;
  for (const slug of Object.keys(SOCCER)) {
    const list = listed[slug] || {};
    const firstKnown = leagues[slug].length ? Math.min(...leagues[slug].map((r) => r.season)) : thisYear;
    const checked = leagues[slug].map((row) => {
      const entry = list[row.season];
      // The two most recent seasons may still be in progress and are left as ESPN has them.
      if (!entry || row.season >= thisYear - 1 || row.source === 'wikipedia') return row;
      if (row.scorers?.[0]?.value === entry.value) return { ...row, verified: true };
      replaced++;
      return fromList(row.season, entry);
    });
    const older = Object.keys(list).map(Number).filter((y) => y < firstKnown).map((y) => fromList(y, list[y]));
    leagues[slug] = [...older, ...checked].sort((x, y) => x.season - y.season);
  }
  console.log(`Season check: ${replaced} ESPN seasons replaced by the list's winner`);

  console.log(`Season leaders: ${Object.entries(leagues).map(([k, v]) => `${k} ${v.length}`).join(', ')}`);
  if (Object.values(leagues).some((v) => v.length)) await writeJson('seasons.json', { generatedAt: now.toISOString(), listedAt, listed, leagues });
}

// Several Wikipedia pages in one request. A saved copy of the same response can
// stand in when Wikipedia asks the job to slow down.
async function wikiPages(titles, savedFile) {
  requests++;
  const res = await fetch(`https://en.wikipedia.org/w/api.php?${new URLSearchParams({ action: 'query', titles: titles.join('|'), prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1', format: 'json', formatversion: '2' })}`, { headers: { 'User-Agent': 'TrueOddsDataJob/1.0 (scheduled sports data job)' } });
  if (!res.ok && !savedFile) throw new Error(`Wikipedia ${res.status}`);
  const data = res.ok ? await res.json() : JSON.parse(await fs.readFile(savedFile, 'utf8'));
  return new Map((data.query?.pages || []).map((p) => [p.title, p.revisions?.[0]?.slots?.main?.content || '']));
}

// NFL career records and yearly leaders. The lists are read once a day; each
// player's ESPN record is read once and refreshed daily only while he is active.
async function snapshotNflRecords() {
  const prev = await readJson('nfl-records.json', { people: {} });
  if (prev.generatedAt && now.getTime() - new Date(prev.generatedAt).getTime() < 20 * 60 * 60 * 1000 && !process.argv.includes('--only=nfl-records')) return;
  const career = await wikiPages(NFL_CATEGORIES.map((c) => c.career), process.env.NFL_CAREER_FILE);
  const annual = await wikiPages(NFL_CATEGORIES.map((c) => c.annual), process.env.NFL_ANNUAL_FILE);
  const people = prev.people || {};
  const categories = [];
  const seasons = {};
  for (const cat of NFL_CATEGORIES) {
    const rows = parseCareerList(career.get(cat.career) || '', cat.pick, cat.teamRows);
    // A list that is not in descending order was misread and is left out.
    const ordered = rows.length >= 10 && rows.every((r, i) => i === 0 || r.value <= rows[i - 1].value);
    if (!ordered) { console.warn(`NFL ${cat.key}: career list could not be read (${rows.length} rows)`); continue; }
    categories.push({ key: cat.key, label: cat.label, unit: cat.unit, players: rows.slice(0, 50) });
    seasons[cat.key] = parseAnnualList(annual.get(cat.annual) || '');
  }
  // ESPN records for the ten all-time leaders and every active player in each list.
  const wanted = new Map();
  const expect = {};
  categories.forEach((c) => c.players.forEach((p, i) => {
    (expect[p.name] = expect[p.name] || {})[c.key] = p.value;
    if (i < 10 || p.active) wanted.set(p.name, wanted.get(p.name) || p.active);
  }));
  let fetched = 0;
  await pooled([...wanted.entries()], 4, async ([name, active]) => {
    if (people[name]?.espnId && !active) return;
    try {
      const record = await fetchNflPlayer(name, people[name] || {}, expect[name]);
      requests += 3;
      if (record) { people[name] = { ...people[name], ...record }; fetched++; }
    } catch (err) { console.warn(`NFL player ${name}: ${err.message}`); }
  });
  // Photos for retired players, from their Wikipedia pages.
  const noPhoto = [...new Set(categories.flatMap((c) => c.players.filter((p, i) => (i < 10 || p.active) && !people[p.name]?.photo && people[p.name]?.wikiPhoto === undefined).map((p) => p.title)))].slice(0, 50);
  if (noPhoto.length) {
    try {
      requests++;
      const res = await fetch(`https://en.wikipedia.org/w/api.php?${new URLSearchParams({ action: 'query', titles: noPhoto.join('|'), prop: 'pageimages', piprop: 'thumbnail', pithumbsize: '240', pilimit: '50', redirects: '1', format: 'json', formatversion: '2' })}`, { headers: { 'User-Agent': 'TrueOddsDataJob/1.0 (scheduled sports data job)' } });
      if (res.ok) {
        const q = (await res.json()).query || {};
        const from = new Map((q.redirects || []).map((r) => [r.to, r.from]));
        const byTitle = new Map((q.pages || []).map((pg) => [from.get(pg.title) || pg.title, pg.thumbnail?.source || null]));
        categories.forEach((c) => c.players.forEach((p) => { if (byTitle.has(p.title)) (people[p.name] = people[p.name] || {}).wikiPhoto = byTitle.get(p.title); }));
      }
    } catch (err) { console.warn(`NFL photos: ${err.message}`); }
  }
  let agree = 0, differ = 0;
  categories.forEach((c) => c.players.forEach((p) => {
    const person = people[p.name];
    if (!person) return;
    p.espn = person.totals?.[c.key] ?? null;
    if (p.espn !== null) { if (Math.abs(p.espn - p.value) <= Math.max(1, p.value * 0.02)) agree++; else differ++; }
  }));
  console.log(`NFL records: ${categories.length} categories, ${Object.keys(people).length} players with ESPN records (${fetched} read this run), list and ESPN agree on ${agree}, differ on ${differ}`);
  if (categories.length) await writeJson('nfl-records.json', { generatedAt: now.toISOString(), categories, seasons, people });
}

const stored = await readJson('predictions.json', { games: {} });
const log = stored.games || {};
const failures = [];
if (process.argv.includes('--only=nfl-records')) {
  await snapshotNflRecords();
  process.exit(0);
}
if (process.argv.includes('--only=seasons')) {
  await snapshotSeasonLeaders();
  process.exit(0);
}
if (process.argv.includes('--only=legends')) {
  await snapshotLegends();
  process.exit(0);
}
if (process.argv.includes('--only=highlights')) {
  await snapshotHighlights();
  process.exit(0);
}
await snapshotNfl(log).catch((err) => failures.push(`NFL: ${err.message}`));
await snapshotSoccer(log).catch((err) => failures.push(`Soccer: ${err.message}`));
await snapshotNews().catch((err) => failures.push(`News: ${err.message}`));
await snapshotHighlights().catch((err) => failures.push(`Highlights: ${err.message}`));
await snapshotLegends().catch((err) => failures.push(`Legends: ${err.message}`));
await snapshotSeasonLeaders().catch((err) => failures.push(`Season leaders: ${err.message}`));
await snapshotNflRecords().catch((err) => failures.push(`NFL records: ${err.message}`));
await writeJson('predictions.json', { updatedAt: now.toISOString(), games: log });
await writeJson('accuracy.json', summarise(log));
console.log(`Done: ${requests} requests, ${Object.keys(log).length} games tracked, output in ${outDir}`);
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
