import { useRef, useState } from 'react';
import { Lightbulb, Drum, Music, Shuffle } from 'lucide-react';
import { useProject } from '../store/projectStore.js';
import { getStyle } from '../music/styles.js';
import { getInstrument } from '../music/catalog.js';
import { drumIdea, chordIdea } from '../music/ideas.js';
import * as engine from '../audio/engine.js';
import { useSelectedTrack } from './hooks.js';

const LOW = ['bass', 'contrabass', 'timpani'];

/** « Idée » : un rythme ou des accords dans le style, tirés de règles musicales (pas d'IA). */
export default function IdeaButton() {
  const project = useProject((s) => s.project);
  const selected = useSelectedTrack();
  const style = getStyle(project.styleId);
  const target = LOW.includes(selected.instrument) ? project.tracks.find((t) => !LOW.includes(t.instrument)) ?? selected : selected;
  const last = useRef(null);
  const [result, setResult] = useState(null);

  const give = (kind) => {
    const st = useProject.getState();
    // « Une autre idée » remplace la précédente : une seule étape à annuler.
    if (last.current?.kind === kind && st.project === last.current.result) st.undo();
    const p = useProject.getState().project;
    const seed = Math.floor(Math.random() * 2 ** 31);
    if (kind === 'drums') {
      st.apply('applyDrums', drumIdea(p.styleId, seed));
      setResult({ kind, text: `Nouveau rythme ${style.name} posé dans la boîte à rythmes.` });
    } else {
      const idea = chordIdea(p.styleId, p.scale, seed, getInstrument(target.instrument).octave);
      st.apply('applyChords', target.id, idea.events);
      setResult({ kind, text: `${idea.names.join(' → ')} dans : ${target.name}` });
    }
    last.current = { kind, result: useProject.getState().project };
    if (!engine.isPlaying()) engine.play();
  };

  return (
    <>
      <button type="button" className="toggle idea-btn" popoverTarget="idea-pop" title="Une idée de rythme ou d’accords">
        <Lightbulb size={16} aria-hidden="true" /> <span className="toggle__label">Idée</span>
      </button>
      <div id="idea-pop" popover="auto" className="menu-pop idea-pop">
        <p className="menu-pop__title">Une idée en style {style.name}</p>
        <div className="menu-pop__actions">
          <button type="button" className="menu-item" onClick={() => give('drums')}>
            <span><Drum size={16} aria-hidden="true" /> Un rythme de batterie</span><small>remplace la boîte à rythmes</small>
          </button>
          <button type="button" className="menu-item" onClick={() => give('chords')}>
            <span><Music size={16} aria-hidden="true" /> Des accords</span><small>remplace : {target.name}</small>
          </button>
        </div>
        {result && (
          <div className="idea-pop__result" role="status">
            <p>{result.text}</p>
            <button type="button" className="btn btn--sm btn--primary" onClick={() => give(result.kind)}><Shuffle size={14} aria-hidden="true" /> Une autre idée</button>
          </div>
        )}
        <p className="idea-pop__note">Pas de hasard total : les règles du style (où tombe la caisse claire, quels accords s’enchaînent). Ctrl+Z pour revenir.</p>
      </div>
    </>
  );
}
