import { describe, it, expect } from 'vitest';
import { eqDb, scratchRate } from './math.js';
import { detectKey } from './keyDetect.js';
import { keyName } from './library.js';

/** Son de test : des sinus (fréquences en Hz, poids) pendant `sec` secondes. */
const tones = (list, sec = 4, sr = 44100) => {
  const out = new Float32Array(sec * sr);
  list.forEach(([f, w]) => { for (let i = 0; i < out.length; i += 1) out[i] += w * Math.sin((2 * Math.PI * f * i) / sr); });
  return out;
};
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

describe('S4c : coupure d’EQ', () => {
  it('bande coupée = silence, sinon la valeur du bouton', () => {
    expect(eqDb(3, true)).toBe(-60);
    expect(eqDb(3, false)).toBe(3);
    expect(eqDb(-24, false)).toBe(-60); // bouton tout à gauche = coupé aussi
  });
});

describe('S4c : scratch', () => {
  it('la vitesse suit la main, dans les deux sens, plafonnée', () => {
    expect(scratchRate(0.05, 0.05)).toBeCloseTo(1);
    expect(scratchRate(-0.02, 0.01)).toBeCloseTo(-2);
    expect(scratchRate(1, 0.01)).toBe(4);
    expect(scratchRate(-1, 0.01)).toBe(-4);
    expect(scratchRate(0, 0.02)).toBe(0);
    expect(scratchRate(0.0001, 0.02)).toBe(0); // main presque immobile = son arrêté
  });
});

describe('S4c : tonalité des fichiers', () => {
  it('La mineur : accord La-Do-Mi avec Ré et Sol en fond', () => {
    const k = detectKey(tones([[hz(57), 1], [hz(60), 0.8], [hz(64), 0.8], [hz(69), 0.5], [hz(62), 0.25], [hz(67), 0.2]]), 44100);
    expect(k).toEqual(expect.objectContaining({ root: 'A', mode: 'minor' }));
    expect(keyName(k)).toBe('La mineur');
  });
  it('Do majeur : accord Do-Mi-Sol avec Fa et Si en fond', () => {
    const k = detectKey(tones([[hz(60), 1], [hz(64), 0.8], [hz(67), 0.8], [hz(72), 0.5], [hz(65), 0.25], [hz(71), 0.2]]), 44100);
    expect(k).toEqual(expect.objectContaining({ root: 'C', mode: 'major' }));
  });
  it('silence : pas de tonalité', () => {
    expect(detectKey(new Float32Array(44100 * 2), 44100)).toBeNull();
  });
});
