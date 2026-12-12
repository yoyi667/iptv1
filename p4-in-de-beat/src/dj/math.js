/** Calculs des platines (purs, testés) : position, tempo, SYNC, phase, boucles, onde, MIDI. */

/** Position (s) dans le morceau. `anchor` = dernier point connu { pos, time, rate }. */
export function positionAt(anchor, now, playing, loop, duration) {
  let p = playing ? anchor.pos + (now - anchor.time) * anchor.rate : anchor.pos;
  if (loop && p >= loop.end) p = loop.start + ((p - loop.start) % (loop.end - loop.start));
  return Math.max(0, Math.min(duration, p));
}

/** Taux de lecture pour caler `bpm` sur `target` (ou sur son double / sa moitié), dans la plage du tempo. */
export function syncRate(bpm, target, range = 0.16) {
  for (const k of [1, 0.5, 2]) {
    const r = (target * k) / bpm;
    if (Math.abs(r - 1) <= range + 1e-9) return r;
  }
  return null;
}

/** Où en est-on dans le temps en cours (0 = pile sur le temps, 0,5 = entre deux) ? */
export const beatPhase = (pos, firstBeat, beatLen) => ((((pos - firstBeat) / beatLen) % 1) + 1) % 1;

/** Décale la position au plus près pour tomber sur la même phase que l'autre platine. */
export function alignPhase(pos, firstBeat, beatLen, targetPhase) {
  let d = targetPhase - beatPhase(pos, firstBeat, beatLen);
  if (d > 0.5) d -= 1;
  if (d < -0.5) d += 1;
  return pos + d * beatLen;
}

/** Boucle de `beats` temps qui démarre sur le temps juste avant `pos`. */
export function makeLoop(pos, beats, bpm, firstBeat = 0) {
  const beatLen = 60 / bpm;
  const unit = Math.min(1, beats) * beatLen; // une boucle plus courte qu'un temps se cale sur sa propre grille
  const start = firstBeat + Math.floor((pos - firstBeat) / unit + 1e-6) * unit;
  return { start: Math.max(0, start), end: Math.max(0, start) + beats * beatLen, beats };
}

/** Slicer : numéro (0-7) de la tranche jouée dans la boucle, -1 sans boucle. */
export function sliceAt(pos, loop, slices = 8) {
  if (!loop) return -1;
  const k = Math.floor(((pos - loop.start) / (loop.end - loop.start)) * slices);
  return Math.max(0, Math.min(slices - 1, k));
}

/** Crêtes de l'onde : `buckets` valeurs 0-1 (max absolu par tranche). */
export function peaks(data, buckets) {
  const out = new Float32Array(buckets);
  const size = data.length / buckets;
  for (let b = 0; b < buckets; b++) {
    let m = 0;
    const end = Math.min(data.length, Math.floor((b + 1) * size));
    for (let i = Math.floor(b * size); i < end; i++) { const v = Math.abs(data[i]); if (v > m) m = v; }
    out[b] = m;
  }
  return out;
}

/** Crêtes par bande de fréquences (graves < 250 Hz, médiums, aigus > 2,6 kHz), `buckets` cases, 0-1 ensemble.
 * Deux filtres passe-bas simples : graves = lp250, médiums = lp2600 − lp250, aigus = son − lp2600. */
export function bandPeaks(data, sampleRate, buckets) {
  const aL = 1 - Math.exp((-2 * Math.PI * 250) / sampleRate);
  const aH = 1 - Math.exp((-2 * Math.PI * 2600) / sampleRate);
  const low = new Float32Array(buckets); const mid = new Float32Array(buckets); const high = new Float32Array(buckets);
  const size = data.length / buckets;
  let l1 = 0; let l2 = 0; let max = 0;
  for (let i = 0; i < data.length; i++) {
    const x = data[i];
    l1 += aL * (x - l1);
    l2 += aH * (x - l2);
    const b = Math.min(buckets - 1, Math.floor(i / size));
    const lo = Math.abs(l1); const mi = Math.abs(l2 - l1); const hi = Math.abs(x - l2);
    if (lo > low[b]) low[b] = lo;
    if (mi > mid[b]) mid[b] = mi;
    if (hi > high[b]) high[b] = hi;
  }
  for (let b = 0; b < buckets; b++) max = Math.max(max, low[b], mid[b], high[b]);
  if (max > 0) [low, mid, high].forEach((a) => { for (let b = 0; b < buckets; b++) a[b] /= max; });
  return { low, mid, high };
}

/** Réduit des bandes à `buckets` cases en gardant la crête de chaque groupe. */
export function poolBands(bands, buckets) {
  const pool = (a) => {
    const out = new Float32Array(buckets);
    const size = a.length / buckets;
    for (let b = 0; b < buckets; b++) {
      let m = 0;
      for (let i = Math.floor(b * size); i < Math.min(a.length, Math.floor((b + 1) * size)); i++) if (a[i] > m) m = a[i];
      out[b] = m;
    }
    return out;
  };
  return { low: pool(bands.low), mid: pool(bands.mid), high: pool(bands.high) };
}

/** Message MIDI → { key, value 0-1 } ; null si ce n'est ni une note ni un bouton rotatif. */
export function parseMidi([status, d1, d2 = 0]) {
  const cmd = status & 0xf0;
  const ch = status & 0x0f;
  if (cmd === 0xb0) return { key: `cc:${ch}:${d1}`, value: d2 / 127, kind: 'cc' };
  if (cmd === 0x90 || cmd === 0x80) return { key: `note:${ch}:${d1}`, value: cmd === 0x90 && d2 > 0 ? 1 : 0, kind: 'note' };
  return null;
}

export const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** V5 S4c : valeur réelle d'une bande d'EQ (dB). Bande coupée, ou bouton tout à gauche = silence (-60). */
export const eqDb = (db, kill = false) => (kill || db <= -24 ? -60 : db);

/** V5 S4c : vitesse du scratch = secondes de son déplacées par la main / temps écoulé, signée, plafonnée à ±4. */
export function scratchRate(moved, dt, max = 4) {
  const r = moved / Math.max(dt, 0.001);
  if (Math.abs(r) < 0.02) return 0;
  return Math.max(-max, Math.min(max, r));
}
