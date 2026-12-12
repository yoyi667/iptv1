import { describe, it, expect } from 'vitest';
import { songSteps, songBars, sectionAt, sectionStartBar, defaultSong, MAX_SECTIONS } from './song.js';
import { playSeconds } from './automation.js';
import * as ops from '../store/projectOps.js';
import { createStarterProject } from './styles.js';
import { buildMidi } from '../audio/exportMidi.js';

const songOf = (sections) => ({ mode: 'song', sections: sections.map((s, i) => ({ id: `s${i}`, type: 'couplet', parts: { drums: true, bass: true, melody: true }, ...s })) });

describe('S3f : blocs coupables et déplaçables', () => {
  it('un bloc coupé en deux joue exactement comme avant', () => {
    const whole = songOf([{}]);
    const cut = songOf([{ len: 2 }, { from: 2, len: 2 }]);
    expect(songSteps(cut)).toBe(songSteps(whole));
    for (const raw of [0, 17, 31, 32, 45, 63]) expect(sectionAt(cut, raw).step).toBe(sectionAt(whole, raw).step);
    expect(sectionAt(cut, 40)).toMatchObject({ index: 1, step: 40, offset: 8 });
  });
  it('longueurs libres : bloc de 1 à 8 mesures (au-delà de 4, la boucle se répète)', () => {
    const s = songOf([{ len: 1 }, { len: 6, from: 3 }]);
    expect(songBars(s)).toBe(7);
    expect(songSteps(s, 48)).toBe(7 * 12);
    expect(sectionAt(s, 16 + 16).step).toBe(0); // 2e mesure du bloc 2 = mesure 1 de la boucle (elle reboucle)
    expect([sectionStartBar(s, 0), sectionStartBar(s, 1)]).toEqual([0, 1]);
    expect(songBars(defaultSong())).toBe(4); // mode boucle
  });
  it('couper, dupliquer, placer, allonger', () => {
    const p = { ...createStarterProject('rapfr'), song: { ...songOf([{}, { type: 'refrain' }]) } };
    const a = ops.splitSection(p, 's0', 1);
    expect(a.song.sections.map((s) => [s.from ?? 0, s.len ?? 4])).toEqual([[0, 1], [1, 3], [0, 4]]);
    expect(a.song.sections[1].id).not.toBe('s0');
    expect(ops.splitSection(p, 's0', 4)).toBe(p); // pas au bord
    const d = ops.duplicateSection(p, 's1');
    expect(d.song.sections.map((s) => s.type)).toEqual(['couplet', 'refrain', 'refrain']);
    expect(ops.placeSection(d, 's0', 2).song.sections[2].id).toBe('s0');
    expect(ops.setSectionLen(p, 's0', 9).song.sections[0].len).toBe(8);
    expect(ops.setSectionLen(p, 's0', 0).song.sections[0].len).toBe(1);
    const full = { ...p, song: songOf(Array(MAX_SECTIONS).fill({})) };
    expect(ops.duplicateSection(full, 's0')).toBe(full);
  });
  it('durée : suit les longueurs des blocs', () => {
    expect(playSeconds({ bpm: 120, song: songOf([{ len: 2 }]) })).toBeCloseTo(4);
    expect(playSeconds({ bpm: 120, song: songOf([{}, { len: 1 }]) })).toBeCloseTo(10);
    expect(playSeconds({ bpm: 120 })).toBeCloseTo(8); // boucle
  });
  it('MIDI : un bloc de 2 mesures ne contient que 2 mesures', () => {
    const p = { ...createStarterProject('rapfr'), song: songOf([{ len: 2 }]) };
    const ticks = buildMidi(p).tracks.flatMap((t) => t.notes.map((n) => n.ticks));
    expect(ticks.length).toBeGreaterThan(0);
    expect(Math.max(...ticks)).toBeLessThan(2 * 16 * 120);
    // Bloc qui commence à la mesure 3 de la boucle : ses notes arrivent dès le début du fichier.
    const late = { ...p, song: songOf([{ from: 2, len: 2 }]) };
    const notes = late.tracks.flatMap((t) => t.notes).filter((n) => n.start >= 32).map((n) => (n.start - 32) * 120).sort((a, b) => a - b);
    const got = buildMidi(late).tracks.filter((t) => t.channel !== 9).flatMap((t) => t.notes.map((n) => n.ticks)).sort((a, b) => a - b);
    expect(got).toEqual(notes);
  });
});
