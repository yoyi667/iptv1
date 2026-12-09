import { describe, it, expect, beforeEach } from 'vitest';
import { useOnboarding, STEPS } from './onboardingStore.js';

beforeEach(() => useOnboarding.getState().reset());

describe('liste de démarrage', () => {
  it('« Ouvrir le studio » est coché au départ', () => {
    expect(useOnboarding.getState().done.open).toBe(true);
    expect(STEPS.map((s) => s.id)).toEqual(['open', 'play', 'kick', 'chord', 'export']);
  });
  it('une seule astuce : la première étape non faite', () => {
    expect(useOnboarding.getState().currentTip()).toBe('play');
    useOnboarding.getState().complete('play');
    expect(useOnboarding.getState().currentTip()).toBe('kick');
  });
  it('tout coché → terminé, plus d’astuce', () => {
    ['play', 'kick', 'chord', 'export'].forEach((id) => useOnboarding.getState().complete(id));
    expect(useOnboarding.getState().isDone()).toBe(true);
    expect(useOnboarding.getState().currentTip()).toBeNull();
  });
  it('fermer la liste coupe les astuces', () => {
    useOnboarding.getState().dismiss();
    expect(useOnboarding.getState().currentTip()).toBeNull();
  });
});
