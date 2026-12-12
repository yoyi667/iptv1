/** Instruments 100 % synthèse + « rig » (pistes, mixage, VU) réutilisé en live et à l'export. */
import { masterVolOf, shiftPitch } from '../music/master.js';
import * as Tone from 'tone';
import { outputFor } from './output.js';
import { drumEvents, noteEvents, audibleIds } from './schedule.js';
import { DEFAULT_FX } from '../store/migrate.js';
import { takeStart, voiceStartsAt } from './mediaMath.js';
import { playsIn } from '../music/song.js';
import { autoValue, filterHz, bpmAt } from '../music/automation.js';
import { meterOf, clickAt } from '../music/meter.js';
import { createVocoder } from './vocoder.js';
import { vocoderTrack } from './vocoderMath.js';

const midiHz = (m) => Tone.Frequency(m, 'midi').toFrequency();

/**
 * Une voix mono exige des départs strictement croissants. Si la page rame, le séquenceur est en retard et
 * Tone ramène les départs passés à « maintenant » : deux coups tomberaient au même instant et planteraient.
 * On garde donc des départs croissants, en lisant l'horloge du synthé lui-même (l'export a la sienne).
 */
function monotonic(node, fn) {
  let last = -Infinity;
  return (t, ...rest) => {
    // +10 ms : l'horloge audio avance même pendant ce calcul ; sans marge, Tone recalerait encore sur « maintenant ».
    const at = Math.max(t, node.context.currentTime + 0.01, last + 0.001);
    last = at;
    return fn(at, ...rest);
  };
}

function drumKit() {
  const kick = new Tone.MembraneSynth({ pitchDecay: 0.045, octaves: 6, envelope: { attack: 0.001, decay: 0.45, sustain: 0, release: 0.1 } });
  const snareFilter = new Tone.Filter(1800, 'highpass');
  const snare = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.18, sustain: 0 } }).connect(snareFilter);
  const snareBody = new Tone.MembraneSynth({ pitchDecay: 0.02, octaves: 2, envelope: { decay: 0.12, sustain: 0 }, volume: -10 });
  const clapFilter = new Tone.Filter(1200, 'bandpass');
  const clap = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.003, decay: 0.14, sustain: 0 } }).connect(clapFilter);
  const metal = (decay) => new Tone.MetalSynth({ envelope: { attack: 0.001, decay, release: 0.01 }, harmonicity: 5.1, modulationIndex: 32, resonance: 7000, octaves: 1.5, volume: -14 });
  const hat = metal(0.05);
  const openhat = metal(0.32);
  const perc = new Tone.MembraneSynth({ pitchDecay: 0.008, octaves: 1.5, envelope: { decay: 0.09, sustain: 0 }, volume: -6 });
  return {
    kick: { out: kick, hit: monotonic(kick, (t, v) => kick.triggerAttackRelease('C1', 0.4, t, v)) },
    snare: { out: [snareFilter, snareBody], hit: monotonic(snare, (t, v) => { snare.triggerAttackRelease(0.18, t, v); snareBody.triggerAttackRelease('A2', 0.1, t, v); }) },
    clap: { out: clapFilter, hit: monotonic(clap, (t, v) => clap.triggerAttackRelease(0.14, t, v)) },
    hat: { out: hat, hit: monotonic(hat, (t, v) => hat.triggerAttackRelease(420, 0.05, t, v * 0.8)) },
    openhat: { out: openhat, hit: monotonic(openhat, (t, v) => openhat.triggerAttackRelease(420, 0.3, t, v * 0.7)) },
    perc: { out: perc, hit: monotonic(perc, (t, v) => perc.triggerAttackRelease('G4', 0.08, t, v)) },
    nodes: [kick, snare, snareFilter, snareBody, clap, clapFilter, hat, openhat, perc],
  };
}

const DRUM_IDS = ['kick', 'snare', 'clap', 'hat', 'openhat', 'perc'];

