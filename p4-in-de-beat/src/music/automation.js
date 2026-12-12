/** Automation : 16 points (1 par temps) sur la boucle de 4 mesures, valeurs 0 à 1. */
export const AUTO_POINTS = 16;
export const AUTO_PARAMS = [
  { id: 'volume', label: 'Volume', hint: 'Le volume de la piste monte et descend au fil de la boucle.' },
  { id: 'filter', label: 'Filtre', hint: 'Bas = son étouffé, haut = son clair. Parfait pour une montée.' },
];

/** Valeur au point du pas `step` et valeur du point suivant (pour glisser de l'une à l'autre). Les points couvrent toute la boucle. */
export function autoValue(values, step, loop = 64) {
  if (!values?.length) return null;
  const beat = Math.floor(((step % loop) * values.length) / loop);
  return { now: values[beat], next: values[(beat + 1) % values.length] };
}

/** 0 → 200 Hz, 0,5 → 2 kHz, 1 → 20 kHz (échelle que l'oreille entend régulière). */
export const filterHz = (v) => 200 * 100 ** v;
