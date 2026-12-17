import { normalizeOdds } from '../utils/odds';
import { rankOf } from '../utils/compare';

import { getSnapshot } from './snapshots';

const BASE = 'https://site.api.espn.com/apis/site/v2/sports';
const cache = new Map();

async function getJson(url, ttlMs) {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < ttlMs) return hit.data;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`ESPN request failed (${res.status})`);
  const data = await res.json();
  cache.set(url, { at: Date.now(), data });
  return data;
}

export function ymd(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

// A team colour dark enough to sit behind white text; falls back to the alternate.
function pickColor(...hexes) {
  for (const hex of hexes) {
    if (!/^[0-9a-f]{6}$/i.test(hex || '')) continue;
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    if (lum < 0.72 && lum > 0.06) return `#${hex}`;
  }
  return null;
}

function normalizeTeam(c) {
  const t = c.team || {};
  const records = c.records || c.record || [];
  const overall = records.find((r) => r.type === 'total') || records[0];
  return {
    id: String(t.id ?? c.id),
    name: t.displayName || t.name || 'TBD',
    shortName: t.shortDisplayName || t.name || t.displayName || 'TBD',
    abbr: t.abbreviation || '',
    logo: t.logo || t.logos?.[0]?.href || null,
    score: c.score !== undefined && c.score !== null ? String(c.score?.displayValue ?? c.score) : null,
    winner: c.winner === true,
    record: overall?.summary || overall?.displayValue || null,
    form: c.form || null,
    color: pickColor(t.color, t.alternateColor),
    rank: c.curatedRank?.current && c.curatedRank.current < 26 ? c.curatedRank.current : null,
  };
}

function normalizeStatus(status) {
  const type = status?.type || {};
  return {
    state: type.state || 'pre', // pre | in | post
    label: type.shortDetail || type.detail || type.description || '',
    clock: status?.displayClock || '',
    completed: type.completed === true,
  };
}

function normalizeEvent(event, league) {
  const comp = event.competitions?.[0] || {};
  const competitors = comp.competitors || [];
  const home = competitors.find((c) => c.homeAway === 'home') || competitors[0];
  const away = competitors.find((c) => c.homeAway === 'away') || competitors[1];
  if (!home || !away) return null;
  const rawOdds = (comp.odds || []).find(Boolean);
  return {
    id: String(event.id),
    leagueKey: league.key,
    sport: league.sport,
    date: event.date,
    name: event.name,
    status: normalizeStatus(comp.status || event.status),
    home: normalizeTeam(home),
    away: normalizeTeam(away),
    odds: normalizeOdds(rawOdds),
    venue: comp.venue?.fullName || null,
    broadcast: comp.broadcast || comp.broadcasts?.[0]?.names?.[0] || null,
    note: comp.notes?.[0]?.headline || null,
  };
}

// Games for one league. With no date, ESPN returns the current slate
// (this week for football, the nearest match day for soccer).
export async function getGames(league, date = null) {
  const params = new URLSearchParams({ limit: '200', ...(league.params || {}) });
  if (date) params.set('dates', ymd(date));
  const data = await getJson(`${BASE}/${league.path}/scoreboard?${params}`, 45 * 1000);
  const leagueLogo = data.leagues?.[0]?.logos?.[0]?.href || null;
  return (data.events || [])
    .map((e) => normalizeEvent(e, league))
    .map((g) => g && { ...g, leagueLogo })
    .filter(Boolean)
    .sort((a, b) => new Date(a.date) - new Date(b.date));
}

function teamIdOf(entry) {
  return String(entry?.team?.id ?? '');
}

function bySide(list, homeId) {
  const arr = list || [];
  const home = arr.find((x) => teamIdOf(x) === homeId) || null;
  const away = arr.find((x) => teamIdOf(x) !== homeId) || null;
  return { home, away };
}

function normalizeForm(entry) {
  if (!entry) return [];
  return (entry.events || []).map((e) => ({
    id: String(e.id),
    date: e.gameDate,
    result: e.gameResult,
    score: e.score,
    atVs: e.atVs,
    opponent: e.opponent?.abbreviation || e.opponent?.displayName || '',
    opponentName: e.opponent?.displayName || '',
    competition: e.leagueAbbreviation || e.leagueName || '',
  }));
}

function normalizeStandings(standings) {
  return (standings?.groups || []).map((g) => ({
    title: g.header || g.divisionHeader || 'Standings',
    rows: (g.standings?.entries || []).map((e) => {
      const stats = {};
      (e.stats || []).forEach((s) => {
        stats[s.abbreviation] = s.displayValue;
      });
      return { id: String(e.id), team: e.team, stats };
    }),
  }));
}

export async function getGameDetail(league, eventId) {
  const s = await getJson(`${BASE}/${league.path}/summary?event=${eventId}`, 45 * 1000);
  const hc = s.header?.competitions?.[0] || {};
  const competitors = hc.competitors || [];
  const homeC = competitors.find((c) => c.homeAway === 'home') || competitors[0];
  const awayC = competitors.find((c) => c.homeAway === 'away') || competitors[1];
  if (!homeC || !awayC) throw new Error('This game has no team data yet.');
  const home = normalizeTeam(homeC);
  const away = normalizeTeam(awayC);

  const rawOdds = (s.pickcenter || []).find(Boolean) || (s.odds || []).find(Boolean);
  const form = bySide(s.lastFiveGames, home.id);
  const leaders = bySide(s.leaders, home.id);
  const injuries = bySide(s.injuries, home.id);
  const box = s.boxscore?.teams || [];
  const boxHome = box.find((b) => teamIdOf(b) === home.id);
  const boxAway = box.find((b) => teamIdOf(b) === away.id);

  const pred = s.predictor;
  const homeProj = parseFloat(pred?.homeTeam?.gameProjection);
  const awayProj = parseFloat(pred?.awayTeam?.gameProjection);

  const series = (s.seasonseries || []).find((x) => (x.events || []).length) || null;
  const weather = s.gameInfo?.weather;
  const venue = s.gameInfo?.venue;

  const mapLeaders = (entry) =>
    (entry?.leaders || [])
      .map((cat) => ({
        category: cat.displayName,
        player: cat.leaders?.[0]?.athlete?.displayName || null,
        value: cat.leaders?.[0]?.displayValue || '',
      }))
      .filter((l) => l.player);

  const mapInjuries = (entry) =>
    (entry?.injuries || []).map((i) => ({
      player: i.athlete?.displayName || '',
      position: i.athlete?.position?.abbreviation || '',
      status: i.status || '',
      detail: i.details?.type || '',
    }));

  const statRows = [];
  (boxHome?.statistics || []).forEach((st) => {
    const other = (boxAway?.statistics || []).find((x) => x.name === st.name);
    if (other) statRows.push({ label: st.label || st.name, home: st.displayValue, away: other.displayValue });
  });

  return {
    id: String(eventId),
    leagueKey: league.key,
    sport: league.sport,
    date: hc.date,
    status: normalizeStatus(hc.status),
    home,
    away,
    odds: normalizeOdds(rawOdds),
    venue: venue?.fullName ? [venue.fullName, venue.address?.city].filter(Boolean).join(', ') : null,
    weather: weather?.temperature ? `${weather.temperature}°F${weather.precipitation ? `, ${weather.precipitation}% chance of rain` : ''}` : null,
    broadcast: hc.broadcasts?.[0]?.media?.shortName || null,
    note: hc.altGameNote || null,
    model: Number.isFinite(homeProj) && Number.isFinite(awayProj) ? { home: homeProj / 100, away: awayProj / 100 } : null,
    form: { home: normalizeForm(form.home), away: normalizeForm(form.away) },
    headToHead: series
      ? {
          summary: series.summary || '',
          games: (series.events || []).map((e) => {
            const h = (e.competitors || []).find((c) => c.homeAway === 'home') || {};
            const a = (e.competitors || []).find((c) => c.homeAway === 'away') || {};
            return {
              id: String(e.id),
              date: e.date,
              competition: e.competitionName || '',
              home: { name: h.team?.displayName || '', abbr: h.team?.abbreviation || '', score: h.score ?? '', winner: h.winner === true },
              away: { name: a.team?.displayName || '', abbr: a.team?.abbreviation || '', score: a.score ?? '', winner: a.winner === true },
            };
          }),
        }
      : null,
    stats: statRows,
    leaders: { home: mapLeaders(leaders.home), away: mapLeaders(leaders.away) },
    injuries: s.injuries ? { home: mapInjuries(injuries.home), away: mapInjuries(injuries.away) } : null,
    standings: normalizeStandings(s.standings),
    espnUrl: (s.header?.links || []).find((l) => (l.rel || []).includes('summary'))?.href || null,
  };
}

// ---------- Soccer team pages ----------

export const SOCCER_LEAGUES = {
  'uefa.champions': 'Champions League',
  'eng.1': 'Premier League',
  'esp.1': 'La Liga',
  'ita.1': 'Serie A',
  'ger.1': 'Bundesliga',
  'fra.1': 'Ligue 1',
};

// Every competition on the site, in menu order, with its logo for dark backgrounds.
const LEAGUE_LOGO = { 'uefa.champions': 2, 'eng.1': 23, 'esp.1': 15, 'ita.1': 12, 'ger.1': 10, 'fra.1': 9 };
export const LEAGUES = {
  nfl: { name: 'NFL', logo: 'https://a.espncdn.com/i/teamlogos/leagues/500-dark/nfl.png' },
  ...Object.fromEntries(Object.entries(SOCCER_LEAGUES).map(([slug, name]) => [slug, { name, logo: `https://a.espncdn.com/i/leaguelogos/soccer/500-dark/${LEAGUE_LOGO[slug]}.png` }])),
};

// Matches that have not started: this week's slate for the NFL, the next few days for soccer.
export async function getUpcoming(slug, days = 4) {
  const games = slug === 'nfl'
    ? await getGames({ key: 'nfl', path: 'football/nfl', sport: 'football' })
    : (await getSoccerFixtures(slug, days)).games;
  return games.filter((g) => g.status.state === 'pre');
}

// NFL divisions with each team's record, best first.
export async function getNflDivisions() {
  const data = await getJson('https://site.api.espn.com/apis/v2/sports/football/nfl/standings?level=3', 10 * 60 * 1000);
  return (data.children || []).flatMap((conference) => (conference.children || []).map((d) => ({
    name: d.name,
    conference: conference.abbreviation || conference.name,
    teams: (d.standings?.entries || []).map((e) => {
      const stat = (name) => e.stats?.find((x) => x.name === name);
      const num = (name) => stat(name)?.value ?? 0;
      const played = ['wins', 'losses', 'ties'].reduce((n, k) => n + num(k), 0);
      return {
        id: String(e.team.id), record: stat('overall')?.displayValue || '', pct: stat('winPercent')?.value ?? 0, seed: stat('playoffSeed')?.value ?? 99,
        allowed: played && stat('pointsAgainst') ? stat('pointsAgainst').value / played : null,
        wins: num('wins'), losses: num('losses'), ties: num('ties'), pctText: stat('winPercent')?.displayValue || '',
        pointsFor: num('pointsFor'), pointsAgainst: num('pointsAgainst'), diff: num('pointDifferential'),
        streak: stat('streak')?.displayValue || '', clincher: stat('clincher')?.displayValue || '',
      };
    }).sort((a, b) => b.pct - a.pct || a.seed - b.seed),
  })));
}

// Every team's attack and defence for the season, with each team's place among
// all 32 worked out from the numbers themselves. Returns { teamId: { attack, defence } }.
const NFL_TEAM_ROWS = {
  attack: [
    ['Points/Game', 'Own passing', 'totalPointsPerGame'], ['Total Yards/Game', 'Own passing', 'netYardsPerGame'],
    ['Passing Yards/Game', 'Own passing', 'netPassingYardsPerGame'], ['Rushing Yards/Game', 'Own rushing', 'rushingYardsPerGame'],
    ['Third downs made, %', 'Own miscellaneous', 'thirdDownConvPct'], ['Times lost the ball', 'Own miscellaneous', 'totalGiveaways', true],
  ],
  defence: [
    ['Points Allowed/Game', 'Opponent passing', 'totalPointsPerGame', true], ['Total Yards Allowed/Game', 'Opponent passing', 'netYardsPerGame', true],
    ['Pass Yards Allowed/Game', 'Opponent passing', 'netPassingYardsPerGame', true], ['Rush Yards Allowed/Game', 'Opponent rushing', 'rushingYardsPerGame', true],
    ['Third downs allowed, %', 'Opponent miscellaneous', 'thirdDownConvPct', true], ['Sacks', 'Opponent passing', 'sacks'],
    ['Interceptions', 'Own defensive interceptions', 'interceptions'],
  ],
};
export async function getNflTeamRanks() {
  const data = await getJson('https://site.web.api.espn.com/apis/common/v3/sports/football/nfl/statistics/byteam?region=us&lang=en&contentorigin=espn&limit=50', 10 * 60 * 1000);
  const names = new Map((data.categories || []).map((c) => [c.name, c.names || []]));
  const read = (team, category, stat) => {
    const c = (team.categories || []).find((x) => x.displayName?.toLowerCase() === category);
    const v = c?.values?.[(names.get(c.name) || []).indexOf(stat)];
    return typeof v === 'number' ? v : null;
  };
  const teams = data.teams || [];
  const out = Object.fromEntries(teams.map((t) => [String(t.team.id), { attack: [], defence: [] }]));
  Object.entries(NFL_TEAM_ROWS).forEach(([part, list]) => list.forEach(([name, category, stat, lowerIsBetter = false]) => {
    const values = teams.map((t) => read(t, category.toLowerCase(), stat));
    if (!values.length || values.some((v) => v === null)) return;
    const perGame = /Game|%/.test(name);
    teams.forEach((t, i) => out[String(t.team.id)][part].push({ name, value: perGame ? values[i].toFixed(1) : String(values[i]), rank: values.length === 32 ? rankOf(values[i], values, lowerIsBetter) : null, lowerIsBetter }));
  }));
  return out;
}

// This season's player leaders, ten per list, from ESPN's own season totals.
const NFL_LEADER_LISTS = [
  ['passingYards', 'Passing yards', 'Offence'], ['rushingYards', 'Rushing yards', 'Offence'], ['receivingYards', 'Receiving yards', 'Offence'],
  ['passingTouchdowns', 'Passing touchdowns', 'Offence'], ['rushingTouchdowns', 'Rushing touchdowns', 'Offence'], ['receivingTouchdowns', 'Receiving touchdowns', 'Offence'],
  ['totalTackles', 'Tackles', 'Defence'], ['sacks', 'Sacks', 'Defence'], ['interceptions', 'Interceptions', 'Defence'],
  ['totalTouchdowns', 'Touchdowns scored', 'Scoring'], ['totalPoints', 'Points scored', 'Scoring'], ['receptions', 'Catches', 'Scoring'],
];
export async function getNflLeaders() {
  const data = await getJson('https://site.api.espn.com/apis/site/v3/sports/football/nfl/leaders', 10 * 60 * 1000);
  const byName = new Map((data.leaders?.categories || []).map((c) => [c.name, c]));
  const lists = NFL_LEADER_LISTS.map(([key, label, group]) => ({
    key, label, group,
    rows: (byName.get(key)?.leaders || []).filter((l) => l.athlete && typeof l.value === 'number').map((l) => ({
      id: String(l.athlete.id), name: l.athlete.displayName, photo: l.athlete.headshot?.href || null,
      position: l.athlete.position?.abbreviation || '', teamId: l.team?.id ? String(l.team.id) : null,
      teamAbbr: l.team?.abbreviation || '', value: l.value,
    })),
  })).filter((list) => list.rows.length);
  return { season: (data.requestedSeason || data.currentSeason)?.year || null, lists };
}

export const soccerLeague = (slug) => ({ key: slug, name: SOCCER_LEAGUES[slug], path: `soccer/${slug}`, sport: 'soccer' });

// Teams come from the league table: it allows browser requests (the plain
// /teams list does not) and carries each club's position and points.
export async function getSoccerTeams(slug) {
  const data = await getJson(`https://site.api.espn.com/apis/v2/sports/soccer/${slug}/standings`, 5 * 60 * 1000);
  const groups = data.children?.length ? data.children : [data];
  const seen = new Set();
  const teams = [];
  groups.forEach((group) => {
    (group.standings?.entries || []).forEach((entry) => {
      const team = entry.team || {};
      const id = String(team.id);
      if (!team.id || seen.has(id)) return;
      seen.add(id);
      const stat = (name) => (entry.stats || []).find((x) => x.name === name);
      const num = (name) => {
        const v = stat(name)?.value;
        return typeof v === 'number' ? v : null;
      };
      teams.push({
        id,
        name: team.displayName,
        abbr: team.abbreviation,
        logo: team.logos?.[0]?.href || null,
        table: {
          position: num('rank'),
          played: num('gamesPlayed'),
          wins: num('wins'),
          draws: num('ties'),
          losses: num('losses'),
          goalsFor: num('pointsFor'),
          goalsAgainst: num('pointsAgainst'),
          goalDiff: stat('pointDifferential')?.displayValue ?? null,
          points: num('points'),
          note: entry.note?.description || null,
          noteColor: entry.note?.color?.replace(/^#+/, '#') || null,
        },
      });
    });
  });
  return teams.sort((x, y) => x.name.localeCompare(y.name));
}

// Latest headlines. league is 'nfl', 'soccer' (all competitions) or a soccer league code.
// Only the headline, picture and link are kept: the story itself stays on ESPN.
export async function getNews(league, limit = 6) {
  const path = league === 'nfl' ? 'football/nfl' : league === 'soccer' ? 'soccer/all' : `soccer/${league}`;
  const data = await getJson(`${BASE}/${path}/news?limit=${limit + 6}`, 2 * 60 * 1000);
  return (data.articles || [])
    .filter((a) => !a.premium && a.type !== 'Media' && a.headline && a.links?.web?.href && !/fantasy|rankings|how to watch/i.test(a.headline))
    .slice(0, limit)
    .map((a) => ({
      id: String(a.id ?? a.links.web.href),
      headline: a.headline,
      url: a.links.web.href,
      image: (a.images || []).find((i) => i.url && i.type === 'header')?.url || a.images?.[0]?.url || null,
      published: a.published || null,
      source: 'ESPN',
      outlets: ['ESPN'],
    }));
}

// Videos: full match highlights from official YouTube channels (prepared file), then ESPN clips:
// short highlights, press conferences and analysis.
// league is 'nfl', 'soccer' (all six competitions together) or a soccer league code.
export async function getVideos(league, limit = 12) {
  const paths = league === 'nfl' ? ['football/nfl'] : league === 'soccer' ? Object.keys(SOCCER_LEAGUES).map((s) => `soccer/${s}`) : [`soccer/${league}`];
  const feeds = await Promise.all(paths.map((p) => getJson(`${BASE}/${p}/news?limit=50`, 5 * 60 * 1000).catch(() => ({ articles: [] }))));
  const prepared = await getSnapshot('highlights.json', { maxAgeMs: 48 * 60 * 60 * 1000 });
  const perLeague = {};
  const full = (prepared?.[league === 'nfl' ? 'nfl' : 'soccer'] || [])
    .filter((v) => league === 'nfl' || league === 'soccer' || v.league === league)
    .filter((v) => league !== 'soccer' || (perLeague[v.league] = (perLeague[v.league] || 0) + 1) <= 3)
    .slice(0, 12);
  const seen = new Set();
  const order = { Highlights: 0, 'Press conference': 1, Video: 2 };
  const clips = feeds
    .flatMap((d) => d.articles || [])
    .filter((a) => a.type === 'Media' && !a.premium && a.headline && a.links?.web?.href && !/fantasy/i.test(a.headline))
    .filter((a) => !seen.has(a.links.web.href) && seen.add(a.links.web.href))
    .map((a) => {
      const image = a.images?.[0]?.url || null;
      const tag = /highlights/i.test(a.headline) ? 'Highlights' : /presser/i.test(image || '') ? 'Press conference' : 'Video';
      return { headline: a.headline, url: a.links.web.href, image, published: a.published || null, source: 'ESPN', tag };
    })
    .sort((a, b) => order[a.tag] - order[b.tag] || new Date(b.published) - new Date(a.published));
  return [...full, ...clips].slice(0, limit);
}

// League leaders: top goal scorers and top assist providers.
export async function getSoccerLeaders(slug, count = 10) {
  const data = await getJson(`${BASE}/soccer/${slug}/statistics`, 10 * 60 * 1000);
  const list = (name) => {
    const cat = (data.stats || []).find((c) => c.name === name);
    return (cat?.leaders || []).slice(0, count).map((l) => {
      const a = l.athlete || {};
      const stat = (n) => (a.statistics || []).find((x) => x.name === n)?.value ?? null;
      return {
        id: String(a.id ?? a.displayName),
        name: a.displayName || 'Unknown',
        teamId: a.team?.id ? String(a.team.id) : null,
        teamName: a.team?.displayName || '',
        teamLogo: a.team?.logos?.[0]?.href || null,
        value: l.value,
        matches: stat('appearances'),
        goals: stat('totalGoals'),
        assists: stat('goalAssists'),
      };
    });
  };
  return { goals: list('goalsLeaders'), assists: list('assistsLeaders') };
}

// Matches for the coming week with their odds. If none are scheduled
// (a break between rounds), the latest results are returned instead.
export async function getSoccerFixtures(slug, days = 8) {
  const league = soccerLeague(slug);
  const lists = await Promise.all(
    Array.from({ length: days }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() + i);
      return getGames(league, d).catch(() => []);
    })
  );
  const seen = new Set();
  const all = lists.flat().filter((g) => !seen.has(g.id) && seen.add(g.id));
  const upcoming = all.filter((g) => g.status.state !== 'post').sort((x, y) => new Date(x.date) - new Date(y.date));
  if (upcoming.length) return { upcoming: true, games: upcoming };
  return { upcoming: false, games: await getGames(league).catch(() => []) };
}