/** Instrument polyphonique générique. */
function poly(synth, out, nodes) {
  return {
    out, nodes,
    play: (p, d, t, v) => synth.triggerAttackRelease(midiHz(p), d, t, v),
    on: (p, v) => synth.triggerAttack(midiHz(p), undefined, v),
    off: (p) => synth.triggerRelease(midiHz(p)),
  };
}

/** Cordes pincées : plusieurs voix « Karplus-Strong » jouées à tour de rôle. */
function plucked(count, opts, gain) {
  const out = new Tone.Gain(gain);
  const voices = Array.from({ length: count }, () => new Tone.PluckSynth(opts).connect(out));
  let i = 0;
  const pluck = (p, t) => voices[i++ % voices.length].triggerAttack(midiHz(p), t);
  return { out, nodes: [...voices, out], play: (p, d, t) => pluck(p, t), on: (p) => pluck(p), off: () => {} };
}

/** Cordes frottées : dents de scie douces + filtre + vibrato. */
function bowed(cutoff, attack, volume) {
  const synth = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'fatsawtooth', count: 2, spread: 14 }, envelope: { attack, decay: 0.2, sustain: 0.85, release: 0.45 }, volume });
  const filter = new Tone.Filter(cutoff, 'lowpass');
  const vib = new Tone.Vibrato(5.2, 0.07);
  synth.chain(filter, vib);
  return poly(synth, vib, [synth, filter, vib]);
}

/** Chorale : voyelle obtenue par 3 filtres « formants » (comme la bouche qui s'ouvre ou s'arrondit). */
function choir(vowel) {
  const out = new Tone.Gain(1.8);
  const vib = new Tone.Vibrato(4.8, 0.12);
  const formants = vowel === 'aah' ? [[800, 1], [1150, 0.5], [2900, 0.25]] : [[350, 1], [600, 0.45], [2400, 0.12]];
  const nodes = formants.flatMap(([f, g]) => {
    const bp = new Tone.Filter({ type: 'bandpass', frequency: f, Q: 6 });
    const gn = new Tone.Gain(g);
    vib.connect(bp); bp.connect(gn); gn.connect(out);
    return [bp, gn];
  });
  const synth = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'fatsawtooth', count: 3, spread: 22 }, envelope: { attack: 0.28, decay: 0.1, sustain: 0.9, release: 0.9 }, volume: -4 }).connect(vib);
  return poly(synth, out, [synth, vib, ...nodes, out]);
}

