import { useEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { useProject } from '../store/projectStore.js';
import { ROOTS, FR_NAMES, MODES } from '../music/theory.js';
import { METERS, meterOf, position } from '../music/meter.js';
import { usePlayStep, usePlayPos } from './hooks.js';

/** Charge estimée : part des images en retard (> 25 ms) sur la dernière seconde. */
/** Mémoire utilisée par la page en Mo (Chrome et Edge seulement, sinon null). */
const memMB = () => (performance.memory?.usedJSHeapSize ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null);

function useLoad() {
  const [load, setLoad] = useState(0);
  const [mem, setMem] = useState(memMB);
  useEffect(() => {
    let raf; let last = performance.now(); let frames = 0; let slow = 0; let since = last;
    const tick = (now) => {
      frames++; if (now - last > 25) slow++; last = now;
      if (now - since >= 1000) { setLoad(Math.round((slow / Math.max(1, frames)) * 100)); setMem(memMB()); frames = 0; slow = 0; since = now; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return { load, mem };
}

const pad = (n, w) => String(n).padStart(w, '0');

/** Tap tempo : tape en rythme, le tempo suit la moyenne des derniers écarts. */
function useTap(onBpm) {
  const taps = useRef([]);
  return () => {
    const now = performance.now();
    const list = taps.current.filter((t) => now - t < 2000);
    list.push(now);
    taps.current = list.slice(-5);
    if (taps.current.length < 2) return;
    const gaps = taps.current.slice(1).map((t, i) => t - taps.current[i]);
    onBpm(Math.round((60000 / (gaps.reduce((a, g) => a + g, 0) / gaps.length)) * 10) / 10);
  };
}

/** Écran « LCD » de la barre de contrôle : position, tempo, mesure, tonalité, charge. */
export default function Lcd() {
  const project = useProject((s) => s.project);
  const { applyLive, apply } = useProject();
  const step = usePlayStep();
  const raw = usePlayPos();
  const { load, mem } = useLoad();
  const tap = useTap((bpm) => applyLive('bpm', 'setBpm', bpm));
  const song = project.song?.mode === 'song';
  const s = Math.max(0, step);
  const meter = meterOf(project);
  const pos = position(s, meter);
  const bar = song && raw >= 0 ? Math.floor(raw / meter.bar) + 1 : pos.bar;
  const { beat, tick } = pos;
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
          <input className="lcd__value lcd__value--big" type="number" min={40} max={200} step={0.1} value={project.bpm} onChange={(e) => applyLive('bpm', 'setBpm', Number(e.target.value))} aria-label="BPM (vitesse)" />
          <button type="button" className="lcd__step" onClick={() => applyLive('bpm', 'setBpm', project.bpm + 1)} aria-label="Accélérer"><Plus size={12} aria-hidden="true" /></button>
          <button type="button" className="lcd__tap" onClick={tap} title="Tap tempo : tape ce bouton en rythme (au moins 2 fois), le tempo suit">Tap</button>
        </div>
      </div>
      <div className="lcd__cell" title={`Mesure : ${meter.hint}`}>
        <label className="lcd__label" htmlFor="lcd-meter">Mesure</label>
        <select id="lcd-meter" className="lcd__value lcd__select" value={meter.id} onChange={(e) => apply('setMeter', e.target.value)}>
          {Object.values(METERS).map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
      </div>
      <div className="lcd__cell lcd__cell--key" title="Tonalité : la gamme de tes notes (à changer dans la grille de notes)">
        <span className="lcd__label">Tonalité</span>
        <span className="lcd__value">{key}</span>
      </div>
      <div className={`lcd__cell lcd__cell--load is-${loadLevel}`} title="Charge estimée de l’ordinateur (et mémoire utilisée). Si elle reste haute, le son peut grésiller : ferme d’autres onglets.">
        <span className="lcd__label">Charge</span>
        <span className="lcd__meter" aria-hidden="true"><i style={{ '--load': `${Math.min(100, load)}%` }} /></span>
        <span className="lcd__value lcd__value--small">{load} %</span>
        {mem != null && <span className="lcd__mem" title="Mémoire utilisée par P4">Mém. {mem} Mo</span>}
      </div>
    </div>
  );
}
