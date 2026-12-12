/**
 * V5 S7 : moteur unique des leçons. Les leçons, démos, exercices et tests sont des DONNÉES (JSON) :
 * - une « recette » fabrique un projet (démo ou départ d'exercice) : { style, scale?, base?, ops: [[op, ...args]] } ;
 * - une « règle » vérifie le projet de l'élève : { t: type, ...réglages } ;
 * - un exercice = des étapes { text, tool?, check: [règles] }, cochées une à une.
 */
import { isInScale, ROOTS } from '../music/theory.js';
import { SECTION_TYPES, newSection } from '../music/song.js';
import { AUTO_POINTS } from '../music/automation.js';
import { setAuto } from '../store/projectOps.js';
import { only, drumsOnly, starter, setDrum, clearDrums, setNotes, fx, mix, pianoChords, pianoRoots, styleChords, MELODY_AM, MELODY_WRONG } from './demos.js';

const MELODIES = { MELODY_AM, MELODY_WRONG };
const pc = (x) => ((x % 12) + 12) % 12;
/** Note la plus grave de chaque accord d'une piste : Map(case → note). */
const chordLows = (t) => { const starts = chordStarts(t); const low = new Map(); t.notes.forEach((n) => { if (starts.includes(n.start) && (!low.has(n.start) || low.get(n.start).pitch > n.pitch)) low.set(n.start, n); }); return low; };
const mapBass = (p, fn) => ({ ...p, tracks: p.tracks.map((t) => (t.instrument === 'bass' ? { ...t, notes: t.notes.map(fn) } : t)) });

/** Opérations des recettes (démo) et des préparations (exercice). */
export const OPS = {
  bpm: (p, bpm) => ({ ...p, bpm }),
  metronome: (p, on = true) => ({ ...p, metronome: on }),
  songMode: (p) => ({ ...p, song: { ...p.song, mode: 'song' } }),
  only: (p, ids) => only(p, ids),
  drumsOnly: (p, ids) => drumsOnly(p, ids),
  setDrum: (p, id, steps) => setDrum(p, id, steps),
  clearDrums: (p, ids) => clearDrums(p, ids),
  clearTrack: (p, id) => setNotes(p, id, []),
  notes: (p, id, melody) => setNotes(p, id, Array.isArray(melody) ? melody.map(([pitch, start, length]) => ({ pitch, start, length })) : MELODIES[melody]), // nom connu ou [[note, case, durée]]
  fx: (p, id, patch) => fx(p, id, patch),
  mix: (p, id, patch) => mix(p, id, patch),
  pianoChords: (p, ext) => pianoChords(p, ext),
  pianoRoots: (p) => pianoRoots(p),
  // V5 S10
  section: (p, type, at) => { const sections = [...p.song.sections]; sections.splice(at ?? sections.length, 0, newSection(type)); return { ...p, song: { ...p.song, sections } }; },
  ramp: (p, id, param, from, to) => setAuto(p, id, param, Array.from({ length: AUTO_POINTS }, (_, i) => from + ((to - from) * i) / (AUTO_POINTS - 1))),
  bassFromChords: (p) => setNotes(p, 'bass', [...chordLows(p.tracks.find((t) => t.id === 'piano')).values()].map((n) => ({ pitch: 28 + pc(n.pitch - 4), start: n.start, length: n.length, velocity: 0.9 }))),
  // V5 S11
  swing: (p, v) => ({ ...p, swing: v }),
  sectionPart: (p, i, part, on) => ({ ...p, song: { ...p.song, sections: p.song.sections.map((x, k) => (k === i ? { ...x, parts: { ...x.parts, [part]: on } } : x)) } }),
  // V5 S12
  spread: (p, id = 'piano') => { const t = p.tracks.find((x) => x.id === id); const lows = new Set(chordLows(t).values()); return setNotes(p, id, t.notes.map((n) => (lows.has(n) ? { ...n, pitch: n.pitch - 12 } : n))); },
  lockBass: (p, pitch, shift = 0) => setNotes(p, 'bass', [0, 16, 32, 48].flatMap((b) => onSteps(steps(p, 'kick')).map((k) => ({ pitch, start: b + ((k + shift) % 16), length: 2, velocity: 0.9 })))),
  bassSlides: (p, mode) => mapBass(p, (n, i) => (mode === 'demo' ? { ...n, slide: i % 2 === 0, pitch: i % 4 === 2 ? n.pitch + 7 : n.pitch } : { ...n, slide: false })),
};

export const applyOps = (p, ops = []) => ops.reduce((acc, [op, ...args]) => {
  if (!OPS[op]) throw new Error(`Opération de leçon inconnue : ${op}`);
  return OPS[op](acc, ...args);
}, p);

