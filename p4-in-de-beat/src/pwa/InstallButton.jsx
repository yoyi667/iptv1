import { useId } from 'react';
import { Download, Share } from 'lucide-react';
import { usePwa, install } from './pwa.js';
import './pwa.css';

/** « Installer l'appli » : fenêtre du navigateur (Android, ordinateur) ou explication pas à pas (iPhone). Rien si déjà installée. */
export default function InstallButton({ className = 'btn btn--sm btn--ghost', label = 'Installer l’appli' }) {
  const { prompt, ios, installed } = usePwa();
  const id = `install-${useId().replace(/:/g, '')}`;
  if (installed || (!prompt && !ios)) return null;
  const content = <><Download size={16} aria-hidden="true" /> <span className="install-btn__label">{label}</span></>;
  if (prompt) return <button type="button" className={`install-btn ${className}`} onClick={install} aria-label={label}>{content}</button>;
  return (
    <>
      <button type="button" className={`install-btn ${className}`} popoverTarget={id} aria-label={label}>{content}</button>
      <div id={id} popover="auto" className="install-pop" role="dialog" aria-label="Installer P4 sur ton iPhone">
        <h3>Installer P4 sur ton iPhone</h3>
        <ol>
          <li>Ouvre ce site dans <b>Safari</b>.</li>
          <li>Touche <Share size={15} aria-label="Partager" /> <b>Partager</b>, en bas de l’écran.</li>
          <li>Choisis <b>« Sur l’écran d’accueil »</b>, puis <b>Ajouter</b>.</li>
        </ol>
        <p>P4 s’ouvre alors comme une appli, même sans internet.</p>
        <button type="button" className="btn btn--sm btn--ghost" popoverTarget={id} popoverTargetAction="hide">J’ai compris</button>
      </div>
    </>
  );
}