/** Crée un instrument mélodique (id du catalogue) : { out, play(pitch, dur, time, vel, slideTo), on, off, nodes }. */
export function createInstrument(kind) {
  if (kind === 'bass') {
    const dist = new Tone.Distortion(0.25);
    const s = new Tone.MonoSynth({ oscillator: { type: 'sine' }, filter: { Q: 0, type: 'lowpass', rolloff: -12 }, filterEnvelope: { attack: 0.001, decay: 0.2, sustain: 1, baseFrequency: 900, octaves: 0 }, envelope: { attack: 0.002, decay: 1.4, sustain: 0.55, release: 0.25 } }).connect(dist);
    const playAt = monotonic(s, (t, pitch, dur, v, slideTo) => {
      s.triggerAttack(midiHz(pitch), t, v);
      if (slideTo != null) {
        s.frequency.setValueAtTime(midiHz(pitch), t + dur * 0.55);
        s.frequency.exponentialRampToValueAtTime(midiHz(slideTo), t + dur * 0.95);
      }
      s.triggerRelease(t + dur);
    });
    return {
      out: dist, nodes: [s, dist],
      play: (pitch, dur, t, v, slideTo) => playAt(t, pitch, dur, v, slideTo),
      on: (p, v) => s.triggerAttack(midiHz(p), undefined, v),
      off: () => s.triggerRelease(),
    };
  }
  switch (kind) {
    case 'guitar': return plucked(6, { attackNoise: 1.2, dampening: 3800, resonance: 0.92 }, 1.4);
    case 'harp': return plucked(10, { attackNoise: 0.5, dampening: 7000, resonance: 0.97 }, 1.1);
    case 'violin': return bowed(4200, 0.12, -13);
    case 'viola': return bowed(3000, 0.14, -12);
    case 'cello': return bowed(2000, 0.16, -10);
    case 'contrabass': return bowed(1100, 0.1, -6);
    case 'choirAah': return choir('aah');
    case 'choirOoh': return choir('ooh');
    case 'brass': {
      const synth = new Tone.PolySynth(Tone.MonoSynth, { oscillator: { type: 'sawtooth' }, filter: { Q: 2, type: 'lowpass', rolloff: -24 }, filterEnvelope: { attack: 0.06, decay: 0.25, sustain: 0.6, release: 0.4, baseFrequency: 280, octaves: 3.2 }, envelope: { attack: 0.05, decay: 0.2, sustain: 0.8, release: 0.3 }, volume: -14 });
      const out = new Tone.Gain(1); synth.connect(out);
      return poly(synth, out, [synth, out]);
    }
    case 'woodwind': {
      const synth = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.07, decay: 0.1, sustain: 0.9, release: 0.25 }, volume: -9 });
      const filter = new Tone.Filter(3200, 'lowpass');
      const vib = new Tone.Vibrato(5.5, 0.06);
      synth.chain(filter, vib);
      return poly(synth, vib, [synth, filter, vib]);
    }
    case 'timpani': {
      const synth = new Tone.PolySynth(Tone.MembraneSynth, { pitchDecay: 0.03, octaves: 1.3, envelope: { attack: 0.002, decay: 1.6, sustain: 0.05, release: 1.2 }, volume: -8 });
      const filter = new Tone.Filter(1200, 'lowpass'); synth.connect(filter);
      return poly(synth, filter, [synth, filter]);
    }
    case 'synth': {
      const synth = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'fatsawtooth', count: 3, spread: 24 }, envelope: { attack: 0.04, decay: 0.3, sustain: 0.5, release: 0.6 }, volume: -14 });
      const filter = new Tone.Filter(2400, 'lowpass'); synth.connect(filter);
      return poly(synth, filter, [synth, filter]);
    }
    default: { // piano électrique doux
      const synth = new Tone.PolySynth(Tone.FMSynth, { harmonicity: 3, modulationIndex: 8, oscillator: { type: 'sine' }, modulation: { type: 'sine' }, envelope: { attack: 0.004, decay: 1.4, sustain: 0.15, release: 0.9 }, modulationEnvelope: { attack: 0.002, decay: 0.6, sustain: 0, release: 0.4 }, volume: -10 });
      const filter = new Tone.Filter(5000, 'lowpass'); synth.connect(filter);
      return poly(synth, filter, [synth, filter]);
    }
  }
}

