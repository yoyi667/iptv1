import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Circle, Square, Play, Check, Cable, Minus, Plus, RotateCcw } from 'lucide-react';
import SiteHeader from '../components/SiteHeader.jsx';
import { CATALOG, CHOIR_VOICES } from '../music/catalog.js';
import { DRUM_VOICES } from '../music/styles.js';
import { midiToName } from '../music/theory.js';
import { useUI } from '../studio/uiStore.js';
import { LABELS, useComputerKeys, useMidi, MIDI_TEXT } from './input.js';
import PianoKeys from './PianoKeys.jsx';
import { StringsVisual, HarpVisual, KettlesVisual, PadsVisual } from './visuals.jsx';
import { usePlayer } from './usePlayer.js';
import { useExercise, useRecorder } from './practice.js';
import '../studio/studio.css';
import './instruments.css';

// Clavier MIDI → pads (numéros de notes de batterie standard).
const GM = { 35: 'kick', 36: 'kick', 37: 'perc', 38: 'snare', 40: 'snare', 39: 'clap', 42: 'hat', 44: 'hat', 46: 'openhat' };
const PAD_INDEX = Object.fromEntries(DRUM_VOICES.map((v, i) => [v.id, i]));
const noteName = (p) => midiToName(p).replace(/-?\d+$/, '');
const padName = (id) => DRUM_VOICES.find((v) => v.id === id)?.name ?? id;

/** Enregistrement de pads → motif d'une mesure pour la boîte à rythmes. */
function padsToMap(notes) {
  const map = Object.fromEntries(DRUM_VOICES.map((v) => [v.id, Array(16).fill(0)]));
  notes.forEach((n) => { map[DRUM_VOICES[n.pitch].id][n.start % 16] = 1; });
  return map;
}

export default function InstrumentPage() {
  const { id } = useParams();
  const inst = CATALOG.find((c) => c.id === id);
  if (!inst) return <Navigate to="/instruments" replace />;
  return <Instrument key={inst.id} inst={inst} />;
}

function MiniRoll({ notes, drums }) {
  const pitches = notes.map((n) => n.pitch);
  const lo = drums ? 0 : Math.min(...pitches);
  const span = drums ? DRUM_VOICES.length : Math.max(...pitches) - lo + 1;
  return (
    <div className="miniroll" aria-label={`${notes.length} notes enregistrées`} role="img">
      {notes.map((n, i) => (
        <i key={i} style={{ left: `${(n.start / 64) * 100}%`, width: `${(n.length / 64) * 100}%`, top: `${((span - 1 - (n.pitch - lo)) / span) * 100}%`, height: `${100 / span}%` }} />
      ))}
    </div>
  );
}

