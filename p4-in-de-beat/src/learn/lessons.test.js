import { describe, it, expect } from 'vitest';
import { LESSONS, MODULES, exerciseProject, getLesson, nextLesson } from './lessons.js';
import { TERMS } from './glossary.js';
import { isValidProject } from '../store/persistence.js';
import * as ops from '../store/projectOps.js';

describe('leçons', () => {
  it('8 modules, au moins 18 leçons de 3 à 5 min', () => {
    expect(MODULES).toHaveLength(8);
    expect(LESSONS.length).toBeGreaterThanOrEqual(18);
    LESSONS.forEach((l) => expect(l.minutes).toBeGreaterThanOrEqual(3));
    LESSONS.forEach((l) => expect(l.minutes).toBeLessThanOrEqual(5));
  });
  it('chaque mot du lexique cité existe', () => {
    LESSONS.forEach((l) => l.body.join(' ').replace(/\[\[([^|\]]+)/g, (_, id) => { expect(TERMS[id], `${l.id} → ${id}`).toBeTruthy(); return ''; }));
  });
  it('chaque démo produit un projet valide', () => {
    LESSONS.forEach((l) => l.demo.variants.forEach((v) => expect(isValidProject(v.make()), `${l.id} / ${v.label}`).toBe(true)));
  });
  it('chaque exercice a un exercice ou un quiz, et n’est pas déjà réussi au départ', () => {
    LESSONS.forEach((l) => {
      expect(!!l.exercise || !!l.quiz).toBe(true);
      if (l.exercise) { const p = exerciseProject(l); expect(l.exercise.check(p, p), l.id).toBe(false); }
    });
  });
  it('tempo : réussi à 100 BPM', () => {
    const l = getLesson('tempo'); const p = exerciseProject(l);
    expect(l.exercise.check(ops.setBpm(p, 100), p)).toBe(true);
  });
  it('mesure : kick sur les 4 temps + métronome', () => {
    const l = getLesson('mesure'); let p = exerciseProject(l);
    [0, 4, 8, 12].forEach((s) => { p = ops.toggleStep(p, 'kick', s); });
    expect(l.exercise.check(p, p)).toBe(false);
    expect(l.exercise.check(ops.setFlag(p, 'metronome', true), p)).toBe(true);
  });
  it('accords : 3 accords posés', () => {
    const l = getLesson('accords'); let p = exerciseProject(l);
    [0, 16, 32].forEach((s) => { p = ops.addChord(p, 'piano', [57, 60, 64], s, 16); });
    expect(l.exercise.check(p, p)).toBe(true);
  });
  it('drill : snare sur 9 + rafale', () => {
    const l = getLesson('batterie-drill'); let p = exerciseProject(l);
    p = ops.toggleStep(p, 'snare', 8);
    [0, 4, 8, 12].forEach((s) => { p = ops.toggleStep(p, 'hat', s); });
    expect(l.exercise.check(p, p)).toBe(false);
    expect(l.exercise.check(ops.setRoll(p, 'hat', 12, 3), p)).toBe(true);
  });
  it('sidechain : réussi sur la basse', () => {
    const l = getLesson('sidechain'); const p = exerciseProject(l);
    expect(l.exercise.check(ops.setFx(p, 'bass', { sidechain: true }), p)).toBe(true);
  });
  it('leçon suivante', () => {
    expect(nextLesson('tempo').id).toBe('mesure');
    expect(nextLesson(LESSONS.at(-1).id)).toBe(null);
  });
});

// --- V5 S7 : leçons en données + 4 niveaux avec test ---
import { LEVELS, getExerciseSource } from './lessons.js';
import { RULES, OPS, testScore, levelOpen, stepStates, PASS } from './engine.js';
import lessonsData from './data/lessons.json';
import levelsData from './data/levels.json';
import { scaleNotes } from '../music/theory.js';

const solve = {
  debutant: (p) => [4, 12].reduce((a, s) => ops.toggleStep(a, 'snare', s), [0, 8].reduce((a, s) => ops.toggleStep(a, 'kick', s), ops.setBpm(p, 90))),
  intermediaire: (p) => {
    const pitches = scaleNotes(p.scale.root, p.scale.mode, 60, 72).slice(0, 4);
    let q = pitches.reduce((a, pitch, i) => ops.addNote(a, 'synth', { pitch, start: i * 4, length: 2, velocity: 0.8 }), p);
    const bass = q.tracks.find((t) => t.instrument === 'bass');
    q = ops.updateNotes(q, bass.id, [bass.notes[0].id], { slide: true });
    return q;
  },
  avance: (p) => ops.setFx(ops.setFx(ops.addChord(p, 'piano', [57, 60, 64, 67], 0, 16), 'piano', { delay: 0.3 }), 'bass', { sidechain: true }),
  expert: (p) => ops.setFx(ops.setMixer(ops.setMixer(p, 'piano', { pan: -0.5 }), 'hat', { pan: 0.5 }), 'piano', { filter: { on: true, type: 'highpass', freq: 400 } }),
};

describe('S7 : moteur de leçons en données', () => {
  it('les données sont du JSON pur, avec des règles et opérations connues', () => {
    const rules = []; const opsUsed = [];
    const walkEx = (ex) => { ex.steps.forEach((s) => { expect(s.text, 'texte d’étape').toBeTruthy(); expect(s.check.length).toBeGreaterThan(0); rules.push(...s.check); }); opsUsed.push(...(ex.prepare ?? [])); };
    lessonsData.modules.forEach((m) => m.lessons.forEach((l) => { l.demo.variants.forEach((v) => opsUsed.push(...(v.recipe.ops ?? []))); if (l.exercise) walkEx(l.exercise); }));
    levelsData.levels.forEach((lv) => walkEx(lv.test.exercise));
    rules.forEach((r) => expect(RULES[r.t], r.t).toBeTypeOf('function'));
    opsUsed.forEach(([op]) => expect(OPS[op], op).toBeTypeOf('function'));
  });
  it('4 niveaux, chaque leçon dans un seul niveau', () => {
    expect(LEVELS.map((l) => l.title)).toEqual(['Débutant', 'Intermédiaire', 'Avancé', 'Expert']);
    const ids = LEVELS.flatMap((lv) => lv.lessons.map((l) => l.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(MODULES.flatMap((m) => m.lessons).length);
  });
  it('chaque test : 4 questions valides, exercice pas réussi au départ mais faisable', () => {
    LEVELS.forEach((lv) => {
      expect(lv.test.questions).toHaveLength(4);
      lv.test.questions.forEach((q) => { expect(q.answer).toBeLessThan(q.options.length); expect(q.why).toBeTruthy(); });
      const src = getExerciseSource(`test-${lv.id}`);
      expect(src.isTest).toBe(true);
      const p = exerciseProject(src);
      expect(isValidProject(p)).toBe(true);
      expect(src.exercise.check(p, p), lv.id).toBe(false);
      const done = solve[lv.id](p);
      expect(stepStates(done, src.exercise.steps, p), lv.id).toEqual(src.exercise.steps.map(() => true));
    });
  });
  it('note du test : 80 % pour passer, niveaux ouverts un par un', () => {
    const qs = LEVELS[0].test.questions;
    const right = qs.map((q) => q.answer);
    expect(testScore(qs, right, true)).toEqual({ good: 5, total: 5, pct: 100, passed: true });
    expect(testScore(qs, [...right.slice(0, 3), -1], true).passed).toBe(true);
    expect(testScore(qs, right, false).pct).toBe(PASS);
    expect(testScore(qs, [...right.slice(0, 3), -1], false).passed).toBe(false);
    expect(levelOpen(LEVELS, {}, 0)).toBe(true);
    expect(levelOpen(LEVELS, {}, 1)).toBe(false);
    expect(levelOpen(LEVELS, { debutant: { pct: 80 } }, 1)).toBe(true);
    expect(levelOpen(LEVELS, { debutant: { pct: 60 } }, 1)).toBe(false);
  });
  it('étapes cochées une à une (mesure)', () => {
    const l = getLesson('mesure'); const p = exerciseProject(l);
    expect(stepStates(ops.setFlag(p, 'metronome', true), l.exercise.steps, p)).toEqual([true, false]);
  });
});
