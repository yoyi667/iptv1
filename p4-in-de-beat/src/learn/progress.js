/** Progression des leçons et des tests de niveau, gardée sur l'appareil. */
import { create } from 'zustand';
import { get as idbGet, set as idbSet } from 'idb-keyval';

const KEY = 'p4:learn';
const KEY_TESTS = 'p4:learn-tests'; // V5 S7 : { tests: { niveau: { pct, at } }, testEx: { niveau: date } }
const save = (key, value) => { try { idbSet(key, value).catch(() => {}); } catch { /* pas d’IndexedDB */ } };

export const useProgress = create((set, get) => ({
  done: {},
  tests: {},
  testEx: {},
  loaded: false,
  hydrate: async () => {
    if (get().loaded) return;
    let done = {};
    let t = {};
    try { done = (await idbGet(KEY)) ?? {}; t = (await idbGet(KEY_TESTS)) ?? {}; } catch { /* stockage indisponible */ }
    set({ done: { ...done, ...get().done }, tests: { ...t.tests, ...get().tests }, testEx: { ...t.testEx, ...get().testEx }, loaded: true });
  },
  markDone: (id) => {
    if (get().done[id]) return;
    const done = { ...get().done, [id]: Date.now() };
    set({ done });
    save(KEY, done);
  },
  /** Garde le meilleur score du test d'un niveau. */
  markTest: (level, pct) => {
    if ((get().tests[level]?.pct ?? -1) >= pct) return;
    const tests = { ...get().tests, [level]: { pct, at: Date.now() } };
    set({ tests });
    save(KEY_TESTS, { tests, testEx: get().testEx });
  },
  markTestExercise: (level) => {
    if (get().testEx[level]) return;
    const testEx = { ...get().testEx, [level]: Date.now() };
    set({ testEx });
    save(KEY_TESTS, { tests: get().tests, testEx });
  },
}));
