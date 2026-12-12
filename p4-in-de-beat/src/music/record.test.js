import { describe, it, expect } from 'vitest';
import { takeNote } from './record.js';

describe('enregistrement en jouant', () => {
  it('arrondit le début au pas le plus proche', () => {
    expect(takeNote(4.4, 6.5, 64)).toEqual({ start: 4, length: 2 });
    expect(takeNote(4.6, 5, 64)).toEqual({ start: 5, length: 1 });
  });
  it('garde au moins un pas', () => expect(takeNote(10, 10.1, 64).length).toBe(1));
  it('suit le retour au début de la boucle', () => expect(takeNote(62, 1, 64)).toEqual({ start: 62, length: 2 }));
  it('se cale sur l’aimant choisi', () => expect(takeNote(5.1, 9, 64, 4).start).toBe(4));
  it('ne commence jamais après la fin', () => expect(takeNote(63.8, 64.5, 64).start).toBe(0));
});
