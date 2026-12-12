import { useEffect, useMemo, useRef } from 'react';
import { pianoLayout, pcKeys, noteLabel, noteFull } from './keyboard.js';
import './bigpiano.css';

/**
 * Piano en grand (V5 S6) : de `lo` à `hi`, pleine largeur, défilement horizontal sur petit écran.
 * Noms des notes (Do Ré Mi ou C D E), lettres du clavier PC sur les 17 touches jouables à partir de `pcBase`.
 */
export default function BigPiano({ lo, hi, range = null, pcBase, labels, naming = 'fr', down, lit = [], onPress, onRelease = () => {}, compact = false, stage = null, held = null, marks = null }) {
  const { keys, whites } = useMemo(() => pianoLayout(lo, hi), [lo, hi]);
  const pc = useMemo(() => pcKeys(pcBase), [pcBase]);
  const zone = keys.filter((k) => !k.black && pc.has(k.midi));
  const scroller = useRef(null);
  useEffect(() => { // garde la zone du clavier PC à l'écran quand l'octave change
    const el = scroller.current;
    const z = el?.querySelector('.bigpiano__zone');
    if (!z || el.scrollWidth <= el.clientWidth) return;
    el.scrollTo({ left: z.offsetLeft - Math.max(0, (el.clientWidth - z.offsetWidth) / 2), behavior: 'smooth' });
  }, [pcBase, lo, hi]);

  const key = (k) => {
    const code = pc.get(k.midi);
    const off = range && (k.midi < range[0] || k.midi > range[1]);
    const cls = [`bigpiano__${k.black ? 'black' : 'white'}`, ((code && down.has(code)) || held?.has(k.midi)) && 'is-down', lit.includes(k.midi) && 'is-lit', marks?.[k.midi] && `is-${marks[k.midi]}`, code && 'is-pc'].filter(Boolean).join(' ');
    return (
      <button
        key={k.midi} type="button" className={cls} disabled={off}
        style={k.black ? { '--x': `${(k.at / whites) * 100}%` } : undefined}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); onPress(k.midi); }}
        onPointerUp={() => onRelease(k.midi)} onPointerCancel={() => onRelease(k.midi)}
        aria-label={noteFull(k.midi, naming)}
      >
        {code && <kbd>{labels[code]}</kbd>}
        {!k.black && <span>{noteLabel(k.midi, naming)}{k.midi % 12 === 0 && <small>{Math.floor(k.midi / 12) - 1}</small>}</span>}
      </button>
    );
  };

  return (
    <div className={`bigpiano${compact ? ' bigpiano--compact' : ''}`} ref={scroller}>
      <div className="bigpiano__inner" style={{ '--whites': whites }}>
        {stage}
        <div className="bigpiano__deck">
        {zone.length > 0 && (
          <div className="bigpiano__zone" style={{ left: `${(zone[0].at / whites) * 100}%`, width: `${(zone.length / whites) * 100}%` }}>
            <span>Clavier PC</span>
          </div>
        )}
        <div className="bigpiano__keys" role="group" aria-label={`Piano, de ${noteFull(lo, naming)} à ${noteFull(hi, naming)}`}>
          {keys.map(key)}
        </div>
        </div>
      </div>
    </div>
  );
}
