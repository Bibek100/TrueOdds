import { getSnapshot } from './snapshots';

let loading = null;
const seed = () => fetch(`${process.env.PUBLIC_URL}/seasons.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null);

// Season-by-season leaders: the prepared file, or the copy published with the site.
export async function getSeasonLeaders() {
  const prepared = await getSnapshot('seasons.json', { maxAgeMs: 7 * 24 * 60 * 60 * 1000 });
  if (prepared?.leagues) return prepared;
  if (!loading) loading = seed();
  return loading;
}
