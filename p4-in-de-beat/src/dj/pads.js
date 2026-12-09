/** 8 pads de sons DJ, 100 % synthèse. Chaque coup crée ses propres sons puis les libère. */
import * as Tone from 'tone';

const once = (nodes, dur) => setTimeout(() => nodes.forEach((n) => n.dispose()), (dur + 0.6) * 1000);

const SOUNDS = {
  horn(out, t) {
    const f = new Tone.Filter(2400, 'lowpass').connect(out);
    const s = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'sawtooth' }, envelope: { attack: 0.01, decay: 0.05, sustain: 0.9, release: 0.06 }, volume: -14 }).connect(f);
    [[0, 0.16], [0.22, 0.12], [0.4, 0.5]].forEach(([d, l]) => s.triggerAttackRelease(['A4', 'C#5', 'E5'], l, t + d));
    once([s, f], 1);
  },
  siren(out, t) {
    const s = new Tone.Synth({ oscillator: { type: 'square' }, envelope: { attack: 0.02, release: 0.15 }, volume: -20 }).connect(out);
    s.triggerAttack(520, t);
    for (let i = 1; i <= 6; i++) s.frequency.linearRampToValueAtTime(i % 2 ? 1150 : 520, t + i * 0.25);
    s.triggerRelease(t + 1.5);
    once([s], 1.7);
  },
  laser(out, t) {
    const s = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.001, decay: 0.3, sustain: 0, release: 0.05 }, volume: -8 }).connect(out);
    s.triggerAttack(2400, t);
    s.frequency.exponentialRampToValueAtTime(90, t + 0.3);
    once([s], 0.4);
  },
  kick(out, t) {
    const s = new Tone.MembraneSynth({ pitchDecay: 0.05, octaves: 7, envelope: { attack: 0.001, decay: 0.5, sustain: 0 }, volume: -2 }).connect(out);
    s.triggerAttackRelease('C1', 0.5, t);
    once([s], 0.7);
  },
  clap(out, t) {
    const f = new Tone.Filter(1500, 'bandpass').connect(out);
    const s = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.12, sustain: 0 }, volume: -4 }).connect(f);
    s.triggerAttackRelease(0.12, t);
    once([s, f], 0.3);
  },
  riser(out, t) {
    const f = new Tone.Filter(200, 'bandpass', -12).connect(out);
    const s = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 1.8, decay: 0.01, sustain: 1, release: 0.1 }, volume: -10 }).connect(f);
    f.frequency.setValueAtTime(200, t);
    f.frequency.exponentialRampToValueAtTime(9000, t + 2);
    s.triggerAttackRelease(2, t);
    once([s, f], 2.2);
  },
  drop(out, t) {
    const s = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.01, decay: 1.2, sustain: 0, release: 0.1 }, volume: -6 }).connect(out);
    s.triggerAttack(700, t);
    s.frequency.exponentialRampToValueAtTime(35, t + 1.2);
    once([s], 1.3);
  },
  scratch(out, t) {
    const f = new Tone.Filter(900, 'bandpass', -24).connect(out);
    f.Q.value = 3;
    const s = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.005, decay: 0.05, sustain: 1, release: 0.03 }, volume: -6 }).connect(f);
    [0, 0.11, 0.2, 0.33].forEach((d, i) => { f.frequency.setValueAtTime(i % 2 ? 2600 : 700, t + d); f.frequency.exponentialRampToValueAtTime(i % 2 ? 700 : 2600, t + d + 0.09); });
    s.triggerAttackRelease(0.42, t);
    once([s, f], 0.5);
  },
};

export const PADS = [
  { id: 'horn', label: 'Corne' }, { id: 'siren', label: 'Sirène' }, { id: 'laser', label: 'Laser' }, { id: 'kick', label: 'Kick' },
  { id: 'clap', label: 'Clap' }, { id: 'riser', label: 'Montée' }, { id: 'drop', label: 'Chute' }, { id: 'scratch', label: 'Scratch' },
];

export function playPad(id, out) {
  SOUNDS[id]?.(out, Tone.immediate() + 0.01);
}
