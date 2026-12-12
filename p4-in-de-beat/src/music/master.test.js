import { describe, it, expect } from 'vitest';
import { masterVolOf, transposeOf, shiftPitch, masterVolText, transposeText } from './master.js';
import * as ops from '../store/projectOps.js';

describe('réglages généraux', () => {
  it('valeurs par défaut et bornes', () => {
    expect(masterVolOf({})).toBe(1);
    expect(masterVolOf({ masterVol: 3 })).toBe(1.25);
    expect(transposeOf({})).toBe(0);
    expect(transposeOf({ transpose: 20 })).toBe(12);
    expect(transposeOf({ transpose: -4.4 })).toBe(-4);
  });
  it('décale les notes sans sortir du MIDI', () => {
    expect(shiftPitch(60, { transpose: 3 })).toBe(63);
    expect(shiftPitch(126, { transpose: 5 })).toBe(127);
    expect(shiftPitch(null, { transpose: 5 })).toBe(null);
  });
  it('textes', () => {
    expect(masterVolText(1)).toBe('+0.0 dB');
    expect(masterVolText(0.5)).toBe('−6.0 dB');
    expect(transposeText(-2)).toBe('−2 demi-tons');
    expect(transposeText(0)).toBe('0 demi-ton');
  });
  it('op setMaster borne les valeurs', () => {
    const p = ops.setMaster({ bpm: 90 }, { masterVol: 9, transpose: -30 });
    expect(p.masterVol).toBe(1.25);
    expect(p.transpose).toBe(-12);
  });
});
