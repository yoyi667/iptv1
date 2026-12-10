import { useRef } from 'react';
import { useUI } from './uiStore.js';

const MIN = 64;
/** Poignée entre l'Arrangement et l'éditeur : glisser (ou flèches) pour partager la hauteur, double-clic pour replier. */
export default function Splitter({ boxRef }) {
  const { arrangeH, set } = useUI();
  const start = useRef(null);
  const max = () => (boxRef.current?.clientHeight ?? 600) - 160;
  const current = () => arrangeH ?? Math.round((boxRef.current?.clientHeight ?? 600) * 0.34);
  const setH = (h) => set({ arrangeH: Math.round(Math.min(max(), Math.max(MIN, h))) });
  return (
    <div
      className="splitter" role="separator" aria-orientation="horizontal" tabIndex={0}
      aria-label="Partage entre l’Arrangement et l’éditeur (flèches haut / bas)" aria-valuenow={current()} aria-valuemin={MIN} aria-valuemax={max()}
      title="Glisse pour agrandir l’éditeur ou l’Arrangement. Double-clic : replier / déplier."
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); start.current = { y: e.clientY, h: current() }; }}
      onPointerMove={(e) => { if (start.current) setH(start.current.h + e.clientY - start.current.y); }}
      onPointerUp={() => { start.current = null; }}
      onPointerCancel={() => { start.current = null; }}
      onDoubleClick={() => setH(current() > MIN + 10 ? MIN : max() * 0.45)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); setH(current() + (e.key === 'ArrowDown' ? 24 : -24)); }
      }}
    />
  );
}
