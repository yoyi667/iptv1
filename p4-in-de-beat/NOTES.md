# NOTES — fait / reste à faire
- Fait : V1 à V4 (studio, instruments, Apprendre, cabine, DJ, exports WAV / pistes / MIDI, appli hors ligne), en ligne via `main` → Netlify.
- Fait : analyse V5 → `FEATURES.md` (6 logiciels, ✓ / ✗). Plan : `docs/superpowers/plans/2026-12-10-p4-v5-feuille-de-route.md`.
- Fait S1 (son) : sortie unique protégée `audio/output.js`, studio libéré hors page (`engine.release`), fuite Tone corrigée (`audio/toneFixes.js`). Contrôle : `npm run audio-check` (10 min vert).
- Fait S2 (écran studio) : barre contrôle + `Lcd.jsx`, `Browser.jsx` (tiroir < 1100 px), `Arrangement.jsx` (régions, règle, tête de lecture), `Dock.jsx` (Éditeur / Mixage vertical dB / Info).
- Fait S3/S3b (édition) : outils piano roll, aimantation, zoom, fantômes, vélocité, inspecteur, tap tempo, `Splitter.jsx` ; blocs par piste (Morceau), automation Volume/Filtre (`AutoLane.jsx`), Flanger + Phaser.
- Reste : S4 ressemblance DJ → S5 Info au survol ; S3c plus tard (signature 3/4, clips déplaçables, vocoder).
- Reste : S6 instruments en grand + paysage téléphone → S7 leçons JSON + niveaux → S8 entraînement + score → S9-S12 leçons.
- Repères : dossier `p4-in-de-beat/`, tokens `src/styles/tokens.css`, état zustand (`store/projectOps.js`, UI `studio/uiStore.js`), sauvegarde idb-keyval.
- Repères audio : Tone.js, rig `audio/instruments.js`, moteur `audio/engine.js`, platines `dj/djEngine.js`.
