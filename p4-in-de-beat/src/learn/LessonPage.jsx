import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, X, Dumbbell, Music, Disc3 } from 'lucide-react';
import { getPiece } from '../train/pieces.js';
import SiteHeader from '../components/SiteHeader.jsx';
import { getLesson, nextLesson, exerciseProject } from './lessons.js';
import { useProgress } from './progress.js';
import { saveProject } from '../store/persistence.js';
import RichText from './RichText.jsx';
import Demo from './Demo.jsx';
import './learn.css';

function Quiz({ lesson, onSuccess }) {
  const [pick, setPick] = useState(null);
  const ok = pick === lesson.quiz.answer;
  return (
    <section className="learn-box quiz" aria-labelledby="quiz-title">
      <h2 id="quiz-title"><Dumbbell size={18} aria-hidden="true" /> Quiz</h2>
      <p>{lesson.quiz.question}</p>
      <div className="quiz__options" role="group" aria-label="Réponses">
        {lesson.quiz.options.map((o, i) => (
          <button key={o} type="button" className={`quiz__opt ${pick === i ? (ok ? 'is-ok' : 'is-ko') : ''}`} aria-pressed={pick === i} onClick={() => { setPick(i); if (i === lesson.quiz.answer) onSuccess(); }}>{o}</button>
        ))}
      </div>
      {pick != null && (
        <p className={`quiz__result ${ok ? 'is-ok' : 'is-ko'}`} role="status">
          {ok ? <><Check size={16} aria-hidden="true" /> Bonne réponse. {lesson.quiz.why}</> : <><X size={16} aria-hidden="true" /> Pas tout à fait, réessaie.</>}
        </p>
      )}
    </section>
  );
}

/** Une leçon : explication, écoute, exercice dans le studio (ou quiz). */
export default function LessonPage() {
  const { id } = useParams();
  const lesson = getLesson(id);
  const navigate = useNavigate();
  const { done, hydrate, markDone } = useProgress();
  useEffect(() => { hydrate(); }, [hydrate]);
  if (!lesson) return <Navigate to="/apprendre" replace />;
  const next = nextLesson(lesson.id);

  const startExercise = async () => {
    await saveProject(exerciseProject(lesson));
    navigate(`/studio?lecon=${lesson.id}`);
  };

  return (
    <div className="page learn-page">
      <SiteHeader />
      <main className="page__main lesson" key={lesson.id}>
        <Link to="/apprendre" className="back"><ArrowLeft size={16} aria-hidden="true" /> Toutes les leçons</Link>
        <h1 className="page__title">{lesson.title}</h1>
        <p className="lesson__meta">{lesson.levelTitle} · {lesson.moduleTitle} · {lesson.minutes} min{done[lesson.id] && <span className="lesson__done"><Check size={14} aria-hidden="true" /> Réussie</span>}</p>
        <div className="lesson__grid">
          <article className="lesson__body">
            {lesson.body.map((p, i) => <p key={i}><RichText text={p} /></p>)}
          </article>
          <div className="lesson__side">
            <Demo demo={lesson.demo} key={lesson.id} />
            {lesson.exercise ? (
              <section className="learn-box exercise" aria-labelledby="ex-title">
                <h2 id="ex-title"><Dumbbell size={18} aria-hidden="true" /> Exercice</h2>
                <p>{lesson.exercise.text}</p>
                <button type="button" className="btn btn--primary btn--sm" onClick={startExercise}>Faire l’exercice dans le studio <ArrowRight size={14} aria-hidden="true" /></button>
                <p className="exercise__note">Un nouveau projet s’ouvre pour l’exercice : ton beat en cours reste intact.</p>
              </section>
            ) : (
              <Quiz lesson={lesson} onSuccess={() => markDone(lesson.id)} />
            )}
            {lesson.practice && <Practice practice={lesson.practice} />}
          </div>
        </div>
        {next && (
          <Link to={`/apprendre/${next.id}`} className="lesson__next">
            <span>Leçon suivante</span> <b>{next.title}</b> <ArrowRight size={18} aria-hidden="true" />
          </Link>
        )}
      </main>
    </div>
  );
}

/** V5 S9 : prolonger la leçon au piano (mode entraînement) ou sur les platines. */
function Practice({ practice }) {
  const piece = practice.piece ? getPiece(practice.piece) : null;
  if (practice.piece && !piece) return null;
  const Icon = piece ? Music : Disc3;
  return (
    <section className="learn-box" aria-labelledby="practice-title">
      <h2 id="practice-title"><Icon size={18} aria-hidden="true" /> {piece ? 'À jouer au piano' : 'À essayer'}</h2>
      <p>{piece ? `« ${piece.title} » : les notes descendent vers les touches, joue-les au bon moment.` : 'Mets en pratique tout de suite, sur les vraies platines.'}</p>
      <Link to={piece ? `/apprendre/entrainement/${piece.id}` : practice.to} className="btn btn--ghost btn--sm">
        {piece ? 'S’entraîner' : practice.label} <ArrowRight size={14} aria-hidden="true" />
      </Link>
    </section>
  );
}
