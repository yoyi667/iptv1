/** Moteur DJ : 2 platines (lecteur normal + lecteur « key lock »), EQ 3 bandes, filtre, effets, crossfader, VU, enregistrement. */
import * as Tone from 'tone';
import { outputFor } from '../audio/output.js';
import { positionAt, makeLoop, syncRate, alignPhase, beatPhase, bandPeaks, poolBands } from './math.js';
import { FX_SLOTS, activeFx } from './padModes.js';

export const FX = [
  { id: 'echo', label: 'Écho' },
  { id: 'reverb', label: 'Reverb' },
  { id: 'filter', label: 'Filtre' },
  { id: 'flanger', label: 'Flanger' },
  { id: 'phaser', label: 'Phaser' },
];
const SPIN = 1.8; // secondes de son pour un tour de jog (comme un vinyle 33 tours)
const now = () => Tone.immediate();

function makeFx(kind, bpm) {
  if (kind === 'echo') return new Tone.FeedbackDelay({ delayTime: (60 / bpm) * 0.75, feedback: 0.45 });
  if (kind === 'reverb') return new Tone.Freeverb({ roomSize: 0.86, dampening: 3000 });
  if (kind === 'filter') return new Tone.AutoFilter({ frequency: bpm / 60 / 4, baseFrequency: 180, octaves: 5.5 }).start();
  if (kind === 'phaser') return new Tone.Phaser({ frequency: bpm / 60 / 2, octaves: 3, baseFrequency: 400 });
  return new Tone.Chorus({ frequency: 0.22, delayTime: 2.2, depth: 0.95, feedback: 0.72, spread: 0 }).start();
}

