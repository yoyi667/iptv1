import { useState } from 'react';
import { useProject } from '../store/projectStore.js';
import { AUTO_POINTS, AUTO_PARAMS, filterHz, autoStart, autoOf, tempoAt } from '../music/automation.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const round = (v) => Math.round(v * 100) / 100;
export const autoText = (param, v, bpm = 90) => (param === 'filter' ? `${Math.round(filterHz(v))} Hz` : param === 'tempo' ? `${Math.round(tempoAt(bpm, v))} BPM` : `${Math.round(v * 100)} %`);

/** Peint la valeur `v` sur les points de `from` à `to` (glisser vite ne laisse pas de trou). */
function paint(values, from, to, v) {
  const out = [...values];
  for (let k = Math.min(from, to); k <= Math.max(from, to); k++) out[k] = v;
  return out;
}

/** Courbe d'automation d'une piste (ou du tempo du morceau) : 16 points sur la boucle, glisser pour dessiner, flèches au clavier. */
export default function AutoLane({ ref, track, param, width }) {
  const { apply, applyLive, project } = useProject();
  const [draft, setDraft] = useState(null);
  const [focus, setFocus] = useState(0);
  const saved = autoOf(project, track, param);
  const start = autoStart(param, track);
  const values = draft?.values ?? saved;
  const info = AUTO_PARAMS.find((p) => p.id === param);

  const at = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { i: clamp(Math.floor(((e.clientX - r.left) / r.width) * AUTO_POINTS), 0, AUTO_POINTS - 1), v: round(clamp(1 - (e.clientY - r.top) / r.height, 0, 1)) };
  };
  const onDown = (e) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { i, v } = at(e);
    setFocus(i);
    setDraft({ values: paint(saved ?? Array(AUTO_POINTS).fill(start), i, i, v), last: i });
  };
  const onMove = (e) => {
    if (!draft) return;
    const { i, v } = at(e);
    setFocus(i);
    setDraft({ values: paint(draft.values, draft.last, i, v), last: i });
  };
  const onUp = () => {
    if (!draft) return;
    apply('setAuto', track.id, param, draft.values);
    setDraft(null);
  };
  const onKey = (e) => {
    const cur = values?.[focus] ?? start;
    const moves = { ArrowLeft: () => setFocus((f) => Math.max(0, f - 1)), ArrowRight: () => setFocus((f) => Math.min(AUTO_POINTS - 1, f + 1)),
      ArrowUp: () => applyLive(`auto-${track.id}-${param}`, 'setAutoPoint', track.id, param, focus, cur + 0.05),
      ArrowDown: () => applyLive(`auto-${track.id}-${param}`, 'setAutoPoint', track.id, param, focus, cur - 0.05) };
    if (!moves[e.key]) return;
    e.preventDefault();
    moves[e.key]();
  };

  const pts = values ? `${values.map((v, i) => `${i},${1 - v}`).join(' ')} ${AUTO_POINTS},${1 - values[0]}` : '';
  const now = values?.[focus] ?? start;
  return (
    <div
      ref={ref} className={`vel__lane auto ${draft ? 'is-drawing' : ''}`} style={{ minWidth: width }} tabIndex={0}
      role="slider" aria-label={`Automation ${info.label} : point ${focus + 1} sur ${AUTO_POINTS}. Glisse pour dessiner, ou flèches gauche / droite puis haut / bas.`}
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(now * 100)} aria-valuetext={autoText(param, now, project.bpm)}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setDraft(null)} onKeyDown={onKey}
    >
      {values ? (
        <>
          <svg className="auto__svg" viewBox={`0 0 ${AUTO_POINTS} 1`} preserveAspectRatio="none" aria-hidden="true">
            <polygon className="auto__area" points={`0,1 ${pts} ${AUTO_POINTS},1`} />
            <polyline className="auto__line" points={pts} vectorEffect="non-scaling-stroke" />
          </svg>
          {values.map((v, i) => <i key={i} className={`auto__dot ${i === focus ? 'is-focus' : ''}`} style={{ left: `${(i / AUTO_POINTS) * 100}%`, bottom: `calc(6px + ${v} * (100% - 12px))` }} />)}
          {draft && <span className="auto__read" style={{ left: `${(focus / AUTO_POINTS) * 100}%` }}>{autoText(param, now, project.bpm)}</span>}
        </>
      ) : <p className="auto__empty"><span>{info.hint} Glisse ici pour dessiner.</span></p>}
    </div>
  );
}
