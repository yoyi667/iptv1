import { describe, it, expect } from 'vitest';
import { vocoderBands, vocoderTrack } from './vocoderMath.js';
import { DEFAULT_FX } from '../store/migrate.js';

describe('S3e : vocoder', () => {
  it('12 bandes de 140 Hz à 6 kHz, de plus en plus écartées', () => {
    const b = vocoderBands();
    expect(b).toHaveLength(12);
    expect([b[0], b[11]]).toEqual([140, 6000]);
    expect(b[1] - b[0]).toBeLessThan(b[11] - b[10]);
  });
  it('porteuse : la piste choisie, sinon la 1re piste mélodique hors basse', () => {
    const tracks = [{ id: 'b', instrument: 'bass' }, { id: 'p', instrument: 'piano' }];
    expect(vocoderTrack({ tracks, voice: { fx: {} } })).toBe('p');
    expect(vocoderTrack({ tracks, voice: { fx: { vocoderTrack: 'b' } } })).toBe('b');
    expect(vocoderTrack({ tracks, voice: { fx: { vocoderTrack: 'gone' } } })).toBe('p');
    expect(vocoderTrack({ tracks: [], voice: null })).toBeNull();
  });
  it('effet coupé par défaut', () => {
    expect(DEFAULT_FX().vocoder).toBe(0);
  });
});
