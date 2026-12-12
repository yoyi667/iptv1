/** Visuels jouables à la souris et au doigt : manche, harpe, timbales, pads. */
import { useEffect, useRef } from 'react';
import { isTyping } from '../studio/hooks.js';
import { PADS16, PAD_KEYS, noteFull } from './keyboard.js';

const press = (fn, arg) => (e) => { e.currentTarget.releasePointerCapture?.(e.pointerId); fn(arg); };

/** Manche : une ligne par corde (la plus aiguë en haut, comme une tablature), cases 0 à 12. Sans frettes pour les cordes frottées. */
export function StringsVisual({ tuning, hi, lit, onPress, onRelease, naming = 'fr', fretless = false }) {
  const frets = Array.from({ length: 13 }, (_, f) => f);
  return (
    <div className="neck-scroll">
      <div className={`neck${fretless ? ' neck--fretless' : ''}`} role="group" aria-label="Manche : clique une case pour jouer la note">
        <div className="neck__marks" aria-hidden="true">
          {frets.map((f) => <span key={f}>{[3, 5, 7, 9, 12].includes(f) ? f : ''}</span>)}
        </div>
        {[...tuning].reverse().map((open) => (
          <div key={open} className="neck__string">
            {frets.map((f) => {
              const p = open + f;
              if (p > hi) return <span key={f} className="neck__fret is-off" />;
              return (
                <button
                  key={f} type="button" className={`neck__fret ${f === 0 ? 'is-open' : ''} ${lit === p ? 'is-lit' : ''}`}
                  onPointerDown={press(onPress, p)} onPointerUp={() => onRelease(p)} onPointerLeave={() => onRelease(p)}
                  aria-label={`${noteFull(p, naming)}${f === 0 ? ' (corde à vide)' : fretless ? '' : `, case ${f}`}`}
                >
                  <span>{noteFull(p, naming)}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

const WHITE_PC = [0, 2, 4, 5, 7, 9, 11];
/** Harpe : les cordes des notes blanches ; les Do en rose, les Fa en bleu (comme sur une vraie harpe). Glisse le doigt pour un glissando. */
export function HarpVisual({ base, lit, onPress, naming = 'fr' }) {
  const strings = [];
  for (let p = base; strings.length < 22; p++) if (WHITE_PC.includes(p % 12)) strings.push(p);
  const dragging = useRef(false);
  useEffect(() => {
    const up = () => { dragging.current = false; };
    window.addEventListener('pointerup', up);
    return () => window.removeEventListener('pointerup', up);
  }, []);
  return (
    <div className="harp" role="group" aria-label="Harpe : clique une corde, ou glisse dessus">
      {strings.map((p, i) => (
        <button
          key={p} type="button" style={{ '--len': `${100 - i * 2.6}%` }}
          className={`harp__string ${p % 12 === 0 ? 'is-c' : ''} ${p % 12 === 5 ? 'is-f' : ''} ${lit != null && lit % 12 === p % 12 ? 'is-lit' : ''}`}
          onPointerDown={(e) => { e.currentTarget.releasePointerCapture?.(e.pointerId); dragging.current = true; onPress(p); }}
          onPointerEnter={() => dragging.current && onPress(p)}
          aria-label={noteFull(p, naming)} title={noteFull(p, naming)}
        ><i aria-hidden="true" /></button>
      ))}
    </div>
  );
}

/** Timbales : 4 fûts accordés ; le plus grand est le plus grave. */
export function KettlesVisual({ kettles, lit, onPress, naming = 'fr' }) {
  return (
    <div className="kettles" role="group" aria-label="Timbales">
      {kettles.map((p, i) => (
        <button key={p} type="button" className={`kettle ${lit === p ? 'is-lit' : ''}`} style={{ '--size': `${168 - i * 22}px` }} onPointerDown={press(onPress, p)} aria-label={`Timbale ${noteFull(p, naming)}`}>
          <span>{noteFull(p, naming)}</span>
        </button>
      ))}
    </div>
  );
}

/** Pads de batterie, jouables avec les 6 premières touches de la rangée du milieu. */
export function PadsVisual({ labels, lit, onHit }) {
  const cb = useRef(onHit);
  cb.current = onHit;
  useEffect(() => {
    const kd = (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTyping(e)) return;
      const i = PAD_KEYS.indexOf(e.code);
      if (i < 0) return;
      e.preventDefault();
      cb.current(PADS16[i].id);
    };
    window.addEventListener('keydown', kd);
    return () => window.removeEventListener('keydown', kd);
  }, []);
  return (
    <div className="pads pads--16" role="group" aria-label="Pads de batterie 4 × 4">
      {PADS16.map((p, i) => (
        <button key={p.id} type="button" className={`drum-pad drum-pad--${p.group} ${lit === p.id ? 'is-lit' : ''}`} onPointerDown={press(onHit, p.id)}>
          <b>{p.name}</b><kbd>{labels[PAD_KEYS[i]]}</kbd>
        </button>
      ))}
    </div>
  );
}
