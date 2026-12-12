/** Moteur DJ : 2 platines (lecteur normal + lecteur « key lock »), EQ 3 bandes, filtre, effets, crossfader, VU, enregistrement. */
import { createStemRouter } from './stems.js';
import * as Tone from 'tone';
import { outputFor } from '../audio/output.js';
import { positionAt, makeLoop, syncRate, alignPhase, beatPhase, bandPeaks, poolBands, eqDb, scratchRate } from './math.js';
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

function createDeck(out, cueBus) {
  const input = new Tone.Gain();
  const eq = new Tone.EQ3({ lowFrequency: 250, highFrequency: 2600 });
  const filter = new Tone.Filter({ type: 'lowpass', frequency: 20000, Q: 0.9 });
  const pre = new Tone.Gain(); // V5 S4c : point d'écoute avant le volume (pré-écoute casque)
  const fader = new Tone.Gain(0.85);
  const meter = new Tone.Meter({ normalRange: true, smoothing: 0.8 });
  const cueTap = new Tone.Gain(0).connect(cueBus);
  input.chain(eq, filter, pre, fader, out);
  pre.connect(cueTap);
  fader.connect(meter);
  const stems = createStemRouter(input); // V5 S5h : pistes séparées (batterie, basse, voix)
  const player = new Tone.Player().connect(stems.plain);
  const grain = new Tone.GrainPlayer({ grainSize: 0.12, overlap: 0.06 }).connect(stems.plain);
  const entry = () => (st.stemBuf ? stems.multi : stems.plain);
  const route = () => [player, grain].forEach((n) => { n.disconnect(); n.connect(entry()); });
  const fxNodes = Array(FX_SLOTS).fill(null); // 3 effets en chaîne : filtre → FX1 → FX2 → FX3 → volume
  let lastStart = 0;
  let bendTimer = null;
  let scr = null; // V5 S4c : main posée sur le vinyle { was, pos, dir, node, t, idle }
  let revBuf = null; // copie à l'envers du morceau (scratch en arrière), faite au premier scratch
  const raw = () => Tone.getContext().rawContext;
  const st = {
    buffer: null, title: '', source: null, bpm: 120, firstBeat: 0, duration: 0, overview: null, detail: null,
    rate: 1, range: 0.08, keyLock: false, playing: false, cue: 0, hot: Array(8).fill(null), loop: null, bend: 0,
    fx: Array.from({ length: FX_SLOTS }, () => ({ kind: null, amount: 0.5 })), kill: { low: false, mid: false, high: false }, vinyl: true, scratching: false, pfl: false, slicer: false, pitch: 0, eq: { low: 0, mid: 0, high: 0 }, filter: 0, volume: 0.85, gain: 0, key: '', style: '', artist: '', stemBuf: null, stemOn: [true, true, true], anchor: { pos: 0, time: 0, rate: 1 },
  };
  const src = () => (st.keyLock ? grain : player);
  const eff = () => st.rate * (1 + st.bend);
  const pos = () => (scr ? scr.pos : st.buffer ? positionAt(st.anchor, now(), st.playing, st.loop, st.duration) : 0);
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
    load(buffer, { title, bpm, firstBeat = 0, source, key = '', style = '', artist = '' }) {
      deck.pause();
      player.buffer = buffer; grain.buffer = buffer; grain.detune = 0; revBuf = null;
      st.stemBuf = null; st.stemOn = [true, true, true]; [0, 1, 2].forEach((k) => stems.set(k, true)); route();
      // Onde en 3 bandes (graves / médiums / aigus) : 120 cases par seconde, et 900 pour la vue d'ensemble.
      const detail = bandPeaks(buffer.getChannelData(0), buffer.sampleRate, Math.ceil(buffer.duration * 120));
      Object.assign(st, {
        buffer, title, source, key, style, artist, bpm, firstBeat, duration: buffer.duration, cue: firstBeat, hot: Array(8).fill(null), loop: null, slicer: false, pitch: 0,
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
    setEq(band, db) { st.eq[band] = db; eq[band].value = eqDb(db, st.kill[band]); },
    /** V5 S4c : coupe (ou rend) une bande d'un coup, sans toucher au bouton. */
    setKill(band, on) { st.kill = { ...st.kill, [band]: on }; eq[band].value = eqDb(st.eq[band], on); },
    setVinyl(on) { st.vinyl = on; },
    /** V5 S4c : pré-écoute au casque (avant le volume de la voie). */
    setPfl(on) { st.pfl = on; cueTap.gain.rampTo(on ? 1 : 0, 0.03); },
    /** V5 S4c, scratch : la main se pose (le disque s'arrête), bouge (le son suit, dans les deux sens), se lève (la lecture reprend). */
    scratchStart() {
      if (!st.buffer || scr) return;
      const was = st.playing;
      if (was) deck.pause();
      scr = { was, pos: pos(), dir: 0, node: null, t: now(), idle: null };
      st.scratching = true;
    },
    /** Remplace le son par ses pistes séparées (6 canaux), sans perdre la position. */
    setStems(buf6) {
      const was = st.playing; const p = pos();
      if (was) deck.pause();
      player.buffer = buf6; grain.buffer = buf6; revBuf = null;
      st.stemBuf = buf6; route();
      deck.seek(p);
      if (was) deck.play();
    },
    setStem(k, on) { st.stemOn = st.stemOn.map((v, i) => (i === k ? on : v)); stems.set(k, on); },
    scratchMove(deg) {
      if (!scr) return;
      const t = now();
      const dt = Math.max(0.008, t - scr.t);
      scr.t = t;
      const before = scr.pos;
      scr.pos = Math.max(0, Math.min(st.duration - 0.01, scr.pos + (deg / 360) * SPIN));
      const rate = scratchRate(scr.pos - before, dt);
      const dir = Math.sign(rate);
      if (dir && dir !== scr.dir) {
        scr.node?.stop();
        const playing = (st.stemBuf ?? st.buffer).get();
        if (dir < 0 && !revBuf) revBuf = reverseBuffer(raw(), playing);
        const n = raw().createBufferSource();
        n.buffer = dir > 0 ? playing : revBuf;
        n.playbackRate.value = Math.abs(rate);
        Tone.connect(n, entry());
        n.start(0, dir > 0 ? scr.pos : st.duration - scr.pos);
        scr.node = n; scr.dir = dir;
      } else if (scr.node) scr.node.playbackRate.setTargetAtTime(Math.abs(rate), raw().currentTime, 0.012);
      clearTimeout(scr.idle); // main immobile : le son s'arrête, comme un disque tenu
      scr.idle = setTimeout(() => scr?.node?.playbackRate.setTargetAtTime(0, raw().currentTime, 0.02), 60);
    },
    scratchEnd() {
      if (!scr) return;
      const { was, pos: p, node, idle } = scr;
      clearTimeout(idle);
      node?.stop();
      scr = null;
      st.scratching = false;
      deck.seek(p);
      if (was) deck.play();
    },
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
        filter.chain(...activeFx(st.fx).map((i) => fxNodes[i]), pre);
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

function reverseBuffer(ctx, b) {
  const r = ctx.createBuffer(b.numberOfChannels, b.length, b.sampleRate);
  for (let c = 0; c < b.numberOfChannels; c += 1) {
    const from = b.getChannelData(c); const to = r.getChannelData(c); const n = from.length;
    for (let i = 0; i < n; i += 1) to[i] = from[n - 1 - i];
  }
  return r;
}

/** V5 S4c : une 2e sortie audio (casque) n'existe que si le navigateur sait choisir la sortie d'un son. */
export const canPickOutput = () => typeof HTMLMediaElement !== 'undefined' && 'setSinkId' in HTMLMediaElement.prototype;
export async function audioOutputs() {
  const list = (await navigator.mediaDevices?.enumerateDevices?.()) ?? [];
  return list.filter((d) => d.kind === 'audiooutput' && d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications');
}

let graph = null;
export function dj() {
  if (graph) return graph;
  const out = outputFor().input; // sortie protégée (output.js)
  const master = new Tone.Gain(0.9);
  const room = new Tone.Gain(1).connect(out); // la salle : master → room → sortie
  master.connect(room);
  const meter = new Tone.Meter({ normalRange: true, smoothing: 0.85 });
  master.connect(meter);
  const xfade = new Tone.CrossFade(0.5).connect(master);
  const cueBus = new Tone.Gain(1); // pré-écoute : somme des voies avec le bouton casque allumé
  const mono = () => { const g = new Tone.Gain(1); g.channelCount = 1; g.channelCountMode = 'explicit'; g.channelInterpretation = 'speakers'; return g; }; // stéréo → mono
  const split = { left: mono(), right: mono(), merge: new Tone.Merge() };
  split.left.connect(split.merge, 0, 0);
  split.right.connect(split.merge, 0, 1);
  let sink = null; // { el, dest } pour une 2e sortie
  graph = {
    master, meter, xfade, phones: 'off',
    decks: { A: createDeck(xfade.a, cueBus), B: createDeck(xfade.b, cueBus) },
    /**
     * Sortie casque : 'off' ; 'split' = écouteurs séparés (gauche : pré-écoute, droite : la salle, en mono) ;
     * ou l'identifiant d'une 2e sortie audio (casque branché à part).
     */
    async setPhones(mode) {
      room.disconnect(); cueBus.disconnect(); split.merge.disconnect();
      if (sink) { sink.el.pause(); sink.el.srcObject = null; sink = null; }
      graph.phones = 'off';
      if (mode === 'split') {
        room.connect(split.right); cueBus.connect(split.left); split.merge.connect(out);
        graph.phones = 'split';
        return true;
      }
      room.connect(out);
      if (mode === 'off' || !canPickOutput()) return mode === 'off';
      try {
        const dest = Tone.getContext().rawContext.createMediaStreamDestination();
        Tone.connect(cueBus, dest);
        const el = new Audio();
        el.srcObject = dest.stream;
        await el.setSinkId(mode);
        await el.play();
        sink = { el, dest };
        graph.phones = mode;
        return true;
      } catch {
        cueBus.disconnect();
        return false;
      }
    },
  };
  return graph;
}
export const level = (m) => { const v = m.getValue(); return Math.min(1, Array.isArray(v) ? Math.max(...v) : v); };
