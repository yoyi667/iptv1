/** Opérations pures sur un projet : chaque fonction renvoie un NOUVEAU projet. */
import { uid } from './uid.js';
import { DEFAULT_FX } from './migrate.js';
import { getInstrument } from '../music/catalog.js';
import { newSection, MAX_SECTIONS, lenOf, fromOf } from '../music/song.js';
import { AUTO_POINTS, autoStart } from '../music/automation.js';
import { masterVolOf, transposeOf } from '../music/master.js';
import { METERS, barSteps, loopSteps, remapStart } from '../music/meter.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const touch = (p, patch) => ({ ...p, ...patch, updatedAt: Date.now() });

const mapDrum = (p, id, fn) => touch(p, { drums: p.drums.map((d) => (d.id === id ? fn(d) : d)) });
const mapTrack = (p, id, fn) => touch(p, { tracks: p.tracks.map((t) => (t.id === id ? fn(t) : t)) });
/** Piste de batterie, mélodique ou la voix (« voice »). */
const mapAny = (p, id, fn) => (id === 'voice' ? touch(p, { voice: fn(p.voice) }) : p.drums.some((d) => d.id === id) ? mapDrum(p, id, fn) : mapTrack(p, id, fn));
const setStep = (d, i, v) => ({ ...d, steps: d.steps.map((s, j) => (j === i ? v : s)) });

export const toggleStep = (p, trackId, step) => mapDrum(p, trackId, (d) => setStep(d, step, d.steps[step] ? 0 : 1));
export const setRoll = (p, trackId, step, n) => mapDrum(p, trackId, (d) => setStep(d, step, clamp(Math.round(n), 1, 4)));
export const clearDrum = (p, trackId) => mapDrum(p, trackId, (d) => ({ ...d, steps: d.steps.map(() => 0) }));

/** Remet une note dans la grille (hauteur 24-96, `steps` pas : 64 en 4/4, 48 en 3/4 et 6/8). */
export function fitNote(n, steps = 64) {
  const start = clamp(Math.round(n.start), 0, steps - 1);
  return { ...n, pitch: clamp(Math.round(n.pitch), 24, 96), start, length: clamp(Math.round(n.length), 1, steps - start) };
}

export const addNote = (p, trackId, note) =>
  mapTrack(p, trackId, (t) => ({ ...t, notes: [...t.notes, fitNote({ velocity: 0.8, slide: false, ...note, id: uid() }, loopSteps(p))] }));
export const updateNote = (p, trackId, noteId, patch) =>
  mapTrack(p, trackId, (t) => ({ ...t, notes: t.notes.map((n) => (n.id === noteId ? fitNote({ ...n, ...patch }, loopSteps(p)) : n)) }));
export const removeNote = (p, trackId, noteId) =>
  mapTrack(p, trackId, (t) => ({ ...t, notes: t.notes.filter((n) => n.id !== noteId) }));
/* Édition de plusieurs notes à la fois (outils et inspecteur de la grille). */
export const addNotes = (p, trackId, notes) => notes.reduce((acc, n) => addNote(acc, trackId, n), p);
export const updateNotes = (p, trackId, ids, patch) => {
  const set = new Set(ids);
  return mapTrack(p, trackId, (t) => ({ ...t, notes: t.notes.map((n) => (set.has(n.id) ? fitNote({ ...n, ...(typeof patch === 'function' ? patch(n) : patch) }, loopSteps(p)) : n)) }));
};
export const removeNotes = (p, trackId, ids) => {
  const set = new Set(ids);
  return mapTrack(p, trackId, (t) => ({ ...t, notes: t.notes.filter((n) => !set.has(n.id)) }));
};
/** Coupe une note en deux au pas `at` (rien si `at` est au bord de la note). */
export const splitNote = (p, trackId, noteId, at) => mapTrack(p, trackId, (t) => {
  const n = t.notes.find((x) => x.id === noteId);
  if (!n || at <= n.start || at >= n.start + n.length) return t;
  return { ...t, notes: [...t.notes.map((x) => (x.id === noteId ? { ...x, length: at - n.start } : x)), fitNote({ ...n, id: uid(), start: at, length: n.start + n.length - at }, loopSteps(p))] };
});
export const quantizeNotes = (p, trackId, ids, grid) => updateNotes(p, trackId, ids, (n) => ({ start: Math.round(n.start / grid) * grid }));
export const transposeNotes = (p, trackId, ids, semitones) => updateNotes(p, trackId, ids, (n) => ({ pitch: n.pitch + semitones }));
export const clearTrack = (p, trackId) => mapTrack(p, trackId, (t) => ({ ...t, notes: [] }));
export const addChord = (p, trackId, pitches, start, length) =>
  pitches.reduce((acc, pitch) => addNote(acc, trackId, { pitch, start, length, velocity: 0.7 }), p);

export function setMixer(p, trackId, patch) {
  return mapAny(p, trackId, (t) => ({ ...t, ...patch }));
}