function createDeck(out) {
  const input = new Tone.Gain();
  const eq = new Tone.EQ3({ lowFrequency: 250, highFrequency: 2600 });
  const filter = new Tone.Filter({ type: 'lowpass', frequency: 20000, Q: 0.9 });
  const fader = new Tone.Gain(0.85);
  const meter = new Tone.Meter({ normalRange: true, smoothing: 0.8 });
  input.chain(eq, filter, fader, out);
  fader.connect(meter);
  const player = new Tone.Player().connect(input);
  const grain = new Tone.GrainPlayer({ grainSize: 0.12, overlap: 0.06 }).connect(input);
  const fxNodes = Array(FX_SLOTS).fill(null); // 3 effets en chaîne : filtre → FX1 → FX2 → FX3 → volume
  let lastStart = 0;
  let bendTimer = null;
  const st = {
    buffer: null, title: '', source: null, bpm: 120, firstBeat: 0, duration: 0, overview: null, detail: null,
    rate: 1, range: 0.08, keyLock: false, playing: false, cue: 0, hot: Array(8).fill(null), loop: null, bend: 0,
    fx: Array.from({ length: FX_SLOTS }, () => ({ kind: null, amount: 0.5 })), slicer: false, pitch: 0, eq: { low: 0, mid: 0, high: 0 }, filter: 0, volume: 0.85, gain: 0, key: '', style: '', anchor: { pos: 0, time: 0, rate: 1 },
  };
  const src = () => (st.keyLock ? grain : player);
  const eff = () => st.rate * (1 + st.bend);
  const pos = () => (st.buffer ? positionAt(st.anchor, now(), st.playing, st.loop, st.duration) : 0);
  const reanchor = () => { st.anchor = { pos: pos(), time: now(), rate: eff() }; };
  const setLoopNodes = () => [player, grain].forEach((p) => {
    p.loop = !!st.loop;
    if (st.loop) { p.loopStart = st.loop.start; p.loopEnd = st.loop.end; }
  });
  const startAt = (p) => {
    const at = Math.max(now() + 0.03, lastStart + 0.01);
    lastStart = at;
    src().playbackRate = eff();
    setLoopNodes();
    src().start(at, p);
    st.anchor = { pos: p, time: at, rate: eff() };
  };

  const deck = {
    st, meter,
    pos,
    effBpm: () => st.bpm * eff(),
    load(buffer, { title, bpm, firstBeat = 0, source, key = '', style = '' }) {
      deck.pause();
      player.buffer = buffer; grain.buffer = buffer; grain.detune = 0;
      // Onde en 3 bandes (graves / médiums / aigus) : 120 cases par seconde, et 900 pour la vue d'ensemble.
      const detail = bandPeaks(buffer.getChannelData(0), buffer.sampleRate, Math.ceil(buffer.duration * 120));
      Object.assign(st, {
        buffer, title, source, key, style, bpm, firstBeat, duration: buffer.duration, cue: firstBeat, hot: Array(8).fill(null), loop: null, slicer: false, pitch: 0,
        overview: poolBands(detail, 900), detail, anchor: { pos: firstBeat, time: now(), rate: eff() },
      });
      setLoopNodes();
    },
    play() {
      if (!st.buffer || st.playing) return;
      let p = pos();
      if (p >= st.duration - 0.05) p = 0;
      startAt(p);
      st.playing = true;
    },
    pause() {
      if (!st.playing) return;
      reanchor();
      src().stop();
      st.playing = false;
    },
    toggle: () => (st.playing ? deck.pause() : deck.play()),
    seek(p) {
      if (!st.buffer) return;
      const to = Math.max(0, Math.min(st.duration - 0.01, p));
      if (st.loop && (to < st.loop.start || to >= st.loop.end)) deck.setLoop(null);
      if (st.playing) { src().stop(); startAt(to); } else st.anchor = { pos: to, time: now(), rate: eff() };
    },
    /** CUE : en lecture, revient au repère et s'arrête ; à l'arrêt, pose le repère ici. */
    cue() {
      if (st.playing) { deck.pause(); deck.seek(st.cue); } else st.cue = pos();
    },
    hotCue(i) {
      if (st.hot[i] == null) st.hot[i] = pos();
      else deck.seek(st.hot[i]);
    },
    clearHotCue(i) { st.hot[i] = null; },
    setRate(r) {
      reanchor();
      st.rate = Math.max(1 - st.range, Math.min(1 + st.range, r));
      src().playbackRate = eff();
      st.fx.forEach((f, i) => { if (f.kind === 'echo' && fxNodes[i]) fxNodes[i].delayTime.rampTo(60 / deck.effBpm() * 0.75, 0.1); });
    },
    setRange(range) { st.range = range; deck.setRate(st.rate); },
    /** Jog : à l'arrêt on déplace la lecture, en lecture on pousse/freine un instant. */
    jog(deg) {
      if (!st.buffer) return;
      if (!st.playing) { deck.seek(pos() + (deg / 360) * SPIN); return; }
      reanchor();
      st.bend = Math.max(-0.25, Math.min(0.25, deg * 0.01));
      src().playbackRate = eff();
      clearTimeout(bendTimer);
      bendTimer = setTimeout(() => { reanchor(); st.bend = 0; src().playbackRate = eff(); }, 90);
    },
    setKeyLock(on) {
      if (on === st.keyLock) return;
      const p = pos();
      if (st.playing) src().stop();
      st.keyLock = on;
      if (st.playing) startAt(p);
    },
    /** SYNC : même tempo que l'autre platine, et, si les deux jouent, temps calés ensemble. */
    sync(other) {
      if (!st.buffer || !other.st.buffer) return false;
      const r = syncRate(st.bpm, other.effBpm(), st.range);
      if (r == null) return false;
      deck.setRate(r);
      if (st.playing && other.st.playing) {
        const phase = beatPhase(other.pos(), other.st.firstBeat, 60 / other.st.bpm);
        deck.seek(alignPhase(pos(), st.firstBeat, 60 / st.bpm, phase));
      }
      return true;
    },
    setLoop(beats) {
      reanchor();
      st.loop = beats ? makeLoop(pos(), beats, st.bpm, st.firstBeat) : null;
      setLoopNodes();
    },
    setEq(band, db) { st.eq[band] = db; eq[band].value = db <= -24 ? -60 : db; },
    /** Filtre bipolaire : à gauche on étouffe (passe-bas), à droite on amincit (passe-haut). */
    setFilter(v) {
      st.filter = v;
      if (Math.abs(v) < 0.03) { filter.type = 'lowpass'; filter.frequency.rampTo(20000, 0.05); return; }
      filter.type = v < 0 ? 'lowpass' : 'highpass';
      filter.frequency.rampTo(v < 0 ? 20000 * 2 ** (v * 9.5) : 20 * 2 ** (v * 9.5), 0.05);
    },
    setVolume(v) { st.volume = v; fader.gain.rampTo(v, 0.03); },
    /** Gain d'entrée (trim) en dB : égalise un morceau trop fort ou trop faible avant l'EQ. */
    setGain(db) { st.gain = Math.max(-12, Math.min(12, db)); input.gain.rampTo(Tone.dbToGain(st.gain), 0.03); },
    /** Emplacement `slot` (0-2) : choisit l'effet (null = aucun) et son dosage. */
    setFx(slot, kind, amount = st.fx[slot].amount) {
      if (kind !== st.fx[slot].kind) {
        filter.disconnect();
        fxNodes.forEach((n) => n?.disconnect());
        fxNodes[slot]?.dispose();
        fxNodes[slot] = kind ? makeFx(kind, deck.effBpm()) : null;
        st.fx = st.fx.map((f, i) => (i === slot ? { ...f, kind } : f));
        filter.chain(...activeFx(st.fx).map((i) => fxNodes[i]), fader);
      }
      st.fx = st.fx.map((f, i) => (i === slot ? { kind, amount } : f));
      if (fxNodes[slot]) fxNodes[slot].wet.value = amount;
    },
    /** Slicer : boucle les 8 temps à partir d'ici ; les pads sautent à une tranche. */
    setSlicer(on) {
      if (!st.buffer || on === st.slicer) return;
      st.slicer = on;
      deck.setLoop(on ? 8 : null);
    },
    slice(k) {
      if (!st.slicer || !st.loop) return;
      deck.seek(st.loop.start + (k * (st.loop.end - st.loop.start)) / 8);
      if (!st.playing) deck.play();
    },
    /** Pitch play : rejoue le repère 1 (ou le CUE) transposé de `semi` demi-tons, tempo inchangé (passe en key lock). */
    pitchPlay(semi) {
      if (!st.buffer) return;
      if (!st.keyLock) deck.setKeyLock(true);
      st.pitch = semi;
      grain.detune = semi * 100;
      deck.seek(st.hot[0] ?? st.cue);
      if (!st.playing) deck.play();
    },
    resetPitch() { st.pitch = 0; grain.detune = 0; },
    /** Fin du morceau sans boucle : on s'arrête proprement. */
    tick() { if (st.playing && !st.loop && pos() >= st.duration - 0.02) { deck.pause(); st.anchor.pos = st.duration; } },
  };
  return deck;
}

let graph = null;
export function dj() {
  if (graph) return graph;
  const master = new Tone.Gain(0.9).connect(outputFor().input); // sortie protégée (output.js)
  const meter = new Tone.Meter({ normalRange: true, smoothing: 0.85 });
  master.connect(meter);
  const xfade = new Tone.CrossFade(0.5).connect(master);
  graph = { master, meter, xfade, decks: { A: createDeck(xfade.a), B: createDeck(xfade.b) } };
  return graph;
}
export const level = (m) => { const v = m.getValue(); return Math.min(1, Array.isArray(v) ? Math.max(...v) : v); };
