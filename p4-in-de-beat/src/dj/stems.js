/**
 * Séparation des pistes sur une platine (comme un « mix neuronal », sans IA) :
 * - instru P4 : les vraies pistes (batterie, basse, voix et mélodies) rendues à part et rangées dans un son à 6 canaux ;
 * - fichier : séparation approchée par fréquences (graves = basse, aigus = batterie, médiums = voix et mélodies).
 */
import * as Tone from 'tone';
import { partOf } from '../music/song.js';

export const STEMS = [
  { id: 'drums', label: 'Batterie', short: 'Batt.' },
  { id: 'bass', label: 'Basse', short: 'Basse' },
  { id: 'melody', label: 'Voix et mélodies', short: 'Voix' },
];

/** Pistes du projet rangées par groupe : ce qui sera rendu dans chaque piste séparée. */
export function stemGroups(p) {
  const bass = p.tracks.filter((t) => partOf(t, false) === 'bass').map((t) => t.id);
  const melody = p.tracks.filter((t) => partOf(t, false) !== 'bass').map((t) => t.id);
  return [new Set([...p.drums.map((d) => d.id), 'tag']), new Set(bass), new Set([...melody, 'voice'])];
}

/** 3 sons stéréo → 6 canaux [batt. G, batt. D, basse G, basse D, voix G, voix D], à la longueur du plus court. */
export function packStems(stereo) {
  const len = Math.min(...stereo.map((s) => s[0].length));
  return stereo.flatMap(([l, r]) => [l.subarray(0, len), (r ?? l).subarray(0, len)]);
}

/** Aiguillage d'une platine : `multi` reçoit un son à 6 canaux, `plain` un son stéréo ; 3 volumes, un par piste. */
export function createStemRouter(output) {
  const raw = Tone.getContext().rawContext;
  const gains = STEMS.map(() => new Tone.Gain(1).connect(output));
  const multi = new Tone.Gain();
  multi.channelCount = 6; multi.channelCountMode = 'explicit'; multi.channelInterpretation = 'discrete';
  const split = raw.createChannelSplitter(6);
  Tone.connect(multi, split);
  const merges = STEMS.map((_, k) => {
    const m = raw.createChannelMerger(2);
    split.connect(m, 2 * k, 0); split.connect(m, 2 * k + 1, 1);
    Tone.connect(m, gains[k]);
    return m;
  });
  // Fichier : filtres de séparation Linkwitz-Riley (24 dB/oct.) à 150 Hz et 3 kHz : graves → basse,
  // médiums → voix et mélodies, aigus → batterie. Tout allumé, le volume de chaque fréquence reste le même.
  const BW = -3.0103; // Q en dB d'un filtre Butterworth (2 à la suite = Linkwitz-Riley)
  const biquads = [];
  const f = (type, frequency) => {
    const [a, b] = [0, 1].map(() => { const n = raw.createBiquadFilter(); n.type = type; n.frequency.value = frequency; n.Q.value = BW; biquads.push(n); return n; });
    a.connect(b);
    return { input: a, output: b };
  };
  const plain = new Tone.Gain();
  const low = f('lowpass', 150); const rest = f('highpass', 150);
  const mid = f('lowpass', 3000); const high = f('highpass', 3000);
  const lowA = f('lowpass', 3000); const lowB = f('highpass', 3000); // même décalage de phase que les 2 autres bandes
  const link = (from, to) => Tone.connect(from.output ?? from, to.input ?? to);
  link(plain, low); link(plain, rest);
  link(low, lowA); link(low, lowB); link(lowA, gains[1]); link(lowB, gains[1]);
  link(rest, mid); link(rest, high); link(mid, gains[2]); link(high, gains[0]);
  const nodes = [multi, plain, ...gains];
  return {
    multi, plain,
    set(k, on) { gains[k].gain.rampTo(on ? 1 : 0, 0.03); },
    dispose() { split.disconnect(); merges.forEach((m) => m.disconnect()); biquads.forEach((n) => n.disconnect()); nodes.forEach((n) => n.dispose()); },
  };
}
