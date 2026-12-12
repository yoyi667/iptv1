import { describe, it, expect } from 'vitest';
import { PIECES, GROUPS, getPiece } from './pieces.js';
import { makeRun, press, sweep, gate, guide, score, starsFor, passages, pieceKeys, pieceBars, secPerBeat, isOver, countsForRecord, WINDOW } from './trainer.js';
import { pcKeys } from '../instruments/keyboard.js';

const play = (run, spb, offset = 0) => { run.notes.forEach((x) => press(run, x.n, x.t + offset / spb, spb)); return run; };

describe('morceaux (données)', () => {
  it('chaque morceau est valide, trié et jouable au clavier PC sans changer d’octave', () => {
    const ids = new Set();
    for (const p of PIECES) {
      expect(ids.has(p.id)).toBe(false); ids.add(p.id);
      expect(['piano', 'synth', 'bass']).toContain(p.sound);
      expect(p.bpm).toBeGreaterThan(40);
      const ts = p.notes.map(([t]) => t);
      expect(ts).toEqual([...ts].sort((a, b) => a - b));
      const pc = pcKeys(pieceKeys(p).base);
      p.notes.forEach(([, n, d]) => { expect(pc.has(n)).toBe(true); expect(d).toBeGreaterThan(0); });
    }
    expect(GROUPS.flatMap((g) => g.pieces)).toHaveLength(PIECES.length);
    expect(PIECES.length).toBeGreaterThanOrEqual(10);
  });
  it('piano affiché : de Do à Do, au moins 2 octaves, contient toutes les notes', () => {
    for (const p of PIECES) {
      const { lo, hi } = pieceKeys(p);
      expect(lo % 12).toBe(0); expect(hi % 12).toBe(0); expect(hi - lo).toBeGreaterThanOrEqual(24);
      p.notes.forEach(([, n]) => { expect(n).toBeGreaterThanOrEqual(lo); expect(n).toBeLessThanOrEqual(hi); });
    }
  });
});

describe('moteur d’entraînement', () => {
  const piece = getPiece('clair-de-lune');
  const spb = secPerBeat(piece, 100);

  it('tout joué pile à temps = 100 %, 3 étoiles', () => {
    const s = score(play(makeRun(piece), spb));
    expect(s).toMatchObject({ justesse: 100, rythme: 100, pct: 100, stars: 3, wrong: 0 });
  });

  it('en retard de 0,2 s : justesse 100 %, rythme plus bas', () => {
    const s = score(play(makeRun(piece), spb, 0.2));
    expect(s.justesse).toBe(100);
    expect(s.rythme).toBeLessThan(70);
    expect(s.rythme).toBeGreaterThan(30);
  });

  it('trop tard (au-delà de la fenêtre) = fausse note, puis la note passe en ratée', () => {
    const run = makeRun(piece);
    const mi = run.notes.find((x) => x.n === 64); // le Mi du temps 4, seul de sa hauteur alentour
    expect(press(run, mi.n, mi.t + (WINDOW + 0.1) / spb, spb).verdict).toBe('fausse');
    expect(sweep(run, mi.t + 1, spb).length).toBeGreaterThan(0);
    expect(mi.state).toBe('miss');
  });

  it('mauvaise touche = fausse note qui fait baisser la justesse', () => {
    const run = play(makeRun(piece), spb);
    press(run, 61, 3, spb); press(run, 61, 5, spb);
    expect(score(run).justesse).toBeLessThan(100);
  });

  it('mode attente : la lecture s’arrête sur la note suivante et repart quand elle est jouée', () => {
    const run = makeRun(piece, { wait: true });
    expect(gate(run, 5)).toBe(0);
    expect(guide(run, 0)).toEqual([60]);
    expect(press(run, 62, 0, spb).verdict).toBe('fausse');
    expect(press(run, 60, 0, spb).verdict).toBe('parfait');
    expect(gate(run, 5)).toBe(1);
    expect(press(run, 60, 0.1, spb).verdict).toBe('parfait'); // jouée en avance : compte quand même
    expect(gate(run, 5)).toBe(2);
    expect(press(run, 60, -2, spb).verdict).toBe('fausse'); // jamais pendant le décompte
    expect(sweep(run, 20, spb)).toEqual([]); // rien n'est jamais raté en mode attente
    const s = score(run);
    expect(s.rythme).toBeNull();
  });

  it('accords : chaque note de l’accord se joue, dans n’importe quel ordre', () => {
    const p = getPiece('accords-4');
    const run = makeRun(p, { wait: true });
    expect(guide(run, 0).sort()).toEqual([57, 60, 64]);
    [64, 57].forEach((n) => press(run, n, 0, 1));
    expect(gate(run, 3)).toBe(0); // il manque encore une note
    press(run, 60, 0, 1);
    expect(gate(run, 3)).toBe(3);
  });

  it('passages de 2 mesures et boucle : notes ramenées au début du passage', () => {
    const list = passages(piece);
    expect(list[0].id).toBe('all');
    expect(list.map((x) => x.label)).toContain('Mesures 3 et 4');
    const run = makeRun(piece, { from: 2, to: 4 });
    expect(run.len).toBe(8);
    expect(run.notes[0].t).toBe(0);
    expect(run.notes.every((x) => x.t < 8)).toBe(true);
    expect(isOver(run, 7.9)).toBe(false);
    expect(isOver(run, 8)).toBe(true);
  });

  it('ralenti : 50 % = deux fois plus de temps par temps', () => {
    expect(secPerBeat(piece, 50)).toBeCloseTo(2 * secPerBeat(piece, 100));
    expect(pieceBars(piece)).toBe(8);
  });

  it('étoiles et record', () => {
    expect([0, 49, 50, 74, 75, 89, 90, 100].map(starsFor)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
    expect(countsForRecord({ passage: 'all', speed: 100, wait: false })).toBe(true);
    expect(countsForRecord({ passage: 'all', speed: 80, wait: false })).toBe(false);
    expect(countsForRecord({ passage: 'all', speed: 100, wait: true })).toBe(false);
    expect(countsForRecord({ passage: '2', speed: 100, wait: false })).toBe(false);
  });
});
