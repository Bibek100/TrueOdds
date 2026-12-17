// One player's profile: who they are, this season's numbers and every game
// played, for the profile overlay. NFL and soccer use the same ESPN shape.
const WEB = 'https://site.web.api.espn.com/apis/common/v3/sports';
const cache = new Map();

async function getJson(url) {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < 15 * 60 * 1000) return hit.data;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`ESPN request failed (${res.status})`);
  const data = await res.json();
  cache.set(url, { at: Date.now(), data });
  return data;
}

const num = (v) => {
  const n = parseFloat(String(v ?? '').replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
};

// The columns worth showing, and the number the form chart follows, by position.
// Each list is tried in order; names the game log does not have are skipped.
const NFL_VIEW = {
  QB: { cols: ['completions', 'passingAttempts', 'passingYards', 'passingTouchdowns', 'interceptions', 'rushingYards', 'rushingTouchdowns'], main: 'passingYards', tds: ['passingTouchdowns', 'rushingTouchdowns'] },
  RB: { cols: ['rushingAttempts', 'rushingYards', 'rushingTouchdowns', 'receptions', 'receivingYards', 'receivingTouchdowns'], main: 'rushingYards', tds: ['rushingTouchdowns', 'receivingTouchdowns'] },
  WR: { cols: ['receptions', 'receivingTargets', 'receivingYards', 'receivingTouchdowns', 'longReception', 'rushingYards'], main: 'receivingYards', tds: ['receivingTouchdowns', 'rushingTouchdowns'] },
};
NFL_VIEW.FB = NFL_VIEW.RB;
NFL_VIEW.TE = NFL_VIEW.WR;

const SOCCER_VIEW = {
  G: { cols: ['saves', 'goalsConceded', 'shotsFaced', 'cleanSheet', 'yellowCards'], main: 'saves', tds: [] },
  other: { cols: ['totalGoals', 'goalAssists', 'totalShots', 'shotsOnTarget', 'foulsCommitted', 'yellowCards'], main: 'totalShots', tds: ['totalGoals'] },
};

const SHORT = {
  passingYards: 'Pass yds', rushingYards: 'Rush yds', receivingYards: 'Rec yds', totalShots: 'Shots', saves: 'Saves',
};

function pickView(sport, pos, names) {
  const base = sport === 'nfl' ? NFL_VIEW[pos] : SOCCER_VIEW[pos === 'G' ? 'G' : 'other'];
  const has = (n) => names.includes(n);
  if (base && has(base.main)) return { cols: base.cols.filter(has), main: base.main, tds: base.tds.filter(has) };
  // Defenders, kickers and anything else: the first columns the log has.
  return { cols: names.slice(0, 6), main: names[0] || null, tds: [] };
}

export async function getPlayerProfile({ sport, league, id }) {
  const path = sport === 'nfl' ? 'football/nfl' : `soccer/${league}`;
  const [info, log] = await Promise.all([
    getJson(`${WEB}/${path}/athletes/${id}`),
    getJson(`${WEB}/${path}/athletes/${id}/gamelog`).catch(() => null),
  ]);
  const a = info.athlete || {};
  const pos = a.position?.abbreviation || '';

  // Every game in the log, newest first, each competition included once.
  const names = log?.names || [];
  const labels = log?.labels || [];
  const events = log?.events || {};
  const seen = new Set();
  const games = [];
  (log?.seasonTypes || []).forEach((st) => (st.categories || []).filter((c) => c.type === 'event').forEach((c) => (c.events || []).forEach((e) => {
    if (seen.has(e.eventId)) return;
    seen.add(e.eventId);
    const ev = events[e.eventId] || {};
    const stats = {};
    names.forEach((n, i) => { if (!(n in stats)) stats[n] = e.stats?.[i]; });
    games.push({
      id: e.eventId,
      date: ev.gameDate,
      week: ev.week ?? null,
      home: ev.atVs !== '@',
      opponent: ev.opponent?.abbreviation || ev.opponent?.displayName || '',
      opponentName: ev.opponent?.displayName || '',
      opponentLogo: ev.opponent?.logo || null,
      result: ev.gameResult || null,
      score: ev.score || '',
      competition: ev.leagueShortName || ev.leagueName || '',
      stats,
    });
  })));
  games.sort((x, y) => new Date(y.date) - new Date(x.date));

  const view = pickView(sport, pos, names);
  const COL = { passingYards: 'Pass yds', passingTouchdowns: 'Pass TD', rushingYards: 'Rush yds', rushingTouchdowns: 'Rush TD', receivingYards: 'Rec yds', receivingTouchdowns: 'Rec TD', rushingAttempts: 'Carries', receptions: 'Rec', receivingTargets: 'Targets', completions: 'Comp', passingAttempts: 'Att', interceptions: 'Int', longReception: 'Long' };
  const label = (n) => (sport === 'nfl' && COL[n]) || labels[names.indexOf(n)] || n;
  const scored = (g) => view.tds.reduce((s, n) => s + (num(g.stats[n]) || 0), 0);
  const series = games.map((g) => ({ ...g, main: num(g.stats[view.main]), scored: scored(g) }));
  const avg = (list) => {
    const v = list.map((g) => g.main).filter((x) => x !== null);
    return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null;
  };

  const summary = (a.statsSummary?.statistics || []).slice(0, 4).map((s) => ({
    label: s.name === 'starts-subIns' ? 'Starts (as sub)' : /[a-z]/.test(s.shortDisplayName || '') ? s.shortDisplayName : s.displayName,
    value: s.displayValue,
    rank: s.rankDisplayValue || null,
  }));

  const bio = [
    a.age && `Age ${a.age}`,
    a.displayHeight,
    a.displayWeight,
    sport === 'nfl' ? a.displayExperience : a.citizenship,
    a.college?.name,
    sport === 'nfl' && a.displayDraft ? `Draft ${a.displayDraft}` : null,
  ].filter(Boolean);

  return {
    id: String(a.id || id),
    sport,
    league: sport === 'nfl' ? 'nfl' : league,
    name: a.displayName || 'Player',
    jersey: a.jersey || null,
    position: a.position?.displayName || pos,
    positionAbbr: pos,
    photo: a.headshot?.href || null,
    status: a.status?.name && a.status.name !== 'Active' ? a.status.name : null,
    team: a.team ? { id: String(a.team.id), name: a.team.displayName, logo: a.team.logos?.[0]?.href || a.team.logo || null } : null,
    season: a.statsSummary?.displayName || null,
    summary,
    bio,
    columns: view.cols.map((n) => ({ name: n, label: label(n) })),
    main: view.main ? { name: view.main, label: SHORT[view.main] || label(view.main) } : null,
    scoreWord: sport === 'nfl' ? 'TD' : 'goal',
    canScore: view.tds.length > 0,
    games: series,
    last5: avg(series.slice(0, 5)),
    seasonAvg: avg(series),
  };
}

// Player name -> id for one NFL team, from its current roster. Older prepared
// data has names only; this lets those names open a profile too.
export async function getNflRosterIds(teamId) {
  const data = await getJson(`https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/${teamId}/roster`);
  const map = new Map();
  (data.athletes || []).forEach((g) => (g.items || []).forEach((a) => a.displayName && a.id && map.set(a.displayName, String(a.id))));
  return map;
}
