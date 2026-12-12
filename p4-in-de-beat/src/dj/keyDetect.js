/**
 * V5 S4c : tonalité d'un fichier audio (pour le mix harmonique).
 * Chroma (énergie des 12 notes) mesurée par Goertzel sur des fenêtres réparties dans le morceau,
 * puis comparée aux profils majeur / mineur de Krumhansl, pour les 12 notes de départ.
 */
import { ROOTS } from '../music/theory.js';

const MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
const N = 4096; // échantillons par fenêtre, après réduction vers ~11 kHz
const FRAMES = 40;
const NOTES = Array.from({ length: 48 }, (_, i) => 43 + i); // Sol2 à Fa#6

function correlation(a, b) {
  const ma = a.reduce((s, x) => s + x, 0) / a.length;
  const mb = b.reduce((s, x) => s + x, 0) / b.length;
  let num = 0; let da = 0; let db = 0;
  a.forEach((x, i) => { num += (x - ma) * (b[i] - mb); da += (x - ma) ** 2; db += (b[i] - mb) ** 2; });
  return da && db ? num / Math.sqrt(da * db) : 0;
}

/** @returns {{ root: string, mode: 'major' | 'minor', score: number } | null} null si le son est trop faible. */
export function detectKey(samples, sampleRate) {
  const step = Math.max(1, Math.floor(sampleRate / 11025));
  const sr = sampleRate / step;
  const span = N * step;
  const usable = samples.length - span;
  if (usable < 0) return null;
  const chroma = new Array(12).fill(0);
  const frame = new Float32Array(N);
  const coefs = NOTES.map((m) => 2 * Math.cos((2 * Math.PI * 440 * 2 ** ((m - 69) / 12)) / sr));
  const frames = Math.min(FRAMES, Math.max(1, Math.floor(usable / span) + 1));
  let energy = 0;
  for (let f = 0; f < frames; f += 1) {
    const start = Math.floor((usable * (f + 0.5)) / frames);
    for (let i = 0; i < N; i += 1) { // moyenne de `step` échantillons (filtre simple) puis fenêtre de Hann
      let s = 0;
      for (let k = 0; k < step; k += 1) s += samples[start + i * step + k];
      frame[i] = (s / step) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1)));
      energy += frame[i] * frame[i];
    }
    coefs.forEach((c, n) => {
      let s1 = 0; let s2 = 0;
      for (let i = 0; i < N; i += 1) { const s0 = frame[i] + c * s1 - s2; s2 = s1; s1 = s0; }
      chroma[NOTES[n] % 12] += Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2));
    });
  }
  if (energy / (frames * N) < 1e-6) return null;
  let best = null;
  for (let r = 0; r < 12; r += 1) {
    const rotated = chroma.map((_, i) => chroma[(i + r) % 12]);
    [['major', MAJOR], ['minor', MINOR]].forEach(([mode, profile]) => {
      const score = correlation(rotated, profile);
      if (!best || score > best.score) best = { root: ROOTS[r], mode, score };
    });
  }
  return best;
}
