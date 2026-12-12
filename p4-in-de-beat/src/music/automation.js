/** Automation : 16 points sur la boucle de 4 mesures, valeurs 0 à 1. Le tempo est une courbe du projet, les autres sont par piste. */
import { meterOf } from './meter.js';
import { lenOf, fromOf } from './song.js';

export const AUTO_POINTS = 16;
export const AUTO_PARAMS = [
  { id: 'volume', label: 'Volume', hint: 'Le volume de la piste monte et descend au fil de la boucle.' },
  { id: 'filter', label: 'Filtre', hint: 'Bas = son étouffé, haut = son clair. Parfait pour une montée.' },
  { id: 'reverb', label: 'Reverb', hint: 'Haut = le son part dans une grande salle. Monte-la sur la dernière note d’une phrase.' },
  { id: 'delay', label: 'Écho', hint: 'Haut = le son se répète. Parfait sur un mot ou une note à faire résonner.' },
  { id: 'tempo', label: 'Tempo', hint: 'Pour tout le morceau : milieu = ton tempo, haut = plus vite, bas = ralenti.' },
];

/** Valeur de départ d'une nouvelle courbe : le réglage actuel de la piste (reverb, écho), le tempo du projet (milieu), sinon le maximum. */
export const autoStart = (param, track) => (param === 'tempo' ? 0.5 : param === 'reverb' || param === 'delay' ? (track?.fx?.[param] ?? 0) : 1);
/** La courbe affichée : celle du projet pour le tempo, celle de la piste sinon. */
export const autoOf = (p, track, param) => (param === 'tempo' ? p?.auto?.tempo : track?.auto?.[param]);

/** 0 → 75 %, 0,5 → le tempo du projet, 1 → 125 % (entre 40 et 200 BPM). */
export const tempoAt = (bpm, v) => Math.min(200, Math.max(40, Math.round(bpm * (0.75 + 0.5 * v) * 10) / 10));
/** Point de la courbe sous le pas `step` d'une boucle de `loop` pas. */
export const autoIndex = (step, loop = 64) => Math.min(AUTO_POINTS - 1, Math.max(0, Math.floor(((step % loop) * AUTO_POINTS) / loop)));
const pointSteps = (p) => meterOf(p).bar / 4;
/** Tempo joué au pas `step` de la boucle. */
export function bpmAt(p, step) {
  const c = p.auto?.tempo;
  return c?.length ? tempoAt(p.bpm, c[Math.floor(step / pointSteps(p)) % c.length]) : p.bpm;
}
/** Nouveau tempo à poser à ce pas (début d'un point de la courbe), sinon null. */
export const tempoChange = (p, step) => (p.auto?.tempo?.length && step % pointSteps(p) === 0 ? bpmAt(p, step) : null);
/** Durée (s) d'une boucle de 4 mesures, courbe de tempo comprise. */
export function loopSeconds(p) {
  const per = pointSteps(p);
  let s = 0;
  for (let i = 0; i < AUTO_POINTS; i++) s += (per * 15) / bpmAt(p, i * per);
  return s;
}

/** Valeur au point du pas `step` et valeur du point suivant (pour glisser de l'une à l'autre). Les points couvrent toute la boucle. */
export function autoValue(values, step, loop = 64) {
  if (!values?.length) return null;
  const beat = Math.floor(((step % loop) * values.length) / loop);
  return { now: values[beat], next: values[(beat + 1) % values.length] };
}

/** 0 → 200 Hz, 0,5 → 2 kHz, 1 → 20 kHz (échelle que l'oreille entend régulière). */
export const filterHz = (v) => 200 * 100 ** v;

/** Durée (s) de ce qui est joué : la boucle, ou le morceau entier (longueur de chaque bloc et courbe de tempo comprises). */
export function playSeconds(p) {
  if (p.song?.mode !== 'song' || !p.song.sections?.length) return loopSeconds(p);
  const bar = meterOf(p).bar;
  const per = bar / 4;
  let s = 0;
  p.song.sections.forEach((sec) => {
    for (let b = 0; b < lenOf(sec); b++) for (let k = 0; k < 4; k++) s += (per * 15) / bpmAt(p, ((fromOf(sec) + b) % 4) * bar + k * per);
  });
  return s;
}
