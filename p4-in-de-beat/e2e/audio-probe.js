/* Sonde audio injectée avant la page (tests seulement) : pics à la sortie, nœuds créés / vivants,
   sources actives, images lentes, rendus React. Lue avec window.__snap(). */
(() => {
  const m = window.__m = { created: 0, live: 0, kinds: {}, liveKinds: {}, started: 0, ended: 0, maxVoices: 0, peak: 0, overs: 0, frames: 0, slow: 0, worst: 0, longtasks: 0, commits: 0, ctxs: [], limiters: 0 };
  const reg = new FinalizationRegistry((k) => { m.live--; m.liveKinds[k]--; });
  const NativeAC = window.AudioContext;
  window.AudioContext = class extends NativeAC { constructor(o) { super(o); m.ctxs.push(this); m.ctxOpts = JSON.stringify(o || {}); } };
  const P = BaseAudioContext.prototype;
  for (const k of Object.getOwnPropertyNames(P)) {
    if (!k.startsWith('create') || ['createBuffer', 'createPeriodicWave'].includes(k)) continue;
    const orig = P[k];
    P[k] = function (...a) { const n = orig.apply(this, a); if (!(this instanceof OfflineAudioContext) && !this.__tapping) { m.created++; m.live++; m.kinds[k] = (m.kinds[k] || 0) + 1; m.liveKinds[k] = (m.liveKinds[k] || 0) + 1; reg.register(n, k); if (k === 'createDynamicsCompressor') m.limiters++; } return n; };
  }
  const S = AudioScheduledSourceNode.prototype; const st = S.start;
  S.start = function (...a) { if (!(this.context instanceof OfflineAudioContext)) { m.started++; const v = m.started - m.ended; if (v > m.maxVoices) m.maxVoices = v; this.addEventListener('ended', () => { m.ended++; }); } return st.apply(this, a); };
  const C = AudioNode.prototype; const cn = C.connect;
  C.connect = function (dest, ...a) {
    const ctx = this.context;
    if (dest === ctx.destination && !(ctx instanceof OfflineAudioContext)) {
      if (!ctx.__tap) { ctx.__tapping = true; ctx.__tap = ctx.createAnalyser(); ctx.__tapping = false; ctx.__tap.fftSize = 32768; ctx.__buf = new Float32Array(32768); }
      cn.call(this, ctx.__tap); m.destInputs = (m.destInputs || 0) + 1; const kk = this.constructor.name + (this.gain ? ':' + this.gain.value.toFixed(2) : ''); (m.destKinds ||= {})[kk] = (m.destKinds[kk] || 0) + 1;
    }
    return cn.call(this, dest, ...a);
  };
  setInterval(() => { for (const c of m.ctxs) if (c.__tap) { c.__tap.getFloatTimeDomainData(c.__buf); let p = 0; for (const x of c.__buf) { const a = Math.abs(x); if (a > p) p = a; } if (p > m.peak) m.peak = p; if (p > 1) m.overs++; } }, 300);
  let last = performance.now();
  const f = (t) => { const d = t - last; last = t; m.frames++; if (d > 50) m.slow++; if (d > m.worst) m.worst = d; requestAnimationFrame(f); };
  requestAnimationFrame(f);
  try { new PerformanceObserver((l) => { m.longtasks += l.getEntries().length; }).observe({ type: 'longtask', buffered: true }); } catch {}
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = { supportsFiber: true, renderers: new Map(), inject() { return 1; }, onCommitFiberRoot() { m.commits++; }, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {}, checkDCE() {}, isDisabled: false };
  window.__snap = async () => { for (let i = 0; i < 2; i++) { window.gc?.(); await new Promise((r) => setTimeout(r, 300)); } const c = m.ctxs[0]; return { ...m, ctxs: m.ctxs.length, state: c?.state, baseLatency: c?.baseLatency, sampleRate: c?.sampleRate, playout: c?.playoutStats ? JSON.stringify(c.playoutStats) : 'n/a', capacity: !!c?.renderCapacity }; };
})();
