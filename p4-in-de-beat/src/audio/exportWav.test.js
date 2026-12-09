import { describe, it, expect } from 'vitest';
import { songDuration, safeFileName } from './exportWav.js';

describe('export WAV', () => {
  it('2 boucles de 4 mesures à 120 BPM = 16 s', () => expect(songDuration({ bpm: 120 }, 2)).toBe(16));
  it('mode morceau : 6 blocs de 4 mesures à 120 BPM = 48 s', () => expect(songDuration({ bpm: 120, song: { mode: 'song', sections: [1, 2, 3, 4, 5, 6] } })).toBe(48));
  it('nom de fichier propre', () => expect(safeFileName('Mon beat Drill / v2!')).toBe('mon-beat-drill-v2'));
});
