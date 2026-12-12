import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Check, BookOpen, Layers, Lock, Trophy, ClipboardCheck, Music } from 'lucide-react';
import SiteHeader from '../components/SiteHeader.jsx';
import { LEVELS, LESSONS } from './lessons.js';
import { levelOpen, PASS } from './engine.js';
import { STYLES } from '../music/styles.js';
import { useProgress } from './progress.js';
import './learn.css';

/** Apprendre : 4 niveaux (leçons + test à 80 % qui ouvre le niveau suivant), « Décortiquer un beat », le lexique. */
export default function LearnPage() {
  const { done, tests, hydrate } = useProgress();
  useEffect(() => { hydrate(); }, [hydrate]);
  const count = LESSONS.filter((l) => done[l.id]).length;

  return (
    <div className="page learn-page">
      <SiteHeader />
      <main className="page__main">
        <h1 className="page__title">Apprendre</h1>
        <p className="page__lead">Des leçons de 3 à 5 minutes : une explication, une écoute, puis un exercice dans ton studio qui se valide tout seul. {count > 0 && <b>{count} sur {LESSONS.length} réussies.</b>}</p>

        <div className="learn-grid">
          <div className="levels">
            {LEVELS.map((lv, i) => {
              const open = levelOpen(LEVELS, tests, i);
              const best = tests[lv.id]?.pct;
              const passed = (best ?? 0) >= PASS;
              const n = lv.lessons.filter((l) => done[l.id]).length;
              return (
                <section key={lv.id} className={`level ${open ? '' : 'is-locked'} ${passed ? 'is-passed' : ''}`} aria-labelledby={`lv-${lv.id}`}>
                  <header className="level__head">
                    <div>
                      <h2 id={`lv-${lv.id}`}><span className="level__num">Niveau {i + 1}</span> {lv.title}</h2>
                      <p className="level__text">{lv.text}</p>
                    </div>
                    <p className="level__count">{n} / {lv.lessons.length} leçons</p>
                  </header>
                  {open ? (
                    <ol className="lesson-list">
                      {lv.lessons.map((l) => (
                        <li key={l.id}>
                          <Link to={`/apprendre/${l.id}`} className={`lesson-row ${done[l.id] ? 'is-done' : ''}`}>
                            <span className="lesson-row__state" aria-hidden="true">{done[l.id] && <Check size={14} />}</span>
                            <span className="lesson-row__title">{l.title}</span>
                            <span className="lesson-row__min">{l.minutes} min</span>
                            {done[l.id] && <span className="sr-only">(réussie)</span>}
                          </Link>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <>
                      <p className="level__locked"><Lock size={15} aria-hidden="true" /> Réussis le test « {LEVELS[i - 1].title} » (80 %) pour ouvrir ce niveau.</p>
                      <ol className="lesson-list is-locked">
                        {lv.lessons.map((l) => (
                          <li key={l.id}><span className="lesson-row"><span className="lesson-row__state" aria-hidden="true" /><span className="lesson-row__title">{l.title}</span><span className="lesson-row__min">{l.minutes} min</span></span></li>
                        ))}
                      </ol>
                    </>
                  )}
                  <footer className="level__test">
                    {passed
                      ? <p className="level__score"><Trophy size={16} aria-hidden="true" /> Test réussi · {best} %</p>
                      : <p className="level__hint">{best != null ? `Dernier essai : ${best} %. Il faut 80 %.` : `Le test : ${lv.test.questions.length} questions + 1 exercice dans le studio.`}</p>}
                    {open && <Link to={`/apprendre/test/${lv.id}`} className={`btn btn--sm ${passed ? 'btn--ghost' : 'btn--primary'}`}><ClipboardCheck size={15} aria-hidden="true" /> {passed ? 'Refaire le test' : 'Passer le test'}</Link>}
                  </footer>
                </section>
              );
            })}
          </div>
          <aside className="learn-side">
            <section className="learn-box learn-box--train" aria-labelledby="train-title">
              <h2 id="train-title"><Music size={18} aria-hidden="true" /> Entraînement</h2>
              <p>Les notes descendent vers le piano : joue-les au bon moment. Ralenti, mode attente, boucle, puis 3 étoiles à gagner.</p>
              <Link to="/apprendre/entrainement" className="btn btn--primary btn--sm">S’entraîner au piano</Link>
            </section>
            <section className="learn-box" aria-labelledby="dec-title">
              <h2 id="dec-title"><Layers size={18} aria-hidden="true" /> Décortiquer un beat</h2>
              <p>Écoute un beat couche par couche : la batterie seule, puis la basse, puis la mélodie.</p>
              <ul className="style-links">
                {STYLES.map((s) => <li key={s.id}><Link to={`/decortiquer/${s.id}`}>{s.name}</Link></li>)}
              </ul>
            </section>
            <section className="learn-box" aria-labelledby="lex-title">
              <h2 id="lex-title"><BookOpen size={18} aria-hidden="true" /> Lexique</h2>
              <p>BPM, snare, sidechain… Tous les mots expliqués simplement. Dans les leçons, clique un mot souligné pour sa définition.</p>
              <Link to="/lexique" className="btn btn--ghost btn--sm">Ouvrir le lexique</Link>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}
