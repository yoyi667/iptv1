/** Modes des 8 pads de chaque platine (comme sur les contrôleurs DJ). */
export const PAD_MODES = [
  { id: 'cues', label: 'Repères', hint: 'Pose un repère sur un pad vide, rejoue-le en appuyant.' },
  { id: 'loops', label: 'Boucles', hint: 'Chaque pad lance une boucle de la taille écrite (en temps). Rappuie pour sortir.' },
  { id: 'slicer', label: 'Slicer', hint: 'Les 8 temps à partir d’ici sont coupés en 8 tranches : joue-les dans l’ordre que tu veux.' },
  { id: 'pitch', label: 'Pitch', hint: 'Rejoue le repère 1 (ou le CUE) plus aigu ou plus grave, sans changer le tempo.' },
];
export const PAD_LOOPS = [0.25, 0.5, 1, 2, 4, 8, 16, 32];
export const loopLabel = (b) => (b === 0.25 ? '¼' : b === 0.5 ? '½' : String(b));
export const PITCH_STEPS = [-3, -2, -1, 0, 1, 2, 3, 4];
export const pitchLabel = (s) => (s > 0 ? `+${s}` : String(s));

/** Effets de platine, enchaînés dans 3 emplacements. */
export const FX_SLOTS = 3;
/** Indices des emplacements qui ont un effet. */
export const activeFx = (slots) => slots.flatMap((s, i) => (s.kind ? [i] : []));
