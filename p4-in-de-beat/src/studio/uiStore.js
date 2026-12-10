/** État de l'interface (pas sauvegardé dans le projet). */
import { create } from 'zustand';
import { getInstrument } from '../music/catalog.js';

/** Couleur d'une piste : celle de son instrument (batterie = rose). */
export const trackColor = (t) => (t?.id === 'voice' ? 'var(--accent-5)' : t?.instrument ? getInstrument(t.instrument).color : 'var(--accent)');
const guessLayout = () => (typeof navigator !== 'undefined' && /^fr|^be/i.test(navigator.language || '') ? 'azerty' : 'qwerty');

export const useUI = create((set) => ({
  advanced: false,
  selectedTrack: 'synth',
  dock: 'editor', // onglet du bas : editor | mix | info
  editor: 'drums', // éditeur affiché : drums | notes
  drumsOpen: false, // Arrangement : batterie dépliée en 6 lignes
  browserOpen: false, // navigateur en tiroir (petits écrans)
  magnet: true,
  slideTool: false,
  chordBar: 0,
  chordExt: 'triad',
  cabin: false,
  fxTrack: null,
  pendingTrack: null,
  keyLayout: guessLayout(),
  savedAt: 0,
  toast: null,
  picker: false,
  set: (patch) => set(patch),
  notify: (text, kind = 'info') => {
    set({ toast: { text, kind, id: Date.now() } });
    setTimeout(() => set((s) => (s.toast && Date.now() - s.toast.id >= 3900 ? { toast: null } : s)), 4000);
  },
}));
