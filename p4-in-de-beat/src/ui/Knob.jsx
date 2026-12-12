import { useRef } from 'react';
import './knob.css';

/** Bouton rotatif : glisser vers le haut / le bas, flèches du clavier, double-clic = valeur par défaut. */
export function Knob({ label, value, min, max, def = 0, center = (min + max) / 2, step = 0.01, onChange, format = (v) => v.toFixed(1), midi, small = false, hideLabel = false }) {
  const start = useRef(null);
  const clamp = (v) => Math.max(min, Math.min(max, v));
  // Midi = `center` (0 dB pour un EQ, même si la plage n'est pas symétrique)
  const turn = value < center ? -135 * ((center - value) / (center - min)) : 135 * ((value - center) / (max - center));
  const onDown = (e) => { e.currentTarget.setPointerCapture(e.pointerId); start.current = { y: e.clientY, v: value }; };
  const onMove = (e) => {
    if (!start.current) return;
    onChange(clamp(start.current.v + ((start.current.y - e.clientY) / 140) * (max - min)));
  };
  const onKey = (e) => {
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    if (d) { e.preventDefault(); onChange(clamp(value + d * (max - min) / 40)); }
  };
  return (
    <div className={`knob ${small ? 'knob--sm' : ''}`} data-midi={midi}>
      <div
        className="knob__dial" role="slider" tabIndex={0} aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={Number(value.toFixed(3))} aria-valuetext={format(value)}
        style={{ '--turn': `${turn}deg` }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => { start.current = null; }} onKeyDown={onKey}
        onDoubleClick={() => onChange(def)} title={`${label} : ${format(value)} (double-clic = remise à zéro)`} data-step={step}
      ><i /></div>
      {!hideLabel && <span className="knob__label">{label}</span>}
    </div>
  );
}


/** Texte du panoramique : « Centre », « G 40 », « D 25 ». */
export const panText = (v) => (Math.abs(v) < 0.025 ? 'Centre' : `${v < 0 ? 'G' : 'D'} ${Math.round(Math.abs(v) * 100)}`);
