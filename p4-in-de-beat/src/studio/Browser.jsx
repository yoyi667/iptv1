import { Drum, Piano, Sparkles, FolderOpen, Plus, X, Volume2 } from 'lucide-react';
import { useProject } from '../store/projectStore.js';
import { CATALOG } from '../music/catalog.js';
import * as engine from '../audio/engine.js';
import { useSelectedTrack } from './hooks.js';
import { useUI } from './uiStore.js';

const EFFECTS = [
  ['Filtre', 'adoucit ou assombrit le son'],
  ['Égaliseur', 'graves, médiums, aigus'],
  ['Saturation', 'salit et réchauffe'],
  ['Compresseur', 'égalise la force des coups'],
  ['Réverb', 'met le son dans une pièce'],
  ['Écho', 'répète le son en rythme'],
];

/** Navigateur de gauche : sons, instruments, effets, projets. */
export default function Browser() {
  const drums = useProject((s) => s.project.drums);
  const { apply } = useProject();
  const { editor, browserOpen, set, notify } = useUI();
  const track = useSelectedTrack();
  const close = () => set({ browserOpen: false });

  const addInstrument = (c) => {
    apply('addTrack', c.id);
    set({ selectedTrack: useProject.getState().project.tracks.at(-1).id, editor: 'notes', dock: 'editor', slideTool: false });
    notify(`${c.name} ajouté : dessine des notes dans la grille.`);
  };
  const openFx = () => set({ dock: 'mix', fxTrack: editor === 'drums' ? 'kick' : track.id });

  return (
    <aside className={`browser ${browserOpen ? 'is-open' : ''}`} aria-label="Navigateur">
      <header className="browser__head">
        <h2>Navigateur</h2>
        <button type="button" className="icon-btn browser__close" onClick={close} aria-label="Fermer le navigateur"><X size={16} aria-hidden="true" /></button>
      </header>
      <details className="browser__group" open>
        <summary><Drum size={15} aria-hidden="true" /> Sons</summary>
        <ul>
          {drums.map((d) => (
            <li key={d.id}>
              <button type="button" className="browser__item" onClick={() => { engine.preview(d.id, 60); set({ editor: 'drums', dock: 'editor' }); }} title={`Écouter ${d.name}`}>
                <Volume2 size={13} aria-hidden="true" /> {d.name}
              </button>
            </li>
          ))}
        </ul>
      </details>
      <details className="browser__group" open>
        <summary><Piano size={15} aria-hidden="true" /> Instruments</summary>
        <ul>
          {CATALOG.filter((c) => c.id !== 'drums').map((c) => (
            <li key={c.id}>
              <button type="button" className="browser__item" style={{ '--track': c.color }} onClick={() => addInstrument(c)} title={`Ajouter une piste ${c.name}`}>
                <span className="tab__dot" aria-hidden="true" /> {c.name} <small>{c.family}</small> <Plus size={13} className="browser__add" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </details>
      <details className="browser__group">
        <summary><Sparkles size={15} aria-hidden="true" /> Effets</summary>
        <ul>
          {EFFECTS.map(([name, what]) => (
            <li key={name}>
              <button type="button" className="browser__item" onClick={openFx} title={`Régler ${name} sur ${editor === 'drums' ? 'le kick' : track.name}`}>
                {name} <small>{what}</small>
              </button>
            </li>
          ))}
        </ul>
      </details>
      <details className="browser__group">
        <summary><FolderOpen size={15} aria-hidden="true" /> Projets</summary>
        <ul>
          <li><button type="button" className="browser__item" onClick={() => document.getElementById('projects-pop')?.showPopover?.()}>Mes projets</button></li>
          <li><button type="button" className="browser__item" onClick={() => set({ picker: true })}>Nouveau beat <Plus size={13} className="browser__add" aria-hidden="true" /></button></li>
        </ul>
      </details>
    </aside>
  );
}
