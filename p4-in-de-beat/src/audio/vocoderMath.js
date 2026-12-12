/** Vocoder : la voix (modulateur) donne sa forme à un synthé (porteuse) qui joue les notes d'une piste. */
/** Fréquences des bandes, espacées comme l'oreille les entend (de lo à hi Hz). */
export function vocoderBands(n = 12, lo = 140, hi = 6000) {
  return Array.from({ length: n }, (_, i) => Math.round(lo * (hi / lo) ** (i / (n - 1))));
}
/** Piste dont le synthé du vocoder joue les notes : celle choisie, sinon la 1re piste mélodique (pas la basse). */
export function vocoderTrack(p) {
  const id = p.voice?.fx?.vocoderTrack;
  if (id && p.tracks.some((t) => t.id === id)) return id;
  return (p.tracks.find((t) => t.instrument !== 'bass') ?? p.tracks[0])?.id ?? null;
}
