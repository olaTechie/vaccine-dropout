import { withBase } from './paths.js';

const cache = new Map();

export async function loadData(name) {
  if (cache.has(name)) return cache.get(name);
  const url = withBase(`data/${name}.json`);
  const promise = fetch(url).then((r) => {
    if (!r.ok) throw new Error(`Failed to load ${name}: ${r.status}`);
    return r.json();
  });
  cache.set(name, promise);
  try {
    return await promise;
  } catch (err) {
    cache.delete(name);
    throw err;
  }
}

export function clearCache() {
  cache.clear();
}
