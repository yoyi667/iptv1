import { describe, it, expect } from 'vitest';
import { shape, softClipCurve, CEILING } from './softClip.js';

describe('écrêteur doux de la sortie', () => {
  it('laisse passer le son normal sans le changer', () => {
    expect(shape(0.5)).toBe(0.5);
    expect(shape(-0.3)).toBe(-0.3);
  });
  it('ne dépasse jamais le plafond, même très fort', () => {
    for (const x of [0.9, 1, 2, 10, 1000]) {
      expect(shape(x)).toBeLessThanOrEqual(CEILING);
      expect(shape(-x)).toBe(-shape(x));
    }
    expect(CEILING).toBeLessThan(1);
  });
  it('courbe croissante, symétrique, bornée', () => {
    const c = softClipCurve(1025, 2);
    for (let i = 1; i < c.length; i++) expect(c[i]).toBeGreaterThanOrEqual(c[i - 1]);
    expect(c[512]).toBeCloseTo(0, 6);
    expect(c[0]).toBeCloseTo(-c[1024], 6);
    expect(Math.max(...c.map(Math.abs))).toBeLessThanOrEqual(CEILING);
    // entrée 0,25 de la courbe = 0,5 en vrai signal (pré-gain 1/2) → sortie 0,5, inchangée
    expect(c[512 + 128]).toBeCloseTo(0.5, 3);
  });
});