/** Recette → projet. `base: "chords"` part d'une progression typique du style. */
export function runRecipe({ style = 'rapfr', scale, base, ops } = {}) {
  const p = base === 'chords' ? styleChords(style) : starter(style, scale ? { scale } : undefined);
  return applyOps(p, ops);
}

// --- Règles de vérification ---
const LOW = ['bass', 'contrabass', 'timpani'];
const all = (p) => [...p.drums, ...p.tracks];
const steps = (p, id) => p.drums.find((d) => d.id === id)?.steps ?? [];
const onSteps = (s) => s.flatMap((v, i) => (v ? [i] : []));
const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
export const chordStarts = (t, min = 3) => {
  const count = new Map();
  t.notes.forEach((n) => count.set(n.start, (count.get(n.start) ?? 0) + 1));
  return [...count].filter(([, c]) => c >= min).map(([s]) => s);
};
const TARGETS = {
  melodic: (p) => p.tracks.filter((t) => !LOW.includes(t.instrument)),
  bass: (p) => p.tracks.filter((t) => t.instrument === 'bass'),
  notKick: (p) => all(p).filter((t) => t.id !== 'kick'),
  low: (p) => [...p.tracks.filter((t) => t.instrument === 'bass'), ...p.drums.filter((d) => d.id === 'kick')], // V5 S12 : 808 + kick
  any: all,
};
const matches = (v, want) => (want && typeof want === 'object' ? !!v && Object.entries(want).every(([k, x]) => v[k] === x) : v === want);

