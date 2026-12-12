// Prepared data files written by scripts/snapshot.mjs and published to the
// repository's "data" branch. Every reader falls back to live requests when
// a file is missing or too old, so the site keeps working if the job stops.
const BASE = (process.env.REACT_APP_DATA_BASE || 'https://raw.githubusercontent.com/Bibek100/NFLBetingAssistant/data').replace(/\/$/, '');
const MAX_AGE_MS = 6 * 60 * 60 * 1000;

const cache = new Map();

async function load(file) {
  const res = await fetch(`${BASE}/${file}`);
  if (!res.ok) return null;
  return res.json();
}

// Returns the file's contents, or null when it is unavailable or stale.
export async function getSnapshot(file, { maxAgeMs = MAX_AGE_MS } = {}) {
  if (!cache.has(file)) cache.set(file, load(file).catch(() => null));
  const data = await cache.get(file);
  if (!data) { cache.delete(file); return null; }
  if (maxAgeMs !== null && Date.now() - new Date(data.generatedAt).getTime() > maxAgeMs) return null;
  return data;
}
