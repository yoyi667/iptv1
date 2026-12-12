import { useEffect, useRef } from 'react';
import { GripHorizontal } from 'lucide-react';
import './floatwin.css';

const clampPos = ({ x, y }, el) => {
  const w = el?.offsetWidth ?? 320; const h = el?.offsetHeight ?? 200;
  return { x: Math.max(4, Math.min(window.innerWidth - w - 4, x)), y: Math.max(4, Math.min(window.innerHeight - Math.min(h, 80), y)) };
};

/** Fenêtre flottante déplaçable par sa barre de titre (souris, doigt ou flèches du clavier sur la poignée). */
export default function FloatWin({ title, pos, onMove, actions, children, label }) {
  const ref = useRef(null);
  const drag = useRef(null);
  const at = pos ?? { x: window.innerWidth - 420, y: window.innerHeight - 380 };
  useEffect(() => {
    const fit = () => onMove(clampPos(at, ref.current));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const down = (e) => {
    if (e.target.closest('button, select, input')) return;
    drag.current = { dx: e.clientX - at.x, dy: e.clientY - at.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e) => { if (drag.current) onMove(clampPos({ x: e.clientX - drag.current.dx, y: e.clientY - drag.current.dy }, ref.current)); };
  const key = (e) => {
    const d = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
    if (d) { e.preventDefault(); onMove(clampPos({ x: at.x + d[0], y: at.y + d[1] }, ref.current)); }
  };
  return (
    <div ref={ref} className="floatwin" role="dialog" aria-label={label ?? title} style={{ left: at.x, top: at.y }}>
      <div className="floatwin__bar" onPointerDown={down} onPointerMove={move} onPointerUp={() => { drag.current = null; }}>
        <span className="floatwin__grip" role="button" tabIndex={0} aria-label={`Déplacer la fenêtre ${title} (flèches du clavier)`} title="Glisse pour déplacer" onKeyDown={key}><GripHorizontal size={16} aria-hidden="true" /></span>
        <span className="floatwin__title">{title}</span>
        {actions}
      </div>
      <div className="floatwin__body">{children}</div>
    </div>
  );
}
