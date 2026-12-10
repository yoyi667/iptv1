import { useId } from 'react';
import { HelpCircle } from 'lucide-react';
import './onboarding.css';

/** Bouton « ? » : rouvre l'explication d'un outil. */
export default function HelpButton({ title, children }) {
  const id = useId().replace(/:/g, '');
  return (
    <>
      <button type="button" className="help-btn" popoverTarget={`help-${id}`} aria-label={`Aide : ${title}`} title="Revoir l’explication">
        <HelpCircle size={16} strokeWidth={2} aria-hidden="true" />
      </button>
      <div id={`help-${id}`} popover="auto" className="help-pop" role="dialog" aria-label={title}>
        <h3>{title}</h3>
        <div className="help-pop__body">{children}</div>
        <button type="button" className="btn btn--sm btn--ghost" popoverTarget={`help-${id}`} popoverTargetAction="hide">J’ai compris</button>
      </div>
    </>
  );
}