/** Sons des pads en plus (page Instruments) : toms, rim, cloche, shaker, crash. */
function padSound(id, out) {
  if (id === 'tomlo' || id === 'tomhi') {
    const s = new Tone.MembraneSynth({ pitchDecay: 0.03, octaves: 2.5, envelope: { attack: 0.001, decay: 0.32, sustain: 0, release: 0.05 }, volume: -4 }).connect(out);
    return { nodes: [s], hit: monotonic(s, (t, v) => s.triggerAttackRelease(id === 'tomlo' ? 'G2' : 'D3', 0.3, t, v)) };
  }
  if (id === 'rim') {
    const f = new Tone.Filter(2600, 'bandpass').connect(out);
    const s = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.035, sustain: 0 }, volume: -2 }).connect(f);
    return { nodes: [s, f], hit: monotonic(s, (t, v) => s.triggerAttackRelease(0.035, t, v)) };
  }
  if (id === 'cowbell') {
    const f = new Tone.Filter(900, 'bandpass').connect(out);
    const s = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'square' }, envelope: { attack: 0.001, decay: 0.22, sustain: 0, release: 0.05 }, volume: -16 }).connect(f);
    return { nodes: [s, f], hit: monotonic(s, (t, v) => s.triggerAttackRelease([540, 800], 0.2, t, v)) };
  }
  if (id === 'shaker') {
    const f = new Tone.Filter(6500, 'highpass').connect(out);
    const s = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.012, decay: 0.08, sustain: 0 }, volume: -8 }).connect(f);
    return { nodes: [s, f], hit: monotonic(s, (t, v) => s.triggerAttackRelease(0.08, t, v)) };
  }
  const s = new Tone.MetalSynth({ envelope: { attack: 0.001, decay: 1.2, release: 0.2 }, harmonicity: 5.1, modulationIndex: 40, resonance: 5200, octaves: 1.5, volume: -20 }).connect(out);
  return { nodes: [s], hit: monotonic(s, (t, v) => s.triggerAttackRelease(300, 1.2, t, v * 0.7)) };
}

/** Joueur autonome pour la page d'un instrument (sans projet). */
export function createPlayer(kind) {
  const limiter = new Tone.Gain(1).connect(outputFor().input); // vers la sortie protégée (output.js)
  const verb = new Tone.Freeverb({ roomSize: 0.7, dampening: 3500, wet: 0.18 }).connect(limiter);
  const clickSynth = new Tone.Synth({ oscillator: { type: 'square' }, envelope: { attack: 0.001, decay: 0.03, sustain: 0, release: 0.01 }, volume: -14 }).connect(limiter);
  const click = monotonic(clickSynth, (t, high) => clickSynth.triggerAttackRelease(high ? 'C6' : 'G5', 0.03, t));
  const common = { click, now: () => Tone.now() };
  if (kind === 'drums') {
    const kit = drumKit();
    DRUM_IDS.forEach((id) => [kit[id].out].flat().forEach((o) => o.connect(verb)));
    const extra = {}; // V5 S6 : sons en plus des pads 4×4, créés au premier coup (jamais dans le studio)
    const more = (id) => (extra[id] ??= padSound(id, verb));
    const hit = (id, t = Tone.now() + 0.01, v = 1) => (kit[id] ?? more(id)).hit(t, v);
    return { ...common, hit, dispose: () => [...kit.nodes, ...Object.values(extra).flatMap((x) => x.nodes), clickSynth, verb, limiter].forEach((n) => n.dispose()) };
  }
  const inst = createInstrument(kind);
  inst.out.connect(verb);
  return {
    ...common,
    on: (p, v = 0.8) => inst.on(p, v), off: (p) => inst.off(p),
    play: (p, d = 0.5, t = Tone.now() + 0.01) => inst.play(p, d, t, 0.8),
    dispose: () => [...inst.nodes, clickSynth, verb, limiter].forEach((n) => n.dispose()),
  };
}

/**
 * Tranche de console : entrée → [effets actifs seulement] → « pompe » (sidechain) → canal (volume/pan) → master,
 * + envois vers la reverb et l'écho partagés. Un effet éteint est retiré du circuit : il ne coûte rien au processeur.
 */
