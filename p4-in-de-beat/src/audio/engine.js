/** Moteur audio live (singleton) : lecture boucle ou morceau, métronome, VU, effets « Avant/Après », aperçu des notes. */
import * as Tone from 'tone';
import { createRig, playStep } from './instruments.js';
import { songSteps, sectionAt, LOOP_STEPS, loopRangeOf, launchAt, nextRaw } from '../music/song.js';
import { loopSteps, barSteps } from '../music/meter.js';
import { bpmAt, tempoChange } from '../music/automation.js';
import { mediaFor } from './media.js';

export { LOOP_STEPS };
const bypass = new Set();
let rig = null;
let project = null;
let repeatId = null;
let playingFlag = false;
let pass = 0;
let withVoice = true;
let forceLoop = false;
let mediaKey = '';
// Décalage entre le pas du transport et le pas joué (sauts de lancement, zone de boucle du morceau).
let offset = 0;
let jump = null;
let lastRaw = -1;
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
  // Avec une courbe de tempo, c'est la lecture qui pose le tempo point par point.
  if (!p.auto?.tempo?.length || !isPlaying()) tr.bpm.value = bpmAt(p, 0);
  tr.swing = p.swing;
  tr.swingSubdivision = '16n';
  tr.loop = true;
  tr.loopStart = 0;
  tr.loopEnd = `${(tr.PPQ / 4) * songSteps(p.song, loopSteps(p))}i`;
  rig.applyMix(p, bypass);
  const take = p.voice?.takes?.find((t) => t.id === p.voice.takeId);
  const key = `${take?.id}:${take?.trim}|${!!p.tag?.on}`;
  if (key !== mediaKey) { mediaKey = key; mediaFor(p).then((m) => rig?.setMedia(m)).catch(() => {}); }
}

/** À appeler quand une prise ou le tag vient d'être (ré)enregistré. */
export function reloadMedia() { mediaKey = ''; if (project) sync(project); }

/** Lance la lecture. `at` : instant précis (Tone) ; `voice: false` : la prise de voix ne joue pas (enregistrement). */
export async function play({ at = null, voice = true, loop = false, from = null } = {}) {
  await startAudio();
  const tr = Tone.getTransport();
  if (isPlaying() || !project) return;
  sync(project);
  const ticksPer16 = tr.PPQ / 4;
  if (repeatId != null) tr.clear(repeatId);
  repeatId = tr.scheduleRepeat((time) => {
    const loop = loopSteps(project);
    const total = songSteps(project.song, loop);
    const t = Math.round(tr.getTicksAtTime(time) / ticksPer16) % total;
    const next = nextRaw((t + offset) % total, { jump, range: project.loop ? loopRangeOf(project) : null, bar: barSteps(project), total });
    if (next.jumped) jump = null;
    const raw = next.raw;
    offset = (raw - t + total) % total;
    lastRaw = raw;
    const { index, section, step } = sectionAt(project.song, raw, loop);
    const bpm = tempoChange(project, step);
    if (bpm !== null) tr.bpm.setValueAtTime(bpm, time);
    if (raw === 0) { rig.startMedia(project, pass, time, { voice: withVoice }); pass++; }
    playStep(rig, project, step, time, { metronome: project.metronome, section });
    Tone.getDraw().schedule(() => stepListeners.forEach((cb) => cb(step, index, raw)), time);
    if (!project.loop && !forceLoop && raw === total - 1) Tone.getDraw().schedule(stop, time + 60 / bpmAt(project, step) / 4);
  }, '16n', 0);
  tr.position = 0;
  const range = project.loop ? loopRangeOf(project) : null;
  offset = from ?? (range ? range[0] * barSteps(project) : 0);
  jump = null;
  lastRaw = -1;
  pass = 0;
  withVoice = voice;
  forceLoop = loop;
  tr.start(at ?? '+0.05');
  playingFlag = true;
  emitState();
}

export function stop() {
  const tr = Tone.getTransport();
  tr.stop();
  rig?.stopMedia();
  playingFlag = false;
  if (repeatId != null) { tr.clear(repeatId); repeatId = null; }
  offset = 0; jump = null; lastRaw = -1;
  stepListeners.forEach((cb) => cb(-1, -1, -1));
  emitState();
}

/** Libère tout le son du studio en quittant la page (sinon ses centaines de sources tournent pour rien). */
export function release() {
  stop();
  rig?.dispose();
  rig = null;
  mediaKey = '';
}

export const toggle = () => (isPlaying() ? stop() : play());

/**
 * Lance la lecture à partir du pas `step` du morceau. En lecture, le saut attend la prochaine mesure (q = 1),
 * les 2 prochaines (q = 2) ou se fait tout de suite (q = 0), comme un lancement de clip.
 */
export function jumpTo(step, q = 1) {
  if (!project) return;
  if (!isPlaying()) { play({ from: step }); return; }
  const total = songSteps(project.song, loopSteps(project));
  const range = project.loop ? loopRangeOf(project) : null;
  let at = launchAt(Math.max(0, lastRaw), q, barSteps(project), total);
  const end = range ? (range[1] * barSteps(project)) % total : null;
  if (end != null && lastRaw < end && at > end) at = end; // la zone de boucle repartirait avant
  jump = { at, to: step % total };
}

/** Position entendue à cet instant, en pas (avec décimales) dans la boucle : sert à enregistrer en jouant. */
export function loopPos() {
  if (!isPlaying() || !project) return null;
  const tr = Tone.getTransport();
  const loop = loopSteps(project);
  const at = tr.getTicksAtTime(Tone.immediate()) / (tr.PPQ / 4);
  if (at < 0) return null;
  const raw = (at + offset) % songSteps(project.song, loop);
  const whole = Math.floor(raw);
  return { step: sectionAt(project.song, whole, loop).step + (raw - whole), loop };
}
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
  const v = rig.previewVoice(trackId);
  if (rig.isDrum(trackId)) v?.hit(t, 1);
  else v?.play(pitch, dur, t, 0.8);
}

/** Clavier : note tenue. */
export async function noteOn(trackId, pitch, vel = 0.8) { await startAudio(); if (!rig.isDrum(trackId)) rig.previewVoice(trackId)?.on(pitch, vel); }
export function noteOff(trackId, pitch) { rig?.previewMelodic[trackId]?.off(pitch); }

/** « Avant / Après » : coupe (true) ou remet les effets d'une piste. */
export function setBypass(id, on) {
  if (on) bypass.add(id); else bypass.delete(id);
  if (rig && project) rig.applyMix(project, bypass);
}
export const isBypassed = (id) => bypass.has(id);

/** Décompte : `beats` clics avant la mesure. Renvoie l'instant (Tone) où la mesure commence. */
export async function countIn(beats = 4) {
  await startAudio();
  const beat = 60 / (project?.bpm ?? 100);
  const t0 = Tone.now() + 0.2;
  for (let i = 0; i < beats; i++) rig.click.triggerAttackRelease(i === 0 ? 'C6' : 'G5', '32n', t0 + i * beat);
  return t0 + beats * beat;
}
