import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import SiteHeader from '../components/SiteHeader.jsx';
import { GLOSSARY } from './glossary.js';
import './learn.css';

/** Lexique : tous les mots, de A à Z. */
export default function GlossaryPage() {
  const { hash } = useLocation();
  useEffect(() => { if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ block: 'center' }); }, [hash]);
  return (
    <div className="page learn-page">
      <SiteHeader />
      <main className="page__main">
        <h1 className="page__title">Lexique</h1>
        <p className="page__lead">Les mots de la musique, expliqués simplement. Il en manque un ? Il arrivera avec les prochaines leçons.</p>
        <dl className="glossary">
          {GLOSSARY.map((t) => (
            <div key={t.id} id={t.id} className="glossary__item">
              <dt>{t.term}</dt>
              <dd>{t.def}</dd>
            </div>
          ))}
        </dl>
      </main>
    </div>
  );
}
