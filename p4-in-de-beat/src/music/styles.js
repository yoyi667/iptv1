/** Les 6 styles et leurs beats de départ (compositions originales, règles simples). */
import { chordsInScale } from './theory.js';
import { uid } from '../store/uid.js';
import { DEFAULT_FX } from '../store/migrate.js';
import { defaultSong } from './song.js';

export const DRUM_VOICES = [
  { id: 'kick', name: 'Kick' },
  { id: 'snare', name: 'Snare' },
  { id: 'clap', name: 'Clap' },
  { id: 'hat', name: 'Charley' },
  { id: 'openhat', name: 'Charley ouvert' },
  { id: 'perc', name: 'Percu' },
];

export const MELODIC = [
  { id: 'piano', instrument: 'piano', name: 'Piano' },
  { id: 'synth', instrument: 'synth', name: 'Synthé' },
  { id: 'bass', instrument: 'bass', name: 'Basse 808' },
  { id: 'guitar', instrument: 'guitar', name: 'Guitare' },
];

/** Pas actifs → tableau de 16 (0 = vide, 1 = coup, 2-4 = roulement). */
const pat = (on, rolls = {}) => Array.from({ length: 16 }, (_, i) => rolls[i] ?? (on.includes(i) ? 1 : 0));

export const STYLES = [
  {
    id: 'drill', name: 'Drill', bpm: 142, swing: 0, scale: { root: 'C', mode: 'harmonicMinor' },
    tagline: '808 qui glisse, hi-hats en rafale.',
    drums: { kick: pat([0, 10]), snare: pat([8]), clap: pat([]), hat: pat([0, 3, 6, 8, 11, 14], { 7: 3, 15: 2 }), openhat: pat([]), perc: pat([5, 13]) },
    progression: [0, 5, 3, 4], chordRhythm: [[0, 12]], bass: [[0, 6, true], [10, 6]],
  },
  {
    id: 'rnb', name: 'RnB', bpm: 75, swing: 0.25, scale: { root: 'D#', mode: 'major' },
    tagline: 'Lent, doux, des accords qui caressent.',
    drums: { kick: pat([0, 7, 10]), snare: pat([4, 12]), clap: pat([12]), hat: pat([0, 2, 4, 6, 8, 10, 12, 14], { 14: 2 }), openhat: pat([]), perc: pat([11]) },
    progression: [0, 5, 1, 4], chordRhythm: [[0, 16]], bass: [[0, 7], [10, 4]],
  },
  {
    id: 'rapfr', name: 'Rap FR', bpm: 92, swing: 0.15, scale: { root: 'A', mode: 'minor' },
    tagline: 'Boom bap qui claque, place au texte.',
    drums: { kick: pat([0, 7, 10]), snare: pat([4, 12]), clap: pat([]), hat: pat([0, 2, 4, 6, 8, 10, 12, 14]), openhat: pat([14]), perc: pat([]) },
    progression: [0, 3, 5, 4], chordRhythm: [[0, 8], [8, 8]], bass: [[0, 6], [7, 3], [10, 4]],
  },
  {
    id: 'rapus', name: 'Rap US', bpm: 140, swing: 0, scale: { root: 'G', mode: 'minor' },
    tagline: 'Trap en demi-temps, grosse basse.',
    drums: { kick: pat([0, 3, 7, 11]), snare: pat([8]), clap: pat([8]), hat: pat([0, 2, 4, 6, 8, 10, 12, 14], { 13: 2, 15: 4 }), openhat: pat([]), perc: pat([]) },
    progression: [0, 5, 2, 6], chordRhythm: [[0, 16]], bass: [[0, 3], [3, 4, true], [7, 4], [11, 5]],
  },
  {
    id: 'reggaeton', name: 'Reggaeton', bpm: 95, swing: 0, scale: { root: 'B', mode: 'minor' },
    tagline: 'Le rebond dembow qui fait danser.',
    drums: { kick: pat([0, 4, 8, 12]), snare: pat([3, 6, 11, 14]), clap: pat([]), hat: pat([0, 2, 4, 6, 8, 10, 12, 14]), openhat: pat([]), perc: pat([7, 15]) },
    progression: [0, 5, 2, 6], chordRhythm: [[0, 3], [3, 5], [8, 3], [11, 5]], bass: [[0, 3], [3, 5], [8, 3], [11, 5]],
  },
  {
    id: 'shatta', name: 'Shatta', bpm: 100, swing: 0.1, scale: { root: 'F', mode: 'minor' },
    tagline: 'Rebond ensoleillé, percus serrées.',
    drums: { kick: pat([0, 3, 8, 11]), snare: pat([7, 15]), clap: pat([4, 12]), hat: pat([0, 4, 8, 12]), openhat: pat([2, 6, 10, 14]), perc: pat([5, 13]) },
    progression: [0, 3, 6, 2], chordRhythm: [[0, 6], [8, 6]], bass: [[0, 3], [3, 5], [8, 3], [11, 5]],
  },
];

export const getStyle = (id) => STYLES.find((s) => s.id === id) ?? STYLES[0];

/** Crée un projet complet prêt à jouer pour le style. */
export function createStarterProject(styleId, overrides = {}) {
  const s = { ...getStyle(styleId), ...overrides };
  const chords = chordsInScale(s.scale.root, s.scale.mode, 4);
  const bassRoots = chordsInScale(s.scale.root, s.scale.mode, 1);
  const pianoNotes = [];
  const bassNotes = [];
  s.progression.forEach((degree, bar) => {
    s.chordRhythm.forEach(([at, length]) => {
      chords[degree].notes.forEach((pitch) => pianoNotes.push({ id: uid(), pitch, start: bar * 16 + at, length, velocity: 0.7, slide: false }));
    });
    let root = bassRoots[degree].notes[0];
    if (root > 43) root -= 12;
    s.bass.forEach(([at, length, slide]) => bassNotes.push({ id: uid(), pitch: root, start: bar * 16 + at, length, velocity: 0.9, slide: !!slide }));
  });
  const now = Date.now();
  const notesFor = { piano: pianoNotes, bass: bassNotes };
  return {
    id: uid(), version: 2, song: defaultSong(), name: `Mon beat ${s.name}`, styleId: s.id,
    bpm: s.bpm, swing: s.swing, scale: { ...s.scale }, loop: true, metronome: false,
    createdAt: now, updatedAt: now,
    drums: DRUM_VOICES.map((v) => ({ ...v, steps: [...s.drums[v.id]], volume: 0.8, pan: 0, mute: false, solo: false, fx: DEFAULT_FX() })),
    tracks: MELODIC.map((m) => ({ ...m, notes: notesFor[m.id] ?? [], volume: m.id === 'piano' ? 0.6 : 0.8, pan: 0, mute: false, solo: false, fx: DEFAULT_FX() })),
  };
}
