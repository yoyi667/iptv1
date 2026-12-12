import { describe, it, expect } from 'vitest';
import { loopRangeOf, launchAt, nextRaw, defaultSong } from './song.js';
import * as ops from '../store/projectOps.js';

const songP = (extra = {}) => ({ song: { ...defaultSong(), mode: 'song' }, ...extra }); // 6 blocs de 4 mesures = 24 mesures

describe('zone de boucle du morceau', () => {
  it('rien en mode Boucle ou sans zone', () => {
    expect(loopRangeOf({ song: defaultSong(), loopRange: [1, 2] })).toBe(null);
    expect(loopRangeOf(songP())).toBe(null);
  });
  it('borne la zone au morceau', () => {
    expect(loopRangeOf(songP({ loopRange: [4, 8] }))).toEqual([4, 8]);
    expect(loopRangeOf(songP({ loopRange: [20, 99] }))).toEqual([20, 24]);
    expect(loopRangeOf(songP({ loopRange: [5, 5] }))).toEqual([5, 6]);
    expect(loopRangeOf(songP({ loopRange: [0, 24] }))).toBe(null);
  });
  it('op setLoopRange', () => {
    expect(ops.setLoopRange(songP(), [3, 2]).loopRange).toEqual([3, 4]);
    expect(ops.setLoopRange(songP({ loopRange: [1, 2] }), null).loopRange).toBe(null);
  });
});

describe('lancement quantifié', () => {
  it('tout de suite, à la prochaine mesure, aux 2 prochaines', () => {
    expect(launchAt(5, 0, 16, 384)).toBe(6);
    expect(launchAt(5, 1, 16, 384)).toBe(16);
    expect(launchAt(16, 1, 16, 384)).toBe(32);
    expect(launchAt(20, 2, 16, 384)).toBe(32);
    expect(launchAt(40, 2, 16, 384)).toBe(64);
    expect(launchAt(383, 1, 16, 384)).toBe(0);
  });
  it('pas suivant : saut, zone de boucle, sinon rien', () => {
    expect(nextRaw(16, { jump: { at: 16, to: 128 }, total: 384 })).toEqual({ raw: 128, jumped: true });
    expect(nextRaw(128, { range: [4, 8], bar: 16, total: 384 })).toEqual({ raw: 64, jumped: false });
    expect(nextRaw(0, { range: [20, 24], bar: 16, total: 384 })).toEqual({ raw: 320, jumped: false });
    expect(nextRaw(70, { range: [4, 8], bar: 16, total: 384 })).toEqual({ raw: 70, jumped: false });
  });
});
