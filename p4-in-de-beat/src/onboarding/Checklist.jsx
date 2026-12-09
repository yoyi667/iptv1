import { Check, X } from 'lucide-react';
import { useOnboarding, STEPS } from './onboardingStore.js';

/** Liste de démarrage avec barre de progression (on peut la fermer). */
export default function Checklist() {
  const { done, dismissed, loaded, celebrated, dismiss } = useOnboarding();
  if (!loaded || dismissed || celebrated) return null;
  const count = STEPS.filter((s) => done[s.id]).length;
  return (
    <aside className="checklist" aria-labelledby="checklist-title">
      <header className="checklist__head">
        <h2 id="checklist-title">Pour bien démarrer</h2>
        <span className="checklist__count">{count}/{STEPS.length}</span>
        <button type="button" className="icon-btn" onClick={dismiss} aria-label="Fermer la liste de démarrage"><X size={16} aria-hidden="true" /></button>
      </header>
      <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={STEPS.length} aria-valuenow={count} aria-label="Progression">
        <i style={{ width: `${(count / STEPS.length) * 100}%` }} />
      </div>
      <ol className="checklist__list">
        {STEPS.map((s) => (
          <li key={s.id} className={done[s.id] ? 'is-done' : ''}>
            <span className="checklist__box" aria-hidden="true">{done[s.id] && <Check size={12} strokeWidth={3} />}</span>
            <span>{s.label}</span>
            <span className="sr-only">{done[s.id] ? ' (fait)' : ' (à faire)'}</span>
          </li>
        ))}
      </ol>
    </aside>
  );
}
