import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, Check, X } from 'lucide-react';
import { useProject } from '../store/projectStore.js';
import { getLesson, nextLesson } from './lessons.js';
import { useProgress } from './progress.js';
import './learn.css';

/** Dans le studio : la consigne de la leçon, vérifiée à chaque modification. */
export default function ExerciseBanner({ lessonId, onClose }) {
  const lesson = getLesson(lessonId);
  const project = useProject((s) => s.project);
  const start = useRef(project);
  const { hydrate, markDone } = useProgress();
  const ok = !!lesson?.exercise && lesson.exercise.check(project, start.current);
  useEffect(() => { hydrate(); }, [hydrate]);
  useEffect(() => { if (ok) markDone(lesson.id); }, [ok, lesson, markDone]);
  if (!lesson?.exercise) return null;
  const next = nextLesson(lesson.id);

  return (
    <div className={`lesson-banner ${ok ? 'is-done' : ''}`} role="status">
      <GraduationCap size={18} aria-hidden="true" />
      <p><b>Exercice · {lesson.title}</b> — {lesson.exercise.text}</p>
      {ok ? (
        <>
          <span className="lesson-banner__ok"><Check size={16} aria-hidden="true" /> Réussi !</span>
          {next ? <Link to={`/apprendre/${next.id}`}>Leçon suivante : {next.title}</Link> : <Link to="/apprendre">Toutes les leçons</Link>}
        </>
      ) : (
        <Link to={`/apprendre/${lesson.id}`}>Revoir la leçon</Link>
      )}
      <button type="button" className="icon-btn" onClick={onClose} aria-label="Fermer l’exercice"><X size={16} aria-hidden="true" /></button>
    </div>
  );
}
