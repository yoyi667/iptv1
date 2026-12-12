import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useUI } from './uiStore.js';
import { LABELS } from '../instruments/input.js';

/** Liste des raccourcis clavier du studio. */
export default function ShortcutsDialog({ onClose }) {
  const ref = useRef(null);
  const l = LABELS[useUI((s) => s.keyLayout)];
  useEffect(() => { ref.current?.showModal(); }, []);
  const rows = [
    ['Espace', 'Lecture / arrêt'],
    ['Ctrl + Z', 'Annuler'],
    ['Ctrl + Y', 'Refaire'],
    [`${l.KeyA} ${l.KeyS} ${l.KeyD} ${l.KeyF}…`, 'Jouer les touches blanches du clavier'],
    [`${l.KeyW} ${l.KeyE} ${l.KeyT}…`, 'Jouer les touches noires'],
    [`${l.KeyZ} / ${l.KeyX}`, 'Octave plus grave / plus aiguë'],
    ['Suppr', 'Effacer les notes choisies (grille)'],
    ['Flèches', 'Déplacer les notes choisies, régler un bouton rond'],
    ['Ctrl + A', 'Tout choisir dans la grille'],
    ['Double-clic', 'Remettre un bouton rond à zéro'],
  ];
  return (
    <dialog ref={ref} className="shortcuts" aria-labelledby="shortcuts-title" onClose={onClose} onCancel={onClose}>
      <header className="shortcuts__head">
        <h2 id="shortcuts-title">Raccourcis clavier</h2>
        <button type="button" className="icon-btn" onClick={() => ref.current?.close()} aria-label="Fermer"><X size={16} aria-hidden="true" /></button>
      </header>
      <dl className="shortcuts__list">
        {rows.map(([k, v]) => (<div key={k}><dt><kbd>{k}</kbd></dt><dd>{v}</dd></div>))}
      </dl>
    </dialog>
  );
}
