# NOTES — fait / reste à faire
- Fait : V1 à V4 (studio, instruments, Apprendre, cabine, DJ, exports WAV / pistes / MIDI, appli installable hors ligne), en ligne via `main` → Netlify.
- Fait : analyse V5 → `FEATURES.md` (6 logiciels, ✓ / ✗) et mesures du grésillement.
- Cause du grésillement (mesurée) : sortie jusqu'à +3 dB (limiteur Tone = compresseur à genou doux 30 dB) + ~500-650 sources audio toujours actives, studio encore actif sur la page DJ.
- Écartés : 3D et son de l'accueil (bien arrêtés), rendus React (~12/s), erreurs console (aucune).
- Plan : `docs/superpowers/plans/2026-12-10-p4-v5-feuille-de-route.md` (en attente d'accord).
- Reste : S1 bug du son → S2-S4 ressemblance (studio écran, studio édition, DJ) → S5 panneau Info → S6 instruments en grand.
- Reste : S7 moteur de leçons JSON + Apprendre + niveaux → S8 entraînement + score → S9-S12 leçons (un niveau par session).
- Repères : dossier `p4-in-de-beat/`, tokens `src/styles/tokens.css`, état zustand + `store/projectOps.js`, sauvegarde idb-keyval (`p4:*`).
- Repères audio : synthèse Tone.js, rig dans `audio/instruments.js`, moteur `audio/engine.js`, platines `dj/djEngine.js`.
