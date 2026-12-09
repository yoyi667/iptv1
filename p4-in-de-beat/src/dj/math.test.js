import { describe, it, expect } from 'vitest';
import { positionAt, syncRate, beatPhase, alignPhase, makeLoop, peaks, parseMidi, fmtTime } from './math.js';
import { trimSilence, loopsToRender, takeStart, voiceStartsAt } from '../audio/mediaMath.js';

describe('platines', () => {
  it('position : avance au rythme du taux', () => {
    expect(positionAt({ pos: 10, time: 100, rate: 1.08 }, 110, true, null, 300)).toBeCloseTo(20.8);
    expect(positionAt({ pos: 10, time: 100, rate: 1 }, 110, false, null, 300)).toBe(10);
  });
  it('position : reste dans la boucle', () => {
    expect(positionAt({ pos: 4, time: 0, rate: 1 }, 3, true, { start: 4, end: 6 }, 300)).toBeCloseTo(5);
    expect(positionAt({ pos: 0, time: 0, rate: 1 }, 999, true, null, 120)).toBe(120);
  });
  it('SYNC : taux dans la plage, double ou moitié sinon', () => {
    expect(syncRate(140, 145, 0.08)).toBeCloseTo(145 / 140);
    expect(syncRate(70, 140, 0.08)).toBe(1);
    expect(syncRate(142, 75, 0.08)).toBeCloseTo(150 / 142);
    expect(syncRate(90, 140, 0.08)).toBe(null);
  });
  it('phase et calage', () => {
    expect(beatPhase(1.25, 0, 0.5)).toBeCloseTo(0.5);
    expect(alignPhase(1.3, 0, 0.5, 0)).toBeCloseTo(1.5);
    expect(alignPhase(1.1, 0, 0.5, 0)).toBeCloseTo(1.0);
  });
  it('boucle de 4 temps calée sur le temps', () => {
    const l = makeLoop(2.7, 4, 120);
    expect(l.start).toBeCloseTo(2.5);
    expect(l.end).toBeCloseTo(4.5);
  });
  it('onde : crêtes par tranche', () => {
    expect([...peaks(Float32Array.from([0, -0.5, 0.2, 0.9]), 2)].map((v) => +v.toFixed(2))).toEqual([0.5, 0.9]);
  });
  it('MIDI : CC, note, relâché', () => {
    expect(parseMidi([0xb1, 7, 127])).toEqual({ key: 'cc:1:7', value: 1, kind: 'cc' });
    expect(parseMidi([0x90, 36, 100]).value).toBe(1);
    expect(parseMidi([0x90, 36, 0]).value).toBe(0);
    expect(parseMidi([0xe0, 0, 0])).toBe(null);
  });
  it('temps lisible', () => expect(fmtTime(75.4)).toBe('1:15'));
});

describe('voix et tag', () => {
  it('coupe les silences', () => {
    const d = new Float32Array(1000); d.fill(0.5, 200, 600);
    const r = trimSilence(d, 1000, 0.02, 0);
    expect(r.start).toBeCloseTo(0.2);
    expect(r.end).toBeCloseTo(0.599);
    expect(trimSilence(new Float32Array(10), 1000)).toEqual({ start: 0, end: 0 });
  });
  it('export : assez de boucles pour toute la prise', () => {
    expect(loopsToRender({ voice: { takeId: 'a', takes: [{ id: 'a', passes: 4 }] } })).toBe(4);
    expect(loopsToRender({})).toBe(2);
  });
  it('recalage de la prise', () => {
    expect(takeStart(10, 50)).toEqual({ at: 10.05, from: 0 });
    expect(takeStart(10, -20)).toEqual({ at: 10, from: 0.02 });
  });
  it('la voix repart tous les N passages', () => {
    expect([0, 1, 2, 3, 4].map((p) => voiceStartsAt(p, 2))).toEqual([true, false, true, false, true]);
  });
});