const scoreOf = (c) => {
  const v = c?.score?.displayValue ?? c?.score?.value ?? c?.score;
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : null;
};

const STAT_KEYS = [
  ['possessionPct', 'Possession %'],
  ['totalShots', 'Shots'],
  ['shotsOnTarget', 'On target'],
  ['wonCorners', 'Corners'],
  ['foulsCommitted', 'Fouls'],
  ['yellowCards', 'Yellow cards'],
];

// One finished match with its scorers and key numbers, from the match summary.
async function getMatchExtras(slug, eventId, teamId) {
  const s = await getJson(`${BASE}/soccer/${slug}/summary?event=${eventId}`, 30 * 60 * 1000);
  const details = s.header?.competitions?.[0]?.details || [];
  const goals = details
    .filter((d) => d.scoringPlay)
    .map((d) => ({
      forTeam: String(d.team?.id) === teamId,
      player: d.participants?.[0]?.athlete?.displayName || 'Unknown',
      playerId: d.participants?.[0]?.athlete?.id ? String(d.participants[0].athlete.id) : null,
      assist: d.participants?.[1]?.athlete?.displayName || null,
      assistId: d.participants?.[1]?.athlete?.id ? String(d.participants[1].athlete.id) : null,
      minute: d.clock?.displayValue || '',
      penalty: d.penaltyKick === true,
      ownGoal: d.ownGoal === true,
    }));
  const box = s.boxscore?.teams || [];
  const mine = box.find((b) => String(b.team?.id) === teamId);
  const theirs = box.find((b) => String(b.team?.id) !== teamId);
  const val = (b, name) => (b?.statistics || []).find((x) => x.name === name)?.displayValue ?? null;
  const stats = STAT_KEYS.map(([name, label]) => ({ label, team: val(mine, name), opponent: val(theirs, name) })).filter((r) => r.team !== null);
  return { goals, stats };
}

