# P4 V5+ : feuille de route (session 1 détaillée)

> **Pour l'agent :** sous-skill requis : superpowers:executing-plans (pas de sous-agents, demande de l'utilisateur). Cases `- [ ]` pour le suivi.

**But :** corriger le grésillement, puis rapprocher P4 des logiciels des captures, une amélioration par session.
**Architecture :** une seule sortie audio partagée et protégée pour toute l'appli ; graphe du studio allégé et libéré hors du studio ; chaque session suivante a son propre plan détaillé écrit au début de la session.
**Tech :** Vite + React 19, Tone.js 15, zustand, idb-keyval, Playwright (mesures).
**Spec :** message utilisateur du 2026-12-10 + `FEATURES.md` + `SPEC.md`.

## Contraintes globales
- Thème Miami « Néon Nuit » et tokens `src/styles/tokens.css` ; noms P4 en français ; aucun logo, icône ou graphisme copié.
- PC d'abord, doit marcher sur téléphone (paysage pour les instruments).
- Leçons et exercices = fichiers JSON lus par un seul moteur ; leçons ≤ 150 mots, français simple.
- Fin de chaque session : vérification, `npm run build`, push branche + `main` (Netlify).

## Points à surveiller (session 1)
- Deux sons en même temps (accueil + studio, aperçu clavier + lecture, 2 platines au centre, basses EQ au max) : la sortie ne dépasse jamais 0 dB.
- Exports WAV / pistes / MIDI inchangés : les rendus hors ligne ont leur propre chaîne de sortie.
- Retour au studio après les platines : le studio se recrée et rejoue.
- Latence du clavier toujours jouable (`baseLatency` ≤ 0,05 s).
- Téléphone lent : à tester à la main (le navigateur de test ne mesure pas les coupures).

---

## Session 1 : bug du son (studio + platines)

**Mesures (avant) :** pic de sortie 1,43 (+3 dB), 7 à 35 dépassements par minute dans le studio ; le « limiteur » Tone = compresseur à genou doux (30 dB), pas un mur ; ~500-650 sources audio toujours actives ; le studio continue de tourner sur la page DJ (~530 sources). Écartés : 3D de l'accueil (arrêtée et libérée), son de l'accueil (libéré), rendus React (~12/s), erreurs console (aucune).

### Tâche 1 : sortie unique protégée
**Fichiers :** créer `src/audio/output.js`, `src/audio/output.test.js` ; modifier `instruments.js` (createRig, createPlayer), `dj/djEngine.js`, `landing/landingAudio.js`.
**Produit :** `softClipCurve(n = 4096, knee = 0.8, ceiling = 0.98): Float32Array` ; `createOutputChain(): { input: Tone.Gain, dispose() }` (compresseur genou 0, seuil -3 dB, ratio 20, attaque 1 ms → WaveShaper `softClipCurve`, suréchantillonnage 2x) ; `appOutput(): Tone.Gain` (singleton du contexte temps réel, branché sur Tone.Destination). Les rendus hors ligne utilisent `createOutputChain()`.
- [ ] Test : `softClipCurve` : `y(0.5) === 0.5`, max |y| ≤ 0.98, croissante, `y(-x) === -y(x)`.
- [ ] Lancer `npx vitest run src/audio/output.test.js` → échec (fonction absente).
- [ ] Coder `output.js` ; remplacer les 4 `new Tone.Limiter(...).toDestination()` par `appOutput()` (temps réel) ou `createOutputChain()` (hors ligne).
- [ ] `npx vitest run` → tout vert ; commit.

### Tâche 2 : graphe allégé, libéré hors du studio
**Fichiers :** `src/audio/engine.js`, `src/audio/instruments.js`, `src/studio/Studio.jsx`, `src/main.jsx`.
**Produit :** `releaseEngine(): void` (arrête, libère le rig, `rig = null`) appelé au démontage du studio ; voix d'aperçu créées au premier usage ; polyphonie max 8 ; contexte `latencyHint: 'balanced'`, `lookAhead: 0.1` fixé au démarrage.
- [ ] Mesure avant (tâche 3) : sources actives au repos dans le studio et sur la page DJ.
- [ ] Coder ; e2e `npm run e2e` → tout vert (exports, cabine, DJ, retour au studio) ; commit.

