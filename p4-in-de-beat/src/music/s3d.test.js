import { describe, it, expect } from 'vitest';
import { AUTO_PARAMS, AUTO_POINTS, autoStart, autoOf, tempoAt, bpmAt, tempoChange, loopSeconds } from './automation.js';
import * as ops from '../store/projectOps.js';
import { createStarterProject } from './styles.js';
import { buildMidi } from '../audio/exportMidi.js';

const curve = (v) => Array(AUTO_POINTS).fill(v);

describe('S3d : automation des effets et du tempo', () => {
  it('5 réglages : volume, filtre, reverb, écho, tempo', () => {
    expect(AUTO_PARAMS.map((a) => a.id)).toEqual(['volume', 'filter', 'reverb', 'delay', 'tempo']);
    const t = { fx: { reverb: 0.3, delay: 0 } };
    expect([autoStart('volume', t), autoStart('reverb', t), autoStart('delay', t), autoStart('tempo', t)]).toEqual([1, 0.3, 0, 0.5]);
  });
  it('tempo : le milieu = le tempo du projet, de 75 % à 125 %', () => {
    expect([tempoAt(100, 0), tempoAt(100, 0.5), tempoAt(100, 1)]).toEqual([75, 100, 125]);
    expect(tempoAt(190, 1)).toBe(200); // reste jouable
  });
  it('tempo au fil de la boucle : un changement par point, rien sans courbe', () => {
    const p = { bpm: 100 };
    expect(bpmAt(p, 9)).toBe(100);
    expect(tempoChange(p, 0)).toBeNull();
    const q = { bpm: 100, auto: { tempo: curve(0.5).map((v, i) => (i === 2 ? 1 : v)) } };
    expect(bpmAt(q, 8)).toBe(125);
    expect(tempoChange(q, 8)).toBe(125);
    expect(tempoChange(q, 9)).toBeNull(); // pas un début de point
    expect(tempoChange({ ...q, meter: '3/4' }, 6)).toBe(125); // 3/4 : un point toutes les 3 cases
  });
  it('durée d’une boucle : suit la mesure et la courbe de tempo', () => {
    expect(loopSeconds({ bpm: 120 })).toBeCloseTo(8);
    expect(loopSeconds({ bpm: 120, meter: '3/4' })).toBeCloseTo(6);
    expect(loopSeconds({ bpm: 120, auto: { tempo: curve(1) } })).toBeCloseTo(6.4);
  });
  it('opérations : la courbe de tempo appartient au projet, pas à une piste', () => {
    const p = createStarterProject('rapfr');
    const id = p.tracks[0].id;
    const a = ops.setAutoPoint(p, id, 'tempo', 3, 0.8);
    expect(a.auto.tempo).toHaveLength(AUTO_POINTS);
    expect(a.auto.tempo[3]).toBe(0.8);
    expect(a.auto.tempo[0]).toBe(0.5);
    expect(a.tracks[0].auto?.tempo).toBeUndefined();
    expect(autoOf(a, a.tracks[0], 'tempo')).toBe(a.auto.tempo);
    expect(ops.clearAuto(a, id, 'tempo').auto.tempo).toBeUndefined();
    const r = ops.setAutoPoint(p, id, 'reverb', 0, 0.9);
    expect(r.tracks[0].auto.reverb[1]).toBe(autoStart('reverb', p.tracks[0]));
  });
  it('MIDI : les changements de tempo sont écrits', () => {
    const p = { ...createStarterProject('rapfr'), bpm: 100, auto: { tempo: curve(0.5).map((v, i) => (i === 8 ? 1 : v)) } };
    const bpms = buildMidi(p).header.tempos.map((t) => Math.round(t.bpm));
    expect(bpms).toContain(125);
    expect(bpms[0]).toBe(100);
  });
});

describe('armer l’automation : point sous la tête de lecture', () => {
  it('donne le bon point sur 16', async () => {
    const { autoIndex } = await import('./automation.js');
    expect(autoIndex(0, 64)).toBe(0);
    expect(autoIndex(5, 64)).toBe(1);
    expect(autoIndex(63.9, 64)).toBe(15);
    expect(autoIndex(47, 48)).toBe(15);
    expect(autoIndex(64, 64)).toBe(0);
  });
});
