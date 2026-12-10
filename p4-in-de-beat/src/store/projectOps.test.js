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

describe('édition de notes (S3)', () => {
  const base = ops.addNotes(ops.clearTrack(createStarterProject('drill'), 'synth'), 'synth', [
    { pitch: 60, start: 1, length: 3 }, { pitch: 64, start: 6, length: 4 }, { pitch: 67, start: 9, length: 2 },
  ]);
  const notes = (q) => q.tracks.find((t) => t.id === 'synth').notes;
  const ids = notes(base).map((n) => n.id);

  it('addNotes ajoute plusieurs notes en une opération', () => {
    expect(notes(base).map((n) => n.pitch)).toEqual([60, 64, 67]);
    expect(new Set(ids).size).toBe(3);
  });
  it('updateNotes accepte un patch ou une fonction', () => {
    expect(notes(ops.updateNotes(base, 'synth', ids.slice(0, 2), { velocity: 0.3 })).map((n) => n.velocity)).toEqual([0.3, 0.3, 0.8]);
    expect(notes(ops.updateNotes(base, 'synth', [ids[2]], (n) => ({ start: n.start + 4 })))[2].start).toBe(13);
  });
  it('removeNotes retire la sélection', () => {
    expect(notes(ops.removeNotes(base, 'synth', [ids[0], ids[2]])).map((n) => n.pitch)).toEqual([64]);
  });
  it('splitNote coupe une note en deux au pas donné', () => {
    const cut = notes(ops.splitNote(base, 'synth', ids[1], 8)).filter((n) => n.pitch === 64).sort((a, b) => a.start - b.start);
    expect(cut.map((n) => [n.start, n.length])).toEqual([[6, 2], [8, 2]]);
    expect(notes(ops.splitNote(base, 'synth', ids[1], 6))).toHaveLength(3); // coupe au bord : rien
  });
  it('quantizeNotes cale le début sur la grille', () => {
    expect(notes(ops.quantizeNotes(base, 'synth', ids, 4)).map((n) => n.start)).toEqual([0, 8, 8]); // 1→0, 6→8 (milieu), 9→8
  });
  it('transposeNotes décale la hauteur, bornée 24-96', () => {
    expect(notes(ops.transposeNotes(base, 'synth', ids, 12)).map((n) => n.pitch)).toEqual([72, 76, 79]);
    expect(notes(ops.transposeNotes(base, 'synth', [ids[0]], -60))[0].pitch).toBe(24);
  });
  it('setBpm garde une décimale', () => {
    expect(ops.setBpm(base, 92.46).bpm).toBe(92.5);
    expect(ops.setBpm(base, 300).bpm).toBe(200);
  });
});