// Two teams compared over the season so far: points and goals with their place
// in the table, and the fuller numbers (expected goals, chances, passing,
// tackling) from ESPN's season feed. Rows a side has no number for are left out.
// Returns [{ name, home: rows, away: rows }].
export async function getSoccerComparison(slug, homeId, awayId, date) {
  const when = new Date(date);
  const season = when.getFullYear() - (when.getMonth() < 6 ? 1 : 0); // named after the year it starts
  const feed = (id) => getJson(`https://sports.core.api.espn.com/v2/sports/soccer/leagues/${slug}/seasons/${season}/types/1/teams/${id}/statistics`, 10 * 60 * 1000)
    .then((d) => new Map((d.splits?.categories || []).flatMap((c) => (c.stats || []).map((s) => [s.name, s.value]))))
    .catch(() => new Map());
  const [teams, ...feeds] = await Promise.all([getSoccerTeams(slug).catch(() => []), feed(homeId), feed(awayId)]);
  const tables = teams.map((t) => t.table).filter((t) => t.played > 0);
  const sides = [homeId, awayId].map((id, i) => {
    const t = teams.find((x) => x.id === String(id))?.table;
    const s = (name) => (typeof feeds[i].get(name) === 'number' ? feeds[i].get(name) : null);
    const games = s('appearances');
    const part = (a, b) => (a !== null && b ? a / b : null);
    const perGame = (name) => part(s(name), games);
    const share = (a, b) => { const p = part(s(a), s(b)); return p === null ? null : p * 100; };
    const fromTable = (get, low) => (t?.played ? { value: get(t), rank: rankOf(get(t), tables.map(get), low), of: tables.length } : { value: null });
    const row = (name, v, digits, lowerIsBetter = false) => {
      const { value, ...place } = v !== null && typeof v === 'object' ? v : { value: v };
      return { name, value: value === null || !Number.isFinite(value) ? null : value.toFixed(digits), lowerIsBetter, ...place };
    };
    return {
      'Season so far': [
        row('Points', t?.played ? { value: t.points, rank: t.position, of: tables.length } : null, 0),
        row('Matches won', fromTable((x) => x.wins), 0),
        row('Goal difference', fromTable((x) => x.goalsFor - x.goalsAgainst), 0),
      ],
      Attack: [
        row('Goals per match', fromTable((x) => x.goalsFor / x.played), 2),
        row('Expected goals per match', s('avgExpectedGoals'), 2),
        row('Shots per match', perGame('totalShots'), 1),
        row('Shots on target per match', perGame('shotsOnTarget'), 1),
        row('Big chances per match', perGame('bigChanceCreated'), 1),
        row('Possession, %', s('possessionPct'), 1),
        row('Passes completed, %', share('accuratePasses', 'totalPasses'), 1),
      ],
      Defence: [
        row('Goals conceded per match', fromTable((x) => x.goalsAgainst / x.played, true), 2, true),
        row('Expected goals conceded per match', s('avgExpectedGoalsConceded'), 2, true),
        row('Matches without conceding', s('cleanSheet'), 0),
        row('Tackles won, %', share('effectiveTackles', 'totalTackles'), 1),
        row('Interceptions per match', perGame('interceptions'), 1),
        row('Yellow cards per match', perGame('yellowCards'), 1, true),
      ],
    };
  });
  return Object.keys(sides[0]).map((name) => {
    const [home, away] = sides.map((x) => x[name]);
    const both = (_, i) => home[i].value !== null && away[i].value !== null;
    return { name, home: home.filter(both), away: away.filter(both) };
  }).filter((g) => g.home.length);
}