export const RULES = {
  bpm: (p, r) => p.bpm === r.eq,
  flag: (p, r) => !!p[r.flag],
  drum: (p, r) => {
    const s = steps(p, r.id); const on = onSteps(s);
    return (!r.exact || sameSet(on, r.exact)) && (!r.has || r.has.every((i) => s[i] > 0)) && on.length >= (r.min ?? 0) && (!r.roll || s.some((v) => v > 1));
  },
  song: (p, r) => p.song.mode === 'song' && p.song.sections.length >= (r.sections ?? 1) && p.song.sections.filter((s) => s.type === 'refrain').length >= (r.refrains ?? 0)
    && (r.has ?? []).every((type) => p.song.sections.some((s) => s.type === type)) // V5 S10 : un bloc de ce type
    && (!r.breakBefore || p.song.sections.some((s, i) => i > 0 && s.type === 'refrain' && p.song.sections[i - 1].parts.drums === false)) // V5 S11 : break avant un refrain
    && (!r.edited || p.song.sections.some((s) => Object.entries(SECTION_TYPES[s.type].parts).some(([k, v]) => s.parts[k] !== v))), // une partie allumée / éteinte à la main
  notes: (p, r) => {
    const t = p.tracks.find((x) => x.id === r.track);
    if (!t || t.notes.length < (r.min ?? 1) || t.notes.length > (r.max ?? Infinity)) return false;
    const starts = t.notes.map((n) => n.start);
    if (r.mono && new Set(starts).size !== starts.length) return false;
    if (r.span && Math.max(...starts) - Math.min(...starts) < r.span) return false;
    if (r.distinct && new Set(t.notes.map((n) => n.pitch)).size < r.distinct) return false; // V5 S9
    if (r.at && !r.at.every((s) => starts.includes(s))) return false;
    const seq = [...t.notes].sort((a, b) => a.start - b.start || a.pitch - b.pitch);
    if (r.rising && seq.some((n, i) => i > 0 && (n.start === seq[i - 1].start || n.pitch <= seq[i - 1].pitch))) return false;
    if (r.jump && !seq.some((n, i) => i > 0 && Math.abs(n.pitch - seq[i - 1].pitch) === r.jump)) return false; // V5 S11 : saut (12 = octave)
    if (r.repeat && t.notes.filter((n) => n.start < 16 && t.notes.some((m) => m.start === n.start + 16 && m.pitch === n.pitch)).length < r.repeat) return false; // motif recopié en mesure 2
    const inS = (n) => isInScale(n.pitch, p.scale.root, p.scale.mode);
    if (r.maxOut != null && t.notes.filter((n) => !inS(n)).length > r.maxOut) return false; // V5 S12
    if (r.passing && !seq.some((n, i) => !inS(n) && seq[i + 1] && Math.abs(seq[i + 1].pitch - n.pitch) === 1 && inS(seq[i + 1]))) return false; // note de passage
    if (r.lastTonic && (((seq.at(-1).pitch - ROOTS.indexOf(p.scale.root)) % 12) + 12) % 12 !== 0) return false;
    return !r.inScale || t.notes.every((n) => isInScale(n.pitch, p.scale.root, p.scale.mode));
  },
  scaleChanged: (p, r, start) => p.scale[r.part ?? 'mode'] !== start.scale[r.part ?? 'mode'], // part : 'mode' (couleur) ou 'root' (note de départ)
  chords: (p, r) => p.tracks.some((t) => { const c = chordStarts(t, r.size ?? 3); return c.length >= (r.count ?? 1) && (r.at ?? []).every((s) => c.includes(s))
    && (!r.span || c.some((s) => { const ps = t.notes.filter((n) => n.start === s).map((n) => n.pitch); return Math.max(...ps) - Math.min(...ps) >= r.span; })); }), // V5 S12 : span = accord écarté
  slide: (p) => p.tracks.some((t) => t.instrument === 'bass' && t.notes.some((n) => n.slide)),
  fx: (p, r) => TARGETS[r.on ?? 'any'](p).some((t) => { const v = t.fx?.[r.key]; return r.gt != null ? v > r.gt : r.is != null ? matches(v, r.is) : !!v; }),
  eq: (p, r) => TARGETS[r.on ?? 'any'](p).some((t) => t.fx?.eq && (r.band ? t.fx.eq[r.band] <= (r.lt ?? -1) : (t.fx.eq.low || t.fx.eq.mid || t.fx.eq.high))), // V5 S11 : band + lt = bande baissée
  pan: (p, r) => all(p).some((t) => t.pan <= -r.min) && all(p).some((t) => t.pan >= r.min),
  prop: (p, r) => (r.id ? all(p).filter((t) => t.id === r.id) : TARGETS[r.on ?? 'any'](p)).some((t) => matches(t[r.key], r.is ?? true)), // ex. muet / solo
  auto: (p, r) => TARGETS[r.on ?? 'any'](p).some((t) => { const v = t.auto?.[r.param]; return Array.isArray(v) && Math.max(...v) - Math.min(...v) >= (r.range ?? 0.3); }), // V5 S10 : une vraie courbe
  swing: (p, r) => (p.swing ?? 0) >= (r.min ?? 0.1), // V5 S11
  scaleIs: (p, r) => r.modes.includes(p.scale.mode),
  bassOnKick: (p, r) => { const bass = p.tracks.find((t) => t.instrument === 'bass'); const k = steps(p, 'kick'); return !!bass && bass.notes.length >= (r.min ?? 4) && bass.notes.every((n) => k[n.start % 16] > 0); }, // V5 S12
  callResponse: (p, r) => { // V5 S12 : a joue en mesure 1, b répond en mesure 2, sans se couper
    const bar = (id, b) => (p.tracks.find((t) => t.id === id)?.notes ?? []).filter((n) => n.start >= b * 16 && n.start < b * 16 + 16).length;
    return bar(r.a, 0) >= 2 && bar(r.b, 1) >= 2 && !bar(r.b, 0) && !bar(r.a, 1);
  },
  fxMax: (p, r) => TARGETS[r.on ?? 'any'](p).every((t) => (t.fx?.[r.key] ?? 0) <= r.max), // V5 S12
  bassFollows: (p, r) => { // V5 S10 : la basse joue la note grave des accords, au même moment
    const bass = p.tracks.find((t) => t.instrument === 'bass');
    return !!bass && p.tracks.filter((t) => t !== bass).some((t) => [...chordLows(t)].filter(([s, n]) => bass.notes.some((b) => b.start === s && pc(b.pitch) === pc(n.pitch))).length >= (r.min ?? 2));
  },
  bassBelowKick: (p) => p.tracks.some((t) => t.instrument === 'bass' && t.volume < (p.drums.find((d) => d.id === 'kick')?.volume ?? 0)),
};

export const checkRule = (p, rule, start = p) => {
  if (!RULES[rule.t]) throw new Error(`Règle de leçon inconnue : ${rule.t}`);
  return RULES[rule.t](p, rule, start);
};
export const checkRules = (p, rules = [], start = p) => rules.every((r) => checkRule(p, r, start));
/** État de chaque étape : réussie ou non ; la première non réussie est l'étape en cours. */
export const stepStates = (p, stepsList, start = p) => stepsList.map((s) => checkRules(p, s.check, start));

/** Test de niveau : réponses du quiz + exercice réussi → note sur 100 (80 pour passer). */
export const PASS = 80;
export function testScore(questions, answers, exerciseOk) {
  const good = questions.filter((q, i) => answers[i] === q.answer).length + (exerciseOk ? 1 : 0);
  const total = questions.length + 1;
  const pct = Math.round((good / total) * 100);
  return { good, total, pct, passed: pct >= PASS };
}

/** Niveaux : le 1er est ouvert, chacun suivant s'ouvre quand le test du précédent est réussi. */
export const levelOpen = (levels, tests, i) => i === 0 || (tests[levels[i - 1].id]?.pct ?? 0) >= PASS;
