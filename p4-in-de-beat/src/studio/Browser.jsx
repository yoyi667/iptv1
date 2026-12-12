import { useEffect, useState } from 'react';
import { Drum, Piano, Sparkles, FolderOpen, Plus, X, Volume2, Star, Music, Clock } from 'lucide-react';
import * as db from '../store/persistence.js';
import { FR_NAMES, ROOTS, MODES } from '../music/theory.js';
import { meterOf } from '../music/meter.js';
import { useFavorites, recentProjects } from './favorites.js';
import TrackIcon from './TrackIcon.jsx';
import { useProject } from '../store/projectStore.js';
import { CATALOG } from '../music/catalog.js';
import * as engine from '../audio/engine.js';
import { useSelectedTrack } from './hooks.js';
import { useUI, trackColor } from './uiStore.js';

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
  const project = useProject((s) => s.project);
  const drums = project.drums;
  const { apply, load } = useProject();
  const { editor, browserOpen, set, notify } = useUI();
  const [favs, toggleFav] = useFavorites();
  const [recent, setRecent] = useState([]);
  useEffect(() => { db.listProjects().then((idx) => setRecent(recentProjects(idx, project.id))).catch(() => {}); }, [project.id]);
  const openProject = async (id) => {
    const p = await db.loadProject(id);
    if (!p) { notify('Ce projet est abîmé et ne peut pas s’ouvrir.', 'error'); return; }
    engine.stop(); load(p); set({ browserOpen: false });
  };
  const hearDrum = (d) => { engine.preview(d.id, 60); set({ editor: 'drums', dock: 'editor' }); };
  const fav = (id, name) => (
    <button type="button" className="browser__fav" aria-pressed={favs.includes(id)} onClick={() => toggleFav(id)} aria-label={favs.includes(id) ? `Retirer ${name} des favoris` : `Ajouter ${name} aux favoris`} title={favs.includes(id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}>
      <Star size={13} aria-hidden="true" fill={favs.includes(id) ? 'currentColor' : 'none'} />
    </button>
  );
  const favItems = favs.map((id) => {
    const [kind, key] = id.split(':');
    if (kind === 'drum') { const d = drums.find((x) => x.id === key); return d && { id, name: d.name, run: () => hearDrum(d), icon: <Volume2 size={13} aria-hidden="true" />, hint: 'Écouter' }; }
    const ins = CATALOG.find((x) => x.id === key);
    return ins && { id, name: ins.name, run: () => addInstrument(ins), icon: <span className="tab__dot" style={{ '--track': ins.color }} aria-hidden="true" />, hint: 'Ajouter une piste' };
  }).filter(Boolean);
  const meta = `${project.bpm} BPM · ${FR_NAMES[ROOTS.indexOf(project.scale.root)] ?? project.scale.root} ${(MODES[project.scale.mode]?.label ?? project.scale.mode).split(' (')[0].toLowerCase()} · ${meterOf(project).label}`;
  const openTrack = (t, drum) => set(drum ? { editor: 'drums', dock: 'editor', dockHidden: false } : t.id === 'voice' ? { cabin: true } : { editor: 'notes', selectedTrack: t.id, dock: 'editor', dockHidden: false });
  const track = useSelectedTrack();
  const close = () => set({ browserOpen: false });

  const addInstrument = (c) => {
    apply('addTrack', c.id);
    set({ selectedTrack: useProject.getState().project.tracks.at(-1).id, editor: 'notes', dock: 'editor', slideTool: false });
    notify(`${c.name} ajouté : dessine des notes dans la grille.`);
  };
  const openFx = () => set({ dock: 'fx', dockHidden: false, fxTrack: editor === 'drums' ? 'kick' : track.id });

  return (
    <aside className={`browser ${browserOpen ? 'is-open' : ''}`} aria-label="Navigateur">
      <header className="browser__head">
        <h2>Navigateur</h2>
        <button type="button" className="icon-btn browser__close" onClick={close} aria-label="Fermer le navigateur"><X size={16} aria-hidden="true" /></button>
      </header>
      <details className="browser__group" open>
        <summary><Music size={15} aria-hidden="true" /> Projet actuel</summary>
        <p className="browser__meta"><b>{project.name}</b><span>{meta}</span></p>
        <ul>
          <li><button type="button" className="browser__item" style={{ '--track': 'var(--accent)' }} onClick={() => openTrack(null, true)}><TrackIcon drum /> Batterie <small>{drums.length} sons</small></button></li>
          {[...project.tracks, ...(project.voice?.takes.length ? [project.voice] : [])].map((t) => (
            <li key={t.id}><button type="button" className="browser__item" style={{ '--track': trackColor(t) }} onClick={() => openTrack(t)} title={`Ouvrir ${t.name}`}><TrackIcon track={t} /> {t.name}</button></li>
          ))}
        </ul>
      </details>
      <details className="browser__group" open>
        <summary><Star size={15} aria-hidden="true" /> Favoris</summary>
        {favItems.length ? (
          <ul>
            {favItems.map((f) => (
              <li key={f.id} className="browser__row">
                <button type="button" className="browser__item" onClick={f.run} title={f.hint}>{f.icon} {f.name}</button>
                {fav(f.id, f.name)}
              </li>
            ))}
          </ul>
        ) : <p className="browser__empty">Clique l’étoile d’un son ou d’un instrument pour le garder ici.</p>}
      </details>
      <details className="browser__group" open>
        <summary><Drum size={15} aria-hidden="true" /> Sons</summary>
        <ul>
          {drums.map((d) => (
            <li key={d.id} className="browser__row">
              <button type="button" className="browser__item" onClick={() => hearDrum(d)} title={`Écouter ${d.name}`}>
                <Volume2 size={13} aria-hidden="true" /> {d.name}
              </button>
              {fav(`drum:${d.id}`, d.name)}
            </li>
          ))}
        </ul>
      </details>
      <details className="browser__group" open>
        <summary><Piano size={15} aria-hidden="true" /> Instruments</summary>
        <ul>
          {CATALOG.filter((c) => c.id !== 'drums').map((c) => (
            <li key={c.id} className="browser__row">
              <button type="button" className="browser__item" style={{ '--track': c.color }} onClick={() => addInstrument(c)} title={`Ajouter une piste ${c.name}`}>
                <span className="tab__dot" aria-hidden="true" /> {c.name} <small>{c.family}</small> <Plus size={13} className="browser__add" aria-hidden="true" />
              </button>
              {fav(`inst:${c.id}`, c.name)}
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
      <details className="browser__group" open>
        <summary><FolderOpen size={15} aria-hidden="true" /> Projets</summary>
        <ul>
          <li><button type="button" className="browser__item" onClick={() => document.getElementById('projects-pop')?.showPopover?.()}>Mes projets</button></li>
          <li><button type="button" className="browser__item" onClick={() => set({ picker: true })}>Nouveau beat <Plus size={13} className="browser__add" aria-hidden="true" /></button></li>
        </ul>
        <p className="browser__sub"><Clock size={12} aria-hidden="true" /> Récents</p>
        {recent.length ? (
          <ul>
            {recent.map((e) => (
              <li key={e.id}><button type="button" className="browser__item" onClick={() => openProject(e.id)} title={`Ouvrir ${e.name}`}>{e.name} <small>{new Date(e.updatedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</small></button></li>
            ))}
          </ul>
        ) : <p className="browser__empty">Tes autres beats apparaîtront ici.</p>}
      </details>
    </aside>
  );
}
