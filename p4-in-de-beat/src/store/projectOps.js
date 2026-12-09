/** Opérations pures sur un projet : chaque fonction renvoie un NOUVEAU projet. */
import { uid } from './uid.js';

const STEPS = 64;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const touch = (p, patch) => ({ ...p, ...patch, updatedAt: Date.now() });

const mapDrum = (p, id, fn) => touch(p, { drums: p.drums.map((d) => (d.id === id ? fn(d) : d)) });
const mapTrack = (p, id, fn) => touch(p, { tracks: p.tracks.map((t) => (t.id === id ? fn(t) : t)) });
const setStep = (d, i, v) => ({ ...d, steps: d.steps.map((s, j) => (j === i ? v : s)) });

export const toggleStep = (p, trackId, step) => mapDrum(p, trackId, (d) => setStep(d, step, d.steps[step] ? 0 : 1));
export const setRoll = (p, trackId, step, n) => mapDrum(p, trackId, (d) => setStep(d, step, clamp(Math.round(n), 1, 4)));
export const clearDrum = (p, trackId) => mapDrum(p, trackId, (d) => ({ ...d, steps: d.steps.map(() => 0) }));

/** Remet une note dans la grille (hauteur 24-96, 64 pas). */
export function fitNote(n) {
  const start = clamp(Math.round(n.start), 0, STEPS - 1);
  return { ...n, pitch: clamp(Math.round(n.pitch), 24, 96), start, length: clamp(Math.round(n.length), 1, STEPS - start) };
}

export const addNote = (p, trackId, note) =>
  mapTrack(p, trackId, (t) => ({ ...t, notes: [...t.notes, fitNote({ velocity: 0.8, slide: false, ...note, id: uid() })] }));
export const updateNote = (p, trackId, noteId, patch) =>
  mapTrack(p, trackId, (t) => ({ ...t, notes: t.notes.map((n) => (n.id === noteId ? fitNote({ ...n, ...patch }) : n)) }));
export const removeNote = (p, trackId, noteId) =>
  mapTrack(p, trackId, (t) => ({ ...t, notes: t.notes.filter((n) => n.id !== noteId) }));
export const clearTrack = (p, trackId) => mapTrack(p, trackId, (t) => ({ ...t, notes: [] }));
export const addChord = (p, trackId, pitches, start, length) =>
  pitches.reduce((acc, pitch) => addNote(acc, trackId, { pitch, start, length, velocity: 0.7 }), p);

export function setMixer(p, trackId, patch) {
  const fn = (t) => ({ ...t, ...patch });
  return p.drums.some((d) => d.id === trackId) ? mapDrum(p, trackId, fn) : mapTrack(p, trackId, fn);
}

export const setBpm = (p, bpm) => touch(p, { bpm: clamp(Math.round(bpm) || 90, 40, 200) });
export const setSwing = (p, v) => touch(p, { swing: clamp(v, 0, 0.5) });
export const setScale = (p, root, mode) => touch(p, { scale: { root, mode } });
export const setName = (p, name) => touch(p, { name: String(name).slice(0, 60) || 'Sans titre' });
export const setFlag = (p, key, value) => touch(p, { [key]: !!value });
