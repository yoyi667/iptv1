import { SlidersVertical, PencilRuler, Info } from 'lucide-react';
import { useProject } from '../store/projectStore.js';
import { getInstrument } from '../music/catalog.js';
import { useSelectedTrack } from './hooks.js';
import { useUI, trackColor } from './uiStore.js';
import DrumMachine from './DrumMachine.jsx';
import NoteGrid from './NoteGrid.jsx';
import ChordPad from './ChordPad.jsx';
import InstrumentKeys from './InstrumentKeys.jsx';
import MixerPanel from './MixerPanel.jsx';
import Checklist from '../onboarding/Checklist.jsx';
import { useOnboarding } from '../onboarding/onboardingStore.js';

const TABS = [
  { id: 'editor', label: 'Éditeur', icon: PencilRuler },
  { id: 'mix', label: 'Mixage', icon: SlidersVertical },
  { id: 'info', label: 'Info', icon: Info },
];

/** Infos sur la piste ouverte dans l'éditeur. */
function TrackInfo() {
  const editor = useUI((s) => s.editor);
  const drums = useProject((s) => s.project.drums);
  const track = useSelectedTrack();
  const item = getInstrument(editor === 'drums' ? 'drums' : track.instrument);
  const name = editor === 'drums' ? 'Batterie' : track.name;
  const count = editor === 'drums' ? `${drums.reduce((n, d) => n + d.steps.filter(Boolean).length, 0)} coups par mesure` : `${track.notes.length} note${track.notes.length > 1 ? 's' : ''}`;
  return (
    <section className="panel track-info" style={{ '--track': editor === 'drums' ? 'var(--accent)' : trackColor(track) }} aria-labelledby="track-info-title">
      <header className="panel__head"><h2 id="track-info-title"><span className="tab__dot" aria-hidden="true" />{name}</h2><span className="track-info__meta">{item.family} · {count}</span></header>
      <p className="track-info__text">{item.sound}</p>
    </section>
  );
}

/** Zone du bas à onglets : éditeur de la piste choisie, table de mixage, infos. */
export default function Dock() {
  const { dock, editor, set } = useUI();
  const tip = useOnboarding((s) => (s.loaded ? s.currentTip() : null));
  useOnboarding((s) => s.done); // re-rendu quand une étape est faite
  const melodyHint = tip === 'chord' && editor === 'drums';
  return (
    <section className="dock" aria-label="Éditeur, mixage et infos">
      <div className="dock__tabs" role="tablist" aria-label="Zone du bas">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" role="tab" id={`dock-tab-${id}`} aria-selected={dock === id} aria-controls={`dock-${id}`} className="dock__tab" data-tool={id} onClick={() => set({ dock: id })}>
            <Icon size={15} aria-hidden="true" /> {label}
          </button>
        ))}
        {dock === 'editor' && melodyHint && <span className="dock__hint" role="status">Étape suivante : la mélodie</span>}
        {dock === 'editor' && (
          <div className="segmented dock__switch" role="group" aria-label="Éditeur affiché">
            <button type="button" data-tool="drums" aria-pressed={editor === 'drums'} onClick={() => set({ editor: 'drums' })}>Batterie</button>
            <button type="button" data-tool="notes" className={melodyHint ? 'is-hint' : ''} aria-pressed={editor === 'notes'} onClick={() => set({ editor: 'notes' })} title={melodyHint ? 'Étape suivante : ajoute une mélodie' : undefined}>Mélodie</button>
          </div>
        )}
      </div>
      <div className="dock__body" role="tabpanel" id={`dock-${dock}`} aria-labelledby={`dock-tab-${dock}`}>
        {dock === 'editor' && (editor === 'drums' ? <DrumMachine /> : (
          <div className="dock__melody">
            <NoteGrid />
            <div className="dock__side">
              <ChordPad />
              <InstrumentKeys />
            </div>
          </div>
        ))}
        {dock === 'mix' && <MixerPanel />}
        {dock === 'info' && (
          <div className="dock__info">
            <TrackInfo />
            <Checklist />
          </div>
        )}
      </div>
    </section>
  );
}
