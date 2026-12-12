import { useEffect, useRef, useState } from 'react';
import { Circle } from 'lucide-react';
import { useProject } from '../store/projectStore.js';
import * as engine from '../audio/engine.js';
import { autoIndex, autoOf, autoStart } from '../music/automation.js';
import { loopSteps } from '../music/meter.js';
import { usePlaying } from './hooks.js';
import { autoText } from './AutoLane.jsx';

/** Armer l'automation (A) : pendant la lecture, le curseur écrit la courbe là où passe la tête de lecture. */
export default function AutoWriter({ track, param, label }) {
  const { applyLive, project } = useProject();
  const playing = usePlaying();
  const [on, setOn] = useState(false);
  const cur = autoOf(project, track, param);
  const [v, setV] = useState(() => cur?.[0] ?? autoStart(param, track));
  const live = useRef({ held: false, v, last: -1 });
  live.current.v = v;

  const write = (val, i) => {
    if (i == null || i === live.current.last) return;
    live.current.last = i;
    applyLive(`autow-${track.id}-${param}`, 'setAutoPoint', track.id, param, i, val);
  };
  // Doigt ou souris posé : chaque point traversé par la tête de lecture prend la valeur du curseur.
  useEffect(() => (on ? engine.onStep((step) => { if (live.current.held && step >= 0) write(live.current.v, autoIndex(step, loopSteps(project))); }) : undefined));

  const change = (val) => {
    setV(val);
    live.current.last = -1;
    const pos = engine.loopPos();
    if (pos) write(val, autoIndex(pos.step, pos.loop));
  };
  const hold = (h) => { live.current.held = h; live.current.last = -1; };

  return (
    <span className="autow" role="group" aria-label={`Écrire ${label} en jouant`}>
      <button type="button" className="autow__arm" aria-pressed={on} onClick={() => setOn(!on)} title="A : pendant la lecture, bouge le curseur pour écrire la courbe en direct">
        <Circle size={8} fill="currentColor" aria-hidden="true" />A
      </button>
      {on && (
        <>
          <input
            type="range" className="autow__range" min={0} max={1} step={0.01} value={v} aria-label={`Valeur à écrire (${label})`} aria-valuetext={autoText(param, v, project.bpm)}
            onChange={(e) => change(Number(e.target.value))} onPointerDown={() => hold(true)} onPointerUp={() => hold(false)} onPointerCancel={() => hold(false)} onBlur={() => hold(false)}
          />
          <output className="autow__val">{playing ? autoText(param, v, project.bpm) : 'Lance la lecture'}</output>
        </>
      )}
    </span>
  );
}
