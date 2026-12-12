/** Export MIDI : les notes et la batterie du projet, à ouvrir dans n'importe quel logiciel de musique. */
import { shiftPitch } from '../music/master.js';
import { Midi } from '@tonejs/midi';
import { drumEvents, noteEvents, audibleIds } from './schedule.js';
import { songSteps, sectionAt, partOf, playsIn } from '../music/song.js';
import { meterOf } from '../music/meter.js';
import { tempoChange, bpmAt } from '../music/automation.js';

const STEP = 120; // ticks par double-croche (480 par noire)
/** Batterie General MIDI (canal 10). */
export const GM_DRUMS = { kick: 36, snare: 38, clap: 39, hat: 42, openhat: 46, perc: 37 };
/** Son General MIDI le plus proche de chaque instrument. */
export const GM_PROGRAM = { piano: 0, synth: 81, bass: 38, guitar: 25, harp: 46, violin: 40, viola: 41, cello: 42, contrabass: 43, choirAah: 52, choirOoh: 53, brass: 61, woodwind: 73, timpani: 47 };

/** Construit le fichier MIDI : boucle de 4 mesures, ou le morceau entier avec les parties de chaque bloc. */
export function buildMidi(project) {
  const midi = new Midi();
  midi.header.setTempo(bpmAt(project, 0));
  const meter = meterOf(project);
  const loop = meter.bar * 4;
  midi.header.timeSignatures.push({ ticks: 0, timeSignature: meter.id.split('/').map(Number) });
  midi.header.name = project.name;
  const total = songSteps(project.song, loop);
  const sec = (raw) => sectionAt(project.song, raw, loop).section;
  for (let raw = 0; raw < total; raw++) {
    const bpm = tempoChange(project, sectionAt(project.song, raw, loop).step);
    if (bpm !== null && raw > 0 && bpm !== midi.header.tempos.at(-1).bpm) midi.header.tempos.push({ ticks: raw * STEP, bpm });
  }
  if (midi.header.tempos.length > 1) midi.header.update();

  const drumsByStep = new Map();
  drumEvents(project).forEach((e) => drumsByStep.set(e.step, [...(drumsByStep.get(e.step) ?? []), e]));
  if (drumsByStep.size) {
    const drums = midi.addTrack();
    drums.name = 'Batterie';
    drums.channel = 9;
    for (let raw = 0; raw < total; raw++) {
      (drumsByStep.get(raw % meter.bar) ?? []).forEach(({ trackId, hits }) => {
        if (!playsIn(sec(raw), trackId, 'drums')) return;
        for (let h = 0; h < hits; h++) {
          drums.addNote({ midi: GM_DRUMS[trackId] ?? 37, ticks: raw * STEP + Math.round((h * STEP) / hits), durationTicks: Math.round(STEP / hits), velocity: h ? 0.75 : 1 });
        }
      });
    }
  }

  const ok = audibleIds(project);
  let channel = 0;
  project.tracks.filter((t) => ok.has(t.id) && t.notes.length).forEach((t) => {
    const track = midi.addTrack();
    track.name = t.name;
    track.channel = channel;
    channel = channel === 8 ? 10 : (channel + 1) % 16; // le canal 10 (9) est réservé à la batterie
    track.instrument.number = GM_PROGRAM[t.instrument] ?? 0;
    const part = partOf(t, false);
    const byStep = new Map();
    noteEvents(t).forEach((ev) => byStep.set(ev.startStep, [...(byStep.get(ev.startStep) ?? []), ev]));
    for (let raw = 0; raw < total; raw++) {
      const at = sectionAt(project.song, raw, loop);
      (byStep.get(at.step) ?? []).forEach((ev) => {
        if (!playsIn(at.section, t.id, part)) return;
        track.addNote({ midi: shiftPitch(ev.pitch, project), ticks: raw * STEP, durationTicks: ev.lengthSteps * STEP, velocity: ev.velocity });
      });
    }
  });
  return midi;
}

export const projectToMidiBlob = (project) => new Blob([buildMidi(project).toArray()], { type: 'audio/midi' });
