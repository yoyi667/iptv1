/** Petits projets d'écoute pour les leçons : on part d'un beat de départ et on le transforme. */
import { createStarterProject, getStyle } from '../music/styles.js';
import { chordsInScale } from '../music/theory.js';
import { chordIdea } from '../music/ideas.js';
import * as ops from '../store/projectOps.js';
import { uid } from '../store/uid.js';

export const starter = (style, overrides) => createStarterProject(style, overrides);

/** Coupe tout sauf les pistes nommées (ids de batterie ou de pistes). */
export function only(p, ids) {
  return { ...p, drums: p.drums.map((d) => ({ ...d, mute: !ids.includes(d.id) })), tracks: p.tracks.map((t) => ({ ...t, mute: !ids.includes(t.id) })) };
}
export const DRUMS = ['kick', 'snare', 'clap', 'hat', 'openhat', 'perc'];
export const drumsOnly = (p, ids = DRUMS) => only(p, ids);

export const setDrum = (p, id, steps) => ({ ...p, drums: p.drums.map((d) => (d.id === id ? { ...d, steps: Array.from({ length: 16 }, (_, i) => (steps.includes(i) ? 1 : 0)) } : d)) });
export const clearDrums = (p, ids = DRUMS) => ({ ...p, drums: p.drums.map((d) => (ids.includes(d.id) ? { ...d, steps: Array(16).fill(0) } : d)) });
export const setNotes = (p, trackId, notes) => ({ ...p, tracks: p.tracks.map((t) => (t.id === trackId ? { ...t, notes: notes.map((n) => ({ id: uid(), velocity: 0.8, slide: false, ...n })) } : t)) });
export const fx = (p, id, patch) => ops.setFx(p, id, patch);
export const mix = (p, id, patch) => ops.setMixer(p, id, patch);

/** Accords du piano pour la progression du style, en triade, 7e ou 9e. */
export function pianoChords(p, ext = 'triad') {
  const s = getStyle(p.styleId);
  const chords = chordsInScale(p.scale.root, p.scale.mode, 4, ext);
  const notes = s.progression.flatMap((deg, bar) => s.chordRhythm.flatMap(([at, length]) => chords[deg].notes.map((pitch) => ({ pitch, start: bar * 16 + at, length, velocity: 0.7 }))));
  return setNotes(p, 'piano', notes);
}
/** Garde seulement la note la plus grave de chaque accord du piano. */
export function pianoRoots(p) {
  const piano = p.tracks.find((t) => t.id === 'piano');
  const low = new Map();
  piano.notes.forEach((n) => { if (!low.has(n.start) || low.get(n.start).pitch > n.pitch) low.set(n.start, n); });
  return setNotes(p, 'piano', [...low.values()]);
}
/** Progression tirée des règles du style (graine fixe : la démo sonne toujours pareil). */
export function styleChords(style, seed = 7) {
  const p = starter(style);
  return setNotes(p, 'piano', chordIdea(style, p.scale, seed).events.flatMap((e) => e.notes.map((pitch) => ({ pitch, start: e.start, length: e.length, velocity: 0.7 }))));
}

// Mélodie de démonstration en La mineur : question (mesures 1-2), réponse (3-4), fin sur la tonique.
export const MELODY_AM = [
  [76, 0, 4], [74, 4, 2], [72, 6, 2], [69, 8, 6],
  [72, 16, 4], [74, 20, 2], [76, 22, 2], [79, 24, 6],
  [76, 32, 4], [74, 36, 2], [72, 38, 2], [69, 40, 6],
  [72, 48, 4], [71, 52, 4], [69, 56, 8],
].map(([pitch, start, length]) => ({ pitch, start, length }));
// La même, avec des notes hors de la gamme (Do#, Fa#, Sol#).
export const MELODY_WRONG = MELODY_AM.map((n, i) => (i % 3 === 1 ? { ...n, pitch: n.pitch + 1 } : n));
