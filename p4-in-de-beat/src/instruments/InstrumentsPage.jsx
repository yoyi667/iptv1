import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import SiteHeader from '../components/SiteHeader.jsx';
import { CATALOG } from '../music/catalog.js';
import './instruments.css';

/** Les 15 instruments, en liste : nom, famille, son. */
export default function InstrumentsPage() {
  return (
    <div className="page">
      <SiteHeader />
      <main className="page__main">
        <h1 className="page__title">Les instruments</h1>
        <p className="page__lead">Quinze instruments, tous jouables avec ton clavier d’ordinateur, un clavier MIDI ou le doigt. Choisis-en un : écoute-le, réussis son mini-exercice, enregistre une idée, puis emporte-la dans ton studio.</p>
        <ul className="inst-list">
          {CATALOG.map((c) => (
            <li key={c.id}>
              <Link to={`/instruments/${c.id}`} className="inst-row" style={{ '--track': c.color }}>
                <span className="inst-row__dot" aria-hidden="true" />
                <span className="inst-row__name">{c.name}</span>
                <span className="inst-row__family">{c.family}</span>
                <span className="inst-row__sound">{c.sound}</span>
                <ArrowRight className="inst-row__go" size={18} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