### Tâche 3 : contrôle santé audio (10 min)
**Fichiers :** créer `e2e/audio-health.mjs`, `e2e/audio-probe.js` (compteurs injectés : pics à la sortie, nœuds créés / vivants, sources actives, images lentes, rendus React) ; script `npm run audio-check` (`MINUTES=10` par défaut : 5 min studio + 5 min platines).
- [ ] Critères : 0 dépassement, pic ≤ 0,99 ; sources sur la page DJ < 100 ; nœuds vivants en fin ≤ 1,2 × ceux de la minute 2 ; `baseLatency` ≤ 0,05 ; aucune erreur JS. Cas forcés : son d'accueil + studio, 2 platines au centre avec un fichier carré pleine échelle et basses au max.
- [ ] Lancer avant correction (doit échouer : dépassements) puis après (doit passer) ; commit ; build ; push branche + `main`.

---

## Sessions suivantes (un plan détaillé au début de chacune)
2. **Ressemblance studio, l'écran** : barre du haut avec écran « LCD » (position, tempo, mesure, tonalité, CPU) ; navigateur à gauche (sons, instruments, effets, projets) ; vue Arrangement au centre (en-têtes M / S / REC / volume, régions colorées par piste, règle, tête de lecture, boucle, marqueurs) ; zone du bas à onglets : Éditeur / Mixage vertical en dB / Info.
3. **Ressemblance studio, l'édition** : clips déplaçables par piste, aimantation, zoom, automation, ligne de vélocité, notes fantômes, outils (crayon, pinceau, gomme, découper, sélection, muet), inspecteur (quantifier, transposer), tap tempo, signature, tempo à décimales, effets en plus.
4. **Ressemblance DJ** : ondes côte à côte au centre colorées par fréquence, infos platine (temps écoulé / restant, tonalité), bibliothèque (colonnes, recherche, tri, playlists, historique), gain, 3 effets en chaîne, modes de pads (repères, boucles, slicer, pitch play, sampler), scratch au jog, pré-écoute casque sur PC si le navigateur permet une 2e sortie. Séparation voix / batterie (type Neural Mix) : trop lourde dans le navigateur, remplacée par un isolement par bandes d'EQ.
5. **Panneau Info** en bas : texte de l'élément survolé (attribut `data-info`) + bouton « ? » qui ouvre la leçon liée.
6. **Instruments en grand** : piano pleine largeur 2 à 7 octaves, noms Do Ré Mi / C D E, AZERTY avec octave ; manches guitare et violon ; pads 4x4 ; téléphone en paysage, défilement horizontal.
7. **Moteur de leçons JSON + vue Apprendre** : outil concerné allumé, étapes guidées, progression cochée et sauvegardée ; 4 niveaux avec test (quiz + exercice, 80 % pour passer).
8. **Mode entraînement + score** : boucle d'un passage, ralenti 50-100 %, mode attente, notes qui descendent vers le clavier, décompte ; score justesse + rythme en %, étoiles, meilleur score ; démos animées.
9. à 12. **Leçons**, un niveau par session (débutant, intermédiaire, avancé, expert) : instru (rythme, notes, gammes, accords, basse / 808, mélodie, structure, mixage, mastering) et DJ (tempo, calage, phrasé, EQ, transitions, effets, scratch).

