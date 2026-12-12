import { useEffect, useMemo, useRef } from 'react';
import { pianoLayout, isBlack, noteLabel } from '../instruments/keyboard.js';

export const LOOK = 4; // temps visibles au-dessus du piano

/**
 * Notes qui descendent vers le piano (V5 S8). Placé dans BigPiano (prop `stage`) : même largeur et même
 * défilement que les touches. Le parent dessine à chaque image via `drawRef.current({ notes, pos, bar })`.
 */
export default function FallingNotes({ lo, hi, naming, drawRef }) {
  const canvas = useRef(null);
  const { keys, whites } = useMemo(() => pianoLayout(lo, hi), [lo, hi]);
  const byMidi = useMemo(() => new Map(keys.map((k) => [k.midi, k])), [keys]);

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv.getContext('2d');
    const css = getComputedStyle(cv);
    const color = (v) => css.getPropertyValue(v).trim() || '#fff';
    const C = { white: color('--accent-2'), black: color('--accent-4'), ok: color('--success'), miss: color('--danger'), hit: color('--accent'), line: color('--border'), ink: '#12021a', font: color('--f-body') };
    let W = 0; let H = 0; let dpr = 1; let last = { notes: [], pos: -4, bar: 4 };
    const fit = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      draw(last);
    };
    const geo = (m) => {
      const k = byMidi.get(m);
      const kw = W / whites;
      if (!k) return null;
      return k.black ? { x: k.at * kw - kw * 0.31, w: kw * 0.62 } : { x: k.at * kw + 1, w: kw - 4 };
    };
    const round = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, Math.min(r, h / 2, w / 2)); };
    function draw(frame) {
      last = frame;
      const { notes, pos, bar } = frame;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const hitY = H - 3;
      const ppb = (H - 8) / LOOK;
      // repères : une ligne par Do (octave) et une par temps, plus marquée à chaque mesure
      ctx.lineWidth = 1;
      keys.forEach((k) => { if (k.midi % 12 === 0) { ctx.strokeStyle = C.line; ctx.globalAlpha = 0.5; const x = Math.round((k.at * W) / whites) + 0.5; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } });
      for (let b = Math.ceil(pos); b <= pos + LOOK; b++) {
        const y = Math.round(hitY - (b - pos) * ppb) + 0.5;
        ctx.strokeStyle = C.line; ctx.globalAlpha = b % bar === 0 ? 0.9 : 0.3;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // notes
      ctx.font = `600 11px ${C.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      for (const x of notes) {
        if (x.t > pos + LOOK || x.t + x.d < pos - 0.6) continue;
        const g = geo(x.n);
        if (!g) continue;
        const yb = hitY - (x.t - pos) * ppb;
        const h = Math.max(6, x.d * ppb - 3);
        const base = isBlack(x.n) ? C.black : C.white;
        const fill = x.state === 'ok' ? C.ok : x.state === 'miss' ? C.miss : base;
        ctx.globalAlpha = x.state === 'todo' ? 1 : x.state === 'ok' ? 0.4 : 0.35;
        const near = x.state === 'todo' && x.t - pos < 0.75;
        ctx.shadowColor = fill; ctx.shadowBlur = near ? 14 : 0;
        ctx.fillStyle = fill;
        round(g.x, yb - h, g.w, h, 5); ctx.fill();
        ctx.shadowBlur = 0;
        if (h >= 18 && g.w >= 14 && x.state === 'todo') { ctx.fillStyle = C.ink; ctx.fillText(noteLabel(x.n, naming), g.x + g.w / 2, yb - 4); }
      }
      ctx.globalAlpha = 1;
      // ligne de frappe
      ctx.shadowColor = C.hit; ctx.shadowBlur = 10; ctx.fillStyle = C.hit;
      ctx.fillRect(0, hitY - 1, W, 3);
      ctx.shadowBlur = 0;
    }
    drawRef.current = draw;
    const ro = new ResizeObserver(fit);
    ro.observe(cv);
    fit();
    return () => { ro.disconnect(); drawRef.current = null; };
  }, [byMidi, keys, whites, naming, drawRef]);

  return <canvas ref={canvas} className="train-stage" aria-hidden="true" />;
}
