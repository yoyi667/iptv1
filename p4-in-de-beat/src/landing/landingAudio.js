/** Son de l'accueil : un beat qui se construit couche par couche au fil du scroll. */
import * as Tone from 'tone';
import { outputFor } from '../audio/output.js';

const KICK = [0, 7, 10];
const SNARE = [4, 12];
const HATS = [0, 2, 4, 6, 8, 10, 12, 14];
// Mélodie originale (La mineur pentatonique), 2 mesures de 16 pas : [pas, note].
const MELODY = [[0, 'A4'], [3, 'C5'], [6, 'E5'], [10, 'D5'], [14, 'C5'], [16, 'A4'], [19, 'G4'], [22, 'E4'], [26, 'G4'], [28, 'A4']];

let nodes = null;
let layer = 0;
let stepCb = () => {};

function build() {
  const out = new Tone.Gain(0.8).connect(outputFor().input); // sortie protégée (output.js)
  const verb = new Tone.Reverb({ decay: 3, wet: 0.35 }).connect(out);
  const kick = new Tone.MembraneSynth({ pitchDecay: 0.045, octaves: 6, envelope: { decay: 0.42, sustain: 0 } }).connect(out);
  const snareF = new Tone.Filter(1800, 'highpass').connect(out);
  const snare = new Tone.NoiseSynth({ envelope: { attack: 0.001, decay: 0.17, sustain: 0 }, volume: -4 }).connect(snareF);
  const hat = new Tone.MetalSynth({ envelope: { decay: 0.05, release: 0.01 }, harmonicity: 5.1, modulationIndex: 32, resonance: 7000, octaves: 1.5, volume: -20 }).connect(out);
  const lead = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle8' }, envelope: { attack: 0.01, decay: 0.3, sustain: 0.2, release: 0.8 }, volume: -12 }).connect(verb);
  const tr = Tone.getTransport();
  tr.bpm.value = 96;
  let n = 0;
  const id = tr.scheduleRepeat((time) => {
    const s = n % 16, s32 = n % 32;
    if (layer >= 1 && KICK.includes(s)) kick.triggerAttackRelease('C1', 0.4, time);
    if (layer >= 2 && SNARE.includes(s)) snare.triggerAttackRelease(0.17, time);
    if (layer >= 3 && HATS.includes(s)) hat.triggerAttackRelease(420, 0.04, time, s === 14 ? 0.5 : 0.8);
    if (layer >= 3 && s === 14) hat.triggerAttackRelease(420, 0.03, time + tr.toSeconds('32n'), 0.5);
    if (layer >= 4) MELODY.filter(([at]) => at === s32).forEach(([, note]) => lead.triggerAttackRelease(note, '8n', time));
    Tone.getDraw().schedule(() => stepCb(s), time);
    n++;
  }, '16n');
  nodes = { all: [out, verb, kick, snareF, snare, hat, lead], id, verb };
}

export async function enable() {
  await Tone.start();
  if (!nodes) build();
  Tone.getTransport().start('+0.05');
}

export function disable() {
  Tone.getTransport().pause();
  stepCb(-1);
}

/** 0 = rien, 1 = kick, 2 = + snare, 3 = + hi-hats, 4 = + mélodie. */
export const setLayer = (n) => { layer = n; };
/** Effet avant/après : reverb coupée (0) ou allumée (1). */
export const setReverb = (on) => { nodes?.verb.wet.rampTo(on ? 0.55 : 0, 0.25); };
export const onStep = (cb) => { stepCb = cb; };

export function dispose() {
  const tr = Tone.getTransport();
  tr.stop();
  if (nodes) { tr.clear(nodes.id); nodes.all.forEach((x) => x.dispose()); nodes = null; }
  stepCb = () => {};
}
