/** Bouton « Idée » : rythmes de batterie et accords tirés de règles de chaque style (pas d'IA). */
import { rng } from './rng.js';
import { chordsInScale } from './theory.js';

const steps = (on, rolls = {}) => Array.from({ length: 16 }, (_, i) => rolls[i] ?? (on.includes(i) ? 1 : 0));
const EIGHTHS = [0, 2, 4, 6, 8, 10, 12, 14];

/** Règles par style. r = générateur de hasard. Renvoie { kick, snare, clap, hat, openhat, perc } (16 pas chacun). */
const DRUM_RULES = {
  drill: (r) => {
    const hat = r.pick([[0, 3, 6, 8, 11, 14], [0, 2, 4, 6, 8, 10, 12, 14], [0, 3, 6, 9, 12, 14]]);
    const rolls = Object.fromEntries(r.some([7, 13, 15, 5], r.pick([1, 2])).map((s) => [s, r.pick([2, 3])]));
    return { kick: steps([0, ...r.some([3, 6, 10, 11, 13, 14], r.pick([1, 2]))]), snare: steps([8]), clap: steps([]), hat: steps(hat, rolls), openhat: steps([]), perc: steps(r.chance(0.6) ? r.some([5, 13, 15], 2) : []) };
  },
  rnb: (r) => ({ kick: steps([0, ...r.some([7, 10, 11, 13], 2)]), snare: steps([4, 12]), clap: steps(r.chance(0.5) ? [12] : []), hat: steps(EIGHTHS, r.chance(0.5) ? { [r.pick([6, 14])]: 2 } : {}), openhat: steps([]), perc: steps(r.chance(0.5) ? [r.pick([3, 11])] : []) }),
  rapfr: (r) => ({ kick: steps([0, ...r.pick([[7, 10], [6, 9, 10], [3, 10], [7, 9]])]), snare: steps([4, 12]), clap: steps([]), hat: steps(EIGHTHS), openhat: steps(r.chance(0.5) ? [14] : []), perc: steps([]) }),
  rapus: (r) => ({ kick: steps([0, ...r.some([3, 6, 7, 10, 11, 13, 14], r.pick([2, 3]))]), snare: steps([8]), clap: steps([8]), hat: steps(r.chance(0.5) ? EIGHTHS : [...Array(16).keys()], { [r.pick([13, 15])]: r.pick([2, 4]), ...(r.chance(0.5) ? { [r.pick([5, 7])]: 3 } : {}) }), openhat: steps([]), perc: steps([]) }),
  reggaeton: (r) => ({ kick: steps([0, 4, 8, 12]), snare: steps(r.pick([[3, 6, 11, 14], [3, 7, 11, 14]])), clap: steps([]), hat: steps(EIGHTHS), openhat: steps([]), perc: steps(r.some([7, 10, 15, 2], r.pick([1, 2]))) }),
  shatta: (r) => ({ kick: steps(r.pick([[0, 3, 8, 11], [0, 3, 8, 10], [0, 6, 8, 11]])), snare: steps([7, 15]), clap: steps([4, 12]), hat: steps([0, 4, 8, 12]), openhat: steps([2, 6, 10, 14]), perc: steps(r.some([5, 9, 13], 2)) }),
};

export function drumIdea(styleId, seed) {
  return (DRUM_RULES[styleId] ?? DRUM_RULES.rapfr)(rng(seed));
}

/** Enchaînements d'accords par style (degrés : 0 = I, 5 = VI…). */
export const PROGRESSIONS = {
  drill: [[0, 5, 3, 4], [0, 3, 5, 4], [0, 0, 5, 4], [0, 6, 5, 4]],
  rnb: [[0, 5, 1, 4], [3, 4, 2, 5], [0, 2, 3, 4], [1, 4, 0, 5]],
  rapfr: [[0, 3, 5, 4], [0, 5, 2, 6], [0, 3, 0, 4]],
  rapus: [[0, 5, 2, 6], [0, 6, 5, 6], [0, 3, 5, 4]],
  reggaeton: [[0, 5, 2, 6], [0, 3, 6, 2], [0, 6, 5, 6]],
  shatta: [[0, 3, 6, 2], [0, 5, 3, 4], [0, 6, 3, 4]],
};
const RHYTHMS = { drill: [[0, 12]], rnb: [[0, 16]], rapfr: [[0, 8], [8, 8]], rapus: [[0, 16]], reggaeton: [[0, 3], [3, 5], [8, 3], [11, 5]], shatta: [[0, 6], [8, 6]] };

/** Accords pour 4 mesures : [{ notes, start, length }], plus le nom des accords. */
export function chordIdea(styleId, scale, seed, octave = 4) {
  const r = rng(seed);
  const degrees = r.pick(PROGRESSIONS[styleId] ?? PROGRESSIONS.rapfr);
  const chords = chordsInScale(scale.root, scale.mode, octave, styleId === 'rnb' ? '7' : 'triad');
  const events = degrees.flatMap((d, bar) => (RHYTHMS[styleId] ?? RHYTHMS.rapfr).map(([at, length]) => ({ notes: chords[d].notes, start: bar * 16 + at, length })));
  return { degrees, names: degrees.map((d) => chords[d].label), events };
}
