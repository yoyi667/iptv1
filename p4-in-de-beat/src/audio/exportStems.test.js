import { describe, it, expect } from 'vitest';
import { stemList, stemFileName, readme } from './exportStems.js';
import { createStarterProject } from '../music/styles.js';
import * as ops from '../store/projectOps.js';

describe('pistes séparées', () => {
  it('une piste par son qui joue, dans l’ordre du studio', () => {
    const p = createStarterProject('drill');
    const ids = stemList(p).map((s) => s.id);
    const playing = [...p.drums.filter((d) => d.steps.some(Boolean)), ...p.tracks.filter((t) => t.notes.length)].map((t) => t.id);
    expect(ids).toEqual(playing);
  });
  it('pistes muettes ou vides écartées, solo respecté', () => {
    const p = createStarterProject('drill');
    expect(stemList(ops.setMixer(p, 'kick', { mute: true })).map((s) => s.id)).not.toContain('kick');
    expect(stemList(ops.setMixer(p, 'snare', { solo: true })).map((s) => s.id)).toEqual(['snare']);
  });
  it('voix et tag seulement s’ils existent', () => {
    const p = ops.setTag(ops.addTake(createStarterProject('rnb'), { id: 'a', name: 'Prise 1', trim: 0, offset: 0, passes: 1, createdAt: 1 }), { on: true });
    expect(stemList(p).map((s) => s.id)).not.toContain('voice');
    expect(stemList(p, { hasVoice: true, hasTag: true }).map((s) => s.id).slice(-2)).toEqual(['voice', 'tag']);
  });
  it('noms de fichiers et notice', () => {
    expect(stemFileName(0, 'Charley ouvert')).toBe('01-charley-ouvert.wav');
    const p = createStarterProject('drill');
    expect(readme(p, ['mix.wav'])).toContain(`${p.bpm} BPM`);
  });
});
