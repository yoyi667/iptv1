import {Easing, interpolate, spring} from 'remotion';
import {SPRING_SOFT} from './theme';

export const msToFrame = (ms: number, fps: number) => Math.round((ms / 1000) * fps);

export const EASE = Easing.bezier(0.22, 1, 0.36, 1); // easeOutQuint-like
export const EASE_IN_OUT = Easing.bezier(0.65, 0, 0.35, 1);

/** Spring 0 → 1 démarrant à `start` (frames). */
export const springAt = (
  frame: number,
  fps: number,
  start: number,
  config: Partial<{damping: number; mass: number; stiffness: number}> = SPRING_SOFT,
  durationInFrames?: number,
) => spring({frame: frame - start, fps, config, durationInFrames});

/** Interpolation clampée avec easing. */
export const ease = (
  frame: number,
  [a, b]: [number, number],
  [from, to]: [number, number],
  easing = EASE,
) =>
  interpolate(frame, [a, b], [from, to], {
    easing,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

/** Filtre de flou omis quand il est négligeable (évite des artefacts de compositing de Chrome). */
export const blurFilter = (px: number) => (px > 0.1 ? `blur(${px.toFixed(2)}px)` : undefined);