function createStrip(dest, buses) {
  const input = new Tone.Gain(1);
  const duck = new Tone.Gain(1);
  const ch = new Tone.Channel();
  const meter = new Tone.Meter({ normalRange: true, smoothing: 0.8 });
  const sendR = new Tone.Gain(0);
  const sendD = new Tone.Gain(0);
  const autoGain = new Tone.Gain(1); // automation du volume
  ch.connect(dest);
  ch.connect(meter);
  const fx = {};
  const make = {
    filter: () => new Tone.Filter({ type: 'lowpass', frequency: 20000, rolloff: -24 }),
    eq: () => new Tone.EQ3(0, 0, 0),
    drive: () => new Tone.Distortion(0.2),
    vocoder: () => createVocoder(),
    // Flanger : un chorus très court et réinjecté (le son « avion qui passe »).
    flanger: () => new Tone.Chorus({ frequency: 0.25, delayTime: 2.5, depth: 0.9, feedback: 0.6, spread: 0 }).start(),
    phaser: () => new Tone.Phaser({ frequency: 0.5, octaves: 3, baseFrequency: 500 }),
    autoFilter: () => new Tone.Filter({ type: 'lowpass', frequency: 20000, rolloff: -12 }),
    comp: () => new Tone.Compressor({ threshold: -22, ratio: 4, attack: 0.01, release: 0.15 }),
    makeup: () => new Tone.Gain(Tone.dbToGain(5)),
  };
  const get = (k) => (k === 'duck' ? duck : (fx[k] ??= make[k]()));
  let chainKey = null;
  let rOn = false; let dOn = false;
  let duckLast = -Infinity;
  let autoVol = false;
  input.connect(ch);
  return {
    input, ch, meter, sidechain: false,
    get nodes() { return [input, duck, autoGain, ch, meter, sendR, sendD, ...Object.values(fx)]; },
    /** Applique les effets (bypass = « Avant » : tout neutre) et prépare l'automation de la piste. */
    setFx(fxv = DEFAULT_FX(), bypass = false, auto = null) {
      const f = bypass ? DEFAULT_FX() : fxv;
      const active = [];
      if (f.vocoder > 0) { get('vocoder').wet = f.vocoder; active.push('vocoder'); }
      if (f.filter.on) { const n = get('filter'); n.type = f.filter.type; n.frequency.value = f.filter.freq; active.push('filter'); }
      if (f.eq.low || f.eq.mid || f.eq.high) { const n = get('eq'); n.low.value = f.eq.low; n.mid.value = f.eq.mid; n.high.value = f.eq.high; active.push('eq'); }
      if (f.drive > 0) { get('drive').distortion = f.drive; active.push('drive'); }
      if (f.flanger > 0) { get('flanger').wet.value = f.flanger; active.push('flanger'); }
      if (f.phaser > 0) { get('phaser').wet.value = f.phaser; active.push('phaser'); }
      if (f.comp) active.push('comp', 'makeup');
      if (f.sidechain) active.push('duck');
      if (auto?.filter) active.push('autoFilter');
      if (autoVol && !auto?.volume) { autoGain.gain.cancelScheduledValues(0); autoGain.gain.value = 1; }
      autoVol = !!auto?.volume;
      const key = active.join();
      if (key !== chainKey) {
        [input, duck, autoGain, ...Object.values(fx)].forEach((n) => n.disconnect());
        // Le vocoder n'est pas un nœud Tone : on branche sa sortie à la main.
        const seq = [input, ...active.map(get), autoGain, ch];
        seq.slice(1).forEach((n, k) => (seq[k].isVocoder ? seq[k].output : seq[k]).connect(n.isVocoder ? n.input : n));
        chainKey = key;
      }
      if (!rOn && (f.reverb > 0 || auto?.reverb)) { ch.connect(sendR); sendR.connect(buses.reverb()); rOn = true; }
      if (!dOn && (f.delay > 0 || auto?.delay)) { ch.connect(sendD); sendD.connect(buses.delay()); dOn = true; }
      // Une courbe de reverb / d'écho pilote l'envoi ; sinon c'est le bouton de l'effet.
      if (!auto?.reverb) { sendR.gain.cancelScheduledValues(0); sendR.gain.value = f.reverb; }
      if (!auto?.delay) { sendD.gain.cancelScheduledValues(0); sendD.gain.value = f.delay; }
      this.sidechain = !!f.sidechain;
    },
    /** Automation : au début de chaque temps, glisse du point de ce temps vers celui du suivant. */
    automate(auto, step, time, beat, loop = 64) {
      const v = autoValue(auto?.volume, step, loop);
      if (v) { const g = autoGain.gain; g.cancelScheduledValues(time); g.setValueAtTime(v.now, time); g.linearRampToValueAtTime(v.next, time + beat); }
      [[auto?.reverb, sendR], [auto?.delay, sendD]].forEach(([c, send]) => {
        const s = autoValue(c, step, loop);
        if (s) { const g = send.gain; g.cancelScheduledValues(time); g.setValueAtTime(s.now, time); g.linearRampToValueAtTime(s.next, time + beat); }
      });
      const f = autoValue(auto?.filter, step, loop);
      if (f && fx.autoFilter) { const q = fx.autoFilter.frequency; q.cancelScheduledValues(time); q.setValueAtTime(filterHz(f.now), time); q.exponentialRampToValueAtTime(filterHz(f.next), time + beat); }
    },
    /** Vocoder : le synthé joue une note de la piste choisie (rien si l'effet est coupé). */
    vocode(pitch, dur, time) { if (chainKey?.startsWith('vocoder')) fx.vocoder.play(pitch, dur, time); },
    /** La « pompe » : le son baisse à chaque kick puis remonte. */
    duck(t) {
      const at = Math.max(t, duck.context.currentTime + 0.01, duckLast + 0.001);
      duckLast = at;
      duck.gain.cancelScheduledValues(at);
      duck.gain.setValueAtTime(0.22, at);
      duck.gain.linearRampToValueAtTime(1, at + 0.2);
    },
  };
}

