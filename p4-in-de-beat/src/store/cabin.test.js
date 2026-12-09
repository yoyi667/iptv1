import { describe, it, expect } from 'vitest';
import * as ops from './projectOps.js';
import { createStarterProject } from '../music/styles.js';
import { audibleIds } from '../audio/schedule.js';
import { isValidProject } from './persistence.js';

const take = (id) => ({ id, name: `Prise ${id}`, trim: 0.1, offset: 0, passes: 2, createdAt: 1 });

describe('mode cabine', () => {
  it('une prise crée la piste Voix et la choisit', () => {
    const p = ops.addTake(createStarterProject('drill'), take('a'));
    expect(p.voice.takeId).toBe('a');
    expect(p.voice.fx.reverb).toBeGreaterThan(0);
    expect(isValidProject(p)).toBe(true);
  });
  it('retirer la prise choisie choisit la précédente', () => {
    let p = ops.addTake(ops.addTake(createStarterProject('drill'), take('a')), take('b'));
    p = ops.removeTake(p, 'b');
    expect(p.voice.takeId).toBe('a');
    expect(ops.removeTake(p, 'a').voice.takeId).toBe(null);
  });
  it('recalage borné à ±300 ms', () => {
    const p = ops.setTakeOffset(ops.addTake(createStarterProject('rnb'), take('a')), 'a', 900);
    expect(p.voice.takes[0].offset).toBe(300);
  });
  it('volume, effets et solo de la voix', () => {
    let p = ops.addTake(createStarterProject('rnb'), take('a'));
    p = ops.setFx(ops.setMixer(p, 'voice', { volume: 0.5, solo: true }), 'voice', { delay: 0.3 });
    expect(p.voice.volume).toBe(0.5);
    expect(p.voice.fx.delay).toBe(0.3);
    expect([...audibleIds(p)]).toEqual(['voice']);
  });
  it('tag : réglages par défaut puis modifiés', () => {
    expect(ops.setTag(createStarterProject('rnb'), { on: true }).tag).toEqual({ on: true, volume: 0.9 });
  });
});
