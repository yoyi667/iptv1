/** Instruments 100 % synthèse + « rig » (pistes, mixage, VU) réutilisé en live et à l'export. */
import * as Tone from 'tone';
import { drumEvents, noteEvents, audibleIds } from './schedule.js';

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

/** Crée un instrument mélodique : { out, play(pitch, dur, time, vel, slideTo), on(pitch, vel), off(pitch), nodes }. */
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
  if (kind === 'guitar') {
    const out = new Tone.Gain(1.4);
    const voices = Array.from({ length: 6 }, () => new Tone.PluckSynth({ attackNoise: 1.2, dampening: 3800, resonance: 0.92 }).connect(out));
    let i = 0;
    const pluck = (p, t) => voices[i++ % voices.length].triggerAttack(midiHz(p), t);
    return { out, nodes: [...voices, out], play: (p, d, t) => pluck(p, t), on: (p) => pluck(p), off: () => {} };
  }
  const poly = kind === 'synth'
    ? new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'fatsawtooth', count: 3, spread: 24 }, envelope: { attack: 0.04, decay: 0.3, sustain: 0.5, release: 0.6 }, volume: -14 })
    : new Tone.PolySynth(Tone.FMSynth, { harmonicity: 3, modulationIndex: 8, oscillator: { type: 'sine' }, modulation: { type: 'sine' }, envelope: { attack: 0.004, decay: 1.4, sustain: 0.15, release: 0.9 }, modulationEnvelope: { attack: 0.002, decay: 0.6, sustain: 0, release: 0.4 }, volume: -10 });
  const filter = new Tone.Filter(kind === 'synth' ? 2400 : 5000, 'lowpass');
  poly.connect(filter);
  return {
    out: filter, nodes: [poly, filter],
    play: (p, d, t, v) => poly.triggerAttackRelease(midiHz(p), d, t, v),
    on: (p, v) => poly.triggerAttack(midiHz(p), undefined, v),
    off: (p) => poly.triggerRelease(midiHz(p)),
  };
}

/**
 * Assemble tout : pistes → canal (volume/pan) → VU → bus master (compresseur + limiteur).
 * `preview` : un 2e jeu de voix pour l'aperçu et le clavier. Un synthé mono (kick, basse…) exige des départs
 * toujours plus tardifs : partagé avec le séquenceur, un clic pendant la lecture le ferait planter.
 */
export function createRig({ preview = true } = {}) {
  const limiter = new Tone.Limiter(-1).toDestination();
  const comp = new Tone.Compressor({ threshold: -16, ratio: 3, attack: 0.01, release: 0.2 }).connect(limiter);
  const masterMeter = new Tone.Meter({ normalRange: true, smoothing: 0.85 });
  comp.connect(masterMeter);
  const channels = {}; const meters = {}; const nodes = [limiter, comp, masterMeter];
  const channel = (id, out) => {
    const ch = new Tone.Channel().connect(comp);
    const m = new Tone.Meter({ normalRange: true, smoothing: 0.8 });
    ch.connect(m);
    (Array.isArray(out) ? out : [out]).forEach((o) => o.connect(ch));
    channels[id] = ch; meters[id] = m; nodes.push(ch, m);
  };
  const kit = drumKit(); nodes.push(...kit.nodes);
  const pkit = preview ? drumKit() : null; if (pkit) nodes.push(...pkit.nodes);
  const drums = {}; const previewDrums = {};
  ['kick', 'snare', 'clap', 'hat', 'openhat', 'perc'].forEach((id) => {
    drums[id] = kit[id];
    if (pkit) previewDrums[id] = pkit[id];
    channel(id, [kit[id].out, pkit?.[id].out].flat().filter(Boolean));
  });
  const melodic = {}; const previewMelodic = {};
  ['piano', 'synth', 'bass', 'guitar'].forEach((id) => {
    melodic[id] = createInstrument(id); nodes.push(...melodic[id].nodes);
    if (preview) { previewMelodic[id] = createInstrument(id); nodes.push(...previewMelodic[id].nodes); }
    channel(id, [melodic[id].out, previewMelodic[id]?.out].filter(Boolean));
  });
  const click = new Tone.Synth({ oscillator: { type: 'square' }, envelope: { attack: 0.001, decay: 0.03, sustain: 0, release: 0.01 }, volume: -12 }).connect(comp);
  nodes.push(click);
  return {
    drums, melodic, previewDrums, previewMelodic, channels, meters, masterMeter, click,
    /** Applique volume / pan / muet / solo du projet. */
    applyMix(project) {
      const ok = audibleIds(project);
      [...project.drums, ...project.tracks].forEach((t) => {
        const ch = channels[t.id]; if (!ch) return;
        ch.volume.value = t.volume <= 0 ? -Infinity : Tone.gainToDb(t.volume);
        ch.pan.value = t.pan;
        ch.mute = !ok.has(t.id);
      });
    },
    dispose: () => nodes.forEach((n) => n.dispose()),
  };
}

const cache = new WeakMap();
/** Index { drums: Map(step→events), notes: Map(step→[{track, ev}]) } mis en cache par projet. */
function indexFor(project) {
  let idx = cache.get(project);
  if (idx) return idx;
  const drums = new Map(); const notes = new Map();
  drumEvents(project).forEach((e) => drums.set(e.step, [...(drums.get(e.step) ?? []), e]));
  const ok = audibleIds(project);
  project.tracks.filter((t) => ok.has(t.id)).forEach((t) =>
    noteEvents(t).forEach((ev) => notes.set(ev.startStep, [...(notes.get(ev.startStep) ?? []), { id: t.id, ev }])));
  idx = { drums, notes };
  cache.set(project, idx);
  return idx;
}

/** Joue un pas (0-63) du projet à l'instant `time`. */
export function playStep(rig, project, step, time, { metronome = false } = {}) {
  const sixteenth = 60 / project.bpm / 4;
  const idx = indexFor(project);
  (idx.drums.get(step % 16) ?? []).forEach(({ trackId, hits }) => {
    const gap = sixteenth / hits;
    for (let h = 0; h < hits; h++) rig.drums[trackId].hit(time + h * gap, h ? 0.75 : 1);
  });
  (idx.notes.get(step) ?? []).forEach(({ id, ev }) =>
    rig.melodic[id].play(ev.pitch, ev.lengthSteps * sixteenth, time, ev.velocity, ev.slideTo));
  if (metronome && step % 4 === 0) rig.click.triggerAttackRelease(step % 16 === 0 ? 'C6' : 'G5', 0.03, time);
}
