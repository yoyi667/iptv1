/** Théorie musicale : gammes, accords, noms de notes (MIDI 60 = Do4). */
export const ROOTS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const FR_NAMES = ['Do', 'Do#', 'Ré', 'Ré#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];

export const MODES = {
  major: { label: 'Majeur (joyeux)', steps: [0, 2, 4, 5, 7, 9, 11] },
  minor: { label: 'Mineur (sombre)', steps: [0, 2, 3, 5, 7, 8, 10] },
  harmonicMinor: { label: 'Mineur harmonique (tendu)', steps: [0, 2, 3, 5, 7, 8, 11] },
  phrygian: { label: 'Phrygien (oriental)', steps: [0, 1, 3, 5, 7, 8, 10] },
};

const pc = (root) => ROOTS.indexOf(root);
const mod12 = (n) => ((n % 12) + 12) % 12;

/** @returns {boolean} la note MIDI appartient-elle à la gamme ? */
export function isInScale(midi, root, mode) {
  return MODES[mode].steps.includes(mod12(midi - pc(root)));
}

/** Notes MIDI de la gamme entre low et high (inclus). */
export function scaleNotes(root, mode, low, high) {
  const out = [];
  for (let m = low; m <= high; m++) if (isInScale(m, root, mode)) out.push(m);
  return out;
}

/** Note de la gamme la plus proche (vers le bas en cas d'égalité). */
export function snapToScale(midi, root, mode) {
  for (let d = 0; d < 12; d++) {
    if (isInScale(midi - d, root, mode)) return midi - d;
    if (isInScale(midi + d, root, mode)) return midi + d;
  }
  return midi;
}

export function midiToName(midi) {
  return FR_NAMES[mod12(midi)] + (Math.floor(midi / 12) - 1);
}

const QUALITY = { '4,3': '', '3,4': 'm', '3,3': 'dim', '4,4': 'aug' };
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

const SEVENTH = { '4,3,4': 'maj7', '4,3,3': '7', '3,4,3': 'm7', '3,3,4': 'm7♭5', '3,4,4': 'm(maj7)', '4,4,3': 'maj7♯5', '3,3,3': 'dim7' };

/**
 * Les 7 accords de la gamme, à partir de l'octave donnée.
 * ext : 'triad' (3 notes), '7' (+ la 7e), '9' (+ la 7e et la 9e).
 */
export function chordsInScale(root, mode, octave = 4, ext = 'triad') {
  const steps = MODES[mode].steps;
  const base = 12 * (octave + 1) + pc(root);
  const deg = (i) => base + steps[i % 7] + 12 * Math.floor(i / 7);
  return steps.map((_, i) => {
    let notes = [deg(i), deg(i + 2), deg(i + 4)];
    const q = QUALITY[`${notes[1] - notes[0]},${notes[2] - notes[1]}`] ?? '';
    const name = FR_NAMES[mod12(notes[0])];
    let label = name + q;
    if (ext !== 'triad') {
      notes = [...notes, deg(i + 6)];
      label = name + (SEVENTH[`${notes[1] - notes[0]},${notes[2] - notes[1]},${notes[3] - notes[2]}`] ?? `${q}7`);
    }
    if (ext === '9') { notes = [...notes, deg(i + 8)]; label += '(9)'; }
    const roman = q === 'm' || q === 'dim' ? ROMAN[i].toLowerCase() : ROMAN[i];
    return { degree: i, roman: roman + (q === 'dim' ? '°' : ''), label, notes };
  });
}
