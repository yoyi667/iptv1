import { describe, it, expect } from 'vitest';
import { pianoLayout, pcKeys, pianoWindow, octaveChoices, noteLabel, noteFull, PADS16, PAD_KEYS, octaveShift } from './keyboard.js';
import { LABELS } from './input.js';
import { DRUM_VOICES } from '../music/styles.js';

describe('S6 : piano en grand', () => {
  it('place blanches et noires (Do3 à Do4)', () => {
    const { keys, whites } = pianoLayout(48, 60);
    expect(whites).toBe(8);
    expect(keys.filter((k) => k.black)).toHaveLength(5);
    expect(keys.find((k) => k.midi === 49)).toEqual({ midi: 49, black: true, at: 1 });
    expect(keys.find((k) => k.midi === 60)).toEqual({ midi: 60, black: false, at: 7 });
  });
  it('zone du clavier PC : 17 touches à partir de la base', () => {
    const m = pcKeys(60);
    expect(m.size).toBe(17);
    expect(m.get(60)).toBe('KeyA');
    expect(m.get(61)).toBe('KeyW');
    expect(m.get(76)).toBe('Semicolon');
  });
  it('fenêtre de n octaves centrée sur le clavier PC, sans sortir de la tessiture', () => {
    expect(pianoWindow(4, 3, [24, 108])).toEqual({ lo: 48, hi: 84, n: 3, max: 7 });
    expect(pianoWindow(8, 3, [24, 108])).toEqual({ lo: 72, hi: 108, n: 3, max: 7 });
    expect(pianoWindow(4, 7, [24, 108])).toEqual({ lo: 24, hi: 108, n: 7, max: 7 });
    expect(pianoWindow(4, 7, [36, 96])).toEqual({ lo: 36, hi: 96, n: 5, max: 5 });
    expect(pianoWindow(3, 3, [40, 82]).max).toBe(4);
  });
  it('choix d’octaves selon la tessiture', () => {
    expect(octaveChoices(7)).toEqual([2, 3, 5, 7]);
    expect(octaveChoices(5)).toEqual([2, 3, 5]);
    expect(octaveChoices(4)).toEqual([2, 3, 4]);
    expect(octaveChoices(2)).toEqual([2]);
  });
  it('noms Do Ré Mi ou C D E', () => {
    expect(noteLabel(61, 'en')).toBe('C#');
    expect(noteLabel(64, 'fr')).toBe('Mi');
    expect(noteFull(60, 'fr')).toBe('Do4');
    expect(noteFull(57, 'en')).toBe('A3');
  });
  it('W / X change d’octave dans les limites', () => {
    expect(octaveShift('KeyZ')).toBe(-1);
    expect(octaveShift('KeyX')).toBe(1);
    expect(octaveShift('KeyA')).toBe(0);
  });
});

describe('S6 : pads 4×4', () => {
  it('16 pads, 16 touches, tous reliés à une voix du studio', () => {
    expect(PADS16).toHaveLength(16);
    expect(new Set(PADS16.map((p) => p.id)).size).toBe(16);
    expect(new Set(PAD_KEYS).size).toBe(16);
    const voices = DRUM_VOICES.map((v) => v.id);
    PADS16.forEach((p) => { expect(voices).toContain(p.voice); expect(p.vel).toBeGreaterThan(0); });
    DRUM_VOICES.forEach((v) => expect(PADS16.find((p) => p.id === v.id)?.sound).toBe(v.id));
  });
  it('chaque touche a sa lettre en AZERTY et QWERTY', () => {
    for (const code of [...PAD_KEYS, 'KeyZ', 'KeyX']) { expect(LABELS.azerty[code]).toBeTruthy(); expect(LABELS.qwerty[code]).toBeTruthy(); }
    expect(LABELS.azerty.KeyQ).toBe('A');
    expect(LABELS.azerty.KeyZ).toBe('W');
  });
});
