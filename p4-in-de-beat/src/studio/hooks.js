import { useEffect, useState } from 'react';
import * as engine from '../audio/engine.js';
import { useProject } from '../store/projectStore.js';
import { useUI } from './uiStore.js';

/** Piste mélodique choisie (ou la première si elle a été retirée). */
export function useSelectedTrack() {
  const tracks = useProject((s) => s.project.tracks);
  const id = useUI((s) => s.selectedTrack);
  return tracks.find((t) => t.id === id) ?? tracks[0];
}

/** Lecture en cours ? */
export function usePlaying() {
  const [playing, setPlaying] = useState(engine.isPlaying());
  useEffect(() => engine.onState(setPlaying), []);
  return playing;
}

/** Son débloqué ? (iPhone : il faut un geste) */
export function useAudioReady() {
  const [ready, setReady] = useState(engine.isAudioReady());
  useEffect(() => engine.onState(() => setReady(engine.isAudioReady())), []);
  return ready;
}

/** Pas joué en ce moment (0-63) ou -1. */
export function usePlayStep() {
  const [step, setStep] = useState(-1);
  useEffect(() => engine.onStep((s) => setStep(s)), []);
  return step;
}

/** Bloc du morceau joué en ce moment, ou -1. */
export function usePlaySection() {
  const [index, setIndex] = useState(-1);
  useEffect(() => engine.onStep((_, i) => setIndex(i)), []);
  return index;
}

/** Position dans tout ce qui est joué (pas depuis le début du morceau), ou -1. */
export function usePlayPos() {
  const [raw, setRaw] = useState(-1);
  useEffect(() => engine.onStep((_, __, r) => setRaw(r ?? -1)), []);
  return raw;
}

/** Vrai si la touche vient d'un champ de saisie (on ne déclenche pas de raccourci). */
export const isTyping = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox';
