import { describe, it, expect } from 'vitest';
import { songDuration, safeFileName } from './exportWav.js';

describe('export WAV', () => {
  it('2 boucles de 4 mesures à 120 BPM = 16 s', () => expect(songDuration({ bpm: 120 }, 2)).toBe(16));
  it('nom de fichier propre', () => expect(safeFileName('Mon beat Drill / v2!')).toBe('mon-beat-drill-v2'));
});
