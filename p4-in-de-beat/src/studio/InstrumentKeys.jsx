import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import * as engine from '../audio/engine.js';
import { useUI, TRACK_COLORS } from './uiStore.js';
import { isTyping } from './hooks.js';
import { midiToName } from '../music/theory.js';
import HelpButton from '../onboarding/HelpButton.jsx';

// Touches physiques (même position en AZERTY et QWERTY).
const WHITE = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon'];
const WHITE_OFFSETS = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16];
const BLACK = { KeyW: 1, KeyE: 3, KeyT: 6, KeyY: 8, KeyU: 10, KeyO: 13, KeyP: 15 };
const LABELS = {
  azerty: { KeyA: 'Q', KeyS: 'S', KeyD: 'D', KeyF: 'F', KeyG: 'G', KeyH: 'H', KeyJ: 'J', KeyK: 'K', KeyL: 'L', Semicolon: 'M', KeyW: 'Z', KeyE: 'E', KeyT: 'T', KeyY: 'Y', KeyU: 'U', KeyO: 'O', KeyP: 'P' },
  qwerty: { KeyA: 'A', KeyS: 'S', KeyD: 'D', KeyF: 'F', KeyG: 'G', KeyH: 'H', KeyJ: 'J', KeyK: 'K', KeyL: 'L', Semicolon: ';', KeyW: 'W', KeyE: 'E', KeyT: 'T', KeyY: 'Y', KeyU: 'U', KeyO: 'O', KeyP: 'P' },
};
const DEFAULT_OCT = { bass: 2, guitar: 3, piano: 4, synth: 4 };

/** Clavier : joue l'instrument choisi avec les touches du PC, la souris ou le doigt. */
export default function InstrumentKeys() {
  const { selectedTrack, keyLayout, set } = useUI();
  const [octave, setOctave] = useState(DEFAULT_OCT[selectedTrack]);
  const [down, setDown] = useState(() => new Set());
  const base = 12 * (octave + 1);
  const labels = LABELS[keyLayout];

  useEffect(() => setOctave(DEFAULT_OCT[selectedTrack]), [selectedTrack]);

  useEffect(() => {
    const offsetOf = (code) => (WHITE.includes(code) ? WHITE_OFFSETS[WHITE.indexOf(code)] : BLACK[code]);
    const kd = (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTyping(e)) return;
      const off = offsetOf(e.code);
      if (off == null) return;
      e.preventDefault();
      engine.noteOn(selectedTrack, base + off);
      setDown((s) => new Set(s).add(e.code));
    };
    const ku = (e) => {
      const off = offsetOf(e.code);
      if (off == null) return;
      engine.noteOff(selectedTrack, base + off);
      setDown((s) => { const n = new Set(s); n.delete(e.code); return n; });
    };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }, [selectedTrack, base]);

  const press = (pitch) => engine.preview(selectedTrack, pitch, 0.5);

  return (
    <section className="panel keys" aria-labelledby="keys-title" style={{ '--track': TRACK_COLORS[selectedTrack] }}>
      <header className="panel__head">
        <h2 id="keys-title">Clavier</h2>
        <div className="segmented segmented--sm" role="group" aria-label="Type de clavier">
          <button type="button" aria-pressed={keyLayout === 'azerty'} onClick={() => set({ keyLayout: 'azerty' })}>AZERTY</button>
          <button type="button" aria-pressed={keyLayout === 'qwerty'} onClick={() => set({ keyLayout: 'qwerty' })}>QWERTY</button>
        </div>
        <HelpButton title="Clavier">
          <p>Joue l’instrument choisi avec la rangée du milieu de ton clavier ({labels.KeyA} {labels.KeyS} {labels.KeyD} {labels.KeyF}…) : ce sont les touches blanches.</p>
          <p>La rangée du dessus ({labels.KeyW} {labels.KeyE} {labels.KeyT}…) joue les touches noires.</p>
          <p>Les flèches changent d’octave (plus grave ou plus aigu).</p>
        </HelpButton>
      </header>
      <div className="keys__oct">
        <button type="button" className="icon-btn" onClick={() => setOctave((o) => Math.max(1, o - 1))} aria-label="Octave plus grave"><ChevronLeft size={16} aria-hidden="true" /></button>
        <span>Octave {octave} · {midiToName(base)}</span>
        <button type="button" className="icon-btn" onClick={() => setOctave((o) => Math.min(6, o + 1))} aria-label="Octave plus aiguë"><ChevronRight size={16} aria-hidden="true" /></button>
      </div>
      <div className="piano" aria-label="Touches de piano">
        {WHITE.map((code, i) => (
          <button key={code} type="button" className={`piano__white ${down.has(code) ? 'is-down' : ''}`} onPointerDown={() => press(base + WHITE_OFFSETS[i])} aria-label={midiToName(base + WHITE_OFFSETS[i])}>
            <span>{labels[code]}</span>
          </button>
        ))}
        {Object.entries(BLACK).map(([code, off]) => {
          const whiteIndex = WHITE_OFFSETS.findIndex((w) => w > off);
          return (
            <button key={code} type="button" className={`piano__black ${down.has(code) ? 'is-down' : ''}`} style={{ left: `calc(${whiteIndex * 10}% - 3.2%)` }} onPointerDown={() => press(base + off)} aria-label={midiToName(base + off)}>
              <span>{labels[code]}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
