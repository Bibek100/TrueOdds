import { getSnapshot } from './snapshots';

let loading = null;
const seed = () => fetch(`${process.env.PUBLIC_URL}/nfl-records.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null);

// NFL career and yearly leaders: the prepared file, or the copy published with the site.
export async function getNflRecords() {
  const prepared = await getSnapshot('nfl-records.json', { maxAgeMs: 3 * 24 * 60 * 60 * 1000 });
  if (prepared?.categories?.length) return prepared;
  if (!loading) loading = seed();
  return loading;
}
