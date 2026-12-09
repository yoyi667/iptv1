/** Export WAV : rendu hors-ligne (plus rapide que le temps réel) avec les mêmes instruments. */
import * as Tone from 'tone';
import toWav from 'audiobuffer-to-wav';
import { createRig, playStep } from './instruments.js';
import { songSteps, sectionAt, LOOP_STEPS } from '../music/song.js';
const TAIL = 1.5; // secondes pour laisser sonner la fin

/** Nombre de pas rendus : le morceau entier, ou `loops` boucles de 4 mesures. */
export const renderSteps = (project, loops = 2) => (project.song?.mode === 'song' ? songSteps(project.song) : loops * LOOP_STEPS);
/** Durée musicale (s) du rendu. */
export const songDuration = (project, loops = 2) => renderSteps(project, loops) * (60 / project.bpm / 4);

export const safeFileName = (name) =>
  name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'beat';

export async function renderProjectToWav(project, loops = 2) {
  const buffer = await Tone.Offline(({ transport }) => {
    const rig = createRig({ preview: false });
    rig.applyMix(project);
    transport.bpm.value = project.bpm;
    transport.swing = project.swing;
    transport.swingSubdivision = '16n';
    const ticksPer16 = transport.PPQ / 4;
    transport.scheduleRepeat((time) => {
      const raw = Math.round(transport.getTicksAtTime(time) / ticksPer16);
      if (raw >= renderSteps(project, loops)) return;
      const { section, step } = sectionAt(project.song, raw);
      playStep(rig, project, step, time, { parts: section?.parts ?? null });
    }, '16n', 0);
    transport.start(0);
  }, songDuration(project, loops) + TAIL, 2, 44100);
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
