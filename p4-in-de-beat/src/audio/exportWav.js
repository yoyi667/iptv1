/** Export WAV : rendu hors-ligne (plus rapide que le temps réel) avec les mêmes instruments. */
import * as Tone from 'tone';
import toWav from 'audiobuffer-to-wav';
import { createRig, playStep } from './instruments.js';
import { songSteps, sectionAt } from '../music/song.js';
import { loopSteps } from '../music/meter.js';
import { bpmAt, tempoChange, loopSeconds, playSeconds } from '../music/automation.js';
import { mediaFor } from './media.js';
import { loopsToRender } from './mediaMath.js';
const TAIL = 1.5; // secondes pour laisser sonner la fin

/** Nombre de pas rendus : le morceau entier, ou `loops` boucles de 4 mesures. */
export const renderSteps = (project, loops = 2) => (project.song?.mode === 'song' ? songSteps(project.song, loopSteps(project)) : loops * loopSteps(project));
/** Durée musicale (s) du rendu. */
export const songDuration = (project, loops = 2) => (project.song?.mode === 'song' ? playSeconds(project) : loops * loopSeconds(project));

export const safeFileName = (name) =>
  name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'beat';

/** Rendu hors-ligne → buffer stéréo (voix et tag compris). Sert à l'export et au mode DJ. */
export async function renderProject(project, { loops = 2, media = null, only = null, bare = false } = {}) {
  const m = media ?? (await mediaFor(project).catch(() => ({ voice: null, tag: null })));
  const n = project.song?.mode === 'song' ? loops : loopsToRender(project, loops);
  const wrap = songSteps(project.song, loopSteps(project));
  return Tone.Offline(({ transport }) => {
    const rig = createRig({ preview: false, bare });
    rig.applyMix(project);
    rig.setMedia(m);
    transport.bpm.value = bpmAt(project, 0);
    transport.swing = project.swing;
    transport.swingSubdivision = '16n';
    const ticksPer16 = transport.PPQ / 4;
    transport.scheduleRepeat((time) => {
      const raw = Math.round(transport.getTicksAtTime(time) / ticksPer16);
      if (raw >= renderSteps(project, n)) return;
      if (raw % wrap === 0) rig.startMedia(project, raw / wrap, time, only ? { voice: only.has('voice'), tag: only.has('tag') } : {});
      const { section, step } = sectionAt(project.song, raw, loopSteps(project));
      const bpm = tempoChange(project, step);
      if (bpm !== null) transport.bpm.setValueAtTime(bpm, time);
      playStep(rig, project, step, time, { section, only });
    }, '16n', 0);
    transport.start(0);
  }, songDuration(project, n) + TAIL, 2, 44100);
}

/** Pour le DJ : on rend 2 boucles, puis on répète la 2e (déjà « lancée », avec les queues de reverb) → `loops` boucles. Bien plus rapide. */
export async function renderForDJ(project, loops = 4, extra = {}) {
  if (project.song?.mode === 'song' || loopsToRender(project, 2) > 2) return renderProject(project, { loops, ...extra });
  const buf = await renderProject(project, { loops: 2, ...extra });
  const L = Math.round(loopSeconds(project) * buf.sampleRate);
  const channels = [0, 1].map((c) => {
    const src = buf.getChannelData(c);
    const out = new Float32Array(L * loops + (src.length - 2 * L));
    out.set(src.subarray(0, 2 * L), 0);
    for (let k = 2; k < loops; k++) out.set(src.subarray(L, 2 * L), k * L);
    out.set(src.subarray(2 * L), loops * L);
    return out;
  });
  return Tone.ToneAudioBuffer.fromArray(channels);
}

export async function renderProjectToWav(project, loops = 2) {
  const buffer = await renderProject(project, { loops });
  return new Blob([toWav(buffer.get())], { type: 'audio/wav' });
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
