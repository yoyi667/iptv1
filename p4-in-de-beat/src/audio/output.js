/**
 * Sortie audio unique de l'appli : tout le son (studio, platines, instruments, accueil) passe par
 * un limiteur dur puis un écrêteur doux. Résultat : jamais au-dessus de 0 dB, donc pas de grésillement.
 * (Le Tone.Limiter d'avant était un compresseur à genou doux 30 dB : il laissait passer jusqu'à +8 dB.)
 */
import * as Tone from 'tone';
import { releaseUsedOscillators } from './toneFixes.js';
import { softClipCurve } from './softClip.js';

releaseUsedOscillators(Tone.Oscillator);

// Tampon audio « équilibré » (≈ 20-40 ms) au lieu du plus petit : moins de coupures quand l'appareil peine,
// clavier toujours jouable. Fixé avant le premier son (aucun nœud n'existe encore à ce moment).
if (typeof globalThis.AudioContext === 'function') Tone.setContext(new Tone.Context({ latencyHint: 'balanced', lookAhead: 0.1 }));

const RANGE = 2; // l'écrêteur arrondit les signaux jusqu'à ±2 (+6 dB) ; au-delà, plafond fixe

function createOutputChain() {
  const input = new Tone.Gain(1);
  const limiter = new Tone.Compressor({ threshold: -3, ratio: 20, knee: 0, attack: 0.001, release: 0.08 });
  const pre = new Tone.Gain(1 / RANGE);
  const clip = new Tone.WaveShaper(softClipCurve(4097, RANGE));
  clip.oversample = '2x';
  input.chain(limiter, pre, clip, Tone.getDestination());
  return { input, dispose: () => [input, limiter, pre, clip].forEach((n) => n.dispose()) };
}

let shared = null;
/**
 * Entrée de la sortie protégée. En direct : la même pour toute l'appli (les sons qui s'additionnent
 * sont protégés ensemble). En rendu hors ligne (export) : une chaîne à part, à libérer avec `dispose`.
 */
export function outputFor() {
  if (Tone.getContext().isOffline) return createOutputChain();
  if (!shared || shared.input.disposed) shared = createOutputChain();
  return { input: shared.input, dispose: () => {} };
}
