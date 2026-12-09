import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Check, BookOpen, Layers } from 'lucide-react';
import SiteHeader from '../components/SiteHeader.jsx';
import { MODULES, LESSONS } from './lessons.js';
import { STYLES } from '../music/styles.js';
import { useProgress } from './progress.js';
import './learn.css';

/** Apprendre : les modules et leurs leçons, « Décortiquer un beat », le lexique. */
export default function LearnPage() {
  const { done, hydrate } = useProgress();
  useEffect(() => { hydrate(); }, [hydrate]);
  const count = LESSONS.filter((l) => done[l.id]).length;

  return (
    <div className="page learn-page">
      <SiteHeader />
      <main className="page__main">
        <h1 className="page__title">Apprendre</h1>
        <p className="page__lead">Des leçons de 3 à 5 minutes : une explication, une écoute, puis un exercice dans ton studio qui se valide tout seul. {count > 0 && <b>{count} sur {LESSONS.length} réussies.</b>}</p>

        <div className="learn-grid">
          <div className="modules">
            {MODULES.map((m) => (
              <section key={m.id} className="module" aria-labelledby={`mod-${m.id}`}>
                <h2 id={`mod-${m.id}`}>{m.title}</h2>
                <ol className="lesson-list">
                  {m.lessons.map((l) => (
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
              </section>
            ))}
          </div>
          <aside className="learn-side">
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
