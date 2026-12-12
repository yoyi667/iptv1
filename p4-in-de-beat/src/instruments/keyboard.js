/** V5 S6 : instruments en grand — disposition du piano, noms des notes, zone du clavier PC, pads 4×4. */
import { FR_NAMES } from '../music/theory.js';
import { WHITE, WHITE_OFFSETS, BLACK } from './input.js';

export const EN_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const NAMINGS = [{ id: 'fr', label: 'Do Ré Mi' }, { id: 'en', label: 'C D E' }];
export const OCTAVE_CHOICES = [2, 3, 5, 7];

const pc = (m) => ((m % 12) + 12) % 12;
const BLACK_PC = new Set([1, 3, 6, 8, 10]);
export const isBlack = (m) => BLACK_PC.has(pc(m));
export const noteLabel = (m, naming = 'fr') => (naming === 'en' ? EN_NAMES : FR_NAMES)[pc(m)];
export const noteFull = (m, naming = 'fr') => `${noteLabel(m, naming)}${Math.floor(m / 12) - 1}`;

/** Touches de lo à hi (inclus). Blanche : `at` = son rang ; noire : `at` = bord entre les blanches at-1 et at. */
export function pianoLayout(lo, hi) {
  const keys = [];
  let w = -1;
  for (let m = lo; m <= hi; m++) {
    if (isBlack(m)) keys.push({ midi: m, black: true, at: w + 1 });
    else keys.push({ midi: m, black: false, at: (w += 1) });
  }
  return { keys, whites: w + 1 };
}

/** Note → touche du PC, pour les 17 touches jouables à partir de `base`. */
export function pcKeys(base) {
  const map = new Map();
  WHITE.forEach((code, i) => map.set(base + WHITE_OFFSETS[i], code));
  Object.entries(BLACK).forEach(([code, off]) => map.set(base + off, code));
  return map;
}

/** n octaves (de Do à Do) autour de l'octave du clavier PC, sans sortir de la tessiture [lo, hi]. */
export function pianoWindow(octave, count, [lo, hi]) {
  const octLo = Math.floor(lo / 12) - 1;
  const max = Math.max(1, Math.ceil((hi - 12 * (octLo + 1)) / 12));
  const n = Math.max(1, Math.min(count, max));
  const start = Math.max(octLo, Math.min(octave - Math.floor((n - 1) / 2), octLo + max - n));
  const from = 12 * (start + 1);
  return { lo: from, hi: from + 12 * n, n, max };
}

export const octaveChoices = (max) => [...new Set([...OCTAVE_CHOICES.filter((c) => c < max), Math.max(2, max)])];

export { octaveShift } from './input.js';

/** Pads 4×4 : rangées 1 2 3 4 / A Z E R / Q S D F / W X C V (AZERTY). `voice` = voix de la batterie du studio. */
export const PAD_KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyZ', 'KeyX', 'KeyC', 'KeyV'];
export const PADS16 = [
  { id: 'kick', name: 'Kick', sound: 'kick' },
  { id: 'snare', name: 'Snare', sound: 'snare' },
  { id: 'clap', name: 'Clap', sound: 'clap' },
  { id: 'hat', name: 'Charley', sound: 'hat' },
  { id: 'openhat', name: 'Charley ouvert', sound: 'openhat' },
  { id: 'perc', name: 'Percu', sound: 'perc' },
  { id: 'tomlo', name: 'Tom grave', sound: 'tomlo', voice: 'perc', group: 'plus' },
  { id: 'tomhi', name: 'Tom aigu', sound: 'tomhi', voice: 'perc', group: 'plus' },
  { id: 'kick-soft', name: 'Kick doux', sound: 'kick', vel: 0.45, group: 'soft' },
  { id: 'snare-soft', name: 'Snare doux', sound: 'snare', vel: 0.45, group: 'soft' },
  { id: 'clap-soft', name: 'Clap doux', sound: 'clap', vel: 0.45, group: 'soft' },
  { id: 'hat-soft', name: 'Charley doux', sound: 'hat', vel: 0.45, group: 'soft' },
  { id: 'rim', name: 'Rim', sound: 'rim', voice: 'snare', group: 'plus' },
  { id: 'cowbell', name: 'Cloche', sound: 'cowbell', voice: 'perc', group: 'plus' },
  { id: 'shaker', name: 'Shaker', sound: 'shaker', voice: 'hat', group: 'plus' },
  { id: 'crash', name: 'Crash', sound: 'crash', voice: 'openhat', group: 'plus' },
].map((p) => ({ vel: 1, voice: p.sound, group: 'kit', ...p }));
export const PAD_BY_ID = Object.fromEntries(PADS16.map((p) => [p.id, p]));
