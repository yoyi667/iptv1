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
