import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, Check, X } from 'lucide-react';
import { useProject } from '../store/projectStore.js';
import { getExerciseSource, nextLesson } from './lessons.js';
import { stepStates } from './engine.js';
import { useProgress } from './progress.js';
import './learn.css';

/** Allume l'outil de l'étape en cours : le premier sélecteur présent à l'écran (re-vérifié quand l'écran change). */
function useGuide(tool) {
  useEffect(() => {
    if (!tool) return undefined;
    const sels = [tool].flat();
    let lit = null;
    const find = () => {
      const el = sels.map((s) => document.querySelector(s)).find(Boolean) ?? null;
      if (el === lit) return;
      lit?.classList.remove('is-guide');
      el?.classList.add('is-guide');
      lit = el;
    };
    find();
    const timer = setInterval(find, 700);
    return () => { clearInterval(timer); lit?.classList.remove('is-guide'); };
  }, [tool]);
}

/** Dans le studio : la consigne de la leçon (ou du test de niveau), étape par étape, vérifiée à chaque modification. */
export default function ExerciseBanner({ lessonId, onClose }) {
  const src = getExerciseSource(lessonId);
  const ex = src?.exercise;
  const project = useProject((s) => s.project);
  const start = useRef(project);
  const { hydrate, markDone, markTestExercise } = useProgress();
  const states = ex ? stepStates(project, ex.steps, start.current) : [];
  const ok = states.length > 0 && states.every(Boolean);
  const current = states.indexOf(false);
  useEffect(() => { hydrate(); }, [hydrate]);
  useEffect(() => {
    if (!ok) return;
    if (src.isTest) markTestExercise(src.level.id);
    else markDone(src.id);
  }, [ok, src, markDone, markTestExercise]);
  useGuide(ok || !ex ? null : ex.steps[current]?.tool);
  if (!ex) return null;

  const back = src.isTest ? `/apprendre/test/${src.level.id}` : `/apprendre/${src.id}`;
  const next = src.isTest ? null : nextLesson(src.id);
  const multi = ex.steps.length > 1;
  return (
    <div className={`lesson-banner ${ok ? 'is-done' : ''}`} role="status">
      <GraduationCap size={18} aria-hidden="true" />
      <div className="lesson-banner__body">
        <p><b>{src.isTest ? src.title : `Exercice · ${src.title}`}</b> — {multi ? (ok ? 'toutes les étapes sont faites.' : `étape ${current + 1} sur ${ex.steps.length}.`) : ex.steps[0].text}</p>
        {multi && (
          <ol className="lesson-steps">
            {ex.steps.map((s, i) => (
              <li key={i} className={states[i] ? 'is-ok' : i === current ? 'is-now' : ''}>
                <span className="lesson-steps__mark" aria-hidden="true">{states[i] ? <Check size={12} /> : i + 1}</span>
                {s.text}{states[i] && <span className="sr-only"> (faite)</span>}
              </li>
            ))}
          </ol>
        )}
      </div>
      {ok ? (
        <>
          <span className="lesson-banner__ok"><Check size={16} aria-hidden="true" /> Réussi !</span>
          {src.isTest
            ? <Link to={back}>Retour au test</Link>
            : next ? <Link to={`/apprendre/${next.id}`}>Leçon suivante : {next.title}</Link> : <Link to="/apprendre">Toutes les leçons</Link>}
        </>
      ) : (
        <Link to={back}>{src.isTest ? 'Retour au test' : 'Revoir la leçon'}</Link>
      )}
      <button type="button" className="icon-btn" onClick={onClose} aria-label="Fermer l’exercice"><X size={16} aria-hidden="true" /></button>
    </div>
  );
}
