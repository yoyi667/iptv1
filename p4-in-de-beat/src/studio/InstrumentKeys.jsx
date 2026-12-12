import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Cable, Maximize2, Circle, PictureInPicture2 } from 'lucide-react';
import { useProject } from '../store/projectStore.js';
import { takeNote } from '../music/record.js';
import * as engine from '../audio/engine.js';
import { useUI, trackColor } from './uiStore.js';
import { useSelectedTrack } from './hooks.js';
import { getInstrument } from '../music/catalog.js';
import { LABELS, useComputerKeys, useMidi, MIDI_TEXT } from '../instruments/input.js';
import BigPiano from '../instruments/BigPiano.jsx';
import { noteFull } from '../instruments/keyboard.js';
import HelpButton from '../onboarding/HelpButton.jsx';

/** Clavier : joue l'instrument choisi avec les touches du PC, un clavier MIDI, la souris ou le doigt. */
export default function InstrumentKeys() {
  const { keyLayout, set, noteNames, armed, keysFloat } = useUI();
  const { apply } = useProject();
  const held = useRef(new Map());
  const track = useSelectedTrack();
  const defaultOct = getInstrument(track.instrument).octave;
  const [octave, setOctave] = useState(defaultOct);
  const base = 12 * (octave + 1);
  const labels = LABELS[keyLayout];
  useEffect(() => setOctave(defaultOct), [track.id, defaultOct]);

  const rec = armed === track.id;
  const on = (pitch, vel = 0.8) => {
    engine.noteOn(track.id, pitch, vel);
    const at = rec ? engine.loopPos() : null;
    if (at) held.current.set(pitch, { at: at.step, vel });
  };
  const off = (pitch) => {
    engine.noteOff(track.id, pitch);
    const h = held.current.get(pitch);
    held.current.delete(pitch);
    const now = h && engine.loopPos();
    if (now) apply('addNote', track.id, { pitch, ...takeNote(h.at, now.step, now.loop), velocity: Math.max(0.3, Math.min(1, h.vel)) });
  };
  const shift = (d) => setOctave((o) => Math.max(1, Math.min(6, o + d)));
  const down = useComputerKeys(base, on, off, shift);
  const midi = useMidi(on, off);
  const midiLabel = MIDI_TEXT[midi.status] ?? `MIDI : ${midi.status}`;

  return (
    <section className="panel keys" aria-labelledby="keys-title" style={{ '--track': trackColor(track) }}>
      <header className="panel__head">
        <h2 id="keys-title">Clavier</h2>
        {rec && <span className="keys__rec" title="Piste armée : ce que tu joues pendant la lecture s’enregistre"><Circle size={8} fill="currentColor" aria-hidden="true" />REC</span>}
        <div className="segmented segmented--sm" role="group" aria-label="Type de clavier">
          <button type="button" aria-pressed={keyLayout === 'azerty'} onClick={() => set({ keyLayout: 'azerty' })}>AZERTY</button>
          <button type="button" aria-pressed={keyLayout === 'qwerty'} onClick={() => set({ keyLayout: 'qwerty' })}>QWERTY</button>
        </div>
        <button type="button" className={`icon-btn ${keysFloat ? 'is-on' : ''}`} aria-pressed={keysFloat} onClick={() => set({ keysFloat: !keysFloat })} aria-label={keysFloat ? 'Rattacher le clavier en bas' : 'Détacher le clavier dans une fenêtre déplaçable'} title={keysFloat ? 'Rattacher' : 'Détacher : une fenêtre à placer où tu veux'}><PictureInPicture2 size={16} aria-hidden="true" /></button>
        <HelpButton title="Clavier">
          <p>Joue l’instrument choisi avec la rangée du milieu de ton clavier ({labels.KeyA} {labels.KeyS} {labels.KeyD} {labels.KeyF}…) : ce sont les touches blanches.</p>
          <p>La rangée du dessus ({labels.KeyW} {labels.KeyE} {labels.KeyT}…) joue les touches noires.</p>
          <p>Le bouton <b>R</b> d’une piste l’<b>arme</b> : lance la lecture et joue, tes notes s’ajoutent à la boucle (sans effacer les autres).</p>
          <p>Les flèches (ou les touches {labels.KeyZ} et {labels.KeyX}) changent d’octave : plus grave ou plus aigu.</p>
          <p>Tu as un vrai clavier <b>MIDI</b> ? Branche-le en USB puis clique sur « Brancher un clavier MIDI ».</p>
        </HelpButton>
      </header>
      <div className="keys__oct">
        <button type="button" className="icon-btn" onClick={() => shift(-1)} aria-label="Octave plus grave"><ChevronLeft size={16} aria-hidden="true" /></button>
        <span>Octave {octave} · {noteFull(base, noteNames)}</span>
        <button type="button" className="icon-btn" onClick={() => shift(1)} aria-label="Octave plus aiguë"><ChevronRight size={16} aria-hidden="true" /></button>
      </div>
      <BigPiano compact lo={base} hi={base + 16} pcBase={base} labels={labels} naming={noteNames} down={down} onPress={(p) => engine.preview(track.id, p, 0.5)} />
      <button type="button" className={`midi-btn ${midi.status !== 'idle' && MIDI_TEXT[midi.status] ? '' : 'is-on'}`} onClick={midi.connect} disabled={midi.status !== 'idle' && !MIDI_TEXT[midi.status]}>
        <Cable size={14} aria-hidden="true" /> {midi.status === 'idle' ? midiLabel : <span role="status">{midiLabel}</span>}
      </button>
      <Link className="keys__big" to={`/instruments/${track.instrument}`}><Maximize2 size={14} aria-hidden="true" /> Jouer en grand (plusieurs octaves)</Link>
    </section>
  );
}
