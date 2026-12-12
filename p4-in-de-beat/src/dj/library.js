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
  return q ? rows.filter((r) => plain(`${r.title} ${r.artist ?? ''} ${r.style} ${r.key}`).includes(q)) : rows;
}

export const HISTORY_MAX = 50;
export const pushHistory = (list, item) => [item, ...list].slice(0, HISTORY_MAX);

/* V5 S5h : playlists d'instrus (listes d'ids de projets), gardées dans ce navigateur. */
const pid = () => `pl-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export const newPlaylist = (lists, name) => [...lists, { id: pid(), name: String(name ?? '').trim().slice(0, 40) || `Playlist ${lists.length + 1}`, items: [] }];
export const deletePlaylist = (lists, id) => lists.filter((l) => l.id !== id);
export const addToPlaylist = (lists, id, beatId) => lists.map((l) => (l.id === id && !l.items.includes(beatId) ? { ...l, items: [...l.items, beatId] } : l));
export const removeFromPlaylist = (lists, id, beatId) => lists.map((l) => (l.id === id ? { ...l, items: l.items.filter((x) => x !== beatId) } : l));
export function moveInPlaylist(lists, id, beatId, d) {
  return lists.map((l) => {
    if (l.id !== id) return l;
    const i = l.items.indexOf(beatId); const j = i + d;
    if (i < 0 || j < 0 || j >= l.items.length) return l;
    const items = [...l.items]; [items[i], items[j]] = [items[j], items[i]];
    return { ...l, items };
  });
}
/** Lit les playlists enregistrées (liste vide si rien ou si c'est abîmé). */
export function parsePlaylists(text) {
  try {
    const v = JSON.parse(text ?? '[]');
    return Array.isArray(v) ? v.filter((l) => l && typeof l.id === 'string' && Array.isArray(l.items)).map((l) => ({ id: l.id, name: String(l.name ?? ''), items: l.items.filter((x) => typeof x === 'string') })) : [];
  } catch { return []; }
}
