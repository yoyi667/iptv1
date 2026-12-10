import { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { useProject } from '../store/projectStore.js';
import { ROOTS, FR_NAMES, MODES } from '../music/theory.js';
import { usePlayStep, usePlaySection } from './hooks.js';

/** Charge estimée : part des images en retard (> 25 ms) sur la dernière seconde. */
function useLoad() {
  const [load, setLoad] = useState(0);
  useEffect(() => {
    let raf; let last = performance.now(); let frames = 0; let slow = 0; let since = last;
    const tick = (now) => {
      frames++; if (now - last > 25) slow++; last = now;
      if (now - since >= 1000) { setLoad(Math.round((slow / Math.max(1, frames)) * 100)); frames = 0; slow = 0; since = now; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return load;
}

const pad = (n, w) => String(n).padStart(w, '0');

/** Écran « LCD » de la barre de contrôle : position, tempo, mesure, tonalité, charge. */
export default function Lcd() {
  const project = useProject((s) => s.project);
  const { applyLive } = useProject();
  const step = usePlayStep();
  const section = usePlaySection();
  const load = useLoad();
  const song = project.song?.mode === 'song';
  const s = Math.max(0, step);
  const bar = (song ? Math.max(0, section) * 4 : 0) + Math.floor(s / 16) + 1;
  const beat = Math.floor((s % 16) / 4) + 1;
  const tick = (s % 4) + 1;
  const { root, mode } = project.scale;
  const key = `${FR_NAMES[ROOTS.indexOf(root)] ?? root} ${(MODES[mode]?.label ?? mode).split(' (')[0].toLowerCase()}`;
  const loadLevel = load > 30 ? 'high' : load > 10 ? 'mid' : 'low';
  return (
    <div className="lcd" role="group" aria-label="Écran du studio">
      <div className="lcd__cell lcd__cell--pos" title="Position : mesure . temps . double-croche">
        <span className="lcd__label">Position</span>
        <output className="lcd__value lcd__value--big" aria-live="off">{pad(bar, 3)}.{beat}.{tick}</output>
      </div>
      <div className="lcd__cell lcd__cell--bpm" role="group" aria-label="Tempo">
        <span className="lcd__label">Tempo</span>
        <div className="lcd__bpm">
          <button type="button" className="lcd__step" onClick={() => applyLive('bpm', 'setBpm', project.bpm - 1)} aria-label="Ralentir"><Minus size={12} aria-hidden="true" /></button>
          <input className="lcd__value lcd__value--big" type="number" min={40} max={200} value={project.bpm} onChange={(e) => applyLive('bpm', 'setBpm', Number(e.target.value))} aria-label="BPM (vitesse)" />
          <button type="button" className="lcd__step" onClick={() => applyLive('bpm', 'setBpm', project.bpm + 1)} aria-label="Accélérer"><Plus size={12} aria-hidden="true" /></button>
        </div>
      </div>
      <div className="lcd__cell" title="Mesure : 4 temps par mesure">
        <span className="lcd__label">Mesure</span>
        <span className="lcd__value">4/4</span>
      </div>
      <div className="lcd__cell lcd__cell--key" title="Tonalité : la gamme de tes notes (à changer dans la grille de notes)">
        <span className="lcd__label">Tonalité</span>
        <span className="lcd__value">{key}</span>
      </div>
      <div className={`lcd__cell lcd__cell--load is-${loadLevel}`} title="Charge estimée de l’ordinateur. Si elle reste haute, le son peut grésiller : ferme d’autres onglets.">
        <span className="lcd__label">Charge</span>
        <span className="lcd__meter" aria-hidden="true"><i style={{ '--load': `${Math.min(100, load)}%` }} /></span>
        <span className="lcd__value lcd__value--small">{load} %</span>
      </div>
    </div>
  );
}
