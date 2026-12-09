import { describe, it, expect, beforeEach } from 'vitest';
import * as ops from './projectOps.js';
import { createStarterProject } from '../music/styles.js';
import { useProject } from './projectStore.js';

let p;
beforeEach(() => { p = createStarterProject('rapfr'); });

describe('opérations', () => {
  it('toggleStep aller-retour', () => {
    const a = ops.toggleStep(p, 'kick', 1);
    expect(a.drums[0].steps[1]).toBe(1);
    expect(ops.toggleStep(a, 'kick', 1).drums[0].steps[1]).toBe(0);
    expect(p.drums[0].steps[1]).toBe(0); // immuable
  });
  it('setRoll borne 1-4', () => {
    expect(ops.setRoll(p, 'hat', 0, 3).drums[3].steps[0]).toBe(3);
    expect(ops.setRoll(p, 'hat', 0, 9).drums[3].steps[0]).toBe(4);
  });
  it('updateNote borne la note dans la grille', () => {
    const a = ops.addNote(p, 'guitar', { pitch: 60, start: 0, length: 4 });
    const id = a.tracks[3].notes[0].id;
    const b = ops.updateNote(a, 'guitar', id, { pitch: 200, start: 70, length: 10 });
    const n = b.tracks[3].notes[0];
    expect(n.pitch).toBe(96);
    expect(n.start).toBe(63);
    expect(n.start + n.length).toBeLessThanOrEqual(64);
    expect(ops.updateNote(a, 'guitar', id, { pitch: 3, start: -5 }).tracks[3].notes[0]).toMatchObject({ pitch: 24, start: 0 });
  });
  it('removeNote', () => {
    const a = ops.addNote(p, 'guitar', { pitch: 60, start: 0, length: 4 });
    expect(ops.removeNote(a, 'guitar', a.tracks[3].notes[0].id).tracks[3].notes).toHaveLength(0);
  });
  it('addChord ajoute N notes au même départ', () => {
    const a = ops.addChord(p, 'synth', [57, 60, 64], 16, 8);
    expect(a.tracks[1].notes.map((n) => n.start)).toEqual([16, 16, 16]);
  });
  it('setBpm borne 40-200', () => {
    expect(ops.setBpm(p, 500).bpm).toBe(200);
    expect(ops.setBpm(p, 10).bpm).toBe(40);
  });
  it('setMixer', () => expect(ops.setMixer(p, 'bass', { mute: true }).tracks[2].mute).toBe(true));
  it('setMixer batterie', () => expect(ops.setMixer(p, 'kick', { volume: 0.2 }).drums[0].volume).toBe(0.2));
});

describe('store annuler/refaire', () => {
  it('undo/redo restaure', () => {
    const s = useProject.getState();
    s.load(p);
    s.apply('toggleStep', 'kick', 1);
    expect(useProject.getState().project.drums[0].steps[1]).toBe(1);
    useProject.getState().undo();
    expect(useProject.getState().project.drums[0].steps[1]).toBe(0);
    useProject.getState().redo();
    expect(useProject.getState().project.drums[0].steps[1]).toBe(1);
  });
  it('load vide l’historique', () => {
    useProject.getState().apply('setBpm', 120);
    useProject.getState().load(createStarterProject('drill'));
    useProject.getState().undo();
    expect(useProject.getState().project.styleId).toBe('drill');
    expect(useProject.getState().past).toHaveLength(0);
  });
});
