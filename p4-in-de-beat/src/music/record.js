/** Enregistrement en jouant (overdub) : une note tenue de `start` à `end` (en pas, avec décimales) devient une note de la boucle. */
export function takeNote(start, end, loop, snap = 1) {
  const s = (Math.round(start / snap) * snap) % loop;
  let len = end - start;
  if (len < 0) len += loop; // la boucle est repartie pendant la note
  return { start: s, length: Math.max(1, Math.min(loop - s, Math.round(len))) };
}
