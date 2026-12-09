/** Exercice et enregistrement d'une page instrument. */
import { useRef, useState } from 'react';
import { quantize } from './quantize.js';

/** Suivi d'un mini-exercice : une suite de notes (octave libre) ou de pads à jouer dans l'ordre. */
export function useExercise(exercise) {
  const target = exercise.notes ?? exercise.pads;
  const [index, setIndex] = useState(0);
  const same = (a, b) => (typeof a === 'number' ? a % 12 === b % 12 : a === b);
  const feed = (x) => setIndex((i) => {
    if (i >= target.length) return i;
    if (same(target[i], x)) return i + 1;
    return same(target[0], x) ? 1 : 0;
  });
  return { target, index, done: index >= target.length, next: target[index], feed, reset: () => setIndex(0) };
}

/**
 * Enregistrement en direct : 4 temps de décompte, puis 4 mesures. Les notes jouées sont recalées
 * sur la grille (double-croches) : c'est la correction du rythme.
 */
export function useRecorder(player, bpm) {
  const [state, setState] = useState('idle'); // idle | count | rec | done
  const [count, setCount] = useState(0);
  const [notes, setNotes] = useState([]);
  const rec = useRef(null);
  const timers = useRef([]);
  const beat = 60 / bpm;

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const finish = () => {
    const r = rec.current;
    if (!r) return;
    const end = Math.min(r.now() - r.t0, 16 * beat);
    r.open.forEach((ev) => { ev.off = end; });
    setNotes(quantize(r.events.filter((e) => e.off != null), bpm, 64).sort((a, b) => a.start - b.start));
    rec.current = null;
    clear();
    setState('done');
  };
  const start = async () => {
    clear();
    const pl = await player.get();
    const lead = 0.15;
    const now = pl.now();
    for (let i = 0; i < 20; i++) pl.click(now + lead + i * beat, i % 4 === 0);
    rec.current = { t0: now + lead + 4 * beat, events: [], open: new Map(), now: pl.now };
    setNotes([]);
    setState('count');
    for (let i = 0; i < 4; i++) timers.current.push(setTimeout(() => setCount(4 - i), (lead + i * beat) * 1000));
    timers.current.push(setTimeout(() => setState('rec'), (lead + 4 * beat) * 1000));
    timers.current.push(setTimeout(finish, (lead + 20 * beat) * 1000));
  };
  const noteOn = (pitch) => {
    const r = rec.current;
    if (!r) return;
    const t = r.now() - r.t0;
    if (t < -beat / 4) return; // trop tôt : encore dans le décompte
    const ev = { pitch, on: Math.max(0, t), off: null };
    r.events.push(ev);
    r.open.set(pitch, ev);
  };
  const noteOff = (pitch) => {
    const r = rec.current;
    const ev = r?.open.get(pitch);
    if (!ev) return;
    ev.off = Math.max(ev.on + 0.01, r.now() - r.t0);
    r.open.delete(pitch);
  };
  /** Rejoue l'enregistrement. `play(note, time, sixteenth)` produit le son. */
  const playBack = async (play) => {
    const pl = await player.get();
    const t = pl.now() + 0.1;
    const six = beat / 4;
    notes.forEach((n) => play(pl, n, t + n.start * six, six));
  };
  return { state, count, notes, start, stop: finish, noteOn, noteOff, playBack, reset: () => { clear(); rec.current = null; setNotes([]); setState('idle'); } };
}
