import { describe, it, expect } from 'vitest';
import { drumEvents, noteEvents, audibleIds } from './schedule.js';
import { createStarterProject } from '../music/styles.js';
import * as ops from '../store/projectOps.js';

const p = createStarterProject('drill');

describe('planning', () => {
  it('piste muette exclue', () => {
    const m = ops.setMixer(p, 'kick', { mute: true });
    expect(drumEvents(m).some((e) => e.trackId === 'kick')).toBe(false);
  });
  it('solo : seule la piste solo joue', () => {
    const s = ops.setMixer(p, 'snare', { solo: true });
    expect([...audibleIds(s)]).toEqual(['snare']);
    expect(new Set(drumEvents(s).map((e) => e.trackId))).toEqual(new Set(['snare']));
  });
  it('roulement x3', () => {
    const r = ops.setRoll(p, 'hat', 2, 3);
    expect(drumEvents(r).find((e) => e.trackId === 'hat' && e.step === 2).hits).toBe(3);
  });
  it('slide → hauteur de la note suivante', () => {
    let q = ops.clearTrack(p, 'bass');
    q = ops.addNote(q, 'bass', { pitch: 36, start: 0, length: 4, slide: true });
    q = ops.addNote(q, 'bass', { pitch: 41, start: 4, length: 4 });
    const ev = noteEvents(q.tracks[2]);
    expect(ev[0].slideTo).toBe(41);
    expect(ev[1].slideTo).toBeUndefined();
  });
});

describe('notes muettes (S3)', () => {
  it('une note muette ne se joue pas', () => {
    const p = ops.addNotes(ops.clearTrack(createStarterProject('drill'), 'synth'), 'synth', [{ pitch: 60, start: 0, length: 2 }, { pitch: 62, start: 4, length: 2, mute: true }]);
    expect(noteEvents(p.tracks.find((t) => t.id === 'synth')).map((e) => e.pitch)).toEqual([60]);
  });
});
