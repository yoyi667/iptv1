import { describe, it, expect } from 'vitest';
import * as ops from '../store/projectOps.js';
import { createStarterProject } from './styles.js';
import { playsIn } from './song.js';
import { autoValue, filterHz, AUTO_POINTS } from './automation.js';
import { buildMidi } from '../audio/exportMidi.js';

const noteCount = (p) => buildMidi(p).tracks.reduce((n, t) => n + t.notes.length, 0);

const proj = () => createStarterProject('drill');

describe('blocs par piste (S3b)', () => {
  it('une piste suit sa partie tant qu’on ne la touche pas', () => {
    const sec = { parts: { drums: true, bass: false, melody: true } };
    expect(playsIn(sec, 'x', 'melody')).toBe(true);
    expect(playsIn(sec, 'x', 'bass')).toBe(false);
    expect(playsIn(null, 'x', 'bass')).toBe(true);
  });
  it('setSectionTrack force une piste dans un bloc, sans toucher les autres', () => {
    let p = proj();
    const sec = p.song.sections[0];
    const t = p.tracks[0];
    p = ops.setSectionTrack(p, sec.id, t.id, false);
    const s0 = p.song.sections[0];
    expect(playsIn(s0, t.id, 'melody')).toBe(false);
    expect(playsIn(s0, p.tracks[1].id, 'melody')).toBe(s0.parts.melody);
    p = ops.setSectionTrack(p, sec.id, t.id, true);
    expect(playsIn(p.song.sections[0], t.id, 'melody')).toBe(true);
  });
  it('setSectionGroup règle la partie et efface les choix des pistes du groupe', () => {
    let p = proj();
    const sec = p.song.sections[1];
    const kick = p.drums[0].id;
    p = ops.setSectionTrack(p, sec.id, kick, false);
    p = ops.setSectionGroup(p, sec.id, 'drums', p.drums.map((d) => d.id), true);
    const s = p.song.sections[1];
    expect(s.parts.drums).toBe(true);
    expect(s.tracks?.[kick]).toBeUndefined();
  });
  it('export MIDI : une piste coupée dans un bloc n’y joue pas', () => {
    let p = ops.setSongMode(proj(), 'song');
    const t = p.tracks.find((x) => x.notes.length);
    p.song.sections.forEach((s) => { p = ops.setSectionTrack(p, s.id, t.id, false); });
    let q = ops.setSongMode(proj(), 'song');
    q.song.sections.forEach((s) => { q = ops.setSectionTrack(q, s.id, t.id, true); });
    expect(noteCount(q) - noteCount(p)).toBe(t.notes.length * q.song.sections.length);
  });
});

describe('automation (S3b)', () => {
  it('setAutoPoint crée la courbe (16 points) puis règle un point', () => {
    let p = proj();
    const t = p.tracks[0];
    p = ops.setAutoPoint(p, t.id, 'volume', 3, 0.25);
    const a = p.tracks[0].auto.volume;
    expect(a).toHaveLength(AUTO_POINTS);
    expect(a[3]).toBe(0.25);
    expect(a[0]).toBe(1);
    p = ops.setAutoPoint(p, t.id, 'volume', 99, 2);
    expect(p.tracks[0].auto.volume[15]).toBe(1);
  });
  it('clearAuto retire la courbe', () => {
    let p = ops.setAutoPoint(proj(), proj().tracks[0].id, 'filter', 0, 0.5);
    const id = p.tracks[0].id;
    p = ops.clearAuto(p, id, 'filter');
    expect(p.tracks[0].auto?.filter).toBeUndefined();
  });
  it('autoValue lit le point du temps et le suivant', () => {
    const v = Array.from({ length: 16 }, (_, i) => i / 15);
    expect(autoValue(v, 0)).toEqual({ now: 0, next: 1 / 15 });
    expect(autoValue(v, 60).next).toBe(0);
    expect(autoValue(undefined, 0)).toBeNull();
  });
  it('filterHz va de 200 Hz à 20 kHz', () => {
    expect(filterHz(0)).toBeCloseTo(200);
    expect(filterHz(1)).toBeCloseTo(20000);
    expect(filterHz(0.5)).toBeCloseTo(2000);
  });
});

describe('effets en plus (S3b)', () => {
  it('flanger et phaser existent, éteints par défaut', () => {
    const fx = proj().tracks[0].fx;
    expect(fx.flanger).toBe(0);
    expect(fx.phaser).toBe(0);
  });
});
