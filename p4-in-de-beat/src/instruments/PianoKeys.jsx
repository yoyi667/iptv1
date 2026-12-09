import { WHITE, WHITE_OFFSETS, BLACK } from './input.js';
import { midiToName } from '../music/theory.js';

/** 17 touches de piano jouables à la souris / au doigt, avec la lettre du PC sur chaque touche. */
export default function PianoKeys({ base, labels, down, lit = [], onPress, onRelease = () => {} }) {
  const key = (code, off, cls, style) => (
    <button
      key={code} type="button" style={style}
      className={`${cls} ${down.has(code) ? 'is-down' : ''} ${lit.includes(base + off) ? 'is-lit' : ''}`}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); onPress(base + off); }}
      onPointerUp={() => onRelease(base + off)} onPointerCancel={() => onRelease(base + off)}
      aria-label={midiToName(base + off)}
    >
      <span>{labels[code]}</span>
    </button>
  );
  return (
    <div className="piano" aria-label="Touches de piano">
      {WHITE.map((code, i) => key(code, WHITE_OFFSETS[i], 'piano__white'))}
      {Object.entries(BLACK).map(([code, off]) => key(code, off, 'piano__black', { left: `calc(${WHITE_OFFSETS.findIndex((w) => w > off) * 10}% - 3.2%)` }))}
    </div>
  );
}
