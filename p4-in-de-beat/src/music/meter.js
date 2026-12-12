/** Mesures : combien de cases (doubles-croches) par mesure, et où tombent les temps. La boucle fait toujours 4 mesures. */
export const METERS = {
  '4/4': { id: '4/4', label: '4/4', hint: 'Le classique : 4 temps par mesure.', bar: 16, beat: 4, count: 4 },
  '3/4': { id: '3/4', label: '3/4', hint: 'La valse : 3 temps par mesure.', bar: 12, beat: 4, count: 4 },
  '6/8': { id: '6/8', label: '6/8', hint: '2 temps qui se balancent, chacun coupé en 3.', bar: 12, beat: 6, count: 2 },
};
export const meterOf = (p) => METERS[p?.meter] ?? METERS['4/4'];
export const barSteps = (p) => meterOf(p).bar;
export const loopSteps = (p) => barSteps(p) * 4;

/** Même place dans la mesure quand la mesure change de longueur ; null si la case n'existe plus. */
export function remapStart(start, fromBar, toBar) {
  const bar = Math.floor(start / fromBar);
  const off = start % fromBar;
  return off < toBar ? bar * toBar + off : null;
}

/** Position lisible : mesure, temps (croches en 6/8), case. Tout commence à 1. */
export function position(step, meter) {
  const s = step % meter.bar;
  return { bar: Math.floor(step / meter.bar) + 1, beat: Math.floor(s / meter.count) + 1, tick: (s % meter.count) + 1 };
}

/** Note du métronome à ce pas : forte sur le 1, moyenne sur les temps, légère sur les croches du 6/8. */
export function clickAt(step, meter) {
  const s = step % meter.bar;
  if (s === 0) return 'C6';
  if (s % meter.beat === 0) return 'G5';
  if (meter.beat !== meter.count && s % meter.count === 0) return 'D5';
  return null;
}
