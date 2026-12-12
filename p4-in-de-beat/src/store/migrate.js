/** Met à jour un projet ancien (V1) au format actuel, sans rien perdre. */
import { defaultSong } from '../music/song.js';

export const DEFAULT_FX = () => ({ filter: { on: false, type: 'lowpass', freq: 1200 }, eq: { low: 0, mid: 0, high: 0 }, drive: 0, flanger: 0, phaser: 0, vocoder: 0, comp: false, reverb: 0, delay: 0, sidechain: false });

export function migrate(p) {
  if (!p || typeof p !== 'object' || !Array.isArray(p.drums) || !Array.isArray(p.tracks)) return p;
  return {
    ...p,
    version: 2,
    drums: p.drums.map((d) => ({ ...d, fx: { ...DEFAULT_FX(), ...d.fx } })),
    tracks: p.tracks.map((t) => ({ ...t, fx: { ...DEFAULT_FX(), ...t.fx } })),
    song: p.song?.sections?.length ? p.song : defaultSong(),
  };
}
