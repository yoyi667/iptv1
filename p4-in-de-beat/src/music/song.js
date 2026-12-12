/** Morceau : une suite de blocs (intro, couplet…). Chaque bloc rejoue la boucle de 4 mesures avec certaines parties. */
import { uid } from '../store/uid.js';

export const LOOP_STEPS = 64;
export const SECTION_TYPES = {
  intro: { label: 'Intro', parts: { drums: false, bass: true, melody: true } },
  couplet: { label: 'Couplet', parts: { drums: true, bass: true, melody: false } },
  refrain: { label: 'Refrain', parts: { drums: true, bass: true, melody: true } },
  pont: { label: 'Pont', parts: { drums: false, bass: false, melody: true } },
  outro: { label: 'Outro', parts: { drums: false, bass: false, melody: true } },
};
export const PARTS = [{ id: 'drums', label: 'Batterie' }, { id: 'bass', label: 'Basse' }, { id: 'melody', label: 'Mélodie' }];

export const newSection = (type) => ({ id: uid(), type, parts: { ...SECTION_TYPES[type].parts } });
export const defaultSong = () => ({ mode: 'loop', sections: ['intro', 'couplet', 'refrain', 'couplet', 'refrain', 'outro'].map(newSection) });

/** Nombre de pas joués : la boucle seule, ou tous les blocs. */
export const songSteps = (song, loop = LOOP_STEPS) => (song?.mode === 'song' ? Math.max(1, song.sections.length) * loop : loop);

/** Où en est-on au pas `raw` (compté depuis le début) ? */
export function sectionAt(song, raw, loop = LOOP_STEPS) {
  const step = raw % loop;
  if (song?.mode !== 'song') return { index: -1, section: null, step };
  const index = Math.floor(raw / loop) % song.sections.length;
  return { index, section: song.sections[index], step };
}

/** La piste `id` (partie `part`) joue-t-elle dans ce bloc ? Choix de la piste d'abord, sinon celui de sa partie. */
export const playsIn = (section, id, part) => (section ? (section.tracks?.[id] ?? section.parts[part]) : true);

/** Partie d'une piste : batterie, basse ou mélodie. */
export const partOf = (track, isDrum) => (isDrum ? 'drums' : track.instrument === 'bass' ? 'bass' : 'melody');
