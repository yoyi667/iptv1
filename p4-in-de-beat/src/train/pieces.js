/** Morceaux du mode entraînement : lus depuis data/pieces.json (aucun code par morceau). */
import data from './data/pieces.json';

export const LEVEL_NAMES = { 1: 'Facile', 2: 'Moyen', 3: 'Difficile' };
export const PIECES = data.pieces;
export const GROUPS = data.groups.map((g) => ({ ...g, pieces: PIECES.filter((p) => p.group === g.id) }));
export const getPiece = (id) => PIECES.find((p) => p.id === id) ?? null;
