import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Play, Square, Headphones, Hourglass, Repeat, Star, Trophy, Gauge, Cable } from 'lucide-react';
import SiteHeader from '../components/SiteHeader.jsx';
import BigPiano from '../instruments/BigPiano.jsx';
import { LABELS, useComputerKeys, useMidi, MIDI_TEXT } from '../instruments/input.js';
import { usePlayer } from '../instruments/usePlayer.js';
import { noteLabel } from '../instruments/keyboard.js';
import { useUI } from '../studio/uiStore.js';
import FallingNotes from './FallingNotes.jsx';
import { getPiece, LEVEL_NAMES } from './pieces.js';
import { useBest, saveBest } from './progress.js';
import { makeRun, press, sweep, gate, guide, score, isOver, passages, pieceKeys, pieceBars, secPerBeat, barLen, countsForRecord, SPEEDS } from './trainer.js';
import './train.css';

const VERDICT = { parfait: 'Parfait', bien: 'Bien', fausse: 'Fausse note', rate: 'Ratée' };

export function Stars({ n, size = 16, label = true }) {
  return (
    <span className="stars" role="img" aria-label={label ? `${n} étoile${n > 1 ? 's' : ''} sur 3` : undefined} aria-hidden={label ? undefined : true}>
      {[0, 1, 2].map((i) => <Star key={i} size={size} className={i < n ? 'is-on' : ''} fill={i < n ? 'currentColor' : 'none'} aria-hidden="true" />)}
    </span>
  );
}

export default function TrainPage() {
  const { id } = useParams();
  const piece = getPiece(id);
  if (!piece) {
    return (
      <div className="page learn-page">
        <SiteHeader />
        <main className="page__main">
          <Link className="back" to="/apprendre/entrainement"><ArrowLeft size={16} aria-hidden="true" /> Entraînement</Link>
          <h1 className="page__title">Morceau introuvable</h1>
          <p className="page__lead">Ce morceau n’existe pas (ou plus). Choisis-en un autre dans la liste.</p>
        </main>
      </div>
    );
  }
  return <Trainer key={piece.id} piece={piece} />;
}

