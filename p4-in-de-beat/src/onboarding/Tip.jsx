import { Sparkles } from 'lucide-react';
import { useOnboarding, STEPS } from './onboardingStore.js';

/** Astuce affichée à côté de l'outil, seulement si c'est l'étape en cours. */
export default function Tip({ step, placement = 'inline' }) {
  const current = useOnboarding((s) => (s.loaded ? s.currentTip() : null));
  useOnboarding((s) => s.done); // re-render quand une étape est faite
  if (current !== step) return null;
  const text = STEPS.find((s) => s.id === step)?.tip;
  return (
    <p className={`tip tip--${placement}`} role="status">
      <Sparkles size={16} aria-hidden="true" />
      <span>{text}</span>
    </p>
  );
}
