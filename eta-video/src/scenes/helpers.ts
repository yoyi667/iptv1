import {msToFrame} from '../anim';
import type {Word} from '../types';

const norm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

/** Frame locale (relative à `offset`) du premier mot contenant `match`. */
export const wordFrame = (words: Word[], match: string, offset: number, fps: number, fallback = 0) => {
  const w = words.find((x) => norm(x.text).includes(norm(match)));
  return w ? msToFrame(w.startMs, fps) - offset : fallback;
};

export type ScreenProps = {words: Word[]; offset: number};
