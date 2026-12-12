import { getSnapshot } from './snapshots';
import { fetchLegends } from '../utils/legends';

let loading = null;

// A copy made when the site was last published. It keeps the page complete
// before the prepared-data job has run.
const seed = () => fetch(`${process.env.PUBLIC_URL}/legends.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null);

// Newest first: the prepared file, then the published copy, then the sources themselves.
export async function getLegends() {
  const prepared = await getSnapshot('legends.json', { maxAgeMs: 36 * 60 * 60 * 1000 });
  if (prepared?.players?.length) return prepared;
  if (!loading) {
    loading = seed().then((copy) => (copy?.players?.length ? copy : fetchLegends())).catch((err) => { loading = null; throw err; });
  }
  return loading;
}