// A team's season in one competition: finished matches (with scorers) and the next fixture.
export async function getSoccerTeamSeason(slug, teamId) {
  const [played, upcoming] = await Promise.all([
    getJson(`${BASE}/soccer/${slug}/teams/${teamId}/schedule`, 5 * 60 * 1000),
    getJson(`${BASE}/soccer/${slug}/teams/${teamId}/schedule?fixture=true`, 5 * 60 * 1000).catch(() => ({ events: [] })),
  ]);
  const finished = (played.events || [])
    .filter((e) => e.competitions?.[0]?.status?.type?.completed)
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  const matches = await Promise.all(
    finished.map(async (e, i) => {
      const comp = e.competitions[0];
      const me = comp.competitors.find((c) => String(c.team?.id ?? c.id) === teamId);
      const opp = comp.competitors.find((c) => String(c.team?.id ?? c.id) !== teamId);
      const teamScore = scoreOf(me);
      const opponentScore = scoreOf(opp);
      let result = 'D';
      if (teamScore !== null && opponentScore !== null && teamScore !== opponentScore) result = teamScore > opponentScore ? 'W' : 'L';
      const extras = await getMatchExtras(slug, e.id, teamId).catch(() => ({ goals: [], stats: [] }));
      return {
        id: String(e.id),
        number: i + 1,
        date: e.date,
        home: me?.homeAway === 'home',
        opponent: opp?.team?.abbreviation || opp?.team?.displayName || '',
        opponentName: opp?.team?.displayName || '',
        opponentLogo: opp?.team?.logos?.[0]?.href || null,
        teamScore,
        opponentScore,
        result,
        ...extras,
      };
    })
  );

  const next = (upcoming.events || [])
    .filter((e) => !e.competitions?.[0]?.status?.type?.completed)
    .sort((a, b) => new Date(a.date) - new Date(b.date))[0];

  let nextMatch = null;
  if (next) nextMatch = await getGameDetail(soccerLeague(slug), next.id).catch(() => null);
  if (nextMatch) nextMatch.comparison = await getSoccerComparison(slug, nextMatch.home.id, nextMatch.away.id, nextMatch.date).catch(() => []);

  const w = matches.filter((m) => m.result === 'W').length;
  const d = matches.filter((m) => m.result === 'D').length;
  const l = matches.filter((m) => m.result === 'L').length;
  return { matches, nextMatch, record: matches.length ? `${w}-${d}-${l}` : null };
}