export const setBpm = (p, bpm) => touch(p, { bpm: clamp(Math.round(bpm * 10) / 10 || 90, 40, 200) });
export const setSwing = (p, v) => touch(p, { swing: clamp(v, 0, 0.5) });
export const setScale = (p, root, mode) => touch(p, { scale: { root, mode } });
export const setName = (p, name) => touch(p, { name: String(name).slice(0, 60) || 'Sans titre' });
export const setFlag = (p, key, value) => touch(p, { [key]: !!value });

/** Ajoute une piste d'instrument (avec des notes éventuelles). La nouvelle piste est la dernière. */
export function addTrack(p, instrument, notes = []) {
  const base = getInstrument(instrument).name;
  const same = p.tracks.filter((t) => t.instrument === instrument).length;
  const track = { id: uid(), instrument, name: same ? `${base} ${same + 1}` : base, notes: notes.map((n) => fitNote({ velocity: 0.8, slide: false, ...n, id: uid() }, loopSteps(p))), volume: 0.8, pan: 0, mute: false, solo: false, fx: DEFAULT_FX() };
  return touch(p, { tracks: [...p.tracks, track] });
}
export const removeTrack = (p, trackId) => (p.tracks.length <= 1 ? p : touch(p, { tracks: p.tracks.filter((t) => t.id !== trackId) }));

/** Règle un effet : setFx(p, 'piano', { reverb: 0.4 }) ou { filter: { on: true } } (fusion). */
export function setFx(p, trackId, patch) {
  const merge = (t) => {
    const fx = { ...t.fx };
    Object.entries(patch).forEach(([k, v]) => { fx[k] = v && typeof v === 'object' ? { ...fx[k], ...v } : v; });
    return { ...t, fx };
  };
  return mapAny(p, trackId, merge);
}

/** Remplace tout le rythme de batterie : { kick: [16], snare: [16]… }. */
export const applyDrums = (p, map) => touch(p, { drums: p.drums.map((d) => (map[d.id] ? { ...d, steps: [...map[d.id]] } : d)) });

/** Remplace les notes d'une piste par des accords : [{ notes, start, length }] écrits en 4/4, rangés dans la mesure du projet. */
export function applyChords(p, trackId, events) {
  const bar = barSteps(p);
  return events.reduce((acc, e) => {
    const start = remapStart(e.start, 16, bar);
    if (start === null) return acc;
    const off = e.start % 16;
    const length = off + e.length >= 16 ? bar - (start % bar) : Math.min(e.length, bar - (start % bar));
    return addChord(acc, trackId, e.notes, start, length);
  }, clearTrack(p, trackId));
}

/** Change la mesure : chaque note garde sa place dans sa mesure (celles qui ne rentrent plus sont retirées). La batterie garde ses 16 cases. */
export function setMeter(p, meter) {
  if (!METERS[meter] || (p.meter ?? '4/4') === meter) return p;
  const from = barSteps(p);
  const to = METERS[meter].bar;
  const loop = to * 4;
  const move = (n) => {
    const start = remapStart(n.start, from, to);
    if (start === null) return null;
    const off = n.start % from;
    const end = off + n.length;
    const length = end === from ? to - off : end < from ? Math.min(n.length, to - off) : Math.min(n.length, loop - start);
    return { ...n, start, length: Math.max(1, length) };
  };
  return touch(p, { meter, tracks: p.tracks.map((t) => ({ ...t, notes: t.notes.map(move).filter(Boolean) })) });
}

const mapSong = (p, fn) => touch(p, { song: fn(p.song) });
export const setSongMode = (p, mode) => mapSong(p, (s) => ({ ...s, mode }));
export const addSection = (p, type) => mapSong(p, (s) => ({ ...s, sections: [...s.sections, newSection(type)].slice(0, MAX_SECTIONS) }));
const withSections = (p, fn) => {
  const sections = fn(p.song.sections);
  return sections ? mapSong(p, (s) => ({ ...s, sections })) : p;
};
/** Coupe un bloc en deux à la mesure `atBar` (1 à longueur - 1) : la 2e moitié reprend où la 1re s'arrête. */
export const splitSection = (p, id, atBar) => withSections(p, (list) => {
  const i = list.findIndex((x) => x.id === id);
  const s = list[i];
  if (!s || atBar < 1 || atBar >= lenOf(s) || list.length >= MAX_SECTIONS) return null;
  const tail = { ...s, id: uid(), from: (fromOf(s) + atBar) % 4, len: lenOf(s) - atBar };
  return [...list.slice(0, i), { ...s, len: atBar }, tail, ...list.slice(i + 1)];
});
/** Copie un bloc juste après lui (répéter une région). */
export const duplicateSection = (p, id) => withSections(p, (list) => {
  const i = list.findIndex((x) => x.id === id);
  if (i < 0 || list.length >= MAX_SECTIONS) return null;
  return [...list.slice(0, i + 1), { ...list[i], id: uid() }, ...list.slice(i + 1)];
});
/** Glisser-déposer : le bloc va à la place `to`. */
export const placeSection = (p, id, to) => withSections(p, (list) => {
  const i = list.findIndex((x) => x.id === id);
  if (i < 0) return null;
  const rest = list.filter((x) => x.id !== id);
  const j = clamp(Math.round(to), 0, rest.length);
  return j === i ? null : [...rest.slice(0, j), list[i], ...rest.slice(j)];
});
/** Longueur d'un bloc en mesures (1 à 8). */
export const setSectionLen = (p, id, len) => withSections(p, (list) => list.map((x) => (x.id === id ? { ...x, len: clamp(Math.round(len), 1, 8) } : x)));
export const removeSection = (p, id) => mapSong(p, (s) => (s.sections.length <= 1 ? s : { ...s, sections: s.sections.filter((x) => x.id !== id) }));
export function moveSection(p, id, dir) {
  return mapSong(p, (s) => {
    const i = s.sections.findIndex((x) => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= s.sections.length) return s;
    const sections = [...s.sections];
    [sections[i], sections[j]] = [sections[j], sections[i]];
    return { ...s, sections };
  });
}
export const toggleSectionPart = (p, id, part) =>
  mapSong(p, (s) => ({ ...s, sections: s.sections.map((x) => (x.id === id ? { ...x, parts: { ...x.parts, [part]: !x.parts[part] } } : x)) }));