/**
 * Le « rig » : toutes les pistes du projet, leurs effets, le master.
 * `preview` : un 2e jeu de voix pour l'aperçu et le clavier. Un synthé mono (kick, basse…) exige des départs
 * toujours plus tardifs : partagé avec le séquenceur, un clic pendant la lecture le ferait planter.
 */
/** `bare` : sans le compresseur général (export des pistes séparées). */
export function createRig({ preview = true, bare = false } = {}) {
  const out = outputFor(); // sortie protégée : partagée en direct, à part pour un export
  const limiter = new Tone.Gain(1).connect(out.input);
  const master = (bare ? new Tone.Gain(1) : new Tone.Compressor({ threshold: -16, ratio: 3, attack: 0.01, release: 0.2 })).connect(limiter);
  const masterMeter = new Tone.Meter({ normalRange: true, smoothing: 0.85 });
  master.connect(masterMeter);
  // Reverb et écho partagés, créés au premier envoi (sinon ils tourneraient pour rien).
  let reverbBus = null; let delayBus = null;
  const buses = {
    reverb: () => (reverbBus ??= new Tone.Freeverb({ roomSize: 0.84, dampening: 3200, wet: 1 }).connect(master)),
    delay: () => (delayBus ??= new Tone.FeedbackDelay({ delayTime: 0.3, feedback: 0.38, wet: 1 }).connect(master)),
  };
  const click = new Tone.Synth({ oscillator: { type: 'square' }, envelope: { attack: 0.001, decay: 0.03, sustain: 0, release: 0.01 }, volume: -12 }).connect(master);
  const base = [limiter, master, masterMeter, click, { dispose: out.dispose }];
  const strips = {};

  const kit = drumKit(); base.push(...kit.nodes);
  const drums = {}; const previewDrums = {};
  DRUM_IDS.forEach((id) => {
    strips[id] = createStrip(master, buses);
    drums[id] = kit[id];
    [kit[id].out].flat().forEach((o) => o.connect(strips[id].input));
  });
  const melodic = {}; const previewMelodic = {}; const kinds = {};
  /** Voix d'aperçu (clic, clavier) créées au premier usage : sinon elles doublent le calcul pour rien. */
  const previewVoice = (id) => {
    if (!preview) return null;
    if (DRUM_IDS.includes(id)) {
      if (!previewDrums[id]) {
        const pkit = drumKit(); base.push(...pkit.nodes);
        DRUM_IDS.forEach((d) => { previewDrums[d] = pkit[d]; [pkit[d].out].flat().forEach((o) => o.connect(strips[d].input)); });
      }
      return previewDrums[id];
    }
    if (!kinds[id]) return null;
    if (!previewMelodic[id]) { previewMelodic[id] = createInstrument(kinds[id]); previewMelodic[id].out.connect(strips[id].input); }
    return previewMelodic[id];
  };
  // Voix (mode cabine) : un lecteur sur sa propre tranche. Tag : joué une fois au début, sans effets.
  let voicePlayer = null;
  const tagGain = new Tone.Gain(0.9).connect(master);
  const tagPlayer = new Tone.Player().connect(tagGain);
  base.push(tagGain, tagPlayer);
  let media = { voice: null, tag: null };

  const rig = {
    drums, melodic, previewDrums, previewMelodic, previewVoice, strips, masterMeter, click,
    isDrum: (id) => DRUM_IDS.includes(id),
    /** Crée / remplace / retire les pistes mélodiques pour suivre le projet. */
    ensure(project) {
      const ids = new Set(project.tracks.map((t) => t.id));
      Object.keys(melodic).forEach((id) => {
        if (ids.has(id)) return;
        [...melodic[id].nodes, ...(previewMelodic[id]?.nodes ?? []), ...strips[id].nodes].forEach((n) => n.dispose());
        delete melodic[id]; delete previewMelodic[id]; delete strips[id]; delete kinds[id];
      });
      project.tracks.forEach((t) => {
        if (kinds[t.id] === t.instrument) return;
        if (kinds[t.id]) [...melodic[t.id].nodes, ...(previewMelodic[t.id]?.nodes ?? [])].forEach((n) => n.dispose());
        strips[t.id] ??= createStrip(master, buses);
        melodic[t.id] = createInstrument(t.instrument);
        melodic[t.id].out.connect(strips[t.id].input);
        delete previewMelodic[t.id];
        kinds[t.id] = t.instrument;
      });
      if (project.voice && !strips.voice) {
        strips.voice = createStrip(master, buses);
        voicePlayer = new Tone.Player().connect(strips.voice.input);
        if (media.voice) voicePlayer.buffer = media.voice;
      }
    },
    /** Sons enregistrés à jouer (buffers décodés, ou null). */
    setMedia(m) {
      media = m;
      if (voicePlayer && m.voice) voicePlayer.buffer = m.voice;
      if (m.tag) tagPlayer.buffer = m.tag;
    },
    /** Au début de chaque passage de boucle (`pass`) : relance la prise de voix ; au tout début : le tag. */
    startMedia(project, pass, time, { voice = true, tag = true } = {}) {
      const take = project.voice?.takes?.find((t) => t.id === project.voice.takeId);
      if (voice && take && media.voice && voicePlayer && voiceStartsAt(pass, take.passes)) {
        const { at, from } = takeStart(time, take.offset);
        if (from < media.voice.duration) voicePlayer.start(at, from);
      }
      if (tag && pass === 0 && project.tag?.on && media.tag) tagPlayer.start(time);
    },
    stopMedia() { voicePlayer?.stop(); tagPlayer.stop(); },
    /** Volume, pan, muet/solo, effets. `bypass` : ids en mode « Avant ». */
    applyMix(project, bypass = new Set()) {
      rig.ensure(project);
      limiter.gain.rampTo(masterVolOf(project), 0.05);
      const ok = audibleIds(project);
      [...project.drums, ...project.tracks, ...(project.voice ? [project.voice] : [])].forEach((t) => {
        const st = strips[t.id]; if (!st) return;
        st.ch.volume.value = t.volume <= 0 ? -Infinity : Tone.gainToDb(t.volume);
        st.ch.pan.value = t.pan;
        st.ch.mute = !ok.has(t.id);
        st.setFx(t.fx, bypass.has(t.id), bypass.has(t.id) ? null : t.auto);
      });
      if (delayBus) delayBus.delayTime.value = (60 / project.bpm) * 0.75;
      tagGain.gain.value = project.tag?.volume ?? 0.9;
    },
    dispose: () => [...base, reverbBus, delayBus, voicePlayer, ...Object.values(strips).flatMap((s) => s.nodes), ...Object.values(melodic).flatMap((m) => m.nodes), ...Object.values(previewMelodic).flatMap((m) => m.nodes)].filter(Boolean).forEach((n) => n.dispose()),
  };
  return rig;
}

