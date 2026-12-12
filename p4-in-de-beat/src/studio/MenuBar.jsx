import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useProject } from '../store/projectStore.js';
import { exportProjectFile } from '../store/persistence.js';
import { downloadBlob, safeFileName } from '../audio/exportWav.js';
import { useUI } from './uiStore.js';
import ShortcutsDialog from './ShortcutsDialog.jsx';

const wide = () => window.matchMedia('(min-width: 1101px)').matches;
const pop = (id) => document.getElementById(id)?.showPopover?.();

/** Barre de menus texte (Fichier, Édition, Ajouter, Vue, Options, Outils, Aide), au clavier comme à la souris. */
export default function MenuBar({ onExportWav, onExportStems, onExportMidi }) {
  const project = useProject((s) => s.project);
  const { apply, undo, redo, past, future } = useProject();
  const ui = useUI();
  const navigate = useNavigate();
  const [open, setOpen] = useState(null);
  const [at, setAt] = useState({ x: 0, y: 0 });
  const [keys, setKeys] = useState(false);
  const bar = useRef(null);
  const want = useRef('first');
  const song = project.song?.mode === 'song';
  const help = ui.quickHelp ?? !ui.advanced;
  const view = (patch) => ui.set({ dockHidden: false, ...patch });

  const MENUS = [
    ['Fichier', [
      { label: 'Mes projets…', run: () => pop('projects-pop') },
      { label: 'Exporter en WAV', run: onExportWav },
      { label: 'Exporter les pistes séparées (.zip)', run: onExportStems },
      { label: 'Exporter les notes en MIDI', run: onExportMidi },
      { label: 'Copie de sécurité du projet', run: () => downloadBlob(exportProjectFile(project), `${safeFileName(project.name)}.p4beat.json`) },
    ]],
    ['Édition', [
      { label: 'Annuler', hint: 'Ctrl+Z', run: undo, off: !past.length },
      { label: 'Refaire', hint: 'Ctrl+Y', run: redo, off: !future.length },
    ]],
    ['Ajouter', [
      { label: 'Un instrument…', run: () => ui.set(wide() ? { browserHidden: false } : { browserOpen: true }) },
      { label: 'Un bloc au morceau', run: () => apply('addSection', 'couplet'), off: !song },
      { label: 'Ma voix (Cabine)', run: () => ui.set({ cabin: true }) },
    ]],
    ['Vue', [
      { label: 'Navigateur', on: wide() ? !ui.browserHidden : ui.browserOpen, run: () => ui.set(wide() ? { browserHidden: !ui.browserHidden } : { browserOpen: !ui.browserOpen }) },
      { label: 'Zone du bas', on: !ui.dockHidden, run: () => ui.set({ dockHidden: !ui.dockHidden }) },
      { label: 'Éditeur', run: () => view({ dock: 'editor' }) },
      { label: 'Table de mixage', run: () => view({ dock: 'mix' }) },
      { label: 'Effets de la piste', run: () => view({ dock: 'fx' }) },
      { label: 'Clavier flottant', on: ui.keysFloat, run: () => ui.set({ keysFloat: !ui.keysFloat }) },
      { label: 'Aide rapide', on: help, run: () => ui.set({ quickHelp: !help }) },
    ]],
    ['Options', [
      { label: 'Métronome', on: project.metronome, run: () => apply('setFlag', 'metronome', !project.metronome) },
      { label: 'Boucle', on: project.loop, run: () => apply('setFlag', 'loop', !project.loop) },
      { label: 'Mode Avancé', on: ui.advanced, run: () => ui.set({ advanced: !ui.advanced }) },
      { label: 'Clavier QWERTY', on: ui.keyLayout === 'qwerty', run: () => ui.set({ keyLayout: ui.keyLayout === 'qwerty' ? 'azerty' : 'qwerty' }) },
      { label: 'Notes fantômes', on: ui.ghosts, run: () => ui.set({ ghosts: !ui.ghosts }) },
    ]],
    ['Outils', [
      { label: 'Une idée…', run: () => pop('idea-pop') },
      { label: 'Grand clavier (Instruments)', run: () => navigate('/instruments') },
      { label: 'Platines DJ', run: () => navigate('/dj') },
    ]],
    ['Aide', [
      { label: 'Leçons (Apprendre)', run: () => navigate('/apprendre') },
      { label: 'Raccourcis clavier', run: () => setKeys(true) },
    ]],
  ];

  const items = () => [...(bar.current?.querySelectorAll('.menubar__pop [role^="menuitem"]:not(:disabled)') ?? [])];
  const show = (i, focus = 'first') => {
    const btn = bar.current.querySelectorAll('.menubar__btn')[i];
    const r = btn.getBoundingClientRect();
    setAt({ x: Math.min(r.left, window.innerWidth - 270), y: r.bottom + 2 });
    want.current = focus;
    setOpen(i);
  };
  // Le menu ouvert reçoit le focus dès qu'il est affiché (clavier : flèches haut / bas).
  useLayoutEffect(() => {
    if (open == null || want.current === 'none') return;
    const l = items();
    (want.current === 'last' ? l[l.length - 1] : l[0])?.focus();
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const close = (back = true) => {
    const i = open;
    setOpen(null);
    if (back && i != null) bar.current?.querySelectorAll('.menubar__btn')[i]?.focus();
  };
  useEffect(() => {
    if (open == null) return undefined;
    const out = (e) => { if (!bar.current?.contains(e.target)) setOpen(null); };
    window.addEventListener('pointerdown', out);
    return () => window.removeEventListener('pointerdown', out);
  }, [open]);

  const onMenuKey = (e) => {
    const l = items(); const k = l.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); l[(k + 1) % l.length]?.focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); l[(k - 1 + l.length) % l.length]?.focus(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); show((open + 1) % MENUS.length); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); show((open - 1 + MENUS.length) % MENUS.length); }
    else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); close(); }
    else if (e.key === 'Home') { e.preventDefault(); l[0]?.focus(); }
    else if (e.key === 'End') { e.preventDefault(); l[l.length - 1]?.focus(); }
  };

  return (
    <nav className="menubar" ref={bar} aria-label="Menus">
      {MENUS.map(([name, list], i) => (
        <div key={name} className="menubar__menu">
          <button
            type="button" className="menubar__btn" aria-haspopup="menu" aria-expanded={open === i} id={`menu-${i}`}
            onClick={() => (open === i ? close(false) : show(i))}
            onPointerEnter={() => { if (open != null && open !== i) show(i, 'none'); }}
            onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); show(i); } if (e.key === 'ArrowUp') { e.preventDefault(); show(i, 'last'); } }}
          >{name}</button>
          {open === i && (
            <div className="menubar__pop" role="menu" aria-labelledby={`menu-${i}`} style={{ left: at.x, top: at.y }} onKeyDown={onMenuKey}>
              {list.map((it) => (
                <button
                  key={it.label} type="button" role={it.on === undefined ? 'menuitem' : 'menuitemcheckbox'} aria-checked={it.on === undefined ? undefined : !!it.on}
                  className="menubar__item" disabled={it.off} tabIndex={-1}
                  onClick={() => { close(false); it.run(); }}
                >
                  <span className="menubar__check" aria-hidden="true">{it.on && <Check size={14} />}</span>
                  <span className="menubar__label">{it.label}</span>
                  {it.hint && <kbd>{it.hint}</kbd>}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
      {keys && <ShortcutsDialog onClose={() => setKeys(false)} />}
    </nav>
  );
}
