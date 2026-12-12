/**
 * Moteur du mode entraînement (V5 S8) : un seul moteur pour tous les morceaux de `data/pieces.json`.
 * Fonctions pures, temps en temps (beats). Une note du morceau : [temps, note MIDI, durée].
 */
export const WINDOW = 0.3; // s : au-delà, la note est ratée
export const PERFECT = 0.08; // s : jouée à moins de 80 ms = parfait
export const STAR_STEPS = [50, 75, 90]; // % pour 1, 2, 3 étoiles
export const SPEEDS = { min: 50, max: 100, step: 5 };

export const barLen = (piece) => piece.bar ?? 4;
export const pieceBars = (piece) => Math.ceil(Math.max(...piece.notes.map(([t, , d = 1]) => t + d)) / barLen(piece));
export const secPerBeat = (piece, speed = 100) => 60 / (piece.bpm * (speed / 100));
export const starsFor = (pct) => STAR_STEPS.filter((s) => pct >= s).length;

/** Passages proposés : tout le morceau, puis des morceaux de 2 mesures. */
export function passages(piece) {
  const bars = pieceBars(piece);
  const list = [{ id: 'all', label: 'Tout le morceau', from: 0, to: bars }];
  for (let b = 0; b + 2 <= bars && bars > 2; b += 2) list.push({ id: `${b}`, label: `Mesures ${b + 1} et ${b + 2}`, from: b, to: b + 2 });
  return list;
}

/** Piano à afficher (de Do à Do, 2 octaves mini) et octave du clavier PC (Do sous la note la plus grave). */
export function pieceKeys(piece) {
  const ns = piece.notes.map(([, n]) => n);
  const base = 12 * Math.floor(Math.min(...ns) / 12);
  return { lo: base, hi: Math.max(base + 24, 12 * Math.ceil((Math.max(...ns) + 1) / 12)), base };
}

/** Une partie : les notes du passage, ramenées au début du passage, triées. */
export function makeRun(piece, { from = 0, to = null, wait = false } = {}) {
  const bpb = barLen(piece);
  const start = from * bpb;
  const end = (to ?? pieceBars(piece)) * bpb;
  const notes = piece.notes
    .filter(([t]) => t >= start && t < end)
    .map(([t, n, d = 1], i) => ({ i, t: t - start, n, d, state: 'todo', dt: null }))
    .sort((a, b) => a.t - b.t || a.n - b.n);
  return { notes, len: end - start, wait, wrong: 0 };
}

const nextTodo = (run) => run.notes.find((x) => x.state === 'todo');

/** Mode attente : la lecture s'arrête sur la prochaine note pas encore jouée. */
export function gate(run, pos) {
  if (!run.wait) return pos;
  const next = nextTodo(run);
  return next ? Math.min(pos, next.t) : pos;
}

/** Notes passées sans être jouées (hors mode attente) : marquées ratées et renvoyées. */
export function sweep(run, pos, spb) {
  if (run.wait) return [];
  const missed = run.notes.filter((x) => x.state === 'todo' && (pos - x.t) * spb > WINDOW);
  missed.forEach((x) => { x.state = 'miss'; });
  return missed;
}

/** Une touche jouée à la position `pos` : 'parfait' | 'bien' (note trouvée) ou 'fausse'. */
export function press(run, n, pos, spb) {
  const near = (x) => x.state === 'todo' && x.n === n;
  let hit = null;
  if (run.wait) {
    const next = nextTodo(run);
    // à ton rythme : la note suivante compte dès qu'elle est jouée (pas pendant le décompte)
    hit = next && run.notes.find((x) => near(x) && x.t === next.t && (pos >= 0 || (x.t - pos) * spb <= WINDOW));
  } else {
    hit = run.notes.filter((x) => near(x) && Math.abs(pos - x.t) * spb <= WINDOW)
      .sort((a, b) => Math.abs(pos - a.t) - Math.abs(pos - b.t))[0];
  }
  if (!hit) { run.wrong += 1; return { verdict: 'fausse' }; }
  hit.state = 'ok';
  hit.dt = run.wait ? null : (pos - hit.t) * spb;
  return { verdict: hit.dt == null || Math.abs(hit.dt) <= PERFECT ? 'parfait' : 'bien', note: hit };
}

/** Touches à allumer : la prochaine note (mode attente) ou celles qui arrivent dans le temps qui vient. */
export function guide(run, pos) {
  if (run.wait) {
    const next = nextTodo(run);
    return next ? run.notes.filter((x) => x.state === 'todo' && x.t === next.t).map((x) => x.n) : [];
  }
  return run.notes.filter((x) => x.state === 'todo' && x.t - pos <= 0.75 && x.t - pos >= -0.25).map((x) => x.n);
}

export const isOver = (run, pos) => pos >= run.len || (run.wait && !nextTodo(run) && pos >= Math.max(0, ...run.notes.map((x) => x.t)));

const timing = (dt) => {
  const a = Math.abs(dt);
  if (a <= PERFECT) return 1;
  return Math.max(0.3, 1 - (0.7 * (a - PERFECT)) / (WINDOW - PERFECT));
};

/**
 * Score : justesse = bonnes notes (une fausse note compte pour une demi-note ratée) ;
 * rythme = précision des bonnes notes (pas en mode attente). Score = moyenne des deux.
 */
export function score(run) {
  const total = run.notes.length;
  const ok = run.notes.filter((x) => x.state === 'ok');
  const justesse = total ? Math.round((100 * ok.length) / (total + run.wrong * 0.5)) : 0;
  const rythme = run.wait ? null : ok.length ? Math.round((100 * ok.reduce((s, x) => s + timing(x.dt), 0)) / ok.length) : 0;
  const pct = rythme == null ? justesse : Math.round((justesse + rythme) / 2);
  return { justesse, rythme, pct, stars: starsFor(pct), ok: ok.length, total, wrong: run.wrong, missed: total - ok.length };
}

/** Un record ne compte que pour le morceau entier, à 100 %, sans mode attente. */
export const countsForRecord = ({ passage, speed, wait }) => passage === 'all' && speed === 100 && !wait;
