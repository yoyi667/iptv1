import { useEffect, useState } from 'react';
import * as engine from '../audio/engine.js';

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
  useEffect(() => engine.onStep(setStep), []);
  return step;
}

/** Vrai si la touche vient d'un champ de saisie (on ne déclenche pas de raccourci). */
export const isTyping = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox';
