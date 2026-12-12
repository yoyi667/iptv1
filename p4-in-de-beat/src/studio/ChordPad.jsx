import { useProject } from '../store/projectStore.js';
import { useOnboarding } from '../onboarding/onboardingStore.js';
import { chordsInScale } from '../music/theory.js';
import * as engine from '../audio/engine.js';
import { getInstrument } from '../music/catalog.js';
import { useUI, trackColor } from './uiStore.js';
import { useSelectedTrack } from './hooks.js';
import { barSteps } from '../music/meter.js';
import Tip from '../onboarding/Tip.jsx';
import HelpButton from '../onboarding/HelpButton.jsx';

/** Accord en 1 clic : les notes de l'accord se placent seules sur la mesure choisie. */
export default function ChordPad() {
  const project = useProject((s) => s.project);
  const apply = useProject((s) => s.apply);
  const { chordBar, chordExt, set } = useUI();
  const track = useSelectedTrack();
  const rootOnly = track.instrument === 'bass';
  const { root, mode } = project.scale;
  const chords = chordsInScale(root, mode, getInstrument(track.instrument).octave, chordExt);
  const bassRoots = chordsInScale(root, mode, 1);

  const place = (ch) => {
    let notes = ch.notes;
    if (rootOnly) {
      const r = bassRoots[ch.degree].notes[0];
      notes = [r > 43 ? r - 12 : r];
    }
    const bar = barSteps(project);
    apply('addChord', track.id, notes, chordBar * bar, bar);
    notes.forEach((p) => engine.preview(track.id, p, 0.9));
    useOnboarding.getState().complete('chord');
    set({ chordBar: (chordBar + 1) % 4 });
  };

  return (
    <section className="panel chords" aria-labelledby="chords-title" style={{ '--track': trackColor(track) }}>
      <header className="panel__head">
        <h2 id="chords-title">Accord en 1 clic</h2>
        <HelpButton title="Accord en 1 clic">
          <p>Un <b>accord</b>, c’est plusieurs notes jouées ensemble. Ceux-ci sont tous pris dans ta gamme : ils sonnent juste entre eux.</p>
          <p>1. Choisis la <b>mesure</b> (1 à 4). 2. Clique sur un accord. Il se place sur toute la mesure, dans l’instrument choisi ({track.name}).</p>
          <p>Astuce : essaie I → VI → IV → V, l’enchaînement le plus utilisé au monde.</p>
          <p><b>Triade</b> = 3 notes. <b>7e</b> ajoute une 4e note : plus doux, plus « RnB ». <b>9e</b> en ajoute encore une : très riche, jazzy.</p>
        </HelpButton>
      </header>
      <Tip step="chord" />
      <p className="chords__target">Va dans : <b>{track.name}</b></p>
      {!rootOnly && (
        <div className="segmented segmented--sm" role="group" aria-label="Richesse des accords">
          {[['triad', 'Triade'], ['7', '7e'], ['9', '9e']].map(([v, l]) => (
            <button key={v} type="button" aria-pressed={chordExt === v} onClick={() => set({ chordExt: v })}>{l}</button>
          ))}
        </div>
      )}
      <div className="bars" role="group" aria-label="Mesure où placer l’accord">
        {[0, 1, 2, 3].map((b) => (
          <button key={b} type="button" aria-pressed={chordBar === b} onClick={() => set({ chordBar: b })}>Mesure {b + 1}</button>
        ))}
      </div>
      <div className="chords__grid">
        {chords.map((ch) => (
          <button key={ch.degree} type="button" className="chord" onClick={() => place(ch)} aria-label={`Accord ${ch.label} (degré ${ch.roman}) sur la mesure ${chordBar + 1}`}>
            <span className="chord__name">{ch.label}</span>
            <span className="chord__deg">{ch.roman}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
