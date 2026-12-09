# NOTES — décisions
- Dossier `p4-in-de-beat/` (ISSA TV reste à la racine). Netlify : base `p4-in-de-beat`, publish `dist`.
- Design : variante A « Néon Nuit » → `src/styles/tokens.css` (3 couches : primitives → sémantique → composants). Polices locales @fontsource (Audiowide, Yellowtail, Outfit, JetBrains Mono).
- JS + JSDoc (pas TS). État : zustand + fonctions pures `store/projectOps.js` (testées). Annuler/refaire = historique de snapshots (100).
- Sons 100 % synthèse Tone.js : batterie + 14 instruments mélodiques (`audio/instruments.js`). Pistes dynamiques, effets par piste : seuls les effets allumés sont dans le circuit (sinon export 2× plus lent).
- Pattern : batterie 16 pas (1 mesure, répétée), grille de notes 64 pas (4 mesures). Rolls = 1-4 coups par pas.
- Sauvegarde idb-keyval : `p4:index`, `p4:project:<id>`, `p4:versions:<id>` (20 max), `p4:onboarding`, `p4:meta`.
- Styles de départ (BPM) : drill 142, RnB 75, rap FR 92 (boom bap), rap US 140 (trap demi-temps), reggaeton 95 (dembow), shatta 100 (à vérifier).
- V2 : morceau = blocs qui rejouent la boucle avec parties batterie/basse/mélodie ; leçons vérifiées par prédicats sur le projet (`learn/lessons.js`), progression `p4:learn`.
- Audio : aperçu/clavier = voix séparées du séquenceur ; voix mono = départs strictement croissants (+10 ms si retard), sinon Tone plante quand la page rame.
