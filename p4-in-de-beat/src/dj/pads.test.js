import { describe, it, expect } from 'vitest';
import { makeLoop, sliceAt } from './math.js';
import { PAD_LOOPS, PITCH_STEPS, activeFx } from './padModes.js';

describe('pads des platines (S4b)', () => {
  it('boucle de ¼ de temps calée sur la grille et contenant la position', () => {
    const l = makeLoop(1.3, 0.25, 120, 0);
    expect(l.start).toBeCloseTo(1.25);
    expect(l.end).toBeCloseTo(1.375);
  });
  it('boucle de 4 temps calée sur le temps (inchangé)', () => {
    const l = makeLoop(1.3, 4, 120, 0);
    expect(l.start).toBeCloseTo(1);
    expect(l.end).toBeCloseTo(3);
  });
  it('slicer : numéro de la tranche jouée (8 tranches)', () => {
    const loop = { start: 2, end: 6, beats: 8 };
    expect(sliceAt(2.01, loop)).toBe(0);
    expect(sliceAt(3.1, loop)).toBe(2);
    expect(sliceAt(5.99, loop)).toBe(7);
    expect(sliceAt(9, null)).toBe(-1);
  });
  it('8 tailles de boucle et 8 hauteurs pour les pads', () => {
    expect(PAD_LOOPS).toEqual([0.25, 0.5, 1, 2, 4, 8, 16, 32]);
    expect(PITCH_STEPS).toHaveLength(8);
    expect(PITCH_STEPS).toContain(0);
  });
  it('activeFx garde les effets allumés, dans l’ordre des emplacements', () => {
    expect(activeFx([{ kind: 'echo' }, { kind: null }, { kind: 'reverb' }])).toEqual([0, 2]);
  });
});
