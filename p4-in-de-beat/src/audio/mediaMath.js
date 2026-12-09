/** Calculs purs pour la voix et le tag (testés). */

/** Début et fin utiles d'un son (s) : on enlève le silence avant et après, avec une petite marge. */
export function trimSilence(data, sampleRate, threshold = 0.02, pad = 0.03) {
  let a = 0;
  let b = data.length - 1;
  while (a < data.length && Math.abs(data[a]) < threshold) a++;
  while (b > a && Math.abs(data[b]) < threshold) b--;
  if (a >= data.length) return { start: 0, end: 0 };
  return { start: Math.max(0, a / sampleRate - pad), end: Math.min(data.length / sampleRate, b / sampleRate + pad) };
}

/** Nombre de passages de boucle à rendre : 2 par défaut, plus si la prise de voix est plus longue. */
export const loopsToRender = (project, loops = 2) => {
  const take = project.voice?.takes?.find((t) => t.id === project.voice.takeId);
  return Math.max(loops, take?.passes ?? 0);
};

/** Où démarrer la prise : décalage positif = plus tard, négatif = on saute le début du son. */
export const takeStart = (time, offsetMs) => (offsetMs >= 0 ? { at: time + offsetMs / 1000, from: 0 } : { at: time, from: -offsetMs / 1000 });

/** La voix doit-elle (re)partir à ce passage de boucle ? Une prise de N passages repart tous les N passages. */
export const voiceStartsAt = (pass, passes) => passes > 0 && pass % passes === 0;
