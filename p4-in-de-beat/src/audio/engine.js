/** Moteur audio live (singleton) : lecture, boucle 4 mesures, métronome, VU, aperçu des notes. */
import * as Tone from 'tone';
import { createRig, playStep } from './instruments.js';

export const LOOP_STEPS = 64;
let rig = null;
let project = null;
let repeatId = null;
let playingFlag = false;
const stepListeners = new Set();
const stateListeners = new Set();
const emitState = () => stateListeners.forEach((cb) => cb(isPlaying()));

export const isAudioReady = () => Tone.getContext().state === 'running' && !!rig;
export const isPlaying = () => playingFlag;

/** À appeler après un geste (clic/touche) : débloque le son (iPhone compris). */
export async function startAudio() {
  await Tone.start();
  if (!rig) {
    rig = createRig();
    if (project) sync(project);
    emitState();
  }
  return true;
}

/** Donne le projet courant au moteur (tempo, swing, mixage). Les changements s'entendent tout de suite. */
export function sync(p) {
  project = p;
  if (!rig || !p) return;
  const tr = Tone.getTransport();
  tr.bpm.value = p.bpm;
  tr.swing = p.swing;
  tr.swingSubdivision = '16n';
  tr.loop = true;
  tr.loopStart = 0;
  tr.loopEnd = '4m';
  rig.applyMix(p);
}

export async function play() {
  await startAudio();
  const tr = Tone.getTransport();
  if (isPlaying() || !project) return;
  sync(project);
  const ticksPer16 = tr.PPQ / 4;
  if (repeatId != null) tr.clear(repeatId);
  repeatId = tr.scheduleRepeat((time) => {
    const step = Math.round(tr.getTicksAtTime(time) / ticksPer16) % LOOP_STEPS;
    playStep(rig, project, step, time, { metronome: project.metronome });
    Tone.getDraw().schedule(() => stepListeners.forEach((cb) => cb(step)), time);
    if (!project.loop && step === LOOP_STEPS - 1) Tone.getDraw().schedule(stop, time + 60 / project.bpm / 4);
  }, '16n', 0);
  tr.position = 0;
  tr.start('+0.05');
  playingFlag = true;
  emitState();
}

export function stop() {
  const tr = Tone.getTransport();
  tr.stop();
  playingFlag = false;
  if (repeatId != null) { tr.clear(repeatId); repeatId = null; }
  stepListeners.forEach((cb) => cb(-1));
  emitState();
}

export const toggle = () => (isPlaying() ? stop() : play());
export const onStep = (cb) => { stepListeners.add(cb); return () => stepListeners.delete(cb); };
export const onState = (cb) => { stateListeners.add(cb); return () => stateListeners.delete(cb); };

/** Niveau 0-1 d'une piste (ou 'master'). */
export function meter(id) {
  if (!rig) return 0;
  const m = id === 'master' ? rig.masterMeter : rig.meters[id];
  const v = m ? m.getValue() : 0;
  return Math.min(1, Array.isArray(v) ? Math.max(...v) : v);
}

/** Aperçu : joue une note courte, ou un coup de batterie. */
export async function preview(trackId, pitch, dur = 0.35) {
  await startAudio();
  const t = Tone.now() + 0.01;
  if (rig.previewDrums[trackId]) rig.previewDrums[trackId].hit(t, 1);
  else rig.previewMelodic[trackId]?.play(pitch, dur, t, 0.8);
}

/** Clavier : note tenue. */
export async function noteOn(trackId, pitch) { await startAudio(); rig.previewMelodic[trackId]?.on(pitch, 0.8); }
export function noteOff(trackId, pitch) { rig?.previewMelodic[trackId]?.off(pitch); }
