import { useEffect, useRef } from 'react';
import { dj } from './djEngine.js';

const WINDOW = 6; // secondes visibles dans la vue zoomée
const RES = 120; // crêtes par seconde (voir djEngine.load)

/** Onde d'une platine. `overview` : morceau entier (clic = aller à) ; `zoom` : autour de la tête de lecture, avec la grille des temps. */
export default function Waveform({ id, mode, label }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const css = getComputedStyle(canvas);
    const ink = css.getPropertyValue('--text').trim() || '#fff';
    const cueColor = css.getPropertyValue('--accent-5').trim() || 'yellow';
    // 3 bandes superposées : graves (rose) derrière, médiums (orange), aigus (turquoise) devant.
    const layers = [['low', '--accent', 1], ['mid', '--accent-3', 0.85], ['high', '--accent-2', 0.7]].map(([k, v, s]) => [k, css.getPropertyValue(v).trim() || '#fff', s]);
    const bar = (b, i, x, half, mid) => layers.forEach(([k, col, s]) => {
      const p = (b[k][i] ?? 0) * half * s;
      ctx.fillStyle = col;
      ctx.fillRect(x, mid - p, 1.4 * devicePixelRatio, p * 2 || 1);
    });
    let raf;
    const fit = () => {
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width * devicePixelRatio));
      canvas.height = Math.max(1, Math.round(r.height * devicePixelRatio));
    };
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    fit();
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const deck = dj().decks[id];
      const { st } = deck;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      if (!st.buffer) return;
      const pos = deck.pos();
      const mid = h / 2;
      if (mode === 'overview') {
        const n = st.overview.low.length;
        const played = (pos / st.duration) * w;
        for (let x = 0; x < w; x += 2 * devicePixelRatio) {
          ctx.globalAlpha = x < played ? 0.95 : 0.4;
          bar(st.overview, Math.floor((x / w) * n), x, mid * 0.92, mid);
        }
        ctx.globalAlpha = 1;
        const at = (t) => (t / st.duration) * w;
        if (st.loop) { ctx.fillStyle = ink; ctx.globalAlpha = 0.14; ctx.fillRect(at(st.loop.start), 0, Math.max(2, at(st.loop.end) - at(st.loop.start)), h); ctx.globalAlpha = 1; }
        ctx.fillStyle = cueColor;
        ctx.fillRect(at(st.cue), 0, 2 * devicePixelRatio, h);
        st.hot.forEach((t) => t != null && ctx.fillRect(at(t), 0, 1.5 * devicePixelRatio, h * 0.3));
        ctx.fillStyle = ink;
        ctx.fillRect(played - devicePixelRatio, 0, 2 * devicePixelRatio, h);
        return;
      }
      const pps = w / WINDOW;
      const t0 = pos - WINDOW / 2;
      const beat = 60 / st.bpm;
      // Grille des temps (le premier temps de chaque mesure plus marqué)
      for (let k = Math.ceil((t0 - st.firstBeat) / beat); st.firstBeat + k * beat < t0 + WINDOW; k++) {
        const x = (st.firstBeat + k * beat - t0) * pps;
        ctx.fillStyle = ink;
        ctx.globalAlpha = k % 4 === 0 ? 0.35 : 0.12;
        ctx.fillRect(x, 0, devicePixelRatio, h);
      }
      if (st.loop) { ctx.globalAlpha = 0.12; ctx.fillRect((st.loop.start - t0) * pps, 0, (st.loop.end - st.loop.start) * pps, h); }
      ctx.globalAlpha = 1;
      for (let x = 0; x < w; x += 2 * devicePixelRatio) {
        const t = t0 + x / pps;
        if (t < 0 || t >= st.duration) continue;
        ctx.globalAlpha = t < pos ? 0.55 : 1;
        bar(st.detail, Math.floor(t * RES), x, mid * 0.95, mid);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = cueColor;
      if (Math.abs(st.cue - pos) < WINDOW / 2) ctx.fillRect((st.cue - t0) * pps, 0, 2 * devicePixelRatio, h);
      ctx.fillStyle = ink;
      ctx.fillRect(w / 2 - devicePixelRatio, 0, 2 * devicePixelRatio, h);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [id, mode]);

  const seek = (e) => {
    const deck = dj().decks[id];
    if (mode !== 'overview' || !deck.st.buffer) return;
    const r = e.currentTarget.getBoundingClientRect();
    deck.seek(((e.clientX - r.left) / r.width) * deck.st.duration);
  };

  return <canvas ref={ref} className={`wave wave--${mode}`} onPointerDown={seek} aria-label={label} role="img" />;
}
