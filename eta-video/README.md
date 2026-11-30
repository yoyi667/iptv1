# Vidéo ETA — Remotion

Vidéo motion design de 30 s, verticale 1080×1920, 30 fps, sur les ETA (entreprises de travail adapté).
Style premium et calme, bleu nuit et blanc, Inter en gras, mockup de téléphone persistant avec des interfaces stylisées (toggles, cartes arrondies, ondes sonores, bouton CTA).

## Scènes

| # | Texte (voix off + écran) | Écran du téléphone |
|---|---|---|
| 1 | Les ETA sont des entreprises de travail adapté. | Appli « ETA », 3 cartes avec toggles qui s'activent |
| 2 | Handicap mental, handicap moteur, ou encore psychose : ils sont intégrés partout. | Un profil par type de handicap (validé au mot prononcé), puis les secteurs d'activité au mot « partout » |
| 3 | Accompagnement, formation, vrai contrat : chacun y trouve sa place. | Onde sonore (qui suit la vraie voix), étapes avec barre de progression, carte « Chacun a sa place » |
| 4 | Travaillez avec une ETA. L'inclusion se construit ensemble. | Coche lumineuse et bouton « Travailler avec une ETA », tapé au mot « ensemble » |

Le texte se modifie dans `src/data/script.json`. Il doit correspondre exactement à ce que dit la voix off.

## Audio

Déposez les fichiers dans `public/` :

- `public/voix.mp3` : la voix off qui lit le script ci-dessus
- `public/musique.mp3` : la musique de fond (volume faible : 0,09 sous la voix, avec un fondu au début et à la fin)
- `public/logo.png` (facultatif) : affiché en haut de l'écran

## Synchronisation Whisper

```bash
npm install
npm run transcribe   # whisper.cpp : timestamps mot par mot -> src/data/timeline.json
npm run render       # transcription + export -> out/eta.mp4
```

`scripts/transcribe.mjs` :
1. convertit `voix.mp3` en WAV 16 kHz, installe whisper.cpp et le modèle (`medium` par défaut, `WHISPER_MODEL=small` pour aller plus vite) ;
2. transcrit en français avec des timestamps par token ;
3. aligne la transcription sur le texte du script, caractère par caractère. Les fautes de Whisper (« contra », « E.T.A. », mots coupés ou fusionnés) n'empêchent donc pas l'alignement ;
4. écrit `timeline.json` : chaque mot apparaît à l'instant exact où il est prononcé, et chaque scène commence juste avant son premier mot.

Sans `voix.mp3`, les timings sont estimés à partir des fenêtres `fallback` de `script.json`.
Le résultat est mis en cache selon le hash de `voix.mp3`.

Prérequis pour Whisper : `git`, `make` et un compilateur C/C++. Le premier lancement télécharge whisper.cpp (GitHub) et le modèle (Hugging Face).

## Commandes

```bash
npm run dev          # Remotion Studio (aperçu)
npm run render       # export MP4 H.264 (CRF 18, yuv420p)
npm run typecheck
```

## Animation

- Toutes les apparitions utilisent des springs (`SPRING_SOFT`, `SPRING_SMOOTH`, `SPRING_POP` dans `src/theme.ts`) combinés à l'opacité, au flou et à la translation. Les sorties utilisent des easings (bezier).
- Les scènes s'enchaînent en fondu (18 frames) : le téléphone reste à l'écran et change d'inclinaison et de position par spring.
- La vidéo commence et finit par un fondu depuis et vers le noir.

## Bruitages

Les sons sont synthétisés par `scripts/make-sfx.py` dans `public/sfx/`, donc aucune banque de sons externe : `python3 scripts/make-sfx.py` les régénère.
Ils sont placés directement dans les composants avec `<Sfx at={frame} name="pop" />`, ce qui les garde calés sur l'animation, même quand les timings Whisper changent.

| Son | Déclencheur |
|---|---|
| `pop` (3 hauteurs) | apparition des cartes, du logo de l'appli, des pastilles de secteurs, de la carte « Chacun a sa place », du bouton |
| `tick` | activation d'un toggle, validation d'une coche ou d'une étape |
| `whoosh` | arrivée du téléphone et chaque changement de scène |
| `shimmer` | mots clés surlignés et confirmation du CTA |
| `tap` | appui sur le bouton « Travailler avec une ETA » |

Le volume global se règle avec `SFX_VOLUME` dans `src/components/Sfx.tsx`. Il baisse automatiquement quand la voix off est présente.

## Musique de fond

`public/musique.mp3` est une composition originale générée par `scripts/make-music.py` : 96 BPM, ré majeur, 30 s.
Elle comprend des nappes douces, un arpège en écho, une basse ronde, une pulsation légère à partir de 5 s, une montée vers 21-23 s juste avant l'appel à l'action, puis un accord final tenu.
`python3 scripts/make-music.py` la régénère. Pour utiliser ta propre musique, il suffit de remplacer le fichier.

Volume (dans `src/Main.tsx`) : 0,09 sous la voix off, 0,4 quand il n'y a pas de voix. Fondu d'entrée de 1,5 s et de sortie de 2 s.
