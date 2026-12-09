/** Moteur audio live (singleton) : lecture boucle ou morceau, métronome, VU, effets « Avant/Après », aperçu des notes. */
import * as Tone from 'tone';
import { createRig, playStep } from './instruments.js';
import { songSteps, sectionAt, LOOP_STEPS } from '../music/song.js';

export { LOOP_STEPS };
const bypass = new Set();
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
  tr.loopEnd = `${(tr.PPQ / 4) * songSteps(p.song)}i`;
  rig.applyMix(p, bypass);
}

export async function play() {
  await startAudio();
  const tr = Tone.getTransport();
  if (isPlaying() || !project) return;
  sync(project);
  const ticksPer16 = tr.PPQ / 4;
  if (repeatId != null) tr.clear(repeatId);
  repeatId = tr.scheduleRepeat((time) => {
    const total = songSteps(project.song);
    const raw = Math.round(tr.getTicksAtTime(time) / ticksPer16) % total;
    const { index, section, step } = sectionAt(project.song, raw);
    playStep(rig, project, step, time, { metronome: project.metronome, parts: section?.parts ?? null });
    Tone.getDraw().schedule(() => stepListeners.forEach((cb) => cb(step, index)), time);
    if (!project.loop && raw === total - 1) Tone.getDraw().schedule(stop, time + 60 / project.bpm / 4);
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
  stepListeners.forEach((cb) => cb(-1, -1));
  emitState();
}

export const toggle = () => (isPlaying() ? stop() : play());
export const onStep = (cb) => { stepListeners.add(cb); return () => stepListeners.delete(cb); };
export const onState = (cb) => { stateListeners.add(cb); return () => stateListeners.delete(cb); };

/** Niveau 0-1 d'une piste (ou 'master'). */
export function meter(id) {
  if (!rig) return 0;
  const m = id === 'master' ? rig.masterMeter : rig.strips[id]?.meter;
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
export async function noteOn(trackId, pitch, vel = 0.8) { await startAudio(); rig.previewMelodic[trackId]?.on(pitch, vel); }
export function noteOff(trackId, pitch) { rig?.previewMelodic[trackId]?.off(pitch); }

/** « Avant / Après » : coupe (true) ou remet les effets d'une piste. */
export function setBypass(id, on) {
  if (on) bypass.add(id); else bypass.delete(id);
  if (rig && project) rig.applyMix(project, bypass);
}
export const isBypassed = (id) => bypass.has(id);