const cache = new WeakMap();
/** Index des événements par pas, mis en cache par projet. */
function indexFor(project) {
  let idx = cache.get(project);
  if (idx) return idx;
  const drums = new Map(); const notes = new Map();
  drumEvents(project).forEach((e) => drums.set(e.step, [...(drums.get(e.step) ?? []), e]));
  const ok = audibleIds(project);
  project.tracks.filter((t) => ok.has(t.id)).forEach((t) =>
    noteEvents(t).forEach((ev) => notes.set(ev.startStep, [...(notes.get(ev.startStep) ?? []), { id: t.id, part: t.instrument === 'bass' ? 'bass' : 'melody', ev }])));
  // Vocoder : les notes de la piste porteuse, même si elle est coupée (on peut n'entendre que la voix robot).
  const voc = new Map();
  const vt = project.voice?.fx?.vocoder > 0 ? project.tracks.find((t) => t.id === vocoderTrack(project)) : null;
  if (vt) noteEvents(vt).forEach((ev) => voc.set(ev.startStep, [...(voc.get(ev.startStep) ?? []), ev]));
  idx = { drums, notes, voc };
  cache.set(project, idx);
  return idx;
}

/** Joue un pas (0 à la fin de la boucle : 63 en 4/4, 47 en 3/4 et 6/8) à l'instant `time`. `section` : bloc du morceau en cours (null = boucle, tout joue).
 * `only` : ids des seules pistes à jouer (export des pistes séparées) ; le kick déclenche quand même la « pompe ». */
