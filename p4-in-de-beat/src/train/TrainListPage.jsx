import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import SiteHeader from '../components/SiteHeader.jsx';
import { GROUPS, LEVEL_NAMES, PIECES } from './pieces.js';
import { useBest } from './progress.js';
import { Stars } from './TrainPage.jsx';
import '../learn/learn.css';
import './train.css';

/** Liste des morceaux du mode entraînement, avec les étoiles gagnées (V5 S8). */
export default function TrainListPage() {
  const best = useBest();
  const stars = PIECES.reduce((s, p) => s + (best[p.id]?.stars ?? 0), 0);
  return (
    <div className="page learn-page">
      <SiteHeader />
      <main className="page__main">
        <Link className="back" to="/apprendre"><ArrowLeft size={16} aria-hidden="true" /> Apprendre</Link>
        <h1 className="page__title">Entraînement</h1>
        <p className="page__lead">
          Joue des morceaux sur le piano : les notes descendent vers les touches. Ralentis, laisse la musique t’attendre, joue un passage en boucle, puis vise les 3 étoiles.
          {' '}<b>{stars} étoile{stars > 1 ? 's' : ''} sur {PIECES.length * 3}.</b>
        </p>
        <div className="train-groups">
          {GROUPS.map((g) => (
            <section key={g.id} className="train-group" aria-labelledby={`grp-${g.id}`}>
              <h2 id={`grp-${g.id}`}>{g.title}</h2>
              <ol className="lesson-list">
                {g.pieces.map((p) => (
                  <li key={p.id}>
                    <Link className="train-row" to={`/apprendre/entrainement/${p.id}`}>
                      <span className="train-row__title">{p.title}</span>
                      <span className={`train-row__level is-${p.level}`}>{LEVEL_NAMES[p.level]}</span>
                      <span className="train-row__bpm">{p.bpm} BPM</span>
                      <Stars n={best[p.id]?.stars ?? 0} />
                      <ChevronRight size={16} aria-hidden="true" className="train-row__go" />
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
