/**
 * Leçons de 3 à 5 minutes : explication → écoute (démo) → exercice dans le studio (vérifié automatiquement) ou quiz.
 * Texte : [[id|mot]] ouvre la définition du lexique, **gras** pour l'essentiel.
 */
import { isInScale } from '../music/theory.js';
import { only, drumsOnly, starter, setDrum, clearDrums, setNotes, fx, mix, pianoChords, pianoRoots, styleChords, MELODY_AM, MELODY_WRONG } from './demos.js';

// --- Aides pour vérifier un exercice sur le projet ---
const LOW = ['bass', 'contrabass', 'timpani'];
const melodicTracks = (p) => p.tracks.filter((t) => !LOW.includes(t.instrument));
const drum = (p, id) => p.drums.find((d) => d.id === id)?.steps ?? [];
const onSteps = (steps) => steps.flatMap((v, i) => (v ? [i] : []));
const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
const chordStarts = (t, min = 3) => {
  const count = new Map();
  t.notes.forEach((n) => count.set(n.start, (count.get(n.start) ?? 0) + 1));
  return [...count].filter(([, c]) => c >= min).map(([s]) => s);
};
const anyTrack = (p, fn) => [...p.drums, ...p.tracks].some((t) => fn(t.fx ?? {}, t));
const clearTrack = (p, id) => setNotes(p, id, []);