## Session 2 : écran du studio façon logiciel pro (détail)
But : tout le studio tient dans l'écran du PC (plus de page qui défile) : barre de contrôle avec écran LCD, navigateur à gauche, Arrangement au centre, dock à onglets en bas.
- [x] T1 `uiStore` : `dock` ('editor' | 'mix' | 'info'), `editor` ('drums' | 'notes', défaut 'drums'), `drumsOpen`, `browserOpen`.
- [x] T2 `TransportBar` en 2 rangées (appli / contrôle) + `Lcd.jsx` : position MES.TEMPS, tempo ±, 4/4, tonalité, charge estimée.
- [x] T3 `Arrangement.jsx` : barre Structure (Timeline), règle (mesures, marqueurs de blocs, boucle), lignes Batterie (repliable en 6) + pistes (couleur, nom, M, S, volume), régions colorées avec mini-notes, tête de lecture. Clic sur une ligne = choisir l'éditeur.
- [x] T4 `Dock.jsx` : onglets Éditeur (boîte à rythmes ou grille + accords + clavier) / Mixage (tranches verticales en dB) / Info (piste choisie + « Pour bien démarrer »).
- [x] T5 `Browser.jsx` : Sons (écoute), Instruments (ajouter), Effets (ouvre les effets de la piste), Projets.
- [x] T6 Écrans : ≥ 1100 px trois zones ; < 1100 px navigateur en tiroir ; < 720 px pile qui défile (S6 fera le paysage téléphone).
- [x] T7 Vérif : e2e mis à jour et vert, captures 1440 / 1024 / 390, détecteur impeccable.

