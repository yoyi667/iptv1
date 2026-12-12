/** Meilleurs scores du mode entraînement, gardés dans le navigateur (idb : p4:train). */
import { useEffect, useState } from 'react';
import { get, set } from 'idb-keyval';

const KEY = 'p4:train';
const listeners = new Set();
let cache = null;

export async function loadBest() {
  cache ??= (await get(KEY).catch(() => null)) ?? {};
  return cache;
}

/** Garde le meilleur score d'un morceau ; renvoie true si c'est un nouveau record. */
export async function saveBest(id, { pct, stars }) {
  const all = await loadBest();
  if ((all[id]?.pct ?? -1) >= pct) return false;
  cache = { ...all, [id]: { pct, stars, at: Date.now() } };
  await set(KEY, cache).catch(() => {});
  listeners.forEach((f) => f(cache));
  return true;
}

export function useBest() {
  const [best, setBest] = useState(cache ?? {});
  useEffect(() => {
    let live = true;
    loadBest().then((b) => live && setBest(b));
    listeners.add(setBest);
    return () => { live = false; listeners.delete(setBest); };
  }, []);
  return best;
}
