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
import { RULES, OPS, testScore, levelOpen, stepStates, PASS, chordStarts } from './engine.js';
import { setDrum } from './demos.js';
import lessonsData from './data/lessons.json';
import levelsData from './data/levels.json';
import { scaleNotes } from '../music/theory.js';
import { getPiece } from '../train/pieces.js';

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
  it('chaque test : au moins 4 questions valides, exercice pas réussi au départ mais faisable', () => {
    LEVELS.forEach((lv) => {
      expect(lv.test.questions.length).toBeGreaterThanOrEqual(4);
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
    const qs = LEVELS[0].test.questions.slice(0, 4); // 4 questions + l'exercice
    const right = qs.map((q) => q.answer);
    expect(testScore(qs, right, true)).toEqual({ good: 5, total: 5, pct: 100, passed: true });
    const deb = LEVELS[0].test.questions; // Débutant : 7 questions + l'exercice
    const debRight = deb.map((q) => q.answer);
    expect(testScore(deb, debRight, false)).toEqual({ good: 7, total: 8, pct: 88, passed: true });
    expect(testScore(deb, [...debRight.slice(0, 5), -1, -1], true).passed).toBe(false);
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

describe('S9 : leçons du niveau Débutant', () => {
  const withNotes = (p, track, list) => ({ ...p, tracks: p.tracks.map((t) => (t.id === track ? { ...t, notes: list.map(([pitch, start, length = 2], i) => ({ id: `n${i}`, pitch, start, length, velocity: 0.8, slide: false })) } : t)) });
  const ex = (id) => { const l = getLesson(id); const p = exerciseProject(l); return { l, p }; };

  it('13 leçons Débutant : notes, basse, mélodie, mixage, mastering, DJ', () => {
    const deb = LEVELS[0].lessons.map((l) => l.id);
    expect(deb).toHaveLength(13);
    ['notes-piano', 'basse-808', 'melodie-maison', 'muet-solo', 'mastering-base', 'dj-platines'].forEach((id) => expect(deb).toContain(id));
    expect(LEVELS[0].test.questions).toHaveLength(7);
  });
  it('notes du piano : 5 notes différentes qui montent', () => {
    const { l, p } = ex('notes-piano');
    expect(l.exercise.check(withNotes(p, 'piano', [[60, 0], [62, 2], [64, 4], [65, 6], [67, 8]]), p)).toBe(true);
    expect(l.exercise.check(withNotes(p, 'piano', [[67, 0], [65, 2], [64, 4], [62, 6], [60, 8]]), p)).toBe(false); // descend
    expect(l.exercise.check(withNotes(p, 'piano', [[60, 0], [62, 0], [64, 4], [65, 6], [67, 8]]), p)).toBe(false); // deux en même temps
    expect(stepStates(withNotes(p, 'piano', [[67, 0], [65, 2], [64, 4], [62, 6], [60, 8]]), l.exercise.steps, p)).toEqual([true, false]);
  });
  it('basse 808 : 4 notes dans la gamme, dont une sur la case 1', () => {
    const { l, p } = ex('basse-808');
    expect(l.exercise.check(withNotes(p, 'bass', [[45, 0], [45, 6], [41, 16], [43, 32]]), p)).toBe(true);
    expect(l.exercise.check(withNotes(p, 'bass', [[45, 2], [45, 6], [41, 16], [43, 32]]), p)).toBe(false); // rien sur la case 1
    expect(l.exercise.check(withNotes(p, 'bass', [[46, 0], [45, 6], [41, 16], [43, 32]]), p)).toBe(false); // La# hors gamme
  });
  it('première mélodie : 4 à 8 notes, finit sur la tonique', () => {
    const { l, p } = ex('melodie-maison');
    expect(l.exercise.check(withNotes(p, 'synth', [[76, 0], [74, 4], [72, 8], [69, 12]]), p)).toBe(true);
    expect(l.exercise.check(withNotes(p, 'synth', [[76, 0], [74, 4], [72, 8], [71, 12]]), p)).toBe(false); // finit sur Si
    expect(l.exercise.check(withNotes(p, 'synth', [[72, 0], [74, 2], [76, 4], [74, 6], [72, 8], [71, 10], [72, 12], [74, 14], [69, 16]]), p)).toBe(false); // 9 notes
  });
  it('muet / solo : basse muette + piano en solo', () => {
    const { l, p } = ex('muet-solo');
    const muted = ops.setMixer(p, 'bass', { mute: true });
    expect(stepStates(muted, l.exercise.steps, p)).toEqual([true, false]);
    expect(l.exercise.check(ops.setMixer(muted, 'piano', { solo: true }), p)).toBe(true);
  });
  it('liens « S’entraîner » : morceaux existants ; platines pour le DJ', () => {
    const withPractice = LESSONS.filter((l) => l.practice);
    expect(withPractice.length).toBeGreaterThanOrEqual(8);
    withPractice.forEach((l) => (l.practice.piece ? expect(getPiece(l.practice.piece), l.id).toBeTruthy() : expect(l.practice.to).toBe('/dj')));
  });
});

describe('S10 : leçons du niveau Intermédiaire', () => {
  const withNotes = (p, track, list) => ({ ...p, tracks: p.tracks.map((t) => (t.id === track ? { ...t, notes: list.map(([pitch, start, length = 2], i) => ({ id: `n${i}`, pitch, start, length, velocity: 0.8, slide: false })) } : t)) });
  const ex = (id) => { const l = getLesson(id); const p = exerciseProject(l); return { l, p }; };

  it('13 leçons Intermédiaire et 7 questions', () => {
    const mid = LEVELS[1].lessons.map((l) => l.id);
    expect(mid).toHaveLength(13);
    ['groove', 'tonalite', 'basse-accords', 'pont-entrees', 'automation', 'mastering-fort', 'dj-eq', 'dj-transitions'].forEach((id) => expect(mid).toContain(id));
    expect(LEVELS[1].test.questions).toHaveLength(7);
  });
  it('groove : charley sur les contretemps + note fantôme de snare', () => {
    const { l, p } = ex('groove');
    const hat = setDrum(p, 'hat', [2, 6, 10, 14]);
    expect(stepStates(hat, l.exercise.steps, p)).toEqual([true, false]);
    expect(l.exercise.check(setDrum(hat, 'snare', [4, 12, 7]), p)).toBe(true);
    expect(l.exercise.check(setDrum(hat, 'snare', [4, 12]), p)).toBe(false); // pas de note fantôme
    expect(l.exercise.check(setDrum(setDrum(p, 'hat', [0, 4, 8, 12]), 'snare', [4, 12, 7]), p)).toBe(false); // charley sur les temps
  });
  it('tonalité : changer la note de départ, puis écrire dans la nouvelle gamme', () => {
    const { l, p } = ex('tonalite');
    const doMin = ops.setScale(p, 'C', 'minor');
    expect(stepStates(doMin, l.exercise.steps, p)).toEqual([true, false]);
    expect(stepStates(ops.setScale(p, 'A', 'major'), l.exercise.steps, p)[0]).toBe(false); // seule la couleur change
    expect(l.exercise.check(withNotes(doMin, 'synth', [[60, 0], [63, 4], [67, 8], [70, 12]]), p)).toBe(true);
    expect(l.exercise.check(withNotes(doMin, 'synth', [[60, 0], [64, 4], [67, 8], [70, 12]]), p)).toBe(false); // Mi hors Do mineur
  });
  it('basse sur les accords : la note grave de 2 accords', () => {
    const { l, p } = ex('basse-accords');
    const piano = p.tracks.find((t) => t.id === 'piano');
    const low = (s) => Math.min(...piano.notes.filter((n) => n.start === s).map((n) => n.pitch));
    const [a, b] = chordStarts(piano);
    expect(l.exercise.check(withNotes(p, 'bass', [[low(a) - 24, a], [low(b) - 12, b]]), p)).toBe(true);
    expect(l.exercise.check(withNotes(p, 'bass', [[low(a) - 23, a], [low(b) - 11, b]]), p)).toBe(false); // pas la bonne note
    expect(l.exercise.check(withNotes(p, 'bass', [[low(a) - 24, a]]), p)).toBe(false); // un seul accord
  });
  it('pont et entrées : ajouter un Pont, puis changer une partie d’un bloc', () => {
    const { l, p } = ex('pont-entrees');
    const pont = ops.addSection(p, 'pont');
    expect(stepStates(pont, l.exercise.steps, p)).toEqual([true, false]);
    expect(l.exercise.check(ops.toggleSectionPart(pont, pont.song.sections[0].id, 'drums'), p)).toBe(true);
    expect(stepStates(ops.toggleSectionPart(p, p.song.sections[0].id, 'drums'), l.exercise.steps, p)).toEqual([false, true]);
  });
  it('automation : une vraie courbe de filtre, pas une ligne plate', () => {
    const { l, p } = ex('automation');
    expect(l.exercise.check(ops.setAuto(p, 'piano', 'filter', Array.from({ length: 16 }, (_, i) => i / 15)), p)).toBe(true);
    expect(l.exercise.check(ops.setAuto(p, 'piano', 'filter', Array(16).fill(0.5)), p)).toBe(false);
  });
  it('guide : un outil caché derrière Batterie / Mélodie allume d’abord ce bouton', () => {
    const NOTES = ['.grid__lane', '.chord', '.bars', '[data-tool="slide"]', '[aria-label="Note de départ de la gamme"]', '[aria-label="Couleur de la gamme"]', '[aria-label="Automation du filtre"]'];
    const tools = [];
    const walk = (ex) => ex?.steps.forEach((st) => tools.push([st.tool ?? []].flat()));
    lessonsData.modules.forEach((m) => m.lessons.forEach((l) => walk(l.exercise)));
    levelsData.levels.forEach((lv) => walk(lv.test.exercise));
    tools.filter((t) => t.some((x) => NOTES.includes(x))).forEach((t) => expect(t.slice(-2), t[0]).toEqual(['[data-tool="notes"]', '[data-tool="editor"]']));
    tools.filter((t) => t.includes('.drum__steps')).forEach((t) => expect(t.slice(-2)).toEqual(['[data-tool="drums"]', '[data-tool="editor"]']));
  });
  it('démo « basse sur les accords » : la basse suit vraiment le piano', () => {
    const p = getLesson('basse-accords').demo.variants[1].make();
    expect(RULES.bassFollows(p, { min: 2 })).toBe(true);
  });
});

describe('S11 : leçons du niveau Avancé', () => {
  const withNotes = (p, track, list) => ({ ...p, tracks: p.tracks.map((t) => (t.id === track ? { ...t, notes: list.map(([pitch, start, length = 2], i) => ({ id: `n${i}`, pitch, start, length, velocity: 0.8, slide: false })) } : t)) });
  const ex = (id) => { const l = getLesson(id); const p = exerciseProject(l); return { l, p }; };

  it('14 leçons Avancé et 7 questions', () => {
    const adv = LEVELS[2].lessons.map((l) => l.id);
    expect(adv).toHaveLength(14);
    ['swing', 'couleurs', 'arpege', '808-octaves', 'motif', 'break-refrain', 'eq-soustractive', 'mastering-mono', 'dj-effets'].forEach((id) => expect(adv).toContain(id));
    expect(LEVELS[2].test.questions).toHaveLength(7);
  });
  it('swing : au moins 20 %', () => {
    const { l, p } = ex('swing');
    expect(l.exercise.check(ops.setSwing(p, 0.3), p)).toBe(true);
    expect(l.exercise.check(ops.setSwing(p, 0.05), p)).toBe(false);
  });
  it('couleurs rares : phrygien ou harmonique, puis 4 notes dedans', () => {
    const { l, p } = ex('couleurs');
    const phr = ops.setScale(p, 'A', 'phrygian');
    expect(stepStates(phr, l.exercise.steps, p)).toEqual([true, false]);
    expect(stepStates(ops.setScale(p, 'A', 'major'), l.exercise.steps, p)[0]).toBe(false);
    expect(l.exercise.check(withNotes(phr, 'synth', [[69, 0], [70, 4], [72, 8], [74, 12]]), p)).toBe(true);
    expect(l.exercise.check(withNotes(phr, 'synth', [[69, 0], [71, 4], [72, 8], [74, 12]]), p)).toBe(false); // Si hors phrygien
  });
  it('arpège : 6 notes une par une, au moins 3 différentes', () => {
    const { l, p } = ex('arpege');
    expect(l.exercise.check(withNotes(p, 'synth', [[57, 0], [60, 2], [64, 4], [69, 6], [64, 8], [60, 10]]), p)).toBe(true);
    expect(l.exercise.check(withNotes(p, 'synth', [[57, 0], [60, 0], [64, 4], [69, 6], [64, 8], [60, 10]]), p)).toBe(false); // deux ensemble
    expect(l.exercise.check(withNotes(p, 'synth', [[57, 0], [60, 2], [57, 4], [60, 6], [57, 8], [60, 10]]), p)).toBe(false); // 2 notes seulement
  });
  it('808 : un saut d’octave', () => {
    const { l, p } = ex('808-octaves');
    expect(l.exercise.check(withNotes(p, 'bass', [[36, 0], [48, 4], [36, 8], [43, 12]]), p)).toBe(true);
    expect(l.exercise.check(withNotes(p, 'bass', [[36, 0], [43, 4], [36, 8], [43, 12]]), p)).toBe(false);
  });
  it('motif : 3 notes en mesure 1, recopiées en mesure 2', () => {
    const { l, p } = ex('motif');
    const bar1 = [[69, 0], [72, 3], [76, 6]];
    expect(stepStates(withNotes(p, 'synth', bar1), l.exercise.steps, p)).toEqual([true, false]);
    expect(l.exercise.check(withNotes(p, 'synth', [...bar1, [69, 16], [72, 19], [76, 22]]), p)).toBe(true);
    expect(l.exercise.check(withNotes(p, 'synth', [...bar1, [71, 16], [72, 19], [74, 22]]), p)).toBe(false);
  });
  it('break : la batterie coupée juste avant un refrain', () => {
    const { l, p } = ex('break-refrain');
    expect(l.exercise.check(ops.toggleSectionPart(p, p.song.sections[3].id, 'drums'), p)).toBe(true);
    expect(l.exercise.check(ops.toggleSectionPart(p, p.song.sections[0].id, 'drums'), p)).toBe(false);
    expect(RULES.song(getLesson('break-refrain').demo.variants[1].make(), { breakBefore: true })).toBe(true);
  });
  it('EQ soustractive : graves baissés sur une piste mélodique', () => {
    const { l, p } = ex('eq-soustractive');
    expect(l.exercise.check(ops.setFx(p, 'piano', { eq: { low: -6 } }), p)).toBe(true);
    expect(l.exercise.check(ops.setFx(p, 'bass', { eq: { low: -6 } }), p)).toBe(false);
    expect(l.exercise.check(ops.setFx(p, 'piano', { eq: { high: -6 } }), p)).toBe(false);
  });
  it('démos : swing et sauts d’octave bien présents', () => {
    expect(getLesson('swing').demo.variants[1].make().swing).toBeGreaterThan(0.2);
    expect(RULES.notes(getLesson('808-octaves').demo.variants[1].make(), { track: 'bass', jump: 12 })).toBe(true);
  });
});

describe('S12 : leçons du niveau Expert', () => {
  const withNotes = (p, track, list) => ({ ...p, tracks: p.tracks.map((t) => (t.id === track ? { ...t, notes: list.map(([pitch, start, length = 2], i) => ({ id: `n${i}`, pitch, start, length, velocity: 0.8, slide: false })) } : t)) });
  const ex = (id) => { const l = getLesson(id); const p = exerciseProject(l); return { l, p }; };

  it('14 leçons Expert et 7 questions', () => {
    const exp = LEVELS[3].lessons.map((l) => l.id);
    expect(exp).toHaveLength(14);
    ['tresillo', 'passage', 'voicing', '808-kick', 'question-reponse', 'morceau-complet', 'profondeur', 'mastering-export', 'dj-harmonique', 'dj-oreille'].forEach((id) => expect(exp).toContain(id));
    expect(LEVELS[3].test.questions).toHaveLength(7);
  });
  it('tresillo : percu en 3-3-2', () => {
    const { l, p } = ex('tresillo');
    expect(l.exercise.check(setDrum(p, 'perc', [0, 3, 6, 8, 11, 14]), p)).toBe(true);
    expect(l.exercise.check(setDrum(p, 'perc', [0, 4, 8, 12]), p)).toBe(false);
  });
  it('note de passage : hors gamme, glisse d’un demi-ton vers la gamme', () => {
    const { l, p } = ex('passage');
    expect(l.exercise.check(withNotes(p, 'synth', [[69, 0], [71, 2], [72, 4], [73, 6], [74, 8]]), p)).toBe(true);
    expect(l.exercise.check(withNotes(p, 'synth', [[69, 0], [71, 2], [72, 4], [74, 8]]), p)).toBe(false); // aucune note de passage
    expect(l.exercise.check(withNotes(p, 'synth', [[69, 0], [70, 2], [75, 4], [73, 6], [74, 8]]), p)).toBe(false); // trop de notes hors gamme
  });
  it('voicing : un accord écarté sur plus d’une octave', () => {
    const { l, p } = ex('voicing');
    const piano = p.tracks.find((t) => t.id === 'piano');
    const s0 = chordStarts(piano)[0];
    const low = Math.min(...piano.notes.filter((n) => n.start === s0).map((n) => n.pitch));
    const spread = { ...p, tracks: p.tracks.map((t) => (t.id === 'piano' ? { ...t, notes: t.notes.map((n) => (n.start === s0 && n.pitch === low ? { ...n, pitch: low - 12 } : n)) } : t)) };
    expect(l.exercise.check(p, p)).toBe(false);
    expect(l.exercise.check(spread, p)).toBe(true);
    expect(RULES.chords(getLesson('voicing').demo.variants[1].make(), { span: 12 })).toBe(true);
  });
  it('808 sur le kick : chaque note tombe sur un coup de kick', () => {
    const { l, p } = ex('808-kick');
    const kicks = p.drums.find((d) => d.id === 'kick').steps.flatMap((v, i) => (v ? [i] : []));
    const on = [0, 16, 32, 48].flatMap((b) => kicks.map((k) => [36, b + k]));
    expect(on.length).toBeGreaterThanOrEqual(4);
    expect(l.exercise.check(withNotes(p, 'bass', on), p)).toBe(true);
    expect(l.exercise.check(withNotes(p, 'bass', [...on, [36, kicks[0] + 1]]), p)).toBe(false); // une note à côté
    expect(RULES.bassOnKick(getLesson('808-kick').demo.variants[1].make(), { min: 4 })).toBe(true);
  });
  it('question-réponse : Synthé en mesure 1, Piano en mesure 2', () => {
    const { l, p } = ex('question-reponse');
    const q = withNotes(p, 'synth', [[72, 0], [74, 4], [76, 8]]);
    expect(l.exercise.check(withNotes(q, 'piano', [[76, 16], [74, 20], [69, 24]]), p)).toBe(true);
    expect(l.exercise.check(withNotes(q, 'piano', [[76, 4], [74, 20], [69, 24]]), p)).toBe(false); // le piano coupe la question
  });
  it('morceau complet : 8 blocs, 3 refrains, intro, pont, outro', () => {
    const { l, p } = ex('morceau-complet');
    const full = ops.addSection(ops.addSection(p, 'pont'), 'refrain');
    expect(l.exercise.check(full, p)).toBe(true);
    expect(l.exercise.check(ops.addSection(p, 'pont'), p)).toBe(false);
  });
  it('profondeur : reverb sur une mélodie, kick et 808 secs', () => {
    const { l, p } = ex('profondeur');
    const wet = ops.setFx(p, 'piano', { reverb: 0.4 });
    expect(l.exercise.check(wet, p)).toBe(true);
    expect(l.exercise.check(ops.setFx(wet, 'kick', { reverb: 0.3 }), p)).toBe(false);
  });
});