export const MODULES = [
  {
    id: 'bases', title: 'Les bases', lessons: [
      {
        id: 'tempo', title: 'Le tempo (BPM)', minutes: 3,
        body: [
          'Le [[bpm|BPM]] dit à quelle vitesse ton beat avance : c’est le nombre de [[temps|temps]] par minute. Tape du pied sur la musique : chaque coup de pied est un temps.',
          'Chaque style a sa vitesse. Le **RnB** est lent (≈ 75), le **rap FR** autour de 90, la **drill** et la **trap** vers 140.',
          'Astuce : à 140, beaucoup de beats trap se ressentent « en demi-temps », comme du 70. La snare tombe une fois par mesure, pas deux.',
        ],
        demo: { text: 'Le même beat à trois vitesses.', variants: [
          { label: '70 BPM', make: () => ({ ...starter('rapfr'), bpm: 70 }) },
          { label: '92 BPM', make: () => starter('rapfr') },
          { label: '130 BPM', make: () => ({ ...starter('rapfr'), bpm: 130 }) },
        ] },
        exercise: { style: 'rapfr', text: 'Règle ton beat à 100 BPM pile (boutons − et + à côté du BPM).', check: (p) => p.bpm === 100 },
      },
      {
        id: 'mesure', title: 'Temps et mesures', minutes: 4,
        body: [
          'On compte la musique par paquets de 4 temps : une [[mesure|mesure]]. « 1, 2, 3, 4 / 1, 2, 3, 4 »…',
          'Dans la boîte à rythmes, une ligne = **16 cases = 1 mesure**. Chaque temps occupe 4 cases : les cases **1, 5, 9 et 13** tombent sur les temps.',
          'Le [[kick|kick]] posé sur ces 4 cases s’appelle le « four on the floor » : le rythme le plus simple et le plus dansant.',
        ],
        demo: { text: 'Écoute le métronome, puis le kick qui tombe pile dessus.', variants: [
          { label: 'Métronome', make: () => ({ ...only(starter('rapfr'), []), metronome: true }) },
          { label: 'Kick sur les 4 temps', make: () => ({ ...only(setDrum(starter('rapfr'), 'kick', [0, 4, 8, 12]), ['kick']), metronome: true }) },
          { label: 'Beat complet', make: () => starter('rapfr') },
        ] },
        exercise: {
          style: 'rapfr', prepare: (p) => ({ ...clearDrums(p), metronome: false }),
          text: 'Allume le Métronome, puis pose le kick sur les 4 temps : cases 1, 5, 9 et 13. Rien d’autre sur la ligne Kick.',
          check: (p) => p.metronome && sameSet(onSteps(drum(p, 'kick')), [0, 4, 8, 12]),
        },
      },
      {
        id: 'structure', title: 'La structure d’un morceau', minutes: 4,
        body: [
          'Un morceau n’est pas une seule boucle répétée 3 minutes : il a une [[structure|structure]]. **Intro** → **couplet** → **refrain** → couplet → refrain → **outro**.',
          'Le [[couplet|couplet]] laisse de la place à la voix (moins d’instruments). Le [[refrain|refrain]] est plein : c’est lui qu’on retient. Le **pont** casse la routine avant le dernier refrain.',
          'Dans le studio, la barre **Structure** passe en mode **Morceau** : chaque bloc rejoue ta boucle avec seulement les parties allumées (Batterie, Basse, Mélodie).',
        ],
        demo: { text: 'La boucle seule, puis le même beat organisé en morceau (intro sans batterie, puis tout arrive).', variants: [
          { label: 'Boucle', make: () => starter('rnb') },
          { label: 'Morceau', make: () => { const p = starter('rnb'); return { ...p, song: { ...p.song, mode: 'song' } }; } },
        ] },
        exercise: {
          style: 'rnb',
          text: 'Passe en mode Morceau et garde au moins 5 blocs, dont au moins 2 refrains.',
          check: (p) => p.song.mode === 'song' && p.song.sections.length >= 5 && p.song.sections.filter((s) => s.type === 'refrain').length >= 2,
        },
      },
    ],
  },
  {
    id: 'batterie', title: 'La batterie par style', lessons: [
      {
        id: 'batterie-rap', title: 'Rap FR : le boom bap', minutes: 4,
        body: [
          'Le boom bap, c’est « boum… tchak ». Le [[kick|kick]] ouvre la mesure, la [[snare|snare]] claque sur les temps **2 et 4** (cases 5 et 13).',
          'Le [[charley|charley]] marque les croches (une case sur deux) pour faire avancer. Un peu de [[swing|swing]] rend le tout moins robotique.',
          'Le kick peut bouger (cases 8, 11…) : c’est là que tu crées ton groove. La snare, elle, reste sur 2 et 4.',
        ],
        demo: { text: 'On empile : kick, puis snare, puis charley.', variants: [
          { label: 'Kick', make: () => drumsOnly(starter('rapfr'), ['kick']) },
          { label: '+ Snare', make: () => drumsOnly(starter('rapfr'), ['kick', 'snare']) },
          { label: '+ Charley', make: () => drumsOnly(starter('rapfr')) },
        ] },
        exercise: {
          style: 'rapfr', prepare: (p) => clearDrums(p, ['kick', 'snare']),
          text: 'Pose un kick sur la case 1 et la snare sur les temps 2 et 4 (cases 5 et 13 seulement).',
          check: (p) => drum(p, 'kick')[0] > 0 && sameSet(onSteps(drum(p, 'snare')), [4, 12]),
        },
      },
      {
        id: 'batterie-drill', title: 'Drill : snare sur le 3 et rafales', minutes: 4,
        body: [
          'En drill, la [[snare|snare]] tombe une seule fois par mesure, sur le **3e temps** (case 9). Ça donne la sensation de demi-temps, lourde et menaçante.',
          'Le [[charley|charley]] est découpé, avec des [[roulement|rafales]] : clic droit sur une case pour la passer en x2, x3, x4.',
          'Le kick est rare et décalé, car la [[808|808]] fait déjà beaucoup de bruit dans les graves.',
        ],
        demo: { text: 'Kick seul, + snare sur le 3, + charley en rafales.', variants: [
          { label: 'Kick', make: () => drumsOnly(starter('drill'), ['kick']) },
          { label: '+ Snare', make: () => drumsOnly(starter('drill'), ['kick', 'snare']) },
          { label: '+ Charley', make: () => drumsOnly(starter('drill'), ['kick', 'snare', 'hat', 'perc']) },
        ] },
        exercise: {
          style: 'drill', prepare: (p) => clearDrums(p, ['snare', 'hat']),
          text: 'Mets la snare sur la case 9 seulement, au moins 4 coups de charley, et une rafale (clic droit sur une case du charley).',
          check: (p) => sameSet(onSteps(drum(p, 'snare')), [8]) && onSteps(drum(p, 'hat')).length >= 4 && drum(p, 'hat').some((v) => v > 1),
        },
      },
      {
        id: 'batterie-reggaeton', title: 'Reggaeton : le dembow', minutes: 4,
        body: [
          'Le [[dembow|dembow]] repose sur un kick à **chaque temps** (cases 1, 5, 9, 13) : il ne s’arrête jamais.',
          'Par-dessus, la snare rebondit juste avant et juste après le temps : cases **4, 7, 12 et 15**. C’est ce décalage qui fait danser.',
          'La shatta, cousine antillaise, garde ce rebond mais casse le kick et ajoute des percus serrées.',
        ],
        demo: { text: 'Kick à chaque temps, puis la snare qui rebondit.', variants: [
          { label: 'Kick', make: () => drumsOnly(starter('reggaeton'), ['kick']) },
          { label: '+ Snare', make: () => drumsOnly(starter('reggaeton'), ['kick', 'snare']) },
          { label: 'Tout', make: () => drumsOnly(starter('reggaeton')) },
        ] },
        exercise: {
          style: 'reggaeton', prepare: (p) => clearDrums(p, ['kick', 'snare']),
          text: 'Reconstruis le dembow : kick sur les cases 1, 5, 9, 13 et snare sur 4, 7, 12, 15.',
          check: (p) => sameSet(onSteps(drum(p, 'kick')), [0, 4, 8, 12]) && sameSet(onSteps(drum(p, 'snare')), [3, 6, 11, 14]),
        },
      },
    ],
  },
  {
    id: 'gammes', title: 'Les gammes', lessons: [
      {
        id: 'gamme', title: 'Rester dans la gamme', minutes: 4,
        body: [
          'Une [[gamme|gamme]], c’est 7 [[note|notes]] qui vont bien ensemble. Si tu ne joues que celles-là, tu ne peux pas sonner faux.',
          'Dans la grille de notes, les **lignes éclairées** sont les notes de ta gamme. L’**aimant** (« Rester dans la gamme ») colle tes notes dessus automatiquement.',
          'La note la plus éclairée est la [[tonique|tonique]] : la « maison ». Une mélodie qui finit dessus sonne terminée.',
        ],
        demo: { text: 'La même mélodie, dans la gamme puis avec des notes en dehors.', variants: [
          { label: 'Dans la gamme', make: () => setNotes(starter('rapfr'), 'synth', MELODY_AM) },
          { label: 'Hors de la gamme', make: () => setNotes(starter('rapfr'), 'synth', MELODY_WRONG) },
        ] },
        exercise: {
          style: 'rapfr', prepare: (p) => clearTrack(p, 'synth'),
          text: 'Dans le Synthé, dessine au moins 4 notes, toutes sur des lignes éclairées (garde l’aimant allumé).',
          check: (p) => p.tracks.some((t) => t.id === 'synth' && t.notes.length >= 4 && t.notes.every((n) => isInScale(n.pitch, p.scale.root, p.scale.mode))),
        },
      },
      {
        id: 'majeur-mineur', title: 'Majeur ou mineur ?', minutes: 3,
        body: [
          'Une gamme a une couleur. [[majeur|Majeur]] : lumineuse, joyeuse. [[mineur|Mineur]] : sombre, mélancolique.',
          'Le rap, la drill et la trap sont presque toujours en **mineur**. Le RnB et le reggaeton passent souvent de l’un à l’autre.',
          'En mode Avancé, tu trouves d’autres couleurs : **mineur harmonique** (la drill orientale) et **phrygien** (très tendu).',
        ],
        demo: { text: 'Le même beat, en La mineur puis en La majeur.', variants: [
          { label: 'Mineur', make: () => starter('rapfr') },
          { label: 'Majeur', make: () => starter('rapfr', { scale: { root: 'A', mode: 'major' } }) },
        ] },
        exercise: { style: 'rapfr', text: 'Change la couleur de la gamme (menu « Gamme » au-dessus de la grille de notes).', check: (p, start) => p.scale.mode !== start.scale.mode },
      },
    ],
  },
  {
    id: 'accords', title: 'Les accords', lessons: [
      {
        id: 'accords', title: 'Ton premier accord', minutes: 4,
        body: [
          'Un [[accord|accord]], c’est plusieurs notes jouées ensemble. Le plus simple est la [[triade|triade]] : 3 notes, en sautant une note de la gamme à chaque fois.',
          'Les accords **majeurs** (lettre seule : Do, Fa…) sonnent clairs ; les **mineurs** (« m » : Lam, Rém…) sonnent tristes.',
          'Le panneau **Accord en 1 clic** pose l’accord entier sur une mesure, toujours dans ta gamme.',
        ],
        demo: { text: 'Une note seule, puis l’accord complet.', variants: [
          { label: 'Une note', make: () => only(pianoRoots(starter('rapfr')), ['piano']) },
          { label: 'Accord', make: () => only(starter('rapfr'), ['piano']) },
        ] },
        exercise: {
          style: 'rapfr', prepare: (p) => clearTrack(p, 'piano'),
          text: 'Dans le Piano, place au moins 3 accords (Accord en 1 clic, sur 3 mesures différentes).',
          check: (p) => p.tracks.some((t) => chordStarts(t).length >= 3),
        },
      },
      {
        id: 'accords-7-9', title: 'Accords de 7e et de 9e', minutes: 4,
        body: [
          'Ajoute une 4e note à une triade : tu obtiens un [[septieme|accord de 7e]]. Plus doux, plus « soirée » : c’est la couleur du **RnB**.',
          'Encore une note et c’est un [[neuvieme|accord de 9e]] : très riche, presque jazz. À utiliser sur des tempos lents.',
          'Dans le studio, les boutons **Triade · 7e · 9e** du panneau Accord en 1 clic changent la richesse.',
        ],
        demo: { text: 'La même progression RnB : triades, 7e, 9e.', variants: [
          { label: 'Triades', make: () => only(pianoChords(starter('rnb'), 'triad'), ['piano', 'bass']) },
          { label: '7e', make: () => only(pianoChords(starter('rnb'), '7'), ['piano', 'bass']) },
          { label: '9e', make: () => only(pianoChords(starter('rnb'), '9'), ['piano', 'bass']) },
        ] },
        exercise: {
          style: 'rnb', prepare: (p) => clearTrack(p, 'piano'),
          text: 'Choisis « 7e » ou « 9e » et pose au moins un accord dans le Piano.',
          check: (p) => p.tracks.some((t) => chordStarts(t, 4).length >= 1),
        },
      },
      {
        id: 'progressions', title: 'Les progressions par style', minutes: 5,
        body: [
          'Une [[progression|progression]] est une suite d’accords qui tourne en boucle, souvent 4 accords, un par mesure.',
          'On les note avec des [[degre|degrés]] : **I** = l’accord de la tonique. **I → VI → IV → V** est la plus utilisée au monde ; la drill aime **i → VI → iv → v** en mineur.',
          'Le bouton **Idée** du studio propose des progressions qui suivent les habitudes de chaque style.',
        ],
        demo: { text: 'Trois styles, trois progressions typiques.', variants: [
          { label: 'Drill', make: () => only(styleChords('drill'), ['piano', 'kick', 'snare', 'hat']) },
          { label: 'RnB', make: () => only(styleChords('rnb'), ['piano', 'kick', 'snare', 'hat']) },
          { label: 'Reggaeton', make: () => only(styleChords('reggaeton'), ['piano', 'kick', 'snare', 'hat']) },
        ] },
        exercise: {
          style: 'rapfr', prepare: (p) => clearTrack(p, 'piano'),
          text: 'Dans le Piano, pose 4 accords : un au début de chaque mesure (Mesure 1, 2, 3, 4).',
          check: (p) => p.tracks.some((t) => [0, 16, 32, 48].every((s) => chordStarts(t).includes(s))),
        },
      },
    ],
  },
  {
    id: 'melodies', title: 'Les mélodies', lessons: [
      {
        id: 'melodie', title: 'Écrire une mélodie', minutes: 5,
        body: [
          'Une [[melodie|mélodie]] = des notes une par une. Une bonne mélodie **se répète** un peu (on la retient) et **varie** un peu (on reste curieux).',
          'Truc de pro : la **question-réponse**. Les mesures 1-2 posent une question (finissent en l’air), les mesures 3-4 répondent (finissent sur la [[tonique|tonique]]).',
          'Laisse des silences : une mélodie qui respire laisse de la place au rappeur.',
        ],
        demo: { text: 'Les accords seuls, puis avec une mélodie question-réponse.', variants: [
          { label: 'Accords seuls', make: () => starter('rapfr') },
          { label: '+ Mélodie', make: () => setNotes(starter('rapfr'), 'synth', MELODY_AM) },
        ] },
        exercise: {
          style: 'rapfr', prepare: (p) => clearTrack(p, 'synth'),
          text: 'Dans le Synthé, écris au moins 6 notes une par une (pas deux en même temps), dans la gamme, sur au moins 2 mesures.',
          check: (p) => {
            const t = p.tracks.find((x) => x.id === 'synth');
            if (!t || t.notes.length < 6) return false;
            const starts = t.notes.map((n) => n.start);
            return new Set(starts).size === starts.length && Math.max(...starts) - Math.min(...starts) >= 16 && t.notes.every((n) => isInScale(n.pitch, p.scale.root, p.scale.mode));
          },
        },
      },
      {
        id: '808-slide', title: 'La 808 qui glisse', minutes: 3,
        body: [
          'La [[808|808]] est une basse si grave qu’on la sent plus qu’on l’entend. En drill, elle ne saute pas d’une note à l’autre : elle **glisse** ([[slide|slide]]).',
          'Dans le studio : piste **Basse 808**, bouton **Slide 808**, puis clique une note. Elle glissera vers la note suivante.',
          'Garde la 808 et le kick ensemble : quand l’un joue, l’autre se tait souvent.',
        ],
        demo: { text: 'La même ligne de 808, sans puis avec glissé.', variants: [
          { label: 'Sans slide', make: () => { const p = starter('drill'); return only({ ...p, tracks: p.tracks.map((t) => (t.id === 'bass' ? { ...t, notes: t.notes.map((n) => ({ ...n, slide: false })) } : t)) }, ['bass', 'kick', 'snare', 'hat']); } },
          { label: 'Avec slide', make: () => { const p = starter('drill'); return only({ ...p, tracks: p.tracks.map((t) => (t.id === 'bass' ? { ...t, notes: t.notes.map((n, i) => ({ ...n, slide: i % 2 === 0, pitch: i % 4 === 2 ? n.pitch + 7 : n.pitch })) } : t)) }, ['bass', 'kick', 'snare', 'hat']); } },
        ] },
        exercise: {
          style: 'drill', prepare: (p) => ({ ...p, tracks: p.tracks.map((t) => (t.instrument === 'bass' ? { ...t, notes: t.notes.map((n) => ({ ...n, slide: false })) } : t)) }),
          text: 'Dans la Basse 808, active « Slide 808 » et fais glisser au moins une note.',
          check: (p) => p.tracks.some((t) => t.instrument === 'bass' && t.notes.some((n) => n.slide)),
        },
      },
    ],
  },
  {
    id: 'effets', title: 'Les effets', lessons: [
      {
        id: 'reverb-echo', title: 'Reverb et écho : l’espace', minutes: 4,
        body: [
          'La [[reverb|reverb]] place le son dans une pièce : un peu = de la profondeur, trop = un son lointain et flou.',
          'L’[[echo|écho]] répète le son en rythme. Dans le studio, il est calé sur ton tempo.',
          '**Où les mettre ?** Sur les mélodies, les accords, la voix. **Pas** sur le kick ni la 808 : les graves deviendraient boueux.',
        ],
        demo: { text: 'Avant, puis avec reverb, puis avec écho sur la mélodie.', variants: [
          { label: 'Avant', make: () => setNotes(starter('rapfr'), 'synth', MELODY_AM) },
          { label: 'Reverb', make: () => fx(fx(setNotes(starter('rapfr'), 'synth', MELODY_AM), 'synth', { reverb: 0.6 }), 'piano', { reverb: 0.4 }) },
          { label: 'Écho', make: () => fx(setNotes(starter('rapfr'), 'synth', MELODY_AM), 'synth', { delay: 0.45 }) },
        ] },
        exercise: {
          style: 'rapfr',
          text: 'Table de mixage → bouton effets (≡) d’une piste mélodique : monte la Reverb. Puis mets un peu d’Écho sur une piste.',
          check: (p) => melodicTracks(p).some((t) => t.fx?.reverb > 0) && anyTrack(p, (f) => f.delay > 0),
        },
      },
      {
        id: 'filtre-eq', title: 'Filtre et EQ : sculpter le son', minutes: 4,
        body: [
          'Un [[filtre|filtre]] enlève une partie du son. **Passe-bas** : garde les graves, le son devient étouffé. **Passe-haut** : garde les aigus, le son devient fin.',
          'L’[[eq|EQ]] est plus doux : il monte ou baisse les graves, les médiums, les aigus. Règle d’or : **baisse plutôt que monter**.',
          '**Où ?** Un passe-haut sur le piano ou le synthé laisse les graves au kick et à la 808 : tout devient plus clair.',
        ],
        demo: { text: 'Le piano normal, en passe-bas, puis en passe-haut.', variants: [
          { label: 'Avant', make: () => only(starter('rnb'), ['piano', 'kick', 'snare']) },
          { label: 'Passe-bas', make: () => fx(only(starter('rnb'), ['piano', 'kick', 'snare']), 'piano', { filter: { on: true, type: 'lowpass', freq: 500 } }) },
          { label: 'Passe-haut', make: () => fx(only(starter('rnb'), ['piano', 'kick', 'snare']), 'piano', { filter: { on: true, type: 'highpass', freq: 900 } }) },
        ] },
        exercise: {
          style: 'rnb',
          text: 'Allume le Filtre sur une piste mélodique, et change une bande de l’EQ (Graves, Médiums ou Aigus) sur n’importe quelle piste.',
          check: (p) => melodicTracks(p).some((t) => t.fx?.filter.on) && anyTrack(p, (f) => f.eq && (f.eq.low || f.eq.mid || f.eq.high)),
        },
      },
      {
        id: 'saturation-compresseur', title: 'Saturation et compresseur', minutes: 4,
        body: [
          'La [[saturation|saturation]] salit le son, comme un ampli poussé à fond. Sur la **808**, elle ajoute des harmoniques : on l’entend même sur un téléphone.',
          'Le [[compresseur|compresseur]] rapproche les moments forts et faibles. Le son devient régulier, plus « devant ».',
          '**Où ?** Saturation sur la 808, les snares. Compresseur sur la batterie et la basse. Avec modération !',
        ],
        demo: { text: 'La 808 drill : propre, saturée, puis saturée et compressée.', variants: [
          { label: 'Avant', make: () => only(starter('drill'), ['bass', 'kick', 'hat']) },
          { label: 'Saturation', make: () => fx(only(starter('drill'), ['bass', 'kick', 'hat']), 'bass', { drive: 0.6 }) },
          { label: '+ Compresseur', make: () => fx(only(starter('drill'), ['bass', 'kick', 'hat']), 'bass', { drive: 0.6, comp: true }) },
        ] },
        exercise: {
          style: 'drill',
          text: 'Mets de la Saturation sur la Basse 808 et allume un Compresseur (sur la basse ou une piste de batterie).',
          check: (p) => p.tracks.some((t) => t.instrument === 'bass' && t.fx?.drive > 0) && anyTrack(p, (f) => f.comp),
        },
      },
      {
        id: 'sidechain', title: 'Le sidechain : la pompe', minutes: 3,
        body: [
          'Le [[sidechain|sidechain]] fait baisser un son à chaque kick, puis le laisse remonter. Résultat : le kick perce, et le beat « respire ».',
          'C’est l’effet de pompe des sons électro et de beaucoup de reggaetons.',
          '**Où ?** Sur la basse et les nappes longues (piano tenu, synthé, chœurs). Jamais sur le kick lui-même.',
        ],
        demo: { text: 'Les accords tenus, sans puis avec la pompe.', variants: [
          { label: 'Avant', make: () => only(setDrum(starter('rnb'), 'kick', [0, 4, 8, 12]), ['piano', 'kick', 'bass']) },
          { label: 'Avec la pompe', make: () => fx(fx(only(setDrum(starter('rnb'), 'kick', [0, 4, 8, 12]), ['piano', 'kick', 'bass']), 'piano', { sidechain: true }), 'bass', { sidechain: true }) },
        ] },
        exercise: { style: 'reggaeton', text: 'Active « Pompe sur le kick » dans les effets d’une piste (la basse, par exemple).', check: (p) => anyTrack(p, (f, t) => t.id !== 'kick' && f.sidechain) },
      },
    ],
  },
  {
    id: 'mixage', title: 'Le mixage', lessons: [
      {
        id: 'mixage-volumes', title: 'Volumes et panoramique', minutes: 4,
        body: [
          'Le [[mixage|mixage]] commence par les volumes. Règle d’abord le **kick** et la **basse** : ce sont les fondations. Puis ajoute le reste autour.',
          'Regarde le VU **Total** ([[master|master]]) : il ne doit pas rester dans le rose. Si c’est le cas, baisse les pistes, pas le total.',
          'Le [[panoramique|panoramique]] place les sons à gauche ou à droite. Garde kick, snare, basse **au centre** ; écarte piano, guitare, charley.',
        ],
        demo: { text: 'Un mix raté (piano qui écrase tout), puis équilibré, puis élargi.', variants: [
          { label: 'Raté', make: () => mix(mix(starter('rapfr'), 'piano', { volume: 1 }), 'kick', { volume: 0.25 }) },
          { label: 'Équilibré', make: () => starter('rapfr') },
          { label: 'Élargi', make: () => mix(mix(starter('rapfr'), 'piano', { pan: -0.5 }), 'hat', { pan: 0.4 }) },
        ] },
        exercise: { style: 'rapfr', text: 'Passe en mode Avancé, puis place une piste à gauche et une autre à droite avec le panoramique.', check: (p) => [...p.drums, ...p.tracks].some((t) => t.pan <= -0.3) && [...p.drums, ...p.tracks].some((t) => t.pan >= 0.3) },
      },
      {
        id: 'mixage-place', title: 'Faire de la place', minutes: 4,
        body: [
          'Deux sons dans la même zone se marchent dessus. Le kick et la 808 se battent pour les graves : donne la priorité au kick.',
          'Coupe les graves inutiles avec un **passe-haut** sur les mélodies. Chaque instrument a sa zone : graves (kick, 808), médiums (piano, voix), aigus (charley).',
          'Écoute ton beat **à bas volume** : si tout s’entend encore, ton mix est bon.',
        ],
        demo: { text: 'Le piano qui encombre les graves, puis filtré pour laisser la place.', variants: [
          { label: 'Encombré', make: () => mix(starter('drill'), 'piano', { volume: 0.9 }) },
          { label: 'Avec de la place', make: () => fx(mix(starter('drill'), 'piano', { volume: 0.9 }), 'piano', { filter: { on: true, type: 'highpass', freq: 400 } }) },
        ] },
        exercise: {
          style: 'drill',
          text: 'Mets un filtre passe-haut sur une piste mélodique, et règle la Basse 808 moins fort que le kick.',
          check: (p) => melodicTracks(p).some((t) => t.fx?.filter.on && t.fx.filter.type === 'highpass') && p.tracks.some((t) => t.instrument === 'bass' && t.volume < (p.drums.find((d) => d.id === 'kick')?.volume ?? 0)),
        },
      },
    ],
  },
  {
    id: 'dj', title: 'Le DJing', lessons: [
      {
        id: 'dj-bpm', title: 'Caler deux morceaux', minutes: 3,
        body: [
          'Le [[dj|DJ]] enchaîne les morceaux sans couper la danse. Pour mélanger deux morceaux, il faut le même tempo : c’est le [[calage|calage]].',
          'Bonne nouvelle : un morceau à **70 BPM** se cale sur un morceau à **140** (le double). Le pied tape au même endroit.',
          'Essaie ensuite le **mode DJ** (menu « DJ ») : charge deux instrus, puis appuie sur SYNC pour caler leurs tempos.',
        ],
        demo: { text: 'Un RnB à 70 et une trap à 140 : écoute, la pulsation est la même.', variants: [
          { label: 'RnB 70', make: () => ({ ...starter('rnb'), bpm: 70 }) },
          { label: 'Trap 140', make: () => starter('rapus') },
        ] },
        quiz: { question: 'Un morceau est à 140 BPM. Lequel se cale le plus facilement dessus ?', options: ['Un morceau à 95 BPM', 'Un morceau à 70 BPM', 'Un morceau à 120 BPM'], answer: 1, why: '70 est la moitié de 140 : les temps tombent au même endroit.' },
      },
      {
        id: 'dj-phrases', title: 'Mixer sur les phrases', minutes: 3,
        body: [
          'Les morceaux avancent par [[phrase|phrases]] de 8, 16 ou 32 temps. Un refrain commence presque toujours au début d’une phrase.',
          'Le bon moment pour lancer le morceau suivant : **au début d’une phrase**, pour que les changements tombent ensemble.',
          'Compte « 1, 2, 3, 4 » sur chaque mesure, et repère les changements toutes les 4 mesures.',
        ],
        demo: { text: 'Écoute le morceau en blocs : chaque changement tombe au début d’une phrase de 4 mesures.', variants: [
          { label: 'Morceau en blocs', make: () => { const p = starter('reggaeton'); return { ...p, song: { ...p.song, mode: 'song' } }; } },
        ] },
        quiz: { question: 'Une phrase fait 16 temps. Combien de mesures ?', options: ['2 mesures', '4 mesures', '16 mesures'], answer: 1, why: 'Une mesure = 4 temps, donc 16 temps = 4 mesures.' },
      },
    ],
  },
];

export const LESSONS = MODULES.flatMap((m) => m.lessons.map((l) => ({ ...l, module: m.id, moduleTitle: m.title })));
export const getLesson = (id) => LESSONS.find((l) => l.id === id);
export const nextLesson = (id) => LESSONS[LESSONS.findIndex((l) => l.id === id) + 1] ?? null;

/** Projet d'exercice : un beat de départ du style, préparé pour l'exercice. */
export function exerciseProject(lesson) {
  const p = starter(lesson.exercise.style ?? 'rapfr');
  const prepared = lesson.exercise.prepare ? lesson.exercise.prepare(p) : p;
  return { ...prepared, name: `Leçon : ${lesson.title}` };
}
