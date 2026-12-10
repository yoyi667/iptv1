/** Fonctions pures : qui joue quoi, à quel pas. */

/** Ids des pistes audibles (solo prioritaire, sinon toutes sauf muettes). */
export function audibleIds(project) {
  const all = [...project.drums, ...project.tracks, ...(project.voice ? [project.voice] : [])];
  const solos = all.filter((t) => t.solo);
  return new Set((solos.length ? solos : all.filter((t) => !t.mute)).map((t) => t.id));
}

/** Coups de batterie : [{ step (0-15), trackId, hits (1-4) }]. */
export function drumEvents(project) {
  const ok = audibleIds(project);
  return project.drums.filter((d) => ok.has(d.id)).flatMap((d) =>
    d.steps.flatMap((hits, step) => (hits ? [{ step, trackId: d.id, hits }] : [])));
}

/** Notes d'une piste triées, avec slideTo = hauteur de la note suivante si slide. */
export function noteEvents(track) {
  const sorted = track.notes.filter((n) => !n.mute).sort((a, b) => a.start - b.start || a.pitch - b.pitch);
  return sorted.map((n, i) => {
    const next = sorted.slice(i + 1).find((m) => m.start > n.start);
    const ev = { startStep: n.start, lengthSteps: n.length, pitch: n.pitch, velocity: n.velocity ?? 0.8 };
    if (n.slide && next) ev.slideTo = next.pitch;
    return ev;
  });
}
