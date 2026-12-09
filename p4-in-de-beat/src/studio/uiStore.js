/** État de l'interface (pas sauvegardé dans le projet). */
import { create } from 'zustand';

export const TRACK_COLORS = { piano: 'var(--accent-2)', synth: 'var(--accent-4)', bass: 'var(--accent)', guitar: 'var(--accent-3)' };
const guessLayout = () => (typeof navigator !== 'undefined' && /^fr|^be/i.test(navigator.language || '') ? 'azerty' : 'qwerty');

export const useUI = create((set) => ({
  advanced: false,
  selectedTrack: 'synth',
  magnet: true,
  slideTool: false,
  chordBar: 0,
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
