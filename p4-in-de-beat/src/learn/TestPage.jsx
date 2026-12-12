import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, X, Trophy, Dumbbell, ClipboardCheck, RotateCcw } from 'lucide-react';
import SiteHeader from '../components/SiteHeader.jsx';
import { LEVELS, getLevel, getExerciseSource, exerciseProject } from './lessons.js';
import { testScore, PASS } from './engine.js';
import { useProgress } from './progress.js';
import { saveProject } from '../store/persistence.js';
import './learn.css';

// Les réponses restent le temps d'aller faire l'exercice dans le studio et de revenir.
const keyOf = (id) => `p4:test-answers-${id}`;
const loadAnswers = (id) => { try { return JSON.parse(sessionStorage.getItem(keyOf(id))) ?? []; } catch { return []; } };
const saveAnswers = (id, a) => { try { sessionStorage.setItem(keyOf(id), JSON.stringify(a)); } catch { /* stockage refusé */ } };

/** Test d'un niveau : des questions + 1 exercice dans le studio. 80 % ouvre le niveau suivant. */
export default function TestPage() {
  const { level: id } = useParams();
  const level = getLevel(id);
  const navigate = useNavigate();
  const { testEx, tests, hydrate, markTest } = useProgress();
  const [answers, setAnswers] = useState(() => loadAnswers(id));
  const [result, setResult] = useState(null);
  useEffect(() => { hydrate(); }, [hydrate]);
  if (!level) return <Navigate to="/apprendre" replace />;
  const { questions } = level.test;
  const src = getExerciseSource(`test-${level.id}`);
  const exOk = !!testEx[level.id];
  const next = LEVELS[level.index + 1];

  const pick = (q, i) => {
    const a = [...answers];
    a[q] = i;
    setAnswers(a);
    saveAnswers(level.id, a);
    setResult(null);
  };
  const grade = () => {
    const r = testScore(questions, answers, exOk);
    setResult(r);
    markTest(level.id, r.pct);
  };
  const retry = () => { setAnswers([]); saveAnswers(level.id, []); setResult(null); };
  const startExercise = async () => {
    await saveProject(exerciseProject(src));
    navigate(`/studio?lecon=${src.id}`);
  };
  const allAnswered = questions.every((_, q) => answers[q] != null);

  return (
    <div className="page learn-page">
      <SiteHeader />
      <main className="page__main test-page">
        <Link to="/apprendre" className="back"><ArrowLeft size={16} aria-hidden="true" /> Tous les niveaux</Link>
        <h1 className="page__title">Test · {level.title}</h1>
        <p className="page__lead">{level.test.questions.length} questions + 1 exercice dans le studio. Il faut <b>{PASS} %</b> ({Math.ceil((PASS / 100) * (level.test.questions.length + 1))} bonnes réponses sur {level.test.questions.length + 1}) pour {next ? <>ouvrir le niveau <b>{next.title}</b></> : 'valider le dernier niveau'}.{tests[level.id] && ` Meilleur score : ${tests[level.id].pct} %.`}</p>

        <div className="test__grid">
          <section className="learn-box test__quiz" aria-labelledby="tq-title">
            <h2 id="tq-title"><Dumbbell size={18} aria-hidden="true" /> Questions</h2>
            <ol className="test__questions">
              {questions.map((q, qi) => {
                const good = result && answers[qi] === q.answer;
                return (
                  <li key={q.question} className={result ? (good ? 'is-ok' : 'is-ko') : ''}>
                    <p className="test__q">{q.question}</p>
                    <div className="quiz__options" role="group" aria-label={`Réponses à la question ${qi + 1}`}>
                      {q.options.map((o, i) => (
                        <button key={o} type="button" className={`quiz__opt ${answers[qi] === i ? 'is-picked' : ''}`} aria-pressed={answers[qi] === i} onClick={() => pick(qi, i)}>{o}</button>
                      ))}
                    </div>
                    {result && (
                      <p className={`quiz__result ${good ? 'is-ok' : 'is-ko'}`}>
                        {good ? <Check size={16} aria-hidden="true" /> : <X size={16} aria-hidden="true" />} {good ? 'Bonne réponse.' : `Réponse : ${q.options[q.answer]}.`} {q.why}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>

          <div className="test__side">
            <section className={`learn-box test__ex ${exOk ? 'is-done' : ''}`} aria-labelledby="te-title">
              <h2 id="te-title"><ClipboardCheck size={18} aria-hidden="true" /> Exercice</h2>
              <p>{src.exercise.text}</p>
              <ol className="lesson-steps">
                {src.exercise.steps.map((s, i) => (
                  <li key={i} className={exOk ? 'is-ok' : ''}><span className="lesson-steps__mark" aria-hidden="true">{exOk ? <Check size={12} /> : i + 1}</span>{s.text}</li>
                ))}
              </ol>
              {exOk
                ? <p className="test__ex-ok"><Check size={16} aria-hidden="true" /> Exercice réussi : 1 point.</p>
                : <button type="button" className="btn btn--ghost btn--sm" onClick={startExercise}>Faire l’exercice dans le studio</button>}
            </section>

            <section className="learn-box test__result" aria-live="polite">
              {result ? (
                <>
                  <p className={`test__pct ${result.passed ? 'is-ok' : 'is-ko'}`}>{result.passed && <Trophy size={22} aria-hidden="true" />} {result.pct} %</p>
                  <p>{result.good} bonnes réponses sur {result.total}.{' '}
                    {result.passed
                      ? (next ? <>Bravo, le niveau <b>{next.title}</b> est ouvert.</> : 'Bravo, tu as validé le dernier niveau !')
                      : `Il faut ${PASS} %. ${exOk ? 'Revois les leçons, puis réessaie.' : 'Fais l’exercice : il vaut 1 point.'}`}
                  </p>
                  {result.passed
                    ? <Link to="/apprendre" className="btn btn--primary btn--sm">Voir les niveaux</Link>
                    : <button type="button" className="btn btn--ghost btn--sm" onClick={retry}><RotateCcw size={15} aria-hidden="true" /> Réessayer</button>}
                </>
              ) : (
                <>
                  <p>{allAnswered ? 'Tout est répondu.' : `Réponds aux ${questions.length} questions.`} {exOk ? '' : 'Tu peux faire l’exercice avant ou après.'}</p>
                  <button type="button" className="btn btn--primary btn--sm" disabled={!allAnswered} onClick={grade}>Voir ma note</button>
                </>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
