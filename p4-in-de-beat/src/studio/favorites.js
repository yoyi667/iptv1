/** Favoris du navigateur (sons et instruments), gardés dans ce navigateur. */
import { useState } from 'react';

const KEY = 'p4.favorites';
export const toggleFav = (list, id) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; } };

export function useFavorites() {
  const [favs, setFavs] = useState(read);
  const toggle = (id) => setFavs((cur) => {
    const next = toggleFav(cur, id);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* stockage plein ou bloqué : favoris pour cette visite seulement */ }
    return next;
  });
  return [favs, toggle];
}
/** Projets récents à proposer : les plus récents d'abord, sans le projet ouvert. */
export const recentProjects = (index, currentId, n = 5) => [...index].filter((e) => e.id !== currentId).sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0)).slice(0, n);
