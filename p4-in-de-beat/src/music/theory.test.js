import { describe, it, expect } from 'vitest';
import { isInScale, chordsInScale, scaleNotes, midiToName, snapToScale } from './theory.js';
import { STYLES, createStarterProject } from './styles.js';

describe('théorie', () => {
  it('Do# n’est pas dans Do mineur', () => expect(isInScale(61, 'C', 'minor')).toBe(false));
  it('Mib est dans Do mineur', () => expect(isInScale(63, 'C', 'minor')).toBe(true));
  it('premier accord de La mineur = La Do Mi', () => expect(chordsInScale('A', 'minor')[0].notes).toEqual([69, 72, 76]));
  it('7 accords par gamme', () => expect(chordsInScale('C', 'major')).toHaveLength(7));
  it('label français', () => expect(chordsInScale('A', 'minor')[0].label).toBe('Lam'));
  it('notes de gamme sur une octave', () => expect(scaleNotes('C', 'major', 60, 71)).toEqual([60, 62, 64, 65, 67, 69, 71]));
  it('nom de note', () => expect(midiToName(60)).toBe('Do4'));
  it('aimant gamme', () => expect(isInScale(snapToScale(61, 'C', 'minor'), 'C', 'minor')).toBe(true));
});

describe('styles', () => {
  it('6 styles', () => expect(STYLES.map((s) => s.id)).toEqual(['drill', 'rnb', 'rapfr', 'rapus', 'reggaeton', 'shatta']));
  it('drill à 142 BPM', () => expect(createStarterProject('drill').bpm).toBe(142));
  it.each(STYLES.map((s) => s.id))('%s : 6 pistes batterie de 16 pas + 4 pistes mélodiques', (id) => {
    const p = createStarterProject(id);
    expect(p.drums).toHaveLength(6);
    p.drums.forEach((d) => expect(d.steps).toHaveLength(16));
    expect(p.tracks.map((t) => t.instrument)).toEqual(['piano', 'synth', 'bass', 'guitar']);
    p.tracks.flatMap((t) => t.notes).forEach((n) => expect(isInScale(n.pitch, p.scale.root, p.scale.mode)).toBe(true));
  });
});
