import { describe, it, expect } from 'vitest';
import { Midi } from '@tonejs/midi';
import { buildMidi, GM_DRUMS } from './exportMidi.js';
import { createStarterProject } from '../music/styles.js';
import * as ops from '../store/projectOps.js';
import { drumEvents } from './schedule.js';

const reread = (p) => new Midi(buildMidi(p).toArray());

describe('export MIDI', () => {
  it('tempo, batterie sur le canal 10, une piste par instrument', () => {
    const p = createStarterProject('drill');
    const m = reread(p);
    expect(Math.round(m.header.tempos[0].bpm)).toBe(p.bpm);
    const drums = m.tracks.find((t) => t.name === 'Batterie');
    expect(drums.channel).toBe(9);
    const hits = drumEvents(p).reduce((n, e) => n + e.hits, 0);
    expect(drums.notes.length).toBe(hits * 4); // motif d'1 mesure répété sur 4 mesures
    expect(drums.notes.some((n) => n.midi === GM_DRUMS.kick)).toBe(true);
    const melodic = p.tracks.filter((t) => t.notes.length);
    expect(m.tracks.length).toBe(1 + melodic.length);
    melodic.forEach((t) => expect(m.tracks.find((x) => x.name === t.name).notes.length).toBe(t.notes.length));
  });

  it('les notes tombent au bon endroit (double-croche = 120 ticks)', () => {
    const p = createStarterProject('rnb');
    const t = p.tracks.find((x) => x.notes.length);
    const first = [...t.notes].sort((a, b) => a.start - b.start)[0];
    const n = reread(p).tracks.find((x) => x.name === t.name).notes.sort((a, b) => a.ticks - b.ticks)[0];
    expect(n.ticks).toBe(first.start * 120);
    expect(n.midi).toBe(first.pitch);
  });

  it('morceau : la batterie se tait dans les blocs où elle est coupée', () => {
    let p = ops.setSongMode(createStarterProject('drill'), 'song');
    const first = p.song.sections[0];
    if (first.parts.drums) p = ops.toggleSectionPart(p, first.id, 'drums');
    const drums = reread(p).tracks.find((x) => x.name === 'Batterie');
    expect(drums.notes.filter((n) => n.ticks < 64 * 120).length).toBe(0);
    expect(drums.notes.length).toBeGreaterThan(0);
    expect(Math.max(...drums.notes.map((n) => n.ticks))).toBeLessThan(p.song.sections.length * 64 * 120);
  });

  it('les pistes muettes ne sont pas exportées', () => {
    const p = createStarterProject('drill');
    const t = p.tracks.find((x) => x.notes.length);
    const names = reread(ops.setMixer(p, t.id, { mute: true })).tracks.map((x) => x.name);
    expect(names).not.toContain(t.name);
  });
});

describe('notes muettes (S3)', () => {
  it('ne sont pas exportées en MIDI', () => {
    let p = ops.clearTrack(createStarterProject('drill'), 'synth');
    p = ops.addNotes(p, 'synth', [{ pitch: 60, start: 0, length: 2 }, { pitch: 62, start: 4, length: 2, mute: true }]);
    const synth = reread(p).tracks.find((t) => t.name === 'Synthé');
    expect(new Set(synth.notes.map((n) => n.midi))).toEqual(new Set([60]));
  });
});
