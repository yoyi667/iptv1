import { useEffect, useMemo, useState } from 'react';
import { Headphones, Square } from 'lucide-react';
import * as engine from '../audio/engine.js';

/** Écoute : chaque bouton joue une version ; on passe de l'une à l'autre sans couper. */
export default function Demo({ demo }) {
  const projects = useMemo(() => demo.variants.map((v) => v.make()), [demo]);
  const [active, setActive] = useState(-1);
  useEffect(() => () => engine.release(), []);
  useEffect(() => engine.onState((playing) => { if (!playing) setActive(-1); }), []);

  const choose = async (i) => {
    if (active === i) { engine.stop(); return; }
    engine.sync(projects[i]);
    if (!engine.isPlaying()) await engine.play();
    setActive(i);
  };

  return (
    <section className="demo" aria-labelledby="demo-title">
      <h2 id="demo-title"><Headphones size={18} aria-hidden="true" /> Écoute</h2>
      <p>{demo.text}</p>
      <div className="demo__variants" role="group" aria-label="Versions à écouter">
        {demo.variants.map((v, i) => (
          <button key={v.label} type="button" className={`demo__btn ${active === i ? 'is-on' : ''}`} aria-pressed={active === i} onClick={() => choose(i)}>
            {active === i ? <Square size={12} fill="currentColor" aria-hidden="true" /> : <span className="demo__num">{i + 1}</span>}
            {v.label}
          </button>
        ))}
      </div>
    </section>
  );
}
