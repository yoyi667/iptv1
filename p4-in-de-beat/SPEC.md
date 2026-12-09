# SPEC — P4 IN DE BEAT (cahier des charges)

## Projet
- Nom : P4 IN DE BEAT — Phrase principale : « Ton premier beat, ce soir. »
- App web pour apprendre à créer des instrus (drill, RnB, rap FR, rap US, reggaeton, shatta), jouer des instruments numériques, faire des accords et des mélodies, utiliser les effets, mixer en DJ. Studio type « séquenceur pro » + simplicité/enregistrement type « app grand public ».
- Pour un débutant seul, zéro connaissance musicale. Gratuite pour toujours, sans compte, sans inscription. Français. Hébergement Netlify.

## Design : Miami années 80
- Coucher de soleil rose/orange, turquoise, violet nuit, néons, palmiers en silhouette, grille synthwave, reflets chrome.
- Fond sombre (studio lisible longtemps). Néons = accents (boutons, notes actives, VU-mètres), pas les textes longs.
- Ne rien reprendre de la série (nom, logo, visuels) : seulement l'ambiance.

## 1. Accueil scrollytelling
Page unique plein écran. Objet 3D fixe au centre (formes de base Three.js) : boîte à rythmes 16 pads néon posée sur un vinyle, devant un soleil couchant et une grille rétro. Au scroll : elle tourne, les pads s'allument en rythme, le vinyle tourne, puis elle s'ouvre sur les instruments (piano, guitare, violon, micro, platine). Textes qui entrent/sortent, chiffres qui se comptent, fond violet nuit → coucher de soleil.
Bouton « Activer le son » (coupé par défaut) : un beat se construit au fil du scroll (kick, snare, hi-hats, mélodie).

Textes (TELS QUELS) :
- Petit texte en haut : Studio de beatmaking pour débutants
  Titre : Ton premier beat, ce soir.
  Sous-titre : Choisis un style, écoute le beat de départ, puis change-le. Chaque leçon se termine dans le studio.
  Bouton : Ouvrir mon studio
- Le studio / chiffre 6 / « 6 styles prêts à jouer » / Drill, RnB, rap FR, rap US, reggaeton et shatta s'ouvrent chacun avec un beat de départ que tu modifies.
- Les instruments / chiffre 15+ / « Joue-les avec ton clavier » / Piano, guitare, violon, chorale… Tu les essaies avec le clavier de ton PC, puis tu les envoies dans le studio.
- Les accords / chiffre 1 clic / « Des accords qui sonnent juste » / Choisis une gamme et clique sur un accord. Les notes se placent toutes seules, sans fausse note.
- Les effets / chiffre avant-après / « Entends ce que chaque effet change » / Allume la reverb, coupe-la, compare. Pareil pour l'écho, le compresseur et les autres.
- Le DJ / chiffre 2 platines / « Enchaîne tes instrus » / Charge tes beats sur deux platines et passe de l'un à l'autre comme un DJ.
- Fin : titre « Ton studio est prêt. » / bouton « Ouvrir mon studio » / sous le bouton : Gratuit, sans compte. Tes projets restent sur ton appareil.

## 2. Premier lancement (pas de visite guidée forcée)
- Écran : « Choisis un style pour commencer » + 6 styles en grandes cartes. Un clic charge le beat de départ et le lance.
- Objectif : premier beat modifié entendu en < 2 min.
- Liste de démarrage (barre de progression, fermable), 1re étape cochée :
  ✓ Ouvrir le studio / □ Lancer un beat de départ / □ Changer le rythme du kick / □ Ajouter une mélodie avec « Accord en 1 clic » / □ Enregistrer ton premier beat (export WAV)
- Une seule astuce à la fois, à côté de l'outil, disparaît quand l'action est faite.
- Liste terminée : célébration néon + proposition de la première leçon.
- Bouton « ? » sur chaque outil pour revoir l'explication.

## 3. Studio (logique séquenceur, sans copier aucun logiciel)
Boîte à rythmes 16 pas (roulements hi-hats x2/x3/x4, swing) ; Grille de notes (dessiner, déplacer, allonger, slide 808, aimant, notes de la gamme surlignées) ; Timeline (blocs intro/couplet/refrain) ; Table de mixage (volume, pan, muet, solo, effets, VU-mètre) ; BPM, métronome, boucle ; 1 beat de départ par style.
- Bouton « Idée » : accords ou rythme dans le style (règles musicales, pas d'IA).
- Tag producteur : signature enregistrée placée au début de l'instru.
- Mode cabine : voix par-dessus l'instru (micro + casque).
BPM : drill 140-145, RnB 60-90, trap 130-160 (demi-temps), boom bap 85-95, reggaeton 90-100 (dembow), shatta ~95-105 (à vérifier).

ANTI-PLAGIAT : ni logo, ni couleurs, ni icônes, ni noms, ni disposition de FL Studio ou BandLab. Noms à nous. Sons par synthèse Tone.js ou libres de droits (page Crédits). Aucune mélodie copiée.

## 4. Instruments
Batterie/808, piano, synthé, guitare, basse, violon, alto, violoncelle, contrebasse, cuivres, bois, harpe, timbales, chorale (aah/ooh, soprano→basse).
Chacun : fiche courte, jouable clavier AZERTY/QWERTY + MIDI + tactile (visuel adapté), mini-exercice, bouton « Utiliser dans le studio » (→ Grille de notes), enregistrement live avec correction du rythme.

## 5. Apprendre
Leçons 3-5 min = explication + écoute + exercice studio + progression. Modules : bases, batterie par style, gammes (« rester dans la gamme »), accords, mélodies, effets (rôle + avant/après + placement), mixage, DJing. Lexique cliquable. « Décortiquer un beat » couche par couche.

## 6. DJ
2 platines (onde, lecture, CUE, jog), tempo ±8/16 %, SYNC, BPM auto, key lock, EQ 3 bandes + filtre, crossfader, VU, 8 hot cues, boucles, effets (écho, reverb, filtre, flanger), pads, import fichiers + mes instrus, enregistrement du mix, MIDI.

## Obligatoire
- Enregistrer : sauvegarde auto (IndexedDB + stockage persistant), plusieurs projets, historique des versions, export WAV, export pistes séparées + MIDI, export/import projet en fichier. Rappel régulier « Exporte une copie de sécurité ».
- Modifier : rouvrir, annuler/refaire, tout reste modifiable.
- Simple : mode Débutant/Avancé, « ? » partout.
- PC d'abord puis téléphone. PWA hors-ligne. Bouton « Démarrer le son » (iPhone).

## Technique
Vite + React, Tone.js, Three.js + GSAP ScrollTrigger + Lenis, idb-keyval, Web MIDI, MediaRecorder, vite-plugin-pwa. Netlify : npm run build → dist + fichier _redirects.

## Versions (une par session)
- V1 : accueil + premier lancement + studio (batterie, grille de notes, 4 instruments, sauvegarde, export WAV)
- V2 : tous les instruments + Apprendre + bouton Idée
- V3 : DJ + mode cabine + tag producteur
- V4 : exports avancés (pistes, MIDI), PWA, finitions, mise en ligne Netlify
Fin de chaque version : tester, puis 3 puces (ce qui marche / à vérifier).
