/** Liste de démarrage + astuces (une à la fois), sauvegardées sur l'appareil. */
import { create } from 'zustand';
import { get as idbGet, set as idbSet } from 'idb-keyval';

const KEY = 'p4:onboarding';

export const STEPS = [
  { id: 'open', label: 'Ouvrir le studio', tip: null },
  { id: 'play', label: 'Lancer un beat de départ', tip: 'Appuie sur Lecture (ou la barre Espace) pour écouter ton beat.' },
  { id: 'kick', label: 'Changer le rythme du kick', tip: 'Clique sur les cases de la ligne Kick : allume-en une, éteins-en une autre. Écoute la différence.' },
  { id: 'chord', label: 'Ajouter une mélodie avec « Accord en 1 clic »', tip: 'Choisis une mesure, puis clique sur un accord : les notes se placent toutes seules.' },
  { id: 'export', label: 'Enregistrer ton premier beat (export WAV)', tip: 'Clique sur « Exporter en WAV » pour garder ton beat en fichier audio.' },
];

const fresh = () => ({ done: { open: true }, dismissed: false, celebrated: false });
const persist = (s) => {
  try { idbSet(KEY, { done: s.done, dismissed: s.dismissed, celebrated: s.celebrated }).catch(() => {}); } catch { /* pas d’IndexedDB */ }
};

export const useOnboarding = create((set, get) => ({
  ...fresh(),
  loaded: false,
  async hydrate() {
    try { const saved = await idbGet(KEY); if (saved) set({ ...saved }); } catch { /* stockage indisponible */ }
    set({ loaded: true });
  },
  complete(id) {
    if (get().done[id]) return;
    set({ done: { ...get().done, [id]: true } });
    persist(get());
  },
  dismiss() { set({ dismissed: true }); persist(get()); },
  reopen() { set({ dismissed: false }); persist(get()); },
  markCelebrated() { set({ celebrated: true }); persist(get()); },
  reset() { set(fresh()); },
  isDone: () => STEPS.every((s) => get().done[s.id]),
  /** Id de l'étape dont l'astuce doit s'afficher, ou null. */
  currentTip() {
    if (get().dismissed) return null;
    return STEPS.find((s) => !get().done[s.id])?.id ?? null;
  },
}));