export function playStep(rig, project, step, time, { metronome = false, section = null, only = null } = {}) {
  const sixteenth = 60 / bpmAt(project, step) / 4;
  const idx = indexFor(project);
  const meter = meterOf(project);
  (idx.drums.get(step % meter.bar) ?? []).forEach(({ trackId, hits }) => {
    if (!playsIn(section, trackId, 'drums')) return;
    const gap = sixteenth / hits;
    for (let h = 0; h < hits; h++) {
      if (!only || only.has(trackId)) rig.drums[trackId].hit(time + h * gap, h ? 0.75 : 1);
      if (trackId === 'kick') Object.values(rig.strips).forEach((st) => st.sidechain && st.duck(time + h * gap));
    }
  });
  (idx.notes.get(step) ?? []).forEach(({ id, part, ev }) => {
    if (!playsIn(section, id, part) || (only && !only.has(id))) return;
    rig.melodic[id]?.play(shiftPitch(ev.pitch, project), ev.lengthSteps * sixteenth, time, ev.velocity, shiftPitch(ev.slideTo, project));
  });
  if (!only || only.has('voice')) (idx.voc.get(step) ?? []).forEach((ev) => rig.strips.voice?.vocode(shiftPitch(ev.pitch, project), ev.lengthSteps * sixteenth, time));
  const per = meter.bar / 4; // pas entre deux points d'automation (16 points sur 4 mesures)
  if (step % per === 0) project.tracks.forEach((t) => t.auto && rig.strips[t.id]?.automate(t.auto, step, time, sixteenth * per, meter.bar * 4));
  const click = metronome && clickAt(step, meter);
  if (click) rig.click.triggerAttackRelease(click, 0.03, time, click === 'D5' ? 0.45 : 1);
}
