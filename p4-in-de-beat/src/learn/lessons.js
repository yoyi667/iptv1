/**
 * Leçons de 3 à 5 minutes : explication → écoute (démo) → exercice dans le studio (vérifié automatiquement) ou quiz.
 * V5 S7 : tout le contenu est en DONNÉES (data/lessons.json, data/levels.json), lu ici par le moteur unique (engine.js).
 * Texte : [[id|mot]] ouvre la définition du lexique, **gras** pour l'essentiel.
 */
import lessonsData from './data/lessons.json';
import levelsData from './data/levels.json';
import { runRecipe, applyOps, checkRules } from './engine.js';

/** Exercice en données → avec sa consigne complète et sa vérification (toutes les étapes réussies). */
const exercise = (ex) => ex && {
  ...ex,
  text: ex.text ?? ex.steps.map((s) => s.text).join(' '),
  check: (p, start = p) => ex.steps.every((s) => checkRules(p, s.check, start)),
};

export const MODULES = lessonsData.modules.map((m) => ({
  ...m,
  lessons: m.lessons.map((l) => ({
    ...l, module: m.id, moduleTitle: m.title,
    demo: { ...l.demo, variants: l.demo.variants.map((v) => ({ ...v, make: () => runRecipe(v.recipe) })) },
    exercise: exercise(l.exercise),
  })),
}));
const BY_ID = Object.fromEntries(MODULES.flatMap((m) => m.lessons).map((l) => [l.id, l]));

/** 4 niveaux, chacun avec ses leçons et un test (quiz + exercice, 80 % pour passer). */
export const LEVELS = levelsData.levels.map((lv, index) => {
  const lessons = lv.lessons.map((id) => Object.assign(BY_ID[id], { level: lv.id, levelTitle: lv.title }));
  return { ...lv, index, lessons, test: { ...lv.test, exercise: exercise(lv.test.exercise) } };
});
export const LESSONS = LEVELS.flatMap((lv) => lv.lessons);
export const getLesson = (id) => LESSONS.find((l) => l.id === id);
export const nextLesson = (id) => LESSONS[LESSONS.findIndex((l) => l.id === id) + 1] ?? null;
export const getLevel = (id) => LEVELS.find((l) => l.id === id);

/** Exercice d'une leçon (« tempo ») ou du test d'un niveau (« test-debutant »). */
export function getExerciseSource(id) {
  if (!id?.startsWith('test-')) return getLesson(id);
  const level = getLevel(id.slice(5));
  return level && { id, title: `Test ${level.title}`, exercise: level.test.exercise, level, isTest: true };
}

/** Projet d'exercice : un beat de départ du style, préparé pour l'exercice. */
export function exerciseProject(src) {
  const ex = src.exercise;
  return { ...applyOps(runRecipe({ style: ex.style }), ex.prepare), name: src.isTest ? `Test : ${src.level.title}` : `Leçon : ${src.title}` };
}
