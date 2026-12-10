import { useEffect, useMemo, useState } from 'react';
import { NavLink, Navigate, Link, useParams } from 'react-router-dom';
import { ArrowLeft, Play, Square } from 'lucide-react';
import SiteHeader from '../components/SiteHeader.jsx';
import { STYLES, createStarterProject } from '../music/styles.js';
import { only } from './demos.js';
import { LAYERS, BREAKDOWN } from './breakdown.js';
import * as engine from '../audio/engine.js';
import './learn.css';

/** Décortiquer un beat : on l'écoute couche par couche. */
export default function BreakdownPage() {
  const { style } = useParams();
  const s = STYLES.find((x) => x.id === style);
  const [active, setActive] = useState(-1);
  const projects = useMemo(() => {
    if (!s) return [];
    const p = createStarterProject(s.id);
    return LAYERS.map((l) => (l.keep ? only(p, l.keep) : p));
  }, [s]);
  useEffect(() => { engine.stop(); setActive(-1); }, [style]);
  useEffect(() => () => engine.release(), []);
  useEffect(() => engine.onState((playing) => { if (!playing) setActive(-1); }), []);
  if (!s) return <Navigate to="/decortiquer/drill" replace />;

  const play = async (i) => {
    if (active === i) { engine.stop(); return; }
    engine.sync(projects[i]);
    if (!engine.isPlaying()) await engine.play();
    setActive(i);
  };

  return (
    <div className="page learn-page">
      <SiteHeader />
      <main className="page__main">
        <Link to="/apprendre" className="back"><ArrowLeft size={16} aria-hidden="true" /> Apprendre</Link>
        <h1 className="page__title">Décortiquer : {s.name}</h1>
        <p className="page__lead">{s.tagline} {s.bpm} BPM. Écoute les couches dans l’ordre : chacune s’ajoute à la précédente.</p>
        <nav className="style-tabs" aria-label="Styles">
          {STYLES.map((x) => <NavLink key={x.id} to={`/decortiquer/${x.id}`}>{x.name}</NavLink>)}
        </nav>
        <ol className="layers">
          {LAYERS.map((l, i) => (
            <li key={l.id} className={`layer ${active === i ? 'is-on' : ''} ${active > i ? 'is-under' : ''}`}>
              <button type="button" className="layer__play" aria-pressed={active === i} onClick={() => play(i)} aria-label={`${active === i ? 'Arrêter' : 'Écouter'} : ${l.label}`}>
                {active === i ? <Square size={16} fill="currentColor" aria-hidden="true" /> : <Play size={18} fill="currentColor" aria-hidden="true" />}
              </button>
              <div>
                <h2>{i + 1}. {l.label}</h2>
                <p>{BREAKDOWN[s.id][l.id]}</p>
              </div>
            </li>
          ))}
        </ol>
        <Link to="/studio" className="btn btn--primary">À toi : ouvre ton studio</Link>
      </main>
    </div>
  );
}
