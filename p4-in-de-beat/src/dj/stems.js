/**
 * Séparation des pistes sur une platine (comme un « mix neuronal », sans IA) :
 * - instru P4 : les vraies pistes (batterie, basse, voix et mélodies) rendues à part et rangées dans un son à 6 canaux ;
 * - fichier : séparation approchée par fréquences (graves = basse, aigus = batterie, le reste = voix et mélodies).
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
  // Fichier : graves (< 150 Hz) → basse, aigus (> 3 kHz) → batterie, le reste (son − graves − aigus) → voix.
  // Tout allumé, la somme redonne exactement le son d'origine.
  const plain = new Tone.Gain();
  const low = new Tone.Filter({ type: 'lowpass', frequency: 150, rolloff: -24 });
  const high = new Tone.Filter({ type: 'highpass', frequency: 3000, rolloff: -24 });
  const minusLow = new Tone.Gain(-1); const minusHigh = new Tone.Gain(-1);
  plain.connect(low); plain.connect(high); plain.connect(gains[2]);
  low.connect(gains[1]); high.connect(gains[0]);
  low.connect(minusLow); high.connect(minusHigh);
  minusLow.connect(gains[2]); minusHigh.connect(gains[2]);
  const nodes = [multi, plain, low, high, minusLow, minusHigh, ...gains];
  return {
    multi, plain,
    set(k, on) { gains[k].gain.rampTo(on ? 1 : 0, 0.03); },
    dispose() { split.disconnect(); merges.forEach((m) => m.disconnect()); nodes.forEach((n) => n.dispose()); },
  };
}