// Everything the search box can find: the seven competitions and every team in them.
// A club that also plays in the Champions League is listed once, under its own league.
let searchIndex = null;
export function getSearchIndex() {
  if (searchIndex) return searchIndex;
  const nfl = getSnapshot('nfl/teams.json', { maxAgeMs: null })
    .then((d) => d?.teams?.length ? d.teams : getJson('https://site.api.espn.com/apis/v2/sports/football/nfl/standings?level=3', 60 * 60 * 1000)
      .then((data) => {
        const out = [];
        const walk = (node) => { (node.standings?.entries || []).forEach((e) => out.push({ id: String(e.team.id), name: e.team.displayName, abbreviation: e.team.abbreviation, logo: e.team.logos?.[0]?.href || null })); (node.children || []).forEach(walk); };
        walk(data);
        return out;
      }))
    .catch(() => [])
    .then((teams) => teams.map((t) => ({ type: 'team', league: 'nfl', group: 'NFL', id: String(t.id), name: t.name, abbr: t.abbreviation || '', logo: t.logo || null })));
  const order = Object.keys(SOCCER_LEAGUES).sort((a, b) => (a === 'uefa.champions') - (b === 'uefa.champions'));
  const soccer = order.map((slug) => getSoccerTeams(slug).catch(() => [])
    .then((teams) => teams.map((t) => ({ type: 'team', league: slug, group: SOCCER_LEAGUES[slug], id: String(t.id), name: t.name, abbr: t.abbr || '', logo: t.logo || null }))));
  searchIndex = Promise.all([nfl, ...soccer]).then((lists) => {
    const seen = new Set();
    const teams = lists.flat().filter((t) => { const k = (t.league === 'nfl' ? 'nfl:' : 's:') + t.id; return !seen.has(k) && seen.add(k); });
    const leagues = [{ type: 'league', league: 'nfl', group: 'Competitions', id: 'nfl', name: 'NFL', abbr: '', logo: null }, ...Object.entries(SOCCER_LEAGUES).map(([slug, name]) => ({ type: 'league', league: slug, group: 'Competitions', id: slug, name, abbr: '', logo: null }))];
    if (teams.length === 0) searchIndex = null;
    return [...leagues, ...teams];
  });
  return searchIndex;
}