function Trainer({ piece }) {
  const { keyLayout, noteNames } = useUI();
  const labels = LABELS[keyLayout];
  const keys0 = useMemo(() => pieceKeys(piece), [piece]);
  const parts = useMemo(() => passages(piece), [piece]);
  const best = useBest()[piece.id];
  const player = usePlayer(piece.sound);

  const [speed, setSpeed] = useState(100);
  const [wait, setWait] = useState(false);
  const [passage, setPassage] = useState('all');
  const [loop, setLoop] = useState(false);
  const [phase, setPhase] = useState('idle'); // idle | play | demo
  const [count, setCount] = useState(0);
  const [lit, setLit] = useState([]);
  const [marks, setMarks] = useState({});
  const [held, setHeld] = useState(() => new Set());
  const [feedback, setFeedback] = useState(null);
  const [live, setLive] = useState({ ok: 0, bad: 0, bar: 1 });
  const [result, setResult] = useState(null);
  const [base, setBase] = useState(keys0.base);

  const drawRef = useRef(null);
  const board = useRef(null);
  const resultBox = useRef(null);
  const S = useRef({ run: null, pos: -4, spb: 0.5, last: 0, raf: 0, mode: 'idle', settings: null, litKey: '', nextClick: 0 });
  const part = parts.find((p) => p.id === passage) ?? parts[0];
  const bars = part.to - part.from;

  const flash = (n, kind) => {
    setMarks((m) => ({ ...m, [n]: kind }));
    setTimeout(() => setMarks((m) => { if (m[n] !== kind) return m; const c = { ...m }; delete c[n]; return c; }), 260);
  };
  const say = (kind) => setFeedback({ kind, id: Math.random() });
  const frame = () => drawRef.current?.({ notes: S.current.run?.notes ?? [], pos: S.current.pos, bar: barLen(piece) });

  const stop = () => {
    const s = S.current;
    cancelAnimationFrame(s.raf);
    s.mode = 'idle'; s.litKey = '';
    setPhase('idle'); setCount(0); setLit([]);
  };

  const finish = async () => {
    const s = S.current;
    const mode = s.mode;
    stop();
    if (mode !== 'play') return;
    const sc = score(s.run);
    const counted = countsForRecord(s.settings);
    const record = counted ? await saveBest(piece.id, sc) : false;
    setResult({ ...sc, counted, record, speed: s.settings.speed, wait: s.settings.wait });
    if (s.settings.loop) api.current.start('play'); // boucle : on enchaîne un nouveau tour
  };

  // Une image : l'horloge avance (ou attend en mode attente), décompte, démo, notes ratées, dessin.
  const tick = (nowMs) => {
    const s = S.current;
    if (s.mode === 'idle') return;
    const now = nowMs / 1000;
    const dt = Math.max(0, Math.min(0.1, now - s.last));
    s.last = Math.max(s.last, now);
    const from = s.pos;
    let p = from + dt / s.spb;
    if (s.mode === 'play') p = gate(s.run, p);
    while (s.nextClick < 0 && p >= s.nextClick) {
      const high = s.nextClick === -barLen(piece);
      player.get().then((pl) => pl.click(pl.now() + 0.01, high));
      s.nextClick += 1;
    }
    setCount(p < 0 ? Math.ceil(-p) : 0);
    if (s.mode === 'demo') {
      s.run.notes.forEach((x) => { if (x.state === 'todo' && x.t <= p) { x.state = 'ok'; player.get().then((pl) => pl.play(x.n, x.d * s.spb * 0.95)); } });
    } else {
      const missed = sweep(s.run, p, s.spb);
      if (missed.length) { say('rate'); setLive((l) => ({ ...l, bad: l.bad + missed.length })); }
    }
    s.pos = p;
    const want = s.mode === 'demo' ? s.run.notes.filter((x) => x.t <= p && p < x.t + x.d).map((x) => x.n) : guide(s.run, p);
    const key = want.join(',');
    if (key !== s.litKey) { s.litKey = key; setLit(want); }
    const barNow = Math.min(bars, Math.max(1, Math.floor(p / barLen(piece)) + 1));
    setLive((l) => (l.bar === barNow ? l : { ...l, bar: barNow }));
    frame();
    if (isOver(s.run, p)) { finish(); return; }
    s.raf = requestAnimationFrame((t) => api.current.tick(t));
  };

  const start = async (mode) => {
    const s = S.current;
    cancelAnimationFrame(s.raf);
    await player.get(); // le son démarre au premier geste
    s.settings = { passage, speed, wait: mode === 'play' && wait, loop: mode === 'play' && loop };
    s.run = makeRun(piece, { from: part.from, to: part.to, wait: s.settings.wait });
    s.spb = secPerBeat(piece, speed);
    s.pos = -barLen(piece);
    s.nextClick = -barLen(piece);
    s.last = performance.now() / 1000;
    s.mode = mode;
    setPhase(mode); setFeedback(null);
    setLive({ ok: 0, bad: 0, bar: 1 });
    if (mode === 'demo' || !s.settings.loop) setResult(null);
    s.raf = requestAnimationFrame((t) => api.current.tick(t));
    board.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); // notes et piano visibles ensemble
  };

  const api = useRef({});
  api.current = { tick, start, stop };

  useEffect(() => () => { cancelAnimationFrame(S.current.raf); S.current.mode = 'idle'; }, []);
  useEffect(() => { // aperçu : les premières notes du passage, avant de jouer
    if (S.current.mode !== 'idle') return;
    S.current.run = makeRun(piece, { from: part.from, to: part.to });
    S.current.pos = -barLen(piece) / 2;
    frame();
  }, [piece, part]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { // fin de partie : le résultat à l'écran (sur téléphone il est au-dessus du piano)
    if (result && S.current.mode === 'idle') resultBox.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [result]);

  // Espace : jouer / arrêter (sauf sur un bouton ou un champ, qui ont déjà leur propre action)
  useEffect(() => {
    const kd = (e) => {
      if (e.code !== 'Space' || e.repeat || e.target.closest?.('button, input, select, textarea, a')) return;
      e.preventDefault();
      if (S.current.mode === 'idle') api.current.start('play'); else api.current.stop();
    };
    window.addEventListener('keydown', kd);
    return () => window.removeEventListener('keydown', kd);
  }, []);

  const noteOn = (n, v = 0.8) => {
    player.on(n, v);
    setHeld((h) => new Set(h).add(n));
    const s = S.current;
    if (s.mode !== 'play') return;
    const pos = s.run.wait ? s.pos : s.pos + (performance.now() / 1000 - s.last) / s.spb;
    const r = press(s.run, n, pos, s.spb);
    if (s.run.wait && r.note) s.pos = Math.max(s.pos, r.note.t); // mode attente : la musique saute jusqu'à la note jouée
    say(r.verdict);
    flash(n, r.verdict === 'fausse' ? 'bad' : 'ok');
    setLive((l) => (r.verdict === 'fausse' ? { ...l, bad: l.bad + 1 } : { ...l, ok: l.ok + 1 }));
  };
  const noteOff = (n) => { player.off(n); setHeld((h) => { const c = new Set(h); c.delete(n); return c; }); };
  const shift = (d) => setBase((b) => Math.max(keys0.lo, Math.min(keys0.hi - 12, b + 12 * d)));
  const down = useComputerKeys(base, noteOn, noteOff, shift);
  const midi = useMidi(noteOn, noteOff);

  const busy = phase !== 'idle';
  const slower = Math.max(SPEEDS.min, (result?.speed ?? speed) - 20);
  const firstNotes = [...new Set(piece.notes.filter(([t]) => t === piece.notes[0][0]).map(([, n]) => noteLabel(n, noteNames)))].join(' + ');

  return (
    <div className="page learn-page train-page">
      <SiteHeader />
      <main className="page__main">
        <Link className="back" to="/apprendre/entrainement"><ArrowLeft size={16} aria-hidden="true" /> Entraînement</Link>
        <div className="train-head">
          <div>
            <h1 className="page__title">{piece.title}</h1>
            <p className="train-head__meta">{LEVEL_NAMES[piece.level]} · {piece.bpm} BPM · {pieceBars(piece)} mesures · première note : {firstNotes}</p>
          </div>
          <div className="train-head__best">
            <Stars n={best?.stars ?? 0} size={20} />
            <span>{best ? `Record : ${best.pct} %` : 'Pas encore de record'}</span>
          </div>
        </div>
        <p className="page__lead train-hint">{piece.hint}</p>

        <div className="train-controls" role="group" aria-label="Réglages de l’entraînement">
          <div className="train-controls__main">
            {phase === 'play'
              ? <button type="button" className="btn btn--primary" onClick={stop}><Square size={16} aria-hidden="true" /> Arrêter</button>
              : <button type="button" className="btn btn--primary" onClick={() => start('play')} disabled={phase === 'demo'}><Play size={16} aria-hidden="true" /> Jouer</button>}
            {phase === 'demo'
              ? <button type="button" className="btn btn--ghost" onClick={stop}><Square size={16} aria-hidden="true" /> Arrêter la démo</button>
              : <button type="button" className="btn btn--ghost" onClick={() => start('demo')} disabled={busy}><Headphones size={16} aria-hidden="true" /> Écouter la démo</button>}
          </div>
          <label className="train-speed">
            <span><Gauge size={16} aria-hidden="true" /> Vitesse</span>
            <input type="range" min={SPEEDS.min} max={SPEEDS.max} step={SPEEDS.step} value={speed} disabled={busy} onChange={(e) => setSpeed(Number(e.target.value))} aria-valuetext={`${speed} %`} />
            <output>{speed} %</output>
          </label>
          <button type="button" className="train-toggle" aria-pressed={wait} disabled={busy} onClick={() => setWait((w) => !w)} title="La musique t’attend : elle repart quand tu joues la bonne note.">
            <Hourglass size={16} aria-hidden="true" /> Mode attente
          </button>
          <div className="train-passage">
            <label className="sr-only" htmlFor="train-part">Passage</label>
            <select id="train-part" value={passage} disabled={busy} onChange={(e) => setPassage(e.target.value)}>
              {parts.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
            <button type="button" className="train-toggle" aria-pressed={loop} disabled={busy} onClick={() => setLoop((l) => !l)} title="Rejoue le passage en boucle, avec un score à chaque tour.">
              <Repeat size={16} aria-hidden="true" /> Boucle
            </button>
          </div>
        </div>

        {result && (
          <section className="train-result" ref={resultBox} aria-live="polite" aria-label="Résultat">
            <div className="train-result__score">
              <Stars n={result.stars} size={28} />
              <strong>{result.pct} %</strong>
              <span>{loop && phase === 'play' ? 'Tour précédent' : 'Score'}</span>
            </div>
            <div className="train-result__bars">
              <Meter label="Justesse" value={result.justesse} />
              {result.rythme == null ? <p className="train-result__note">Rythme : pas compté en mode attente.</p> : <Meter label="Rythme" value={result.rythme} />}
              <p className="train-result__note">{result.ok} note{result.ok > 1 ? 's' : ''} juste{result.ok > 1 ? 's' : ''} sur {result.total} · {result.missed} ratée{result.missed > 1 ? 's' : ''} · {result.wrong} fausse{result.wrong > 1 ? 's' : ''} note{result.wrong > 1 ? 's' : ''}</p>
            </div>
            <div className="train-result__next">
              {result.record && <p className="train-result__record"><Trophy size={16} aria-hidden="true" /> Nouveau record !</p>}
              {!result.counted && <p className="train-result__note">Pour un record : tout le morceau, à 100 %, sans mode attente.</p>}
              {!busy && (
                <div className="train-result__actions">
                  <button type="button" className="btn btn--primary btn--sm" onClick={() => start('play')}><Play size={14} aria-hidden="true" /> Rejouer</button>
                  {result.pct < 75 && speed > SPEEDS.min && <button type="button" className="btn btn--ghost btn--sm" onClick={() => setSpeed(slower)}>Ralentir à {slower} %</button>}
                  {result.justesse < 60 && !wait && <button type="button" className="btn btn--ghost btn--sm" onClick={() => setWait(true)}>Activer le mode attente</button>}
                </div>
              )}
            </div>
          </section>
        )}

        <div className="train-board" ref={board}>
          <div className="train-hud" aria-live="off">
            <span>{phase === 'demo' ? 'Démo' : phase === 'play' ? `Mesure ${live.bar} sur ${bars}` : 'Prêt'}</span>
            {phase === 'play' && <span>{live.ok} juste{live.ok > 1 ? 's' : ''} · {live.bad} erreur{live.bad > 1 ? 's' : ''}</span>}
            {phase === 'play' && wait && <span className="train-hud__wait">La musique t’attend</span>}
          </div>
          <BigPiano
            lo={keys0.lo} hi={keys0.hi} pcBase={base} labels={labels} naming={noteNames} down={down} held={held} lit={lit} marks={marks}
            onPress={(n) => noteOn(n)} onRelease={noteOff}
            stage={<FallingNotes lo={keys0.lo} hi={keys0.hi} naming={noteNames} drawRef={drawRef} />}
          />
          {count > 0 && <div className="train-count" aria-live="assertive">{count}</div>}
          {feedback && phase === 'play' && <div key={feedback.id} className={`train-feedback is-${feedback.kind}`} role="status">{VERDICT[feedback.kind]}</div>}
          {phase === 'idle' && !result && <p className="train-idle">Appuie sur <b>Jouer</b> (ou Espace) : 4 temps de décompte, puis les notes tombent. Joue chaque note quand elle touche la ligne rose.</p>}
        </div>

        <p className="train-keys">
          Joue avec la souris, le doigt, le clavier de l’ordinateur (lettres sur les touches, {labels.KeyZ} / {labels.KeyX} pour changer d’octave) ou un clavier MIDI.
          {' '}<button type="button" className="btn btn--ghost btn--sm" onClick={midi.connect}><Cable size={14} aria-hidden="true" /> {MIDI_TEXT[midi.status] ?? `Clavier MIDI : ${midi.status}`}</button>
        </p>
      </main>
    </div>
  );
}

function Meter({ label, value }) {
  return (
    <div className="train-meter">
      <span>{label}</span>
      <div className="train-meter__track" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} aria-label={label}>
        <div className="train-meter__fill" style={{ width: `${value}%` }} />
      </div>
      <b>{value} %</b>
    </div>
  );
}
