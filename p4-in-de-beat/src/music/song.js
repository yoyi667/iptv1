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

export const MAX_SECTIONS = 32;
/** Un bloc joue `len` mesures (1 à 8) de la boucle, à partir de la mesure `from` (0 à 3) ; au-delà de la boucle, elle reprend. */
export const lenOf = (s) => s?.len ?? 4;
export const fromOf = (s) => s?.from ?? 0;
/** Nombre de mesures jouées : la boucle (4), ou tous les blocs. */
export const songBars = (song) => (song?.mode === 'song' && song.sections.length ? song.sections.reduce((a, s) => a + lenOf(s), 0) : 4);
/** Nombre de pas joués : la boucle seule, ou tous les blocs. */
export const songSteps = (song, loop = LOOP_STEPS) => songBars(song) * (loop / 4);
/** Mesure (comptée depuis 0) où commence le bloc `index`. */
export const sectionStartBar = (song, index) => song.sections.slice(0, Math.max(0, index)).reduce((a, s) => a + lenOf(s), 0);

/** Où en est-on au pas `raw` (compté depuis le début) ? step = pas dans la boucle, offset = pas depuis le début du bloc. */
export function sectionAt(song, raw, loop = LOOP_STEPS) {
  if (song?.mode !== 'song' || !song.sections.length) return { index: -1, section: null, step: raw % loop, offset: raw % loop };
  const bar = loop / 4;
  let r = raw % songSteps(song, loop);
  for (let index = 0; index < song.sections.length; index++) {
    const section = song.sections[index];
    const n = lenOf(section) * bar;
    if (r < n) return { index, section, step: (fromOf(section) * bar + r) % loop, offset: r };
    r -= n;
  }
  return { index: -1, section: null, step: raw % loop, offset: raw % loop };
}

/** La piste `id` (partie `part`) joue-t-elle dans ce bloc ? Choix de la piste d'abord, sinon celui de sa partie. */
export const playsIn = (section, id, part) => (section ? (section.tracks?.[id] ?? section.parts[part]) : true);

/** Partie d'une piste : batterie, basse ou mélodie. */
export const partOf = (track, isDrum) => (isDrum ? 'drums' : track.instrument === 'bass' ? 'bass' : 'melody');

/** Zone de boucle du mode Morceau, en mesures [début, fin[ ; null = tout le morceau. */
export function loopRangeOf(p) {
  if (p?.song?.mode !== 'song' || !Array.isArray(p.loopRange)) return null;
  const bars = songBars(p.song);
  const from = Math.min(bars - 1, Math.max(0, Math.round(p.loopRange[0])));
  const to = Math.min(bars, Math.max(from + 1, Math.round(p.loopRange[1])));
  return from === 0 && to === bars ? null : [from, to];
}
/** Lancement quantifié : pas où sauter après `raw` (q = 0 : tout de suite, 1 ou 2 : début de la prochaine mesure / des 2 prochaines). */
export function launchAt(raw, q, bar, total) {
  const at = q ? (Math.floor(raw / (q * bar)) + 1) * q * bar : raw + 1;
  return at % total;
}
/** Pas suivant de la lecture : saut demandé, retour au début de la zone de boucle, sinon le pas d'après. */
export function nextRaw(raw, { jump = null, range = null, bar = 16, total }) {
  if (jump && raw === jump.at) return { raw: jump.to, jumped: true };
  if (range && raw === (range[1] * bar) % total) return { raw: range[0] * bar, jumped: false };
  return { raw, jumped: false };
}
