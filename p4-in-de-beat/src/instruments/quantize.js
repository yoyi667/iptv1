/** Correction du rythme : cale des notes jouées en direct sur la grille (double-croches). */
export function quantize(events, bpm, totalSteps = 64) {
  const six = 60 / bpm / 4;
  return events
    .map((e) => ({ pitch: e.pitch, start: Math.round(e.on / six), length: Math.max(1, Math.round((e.off - e.on) / six)) }))
    .filter((n) => n.start >= 0 && n.start < totalSteps)
    .map((n) => ({ ...n, length: Math.min(n.length, totalSteps - n.start) }));
}