## Session 3 : édition des notes façon logiciel pro (détail)
But : la grille de notes devient un vrai éditeur. Clips libres, automation, effets en plus et signature passent en S3b (ils changent le modèle du morceau).
- [x] T1 `projectOps` (tests d'abord) : `addNotes`, `updateNotes(ids, patch | fn)`, `removeNotes(ids)`, `splitNote(id, at)`, `quantizeNotes(ids, grid)`, `transposeNotes(ids, demi-tons)` ; note `mute` ; `setBpm` à 0,1 près.
- [x] T2 `schedule` + export MIDI (tests d'abord) : notes muettes ignorées.
- [x] T3 Outils : Crayon (actuel), Pinceau (peint en glissant), Gomme, Découper, Sélection (cadre, déplacer, Suppr), Muet.
- [x] T4 Aimantation réglable (1 pas, ½ temps, temps, mesure), zoom horizontal et vertical, notes fantômes des autres pistes.
- [x] T5 Ligne de vélocité sous la grille (glisser pour régler) + inspecteur de sélection : quantifier, transposer (±1, ±12), vélocité, muet.
- [x] T6 LCD : tap tempo, tempo à décimales.
- [x] T7 Vérif : vitest, e2e (outils, inspecteur, tap tempo), captures 1440 / 1024.

## Session 3b : morceau libre
- [x] Blocs par piste : en mode Morceau, chaque piste s'allume / s'éteint bloc par bloc (`section.tracks`, `playsIn`), lecture + exports.
- [x] Automation : courbe Volume / Filtre de 16 points (1 par temps) par piste, dessinée sous la grille (`music/automation.js`, `AutoLane.jsx`).
- [x] Effets en plus : Flanger, Phaser (la saturation = waveshaper, reverb + écho existent déjà).
- [x] Vérif : vitest (125), e2e vert, `audio-check` 2 min vert, captures 1440 / 1024.

## Session 3c : mesures 3/4 et 6/8
- [x] Mesure au choix sur l'écran LCD (4/4, 3/4, 6/8) : `music/meter.js` (cases par mesure, position, métronome), `setMeter` (les notes gardent leur place dans la mesure, annulable). Boucle de 4 mesures = 64 ou 48 pas : moteur, automation, WAV, MIDI (signature écrite), cabine, boîte à rythmes (12 cases), grille, accords, arrangement.
- [x] Vérif : vitest (213), e2e vert (12 cases, écran à 3 temps, retour 4/4), `audio-check` 2 min vert, captures 1440 / 390, détecteur `[]`.

## Session 3d : automation des effets et du tempo
- [x] Courbes Reverb et Écho par piste (envois pilotés, `instruments.js`) ; courbe Tempo du projet (`p.auto.tempo`, 75 à 125 % du tempo, un changement par point) : lecture, WAV, MIDI (changements écrits), durées (`loopSeconds`), cabine. Choix des lignes en pastilles au-dessus de la courbe.
- [x] Vérif : vitest (219), e2e vert, lecture mesurée 1,25× avec la courbe au max, `audio-check` 2 min vert, captures 1440 / 390, détecteur `[]`.

## Session 3e : vocoder
- [x] Vocoder 12 bandes sur la voix (`audio/vocoder.js`, `vocoderMath.js`), notes prises sur une piste au choix ; réglage dans les effets de la Voix.
- [x] Vérif : vitest (222), e2e vert, rendu hors ligne mesuré (voix + notes 0,109, sinon ~0).

## Session 3f : blocs (clips) déplaçables et coupables
- [x] Blocs de 1 à 8 mesures, couper, dupliquer, glisser sur la règle (`music/song.js`, `Arrangement.jsx`) ; lecture, WAV, MIDI suivent.
- [x] Vérif : vitest (227), e2e vert, captures 1440 / 390.

## Session 5 (finitions) : tout le reste de FEATURES.md
- [x] S5a pistes numérotées + icône, pan rond, R + enregistrement en jouant ; S5b armer l'automation (A) ; S5c volume et hauteur générale, mémoire ; S5d outil Écouter.
- [x] S5e zone de boucle sur la règle + lancement quantifié ; S5f menus texte, boutons de vue, clavier flottant, onglet Effets ; S5g navigateur (projet actuel, favoris, récents).
- [x] S5h DJ : artiste des fichiers (ID3, WAV, FLAC, M4A), playlists, pistes séparées (vraies pistes P4, fréquences Linkwitz-Riley pour les fichiers).
- [x] Vérif : vitest (255), e2e vert, `audio-check` 2 min vert, son des pistes mesuré, captures 1440 / 390, détecteur `[]`.

## Session 4 : page DJ façon logiciel pro (l'écran)
- [x] Ondes en 3 bandes (graves rose, médiums orange, aigus turquoise) : `bandPeaks` / `poolBands` (`dj/math.js`) + légende.
- [x] Infos platine : style, tonalité (instrus P4), temps écoulé / restant ; gain d'entrée par voie (±12 dB).
- [x] Bibliothèque en tableau (`dj/Library.jsx`, `dj/library.js`) : colonnes Titre / Style / BPM / Tonalité / Durée, recherche, tri, onglet Historique (50 derniers, gardé sur l'appareil).
- [x] Vérif : vitest (132), e2e vert, `audio-check` 2 min, captures 1440 / 390.

## Session 4b : jeu DJ
- [x] Pads à 4 modes par platine (`dj/padModes.js`) : Repères, Boucles (¼ à 32 temps), Slicer (8 tranches, tranche jouée allumée), Pitch play (−3 à +4 demi-tons via key lock).
- [x] 3 effets en chaîne par platine (Écho, Reverb, Filtre, Flanger, Phaser) avec dosage chacun.
- [x] Vérif : vitest (137), e2e vert, `audio-check` 2 min, captures 1440 / 390.

## Session 4c : plus tard
- [x] Scratch au jog ; pré-écoute casque (2e sortie si le navigateur le permet) ; coupure des bandes d'EQ ; tonalité des fichiers.
  - Fait en S4c : mode Vinyle (`scratchStart/Move/End`, copie à l’envers du morceau), bouton Casque par voie + sortie casque (écouteurs séparés ou `setSinkId`), bouton Couper par bande (`eqDb`), tonalité des fichiers (`dj/keyDetect.js`, chroma + profils de Krumhansl). Bug corrigé : curseurs de volume DJ de 900 px (règle `.fader--v` du studio).

## Session 5 : panneau Info
- [x] Barre Info en bas (studio en mode Débutant + page DJ) : rôle de l'élément survolé ou focalisé au clavier, lien « Leçon : … » vers la leçon liée.
- [x] Fiches = données (`help/info.json`, ~75 fiches) lues par un seul moteur (`help/info.js`) ; priorité `data-info`, sinon sélecteur, sinon libellé du bouton.
- [x] Cachée sur écran tactile / < 720 px et en mode Avancé.

## Session 6 : instruments en grand
- [x] Piano pleine largeur de 2 à 7 octaves (`instruments/BigPiano.jsx`, logique `instruments/keyboard.js`), zone « Clavier PC » visible, W / X = octave, chaque touche relâche sa propre note.
- [x] Noms des notes Do Ré Mi ou C D E (gardé d'une visite à l'autre) sur piano, manches, harpe, timbales.
- [x] Manches plus grands avec le nom de chaque case ; violon, alto, violoncelle, contrebasse sans frettes.
- [x] Pads 4×4 (16 sons dont toms, rim, cloche, shaker, crash ; touches 1-4 / A-R / Q-F / W-V).
- [x] Téléphone : défilement horizontal ; en paysage l'instrument remplit l'écran. Studio : lien « Jouer en grand ».

## Session 7 : leçons en données + 4 niveaux
- [x] Leçons et tests dans `learn/data/lessons.json` et `levels.json`, lus par un seul moteur `learn/engine.js` (recettes + règles de contrôle).
- [x] Exercice dans le studio : l'outil de l'étape en cours s'allume, étapes cochées une à une.
- [x] 4 niveaux (Débutant, Intermédiaire, Avancé, Expert) ; chaque test = 4 questions + 1 exercice, 80 % pour ouvrir le niveau suivant ; meilleur score gardé.
- [x] Téléphone : onglets du dock et bulle d'astuce ne débordent plus.

## Session 8 : mode entraînement + score
- [x] 11 morceaux en données (`train/data/pieces.json` : gamme, airs connus, mélodies beat, accords, basses 808), un seul moteur `train/trainer.js`.
- [x] Notes qui descendent vers le grand piano (`train/FallingNotes.jsx`, même défilement que les touches), décompte de 4 temps, démo animée.
- [x] Vitesse 50-100 %, mode attente (la musique attend la bonne note, à ton rythme), passage de 2 mesures en boucle.
- [x] Score justesse + rythme en %, 1 à 3 étoiles, record gardé (morceau entier, 100 %, sans attente). Souris, doigt, clavier PC, MIDI.

## Session 9 : leçons Débutant
- [x] 6 nouvelles leçons en données : notes du piano, première basse 808, première mélodie, muet / solo, mastering, platines et crossfader (niveau Débutant : 13 leçons).
- [x] Moteur : notes écrites dans le JSON, contrôles « notes différentes », « qui montent », « sur la case 1 », « finit sur la tonique », « muet / solo ».
- [x] Lien « À jouer au piano » (mode entraînement) ou « Ouvrir les platines » sous les leçons ; 4 mots ajoutés au lexique.
- [x] Test Débutant : 7 questions + 1 exercice (7 bonnes sur 8 pour passer).

## Session 10 : leçons Intermédiaire
- [x] 8 nouvelles leçons en données : groove (contretemps, note fantôme), changer de tonalité, la basse suit les accords, le pont et les entrées, l’automation, le mastering fort et propre, l’EQ DJ, les transitions DJ (niveau Intermédiaire : 13 leçons).
- [x] Moteur : contrôles « note de départ changée », « bloc ajouté / partie changée », « vraie courbe d’automation », « basse sur la note grave des accords » ; démos avec pont, rampe de filtre, basse qui suit.
- [x] Guide : quand l’outil est caché, le bouton Batterie ou Mélodie s’allume d’abord (toutes les leçons) ; 8 mots ajoutés au lexique.
- [x] Test Intermédiaire : 7 questions + 1 exercice.

## Session 11 : leçons Avancé
- [x] 9 nouvelles leçons en données : swing, couleurs rares (harmonique, phrygien), arpège, sauts d’octave de 808, motif répété, break avant le refrain, EQ soustractive, graves au centre et dynamique, effets DJ (niveau Avancé : 14 leçons).
- [x] Moteur : contrôles « swing », « couleur de gamme », « saut d’octave », « motif recopié », « break avant refrain », « bande d’EQ baissée » ; 4 mots ajoutés au lexique.
- [x] Test Avancé : 7 questions + 1 exercice.

## Session 12 : leçons Expert
- [x] 10 nouvelles leçons en données : tresillo, note de passage, voicing, 808 calée sur le kick, question-réponse, morceau complet, profondeur, son final pour les plateformes, mix harmonique, calage à l’oreille (niveau Expert : 14 leçons).
- [x] Moteur : contrôles « note de passage », « accord écarté », « 808 sur le kick », « question-réponse », « effet maximum » ; démos avec accords écartés et 808 calée ; 4 mots ajoutés au lexique.
- [x] Test Expert : 7 questions + 1 exercice. Les 4 niveaux sont complets.
