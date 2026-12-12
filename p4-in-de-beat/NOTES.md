# NOTES — fait / reste à faire
- Fait : V1 à V4 (studio, instruments, Apprendre, cabine, DJ, exports, hors ligne) en ligne via `main` → Netlify. Analyse V5 → `FEATURES.md`, plan `docs/superpowers/plans/2026-12-10-p4-v5-feuille-de-route.md`.
- Fait S1 (son) : sortie unique protégée `audio/output.js`, studio libéré hors page (`engine.release`), fuite Tone corrigée (`audio/toneFixes.js`). Contrôle : `npm run audio-check` (10 min vert).
- Fait S2 (écran studio) : barre contrôle + `Lcd.jsx`, `Browser.jsx` (tiroir < 1100 px), `Arrangement.jsx` (régions, règle, tête de lecture), `Dock.jsx` (Éditeur / Mixage vertical dB / Info).
- Fait S3/S3b (édition) : outils piano roll, aimantation, zoom, fantômes, vélocité, inspecteur, tap tempo, `Splitter.jsx` ; blocs par piste (Morceau), automation Volume/Filtre (`AutoLane.jsx`), Flanger + Phaser.
- Fait S4/S4b (DJ) : ondes 3 bandes, tonalité + gain, bibliothèque tableau + historique (`dj/Library.jsx`), pads 4 modes (`dj/padModes.js`), 3 effets en chaîne.
- Fait S5/S6 : barre Info au survol (`help/`, fiches `info.json`) ; instruments en grand (`instruments/BigPiano.jsx`, `keyboard.js` : 2-7 octaves, Do/C, pads 4×4, paysage).
- Fait S7/S8 : leçons + 4 niveaux en JSON (`learn/data/`, moteur `learn/engine.js`, tests 80 %) ; entraînement piano `/apprendre/entrainement` (`train/` : morceaux JSON, `trainer.js`, notes qui tombent, étoiles).
- Reste : S9-S12 leçons (un niveau par session). Plus tard : S4c (scratch, casque, coupure EQ), S3c (3/4, clips déplaçables, vocoder).
- Repères : dossier `p4-in-de-beat/`, tokens `src/styles/tokens.css`, état zustand (`store/projectOps.js`, UI `studio/uiStore.js`), sauvegarde idb-keyval ; audio : Tone.js, rig `audio/instruments.js`, moteur `audio/engine.js`, platines `dj/djEngine.js`.