/** Allume / éteint une piste dans un bloc du morceau (clip). */
export const setSectionTrack = (p, sectionId, trackId, on) =>
  mapSong(p, (s) => ({ ...s, sections: s.sections.map((x) => (x.id === sectionId ? { ...x, tracks: { ...x.tracks, [trackId]: !!on } } : x)) }));
/** Règle toute une partie (ex. la batterie) dans un bloc et efface les choix de ses pistes. */
export function setSectionGroup(p, sectionId, part, ids, on) {
  return mapSong(p, (s) => ({ ...s, sections: s.sections.map((x) => {
    if (x.id !== sectionId) return x;
    const tracks = { ...x.tracks };
    ids.forEach((id) => delete tracks[id]);
    return { ...x, parts: { ...x.parts, [part]: !!on }, tracks };
  }) }));
}

// --- Automation : une courbe de 16 points (1 par temps) par réglage, sur la boucle ---
// Le tempo est une courbe du projet (p.auto.tempo) ; les autres réglages sont rangés dans la piste.
const mapAuto = (p, trackId, param, fn) => (param === 'tempo'
  ? touch(p, { auto: fn({ ...p.auto }, null) })
  : mapTrack(p, trackId, (t) => ({ ...t, auto: fn({ ...t.auto }, t) })));
export const setAutoPoint = (p, trackId, param, i, v) => mapAuto(p, trackId, param, (auto, t) => {
  const cur = auto[param] ?? Array(AUTO_POINTS).fill(autoStart(param, t));
  return { ...auto, [param]: cur.map((x, k) => (k === clamp(Math.round(i), 0, AUTO_POINTS - 1) ? Math.round(clamp(v, 0, 1) * 100) / 100 : x)) };
});
export const setAuto = (p, trackId, param, values) => mapAuto(p, trackId, param, (auto) => ({ ...auto, [param]: values.map((v) => clamp(v, 0, 1)) }));
export const clearAuto = (p, trackId, param) => mapAuto(p, trackId, param, (auto) => {
  delete auto[param];
  return auto;
});

// --- Mode cabine : prises de voix et tag producteur ---
export const newVoice = () => ({ id: 'voice', name: 'Voix', volume: 0.9, pan: 0, mute: false, solo: false, fx: { ...DEFAULT_FX(), reverb: 0.15 }, takeId: null, takes: [] });

/** Ajoute une prise { id, name, trim, offset, passes, createdAt } et la choisit. */
export function addTake(p, take) {
  const v = p.voice ?? newVoice();
  return touch(p, { voice: { ...v, takes: [...v.takes, take], takeId: take.id } });
}
export const selectTake = (p, id) => (p.voice ? touch(p, { voice: { ...p.voice, takeId: id } }) : p);
export function removeTake(p, id) {
  if (!p.voice) return p;
  const takes = p.voice.takes.filter((t) => t.id !== id);
  const takeId = p.voice.takeId === id ? (takes.at(-1)?.id ?? null) : p.voice.takeId;
  return touch(p, { voice: { ...p.voice, takes, takeId } });
}
export const setTakeOffset = (p, id, ms) => (p.voice ? touch(p, { voice: { ...p.voice, takes: p.voice.takes.map((t) => (t.id === id ? { ...t, offset: clamp(Math.round(ms), -300, 300) } : t)) } }) : p);
export const setTag = (p, patch) => touch(p, { tag: { on: false, volume: 0.9, ...p.tag, ...patch } });

/** Volume général et hauteur générale (voir music/master.js). */
export const setMaster = (p, patch) => touch(p, {
  ...('masterVol' in patch ? { masterVol: Math.round(masterVolOf({ masterVol: patch.masterVol }) * 100) / 100 } : {}),
  ...('transpose' in patch ? { transpose: transposeOf({ transpose: patch.transpose }) } : {}),
});

/** Zone de boucle du mode Morceau en mesures [début, fin[ (null : tout le morceau). */
export const setLoopRange = (p, range) => touch(p, { loopRange: range ? [Math.max(0, Math.round(range[0])), Math.max(Math.round(range[0]) + 1, Math.round(range[1]))] : null });
