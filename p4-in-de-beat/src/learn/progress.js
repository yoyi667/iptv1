/** Progression des leçons, gardée sur l'appareil. */
import { create } from 'zustand';
import { get as idbGet, set as idbSet } from 'idb-keyval';

const KEY = 'p4:learn';
export const useProgress = create((set, get) => ({
  done: {},
  loaded: false,
  hydrate: async () => {
    if (get().loaded) return;
    let done = {};
    try { done = (await idbGet(KEY)) ?? {}; } catch { /* stockage indisponible */ }
    set({ done: { ...done, ...get().done }, loaded: true });
  },
  markDone: (id) => {
    if (get().done[id]) return;
    const done = { ...get().done, [id]: Date.now() };
    set({ done });
    try { idbSet(KEY, done).catch(() => {}); } catch { /* pas d’IndexedDB */ }
  },
}));
