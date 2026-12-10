/** Écrêteur doux de la sortie (fonctions pures, testées) : linéaire jusqu'à KNEE, puis s'arrondit vers CEILING (< 0 dB). */
export const KNEE = 0.8;
export const CEILING = 0.98;

/** Valeur de sortie pour un échantillon `x` (amplitude réelle, sans limite). */
export function shape(x, knee = KNEE, ceiling = CEILING) {
  const a = Math.abs(x);
  if (a <= knee) return x;
  return Math.sign(x) * (knee + (ceiling - knee) * Math.tanh((a - knee) / (ceiling - knee)));
}

/** Courbe pour un WaveShaper précédé d'un gain 1/range : couvre les signaux de -range à +range. */
export function softClipCurve(n = 4097, range = 2) {
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) c[i] = shape(((i / (n - 1)) * 2 - 1) * range);
  return c;
}
