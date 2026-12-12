import { describe, it, expect } from 'vitest';
import { stemGroups, packStems, STEMS } from './stems.js';

describe('séparation des pistes', () => {
  it('range les pistes P4 en batterie, basse, voix et mélodies', () => {
    const p = { drums: [{ id: 'kick' }, { id: 'snare' }], tracks: [{ id: 'b', instrument: 'bass' }, { id: 's', instrument: 'synth' }, { id: 'v', instrument: 'violin' }] };
    const [d, b, m] = stemGroups(p);
    expect([...d]).toEqual(['kick', 'snare', 'tag']);
    expect([...b]).toEqual(['b']);
    expect([...m]).toEqual(['s', 'v', 'voice']);
    expect(STEMS.map((s) => s.id)).toEqual(['drums', 'bass', 'melody']);
  });
  it('range 3 sons stéréo dans 6 canaux à la même longueur', () => {
    const a = (n, v) => new Float32Array(n).fill(v);
    const out = packStems([[a(5, 1), a(5, 2)], [a(4, 3), a(4, 4)], [a(6, 5)]]);
    expect(out.length).toBe(6);
    expect(out.every((c) => c.length === 4)).toBe(true);
    expect([...out.map((c) => c[0])]).toEqual([1, 2, 3, 4, 5, 5]);
  });
});
