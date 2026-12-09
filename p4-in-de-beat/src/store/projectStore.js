/** Store du projet ouvert + historique annuler/refaire. */
import { create } from 'zustand';
import * as ops from './projectOps.js';

const MAX_HISTORY = 100;

export const useProject = create((set, get) => ({
  project: null,
  past: [],
  future: [],
  lastLive: null,
  /** Ouvre un projet (l'historique repart de zéro). */
  load: (project) => set({ project, past: [], future: [] }),
  /** Applique une opération de projectOps : apply('toggleStep', 'kick', 3). */
  apply: (opName, ...args) => {
    const { project, past } = get();
    if (!project) return;
    const next = ops[opName](project, ...args);
    if (next === project) return;
    set({ project: next, past: [...past, project].slice(-MAX_HISTORY), future: [] });
  },
  /** Comme apply, mais fusionne les changements rapides d'un même réglage (curseurs) en un seul « annuler ». */
  applyLive: (key, opName, ...args) => {
    const { project, past, lastLive } = get();
    if (!project) return;
    const next = ops[opName](project, ...args);
    const merge = lastLive && lastLive.key === key && Date.now() - lastLive.at < 1200;
    set({ project: next, past: merge ? past : [...past, project].slice(-MAX_HISTORY), future: [], lastLive: { key, at: Date.now() } });
  },
  undo: () => {
    const { project, past, future } = get();
    if (!past.length) return;
    set({ project: past[past.length - 1], past: past.slice(0, -1), future: [project, ...future] });
  },
  redo: () => {
    const { project, past, future } = get();
    if (!future.length) return;
    set({ project: future[0], past: [...past, project], future: future.slice(1) });
  },
}));
