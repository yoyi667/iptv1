/** Export des pistes séparées : un WAV par piste (avec son écho / sa reverb) + le mix, dans un .zip. */
import toWav from 'audiobuffer-to-wav';
import { zipSync, strToU8 } from 'fflate';
import { renderProject, safeFileName, songDuration } from './exportWav.js';
import { mediaFor } from './media.js';
import { audibleIds } from './schedule.js';

/** Pistes à exporter : celles qu'on entend et qui jouent quelque chose (pur, testé). */
export function stemList(project, { hasVoice = false, hasTag = false } = {}) {
  const ok = audibleIds(project);
  const list = [
    ...project.drums.filter((d) => ok.has(d.id) && d.steps.some(Boolean)).map((d) => ({ id: d.id, name: d.name })),
    ...project.tracks.filter((t) => ok.has(t.id) && t.notes.length).map((t) => ({ id: t.id, name: t.name })),
  ];
  if (hasVoice && ok.has('voice')) list.push({ id: 'voice', name: 'Voix' });
  if (hasTag && project.tag?.on) list.push({ id: 'tag', name: 'Tag' });
  return list;
}

/** Nom de fichier numéroté : « 01-kick.wav ». */
export const stemFileName = (i, name) => `${String(i + 1).padStart(2, '0')}-${safeFileName(name)}.wav`;

const peak = (buf) => {
  let m = 0;
  for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i += 4) m = Math.max(m, Math.abs(d[i])); }
  return m;
};

export function readme(project, names) {
  const s = Math.round(songDuration(project, 2));
  return [
    `P4 IN DE BEAT — ${project.name}`,
    `Tempo : ${project.bpm} BPM · mesure 4/4 · ${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`,
    '',
    'Toutes les pistes commencent au même instant : place-les toutes au tout début de ton logiciel de musique.',
    'mix.wav : le beat complet, comme l’export WAV du studio.',
    'Les autres fichiers : chaque piste seule, avec son écho et sa reverb, sans le compresseur général.',
    '',
    ...names,
  ].join('\n');
}

/** Rend chaque piste puis le mix. `onProgress(n, total, nom)` pour afficher l'avancement. */
export async function exportStemsZip(project, { onProgress } = {}) {
  const media = await mediaFor(project).catch(() => ({ voice: null, tag: null }));
  const stems = stemList(project, { hasVoice: !!media.voice, hasTag: !!media.tag });
  const files = {};
  const kept = [];
  for (const [i, s] of stems.entries()) {
    onProgress?.(i + 1, stems.length + 1, s.name);
    const buf = await renderProject(project, { loops: 2, media, only: new Set([s.id]), bare: true });
    if (peak(buf) < 1e-4) continue; // piste coupée dans tous les blocs du morceau
    const file = stemFileName(kept.length, s.name);
    files[file] = new Uint8Array(toWav(buf.get()));
    kept.push(file);
  }
  onProgress?.(stems.length + 1, stems.length + 1, 'Mix complet');
  files['mix.wav'] = new Uint8Array(toWav((await renderProject(project, { loops: 2, media })).get()));
  files['LISEZ-MOI.txt'] = strToU8(readme(project, ['mix.wav', ...kept]));
  return new Blob([zipSync(files, { level: 0 })], { type: 'application/zip' });
}