function Instrument({ inst }) {
  const navigate = useNavigate();
  const { keyLayout, set } = useUI();
  const labels = LABELS[keyLayout];
  const isDrums = inst.id === 'drums';
  const [voice, setVoice] = useState(inst.choir ? CHOIR_VOICES[0] : null);
  const range = voice?.range ?? inst.range;
  const [octave, setOctave] = useState(voice?.octave ?? inst.octave);
  const base = 12 * (octave + 1);
  const player = usePlayer(inst.id);
  const ex = useExercise(inst.exercise);
  const [bpm, setBpm] = useState(90);
  const rec = useRecorder(player, bpm);

  const noteOn = (p, v) => { player.on(p, v); ex.feed(p); rec.noteOn(p); };
  const noteOff = (p) => { player.off(p); rec.noteOff(p); };
  const tap = (p) => { noteOn(p); setTimeout(() => noteOff(p), 300); };
  const hit = (pad) => { player.hit(pad); ex.feed(pad); rec.noteOn(PAD_INDEX[pad]); rec.noteOff(PAD_INDEX[pad]); };
  const down = useComputerKeys(isDrums ? null : base, noteOn, noteOff);
  const midi = useMidi(isDrums ? (n) => hit(GM[n] ?? 'perc') : noteOn, isDrums ? () => {} : noteOff);

  const octLo = range ? Math.floor(range[0] / 12) - 1 : 0;
  const octHi = range ? Math.floor(range[1] / 12) - 1 : 0;
  const next = ex.done ? null : ex.next;
  const litKeys = typeof next === 'number' ? Array.from({ length: 17 }, (_, i) => base + i).filter((p) => p % 12 === next % 12) : [];

  const playNote = (pl, n, t, six) => (isDrums ? pl.hit(DRUM_VOICES[n.pitch].id, t) : pl.play(n.pitch, n.length * six, t));
  const useInStudio = () => {
    const notes = rec.notes.map(({ pitch, start, length }) => ({ pitch, start, length }));
    set({ pendingTrack: isDrums ? { instrument: 'drums', name: inst.name, drums: notes.length ? padsToMap(notes) : null } : { instrument: inst.id, name: voice ? `${inst.name} (${voice.name})` : inst.name, notes } });
    navigate('/studio');
  };

  let visual;
  if (isDrums) visual = <PadsVisual labels={labels} lit={next} onHit={hit} />;
  else if (inst.visual === 'strings') visual = <StringsVisual tuning={inst.tuning} hi={range[1]} lit={next} onPress={(p) => noteOn(p, 0.8)} onRelease={noteOff} />;
  else if (inst.visual === 'harp') visual = <HarpVisual base={base} lit={next} onPress={tap} />;
  else if (inst.visual === 'kettles') visual = <KettlesVisual kettles={inst.kettles} lit={next} onPress={tap} />;
  else visual = <PianoKeys base={base} labels={labels} down={down} lit={litKeys} onPress={(p) => noteOn(p, 0.8)} onRelease={noteOff} />;

  return (
    <div className="page inst-page" style={{ '--track': inst.color }}>
      <SiteHeader />
      <main className="page__main">
        <Link to="/instruments" className="back"><ArrowLeft size={16} aria-hidden="true" /> Tous les instruments</Link>
        <div className="inst-head">
          <div>
            <h1 className="page__title">{inst.name}</h1>
            <p className="inst-meta">{inst.family}{range && ` · de ${midiToName(range[0])} à ${midiToName(range[1])}`}</p>
          </div>
          <button type="button" className="btn btn--primary" onClick={useInStudio}>
            Utiliser dans le studio <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="inst-grid">
          <section className="panel inst-play" aria-labelledby="play-title">
            <header className="panel__head">
              <h2 id="play-title">Joue</h2>
              <div className="segmented segmented--sm" role="group" aria-label="Type de clavier">
                <button type="button" aria-pressed={keyLayout === 'azerty'} onClick={() => set({ keyLayout: 'azerty' })}>AZERTY</button>
                <button type="button" aria-pressed={keyLayout === 'qwerty'} onClick={() => set({ keyLayout: 'qwerty' })}>QWERTY</button>
              </div>
            </header>
            {voice && (
              <div className="segmented choir-voices" role="group" aria-label="Voix de la chorale">
                {CHOIR_VOICES.map((v) => (
                  <button key={v.id} type="button" aria-pressed={voice.id === v.id} onClick={() => { setVoice(v); setOctave(v.octave); }}>{v.name}</button>
                ))}
              </div>
            )}
            <div className="inst-visual">{visual}</div>
            <div className="inst-play__tools">
              {!isDrums && (
                <div className="keys__oct">
                  <button type="button" className="icon-btn" disabled={octave <= octLo} onClick={() => setOctave((o) => o - 1)} aria-label="Octave plus grave"><ChevronLeft size={16} aria-hidden="true" /></button>
                  <span>Clavier PC : à partir de {midiToName(base)}</span>
                  <button type="button" className="icon-btn" disabled={octave >= octHi} onClick={() => setOctave((o) => o + 1)} aria-label="Octave plus aiguë"><ChevronRight size={16} aria-hidden="true" /></button>
                </div>
              )}
              <p className="inst-play__how">
                {isDrums
                  ? <>Touches <kbd>{labels.KeyA}</kbd> à <kbd>{labels.KeyH}</kbd>, la souris ou le doigt.</>
                  : <>Rangée du milieu (<kbd>{labels.KeyA}</kbd> <kbd>{labels.KeyS}</kbd> <kbd>{labels.KeyD}</kbd>…) = notes blanches, rangée du dessus = notes noires.</>}
              </p>
              <button type="button" className="midi-btn" onClick={midi.connect} disabled={midi.status !== 'idle' && !MIDI_TEXT[midi.status]}>
                <Cable size={14} aria-hidden="true" /> <span role="status">{MIDI_TEXT[midi.status] ?? `MIDI : ${midi.status}`}</span>
              </button>
            </div>
          </section>

          <div className="inst-side">
            <dl className="inst-sheet">
              <div><dt>Le son</dt><dd>{inst.sound}</dd></div>
              <div><dt>Notes possibles</dt><dd>{range ? <>De <b>{midiToName(range[0])}</b> (grave) à <b>{midiToName(range[1])}</b> (aigu){voice && ` pour la voix ${voice.name.toLowerCase()}`}.</> : 'Pas de notes : des sons de batterie (kick, snare, charleston…).'}</dd></div>
              <div><dt>Dans quels styles</dt><dd><ul className="chips">{inst.styles.map((s) => <li key={s}>{s}</li>)}</ul></dd></div>
            </dl>

            <section className={`inst-box ex ${ex.done ? 'is-done' : ''}`} aria-labelledby="ex-title">
              <h2 id="ex-title">Mini-exercice</h2>
              <p>{inst.exercise.text}</p>
              <ol className="ex__steps">
                {ex.target.map((t, i) => (
                  <li key={i} className={i < ex.index ? 'is-ok' : i === ex.index ? 'is-next' : ''}>{typeof t === 'number' ? noteName(t) : padName(t)}</li>
                ))}
              </ol>
              {ex.done ? (
                <p className="ex__done" role="status"><Check size={16} aria-hidden="true" /> Bravo, c’est joué ! <button type="button" className="link-btn" onClick={ex.reset}>Recommencer</button></p>
              ) : (
                <p className="ex__hint">La prochaine note est allumée sur l’instrument.</p>
              )}
            </section>

            <section className="inst-box rec" aria-labelledby="rec-title">
              <h2 id="rec-title">Enregistrer</h2>
              <p>4 temps de décompte, puis tu joues 4 mesures. Tes notes sont recalées sur la grille : c’est la correction du rythme.</p>
              <div className="rec__controls">
                <div className="bpm bpm--sm" role="group" aria-label="Tempo de l’enregistrement">
                  <button type="button" className="icon-btn" onClick={() => setBpm((b) => Math.max(60, b - 5))} aria-label="Ralentir" disabled={rec.state === 'count' || rec.state === 'rec'}><Minus size={14} aria-hidden="true" /></button>
                  <span>{bpm} BPM</span>
                  <button type="button" className="icon-btn" onClick={() => setBpm((b) => Math.min(160, b + 5))} aria-label="Accélérer" disabled={rec.state === 'count' || rec.state === 'rec'}><Plus size={14} aria-hidden="true" /></button>
                </div>
                {rec.state === 'count' || rec.state === 'rec' ? (
                  <button type="button" className="btn btn--sm rec__btn is-live" onClick={rec.stop}><Square size={12} fill="currentColor" aria-hidden="true" /> Arrêter</button>
                ) : (
                  <button type="button" className="btn btn--sm rec__btn" onClick={rec.start}><Circle size={12} fill="currentColor" aria-hidden="true" /> {rec.state === 'done' ? 'Recommencer' : 'Enregistrer'}</button>
                )}
                {rec.state === 'done' && rec.notes.length > 0 && (
                  <button type="button" className="btn btn--sm btn--ghost" onClick={() => rec.playBack(playNote)}><Play size={12} fill="currentColor" aria-hidden="true" /> Réécouter</button>
                )}
              </div>
              <p className="rec__status" role="status">
                {rec.state === 'count' && <span className="rec__count">{rec.count}</span>}
                {rec.state === 'rec' && <span className="rec__live">Ça tourne : joue !</span>}
                {rec.state === 'done' && (rec.notes.length ? `${rec.notes.length} notes, calées sur la grille. « Utiliser dans le studio » les emporte.` : 'Aucune note captée : réessaie.')}
              </p>
              {rec.state === 'done' && rec.notes.length > 0 && <MiniRoll notes={rec.notes} drums={isDrums} />}
              {rec.state === 'done' && <button type="button" className="link-btn" onClick={rec.reset}><RotateCcw size={12} aria-hidden="true" /> Effacer l’enregistrement</button>}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
