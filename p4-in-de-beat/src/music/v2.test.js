import { describe, it, expect } from 'vitest';
import { chordsInScale, isInScale } from './theory.js';
import { drumIdea, chordIdea } from './ideas.js';
import { sectionAt, songSteps, defaultSong } from './song.js';
import { STYLES, createStarterProject } from './styles.js';
import { CATALOG } from './catalog.js';
import { quantize } from '../instruments/quantize.js';
import { migrate } from '../store/migrate.js';
import { isValidProject } from '../store/persistence.js';
import * as ops from '../store/projectOps.js';

describe('accords 7e / 9e', () => {
  const c7 = chordsInScale('C', 'major', 4, '7');
  it('Do maj7 = Do Mi Sol Si', () => expect(c7[0]).toMatchObject({ notes: [60, 64, 67, 71], label: 'Domaj7' }));
  it('Ré m7 et Sol 7', () => { expect(c7[1].label).toBe('Rém7'); expect(c7[4].label).toBe('Sol7'); });
  it('9e : 5 notes, toutes dans la gamme', () => {
    const c9 = chordsInScale('A', 'minor', 3, '9');
    c9.forEach((c) => { expect(c.notes).toHaveLength(5); c.notes.forEach((n) => expect(isInScale(n, 'A', 'minor')).toBe(true)); });
  });
});

describe('idées', () => {
  it.each(STYLES.map((s) => s.id))('%s : 6 pistes de 16 pas, valeurs 0-4, même graine = même idée', (id) => {
    const a = drumIdea(id, 42);
    expect(Object.keys(a).sort()).toEqual(['clap', 'hat', 'kick', 'openhat', 'perc', 'snare']);
    Object.values(a).forEach((s) => { expect(s).toHaveLength(16); s.forEach((v) => expect(v >= 0 && v <= 4).toBe(true)); });
    expect(drumIdea(id, 42)).toEqual(a);
    expect(a.kick[0]).toBe(1);
  });
  it('drill : snare seulement au 3e temps', () => {
    for (let seed = 1; seed < 30; seed++) expect(drumIdea('drill', seed).snare.flatMap((v, i) => (v ? [i] : []))).toEqual([8]);
  });
  it('reggaeton : kick sur les 4 temps', () => {
    for (let seed = 1; seed < 30; seed++) expect(drumIdea('reggaeton', seed).kick.flatMap((v, i) => (v ? [i] : []))).toEqual([0, 4, 8, 12]);
  });
  it.each(STYLES.map((s) => s.id))('%s : accords sur les 4 mesures, dans la gamme', (id) => {
    const style = STYLES.find((s) => s.id === id);
    for (let seed = 1; seed < 10; seed++) {
      const idea = chordIdea(id, style.scale, seed);
      expect(new Set(idea.events.map((e) => Math.floor(e.start / 16)))).toEqual(new Set([0, 1, 2, 3]));
      idea.events.flatMap((e) => e.notes).forEach((n) => expect(isInScale(n, style.scale.root, style.scale.mode)).toBe(true));
    }
  });
});

describe('morceau', () => {
  const song = { mode: 'song', sections: defaultSong().sections.slice(0, 3) };
  it('pas 130 → 3e bloc, pas 2', () => expect(sectionAt(song, 130)).toMatchObject({ index: 2, step: 2 }));
  it('longueur', () => { expect(songSteps(song)).toBe(192); expect(songSteps({ ...song, mode: 'loop' })).toBe(64); });
  it('ops des blocs', () => {
    let p = createStarterProject('drill');
    const first = p.song.sections[0].id;
    p = ops.moveSection(p, first, 1);
    expect(p.song.sections[1].id).toBe(first);
    p = ops.toggleSectionPart(p, first, 'drums');
    expect(p.song.sections[1].parts.drums).toBe(true);
    p = ops.addSection(p, 'pont');
    expect(p.song.sections.at(-1).type).toBe('pont');
    expect(ops.setSongMode(p, 'song').song.mode).toBe('song');
  });
});

describe('pistes, effets, idées appliquées', () => {
  it('addTrack / removeTrack', () => {
    let p = createStarterProject('rnb');
    p = ops.addTrack(p, 'violin', [{ pitch: 67, start: 0, length: 4 }]);
    const t = p.tracks.at(-1);
    expect(t).toMatchObject({ instrument: 'violin', name: 'Violon' });
    expect(t.notes).toHaveLength(1);
    expect(ops.addTrack(p, 'violin').tracks.at(-1).name).toBe('Violon 2');
    expect(ops.removeTrack(p, t.id).tracks.some((x) => x.id === t.id)).toBe(false);
  });
  it('setFx fusionne', () => {
    const p = ops.setFx(createStarterProject('drill'), 'piano', { filter: { on: true }, reverb: 0.4 });
    expect(p.tracks[0].fx.filter).toMatchObject({ on: true, freq: 1200 });
    expect(p.tracks[0].fx.reverb).toBe(0.4);
    expect(ops.setFx(p, 'snare', { reverb: 0.2 }).drums[1].fx.reverb).toBe(0.2);
  });
  it('applyChords remplace la piste', () => {
    const p = ops.applyChords(createStarterProject('drill'), 'piano', [{ notes: [60, 63, 67], start: 0, length: 16 }]);
    expect(p.tracks[0].notes).toHaveLength(3);
  });
});

describe('catalogue, quantification, migration', () => {
  it('15 instruments', () => expect(CATALOG).toHaveLength(15));
  it('quantification : 0,13 s → pas 1, longueur 2 (120 BPM) ; hors boucle ignoré', () => {
    expect(quantize([{ pitch: 60, on: 0.13, off: 0.36 }, { pitch: 62, on: 8.1, off: 8.3 }], 120)).toEqual([{ pitch: 60, start: 1, length: 2 }]);
  });
  it('un projet V1 devient V2 et reste valide', () => {
    const p = createStarterProject('shatta');
    const v1 = { ...p, version: 1, song: undefined, drums: p.drums.map(({ fx, ...d }) => d), tracks: p.tracks.map(({ fx, ...t }) => t) };
    const m = migrate(v1);
    expect(m.version).toBe(2);
    expect(m.song.sections.length).toBeGreaterThan(0);
    expect(m.tracks[0].fx.reverb).toBe(0);
    expect(isValidProject(m)).toBe(true);
  });
});
