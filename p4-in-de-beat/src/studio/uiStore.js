/** État de l'interface (pas sauvegardé dans le projet). */
import { create } from 'zustand';
import { getInstrument } from '../music/catalog.js';

/** Couleur d'une piste : celle de son instrument (batterie = rose). */
export const trackColor = (t) => (t?.id === 'voice' ? 'var(--accent-5)' : t?.instrument ? getInstrument(t.instrument).color : 'var(--accent)');
const guessLayout = () => (typeof navigator !== 'undefined' && /^fr|^be/i.test(navigator.language || '') ? 'azerty' : 'qwerty');

const NAMES_KEY = 'p4:note-names'; // V5 S6 : Do Ré Mi ou C D E, gardé d'une visite à l'autre
const savedNames = () => { try { return localStorage.getItem(NAMES_KEY) === 'en' ? 'en' : 'fr'; } catch { return 'fr'; } };

export const useUI = create((set) => ({
  advanced: false,
  selectedTrack: 'synth',
  dock: 'editor', // onglet du bas : editor | mix | info
  editor: 'drums', // éditeur affiché : drums | notes
  drumsOpen: false, // Arrangement : batterie dépliée en 6 lignes
  browserOpen: false, // navigateur en tiroir (petits écrans)
  arrangeH: null, // hauteur de l'Arrangement en px (null = 34 % de l'écran)
  magnet: true,
  tool: 'pencil', // grille de notes : pencil | brush | erase | cut | select | mute
  gridSnap: 1, // aimantation du temps en pas : 1 pas, 2 (½ temps), 4 (temps), 16 (mesure)
  zoomX: 1, // zoom horizontal de la grille (1 à 4)
  rowH: 16, // hauteur d'une ligne de note en px (zoom vertical)
  ghosts: true, // notes fantômes des autres pistes
  slideTool: false,
  chordBar: 0,
  chordExt: 'triad',
  cabin: false,
  fxTrack: null,
  browserHidden: false, // grand écran : navigateur masqué (bouton de vue)
  dockHidden: false, // zone du bas masquée : l'arrangement prend toute la place
  quickHelp: null, // barre d'aide rapide : null = selon le mode (Débutant oui, Avancé non)
  keysFloat: false, // clavier détaché dans une fenêtre flottante
  keysPos: null, // { x, y } de la fenêtre du clavier
  launchQ: 1, // lancement d'un bloc : 0 tout de suite, 1 prochaine mesure, 2 dans 2 mesures
  armed: null, // piste armée (R) : le clavier y enregistre pendant la lecture
  pendingTrack: null,
  keyLayout: guessLayout(),
  noteNames: savedNames(),
  setNoteNames: (noteNames) => { try { localStorage.setItem(NAMES_KEY, noteNames); } catch { /* stockage refusé */ } set({ noteNames }); },
  savedAt: 0,
  toast: null,
  picker: false,
  set: (patch) => set(patch),
  notify: (text, kind = 'info') => {
    set({ toast: { text, kind, id: Date.now() } });
    setTimeout(() => set((s) => (s.toast && Date.now() - s.toast.id >= 3900 ? { toast: null } : s)), 4000);
  },
}));
