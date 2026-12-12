import { useEffect, useRef } from 'react';
import { dj } from './djEngine.js';
import { useDJ, act } from './djStore.js';

/** Bouton rotatif : glisser vers le haut / le bas, flèches du clavier, double-clic = valeur par défaut. */
export function Knob({ label, value, min, max, def = 0, center = (min + max) / 2, step = 0.01, onChange, format = (v) => v.toFixed(1), midi }) {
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
    <div className="knob" data-midi={midi}>
      <div
        className="knob__dial" role="slider" tabIndex={0} aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={Number(value.toFixed(3))} aria-valuetext={format(value)}
        style={{ '--turn': `${turn}deg` }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => { start.current = null; }} onKeyDown={onKey}
        onDoubleClick={() => onChange(def)} title={`${label} : ${format(value)} (double-clic = remise à zéro)`} data-step={step}
      ><i /></div>
      <span className="knob__label">{label}</span>
    </div>
  );
}

/**
 * Jog : tourner pour avancer / reculer (à l'arrêt) ou pousser / freiner (en lecture).
 * V5 S4c, mode Vinyle : poser la main arrête le disque, le son suit la main (scratch), lever la main relance.
 */
export function Jog({ id }) {
  const ref = useRef(null);
  const last = useRef(null);
  const vinyl = useDJ((s) => s[id].vinyl);
  const scratching = useDJ((s) => s[id].scratching);
  useEffect(() => {
    let raf;
    const spin = () => {
      raf = requestAnimationFrame(spin);
      if (ref.current) ref.current.style.setProperty('--spin', `${(dj().decks[id].pos() / 1.8) * 360}deg`);
    };
    raf = requestAnimationFrame(spin);
    const el = ref.current;
    const wheel = (e) => { e.preventDefault(); dj().decks[id].jog(e.deltaY * -0.25); };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => { cancelAnimationFrame(raf); el.removeEventListener('wheel', wheel); };
  }, [id]);
  const angle = (e) => {
    const r = ref.current.getBoundingClientRect();
    return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
  };
  const turn = (deg) => (dj().decks[id].st.scratching ? dj().decks[id].scratchMove(deg) : dj().decks[id].jog(deg));
  const down = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    last.current = angle(e);
    if (vinyl && dj().decks[id].st.buffer) act(id, (k) => k.scratchStart());
  };
  const up = () => { last.current = null; if (dj().decks[id].st.scratching) act(id, (k) => k.scratchEnd()); };
  const onMove = (e) => {
    if (last.current == null) return;
    const a = angle(e);
    let d = a - last.current;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    last.current = a;
    turn(d);
  };
  return (
    <div
      ref={ref} className={`jog ${scratching ? 'is-scratch' : ''}`} role="button" tabIndex={0} data-midi={`${id}.jog`}
      aria-label={`Jog platine ${id} : ${vinyl ? 'pose le doigt et bouge pour scratcher' : 'tourne pour avancer ou reculer'} (flèches gauche / droite)`}
      onPointerDown={down} onPointerMove={onMove} onPointerUp={up} onPointerCancel={up}
      onKeyDown={(e) => { const d = { ArrowRight: 12, ArrowLeft: -12 }[e.key]; if (d) { e.preventDefault(); turn(d); } }}
    >
      <div className="jog__platter"><i /></div>
    </div>
  );
}
