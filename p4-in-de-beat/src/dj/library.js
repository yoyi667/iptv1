/** Bibliothèque des platines : tonalité lisible, tri, recherche, historique (fonctions pures). */
import { FR_NAMES, ROOTS, MODES } from '../music/theory.js';

/** { root: 'C', mode: 'harmonicMinor' } → « Do mineur harmonique ». */
export const keyName = (scale) => (scale ? `${FR_NAMES[ROOTS.indexOf(scale.root)] ?? scale.root} ${(MODES[scale.mode]?.label ?? scale.mode).split(' (')[0].toLowerCase()}` : '');

/** Trie les lignes sur `col` (dir 1 = croissant, -1 = décroissant), textes à la française. */
export function sortRows(rows, col, dir = 1) {
  return [...rows].sort((a, b) => {
    const x = a[col]; const y = b[col];
    const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), 'fr', { sensitivity: 'base' });
    return c * dir;
  });
}

const plain = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
/** Garde les lignes dont le titre, le style ou la tonalité contient la recherche. */
export function filterRows(rows, query) {
  const q = plain(query).trim();
  return q ? rows.filter((r) => plain(`${r.title} ${r.style} ${r.key}`).includes(q)) : rows;
}

export const HISTORY_MAX = 50;
export const pushHistory = (list, item) => [item, ...list].slice(0, HISTORY_MAX);
