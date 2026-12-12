/** Réglages généraux du projet : volume général (0 à 1,25) et hauteur générale (−12 à +12 demi-tons, batterie non comprise). */
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const MASTER_MAX = 1.25;
export const masterVolOf = (p) => clamp(Number(p?.masterVol ?? 1) || 0, 0, MASTER_MAX);
export const transposeOf = (p) => clamp(Math.round(Number(p?.transpose ?? 0) || 0), -12, 12);
/** Hauteur jouée d'une note (reste dans les 128 notes MIDI). */
export const shiftPitch = (pitch, p) => (pitch == null ? pitch : clamp(pitch + transposeOf(p), 0, 127));
export const masterVolText = (v) => (v <= 0.001 ? '−∞ dB' : `${v >= 1 ? '+' : '−'}${Math.abs(20 * Math.log10(v)).toFixed(1)} dB`);
export const transposeText = (t) => (Math.round(t) === 0 ? '0 demi-ton' : `${t > 0 ? '+' : '−'}${Math.abs(Math.round(t))} demi-ton${Math.abs(Math.round(t)) > 1 ? 's' : ''}`);
