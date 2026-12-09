/** Sons enregistrés (prises de voix, tag) : rangés dans IndexedDB, décodés à la demande. */
import * as Tone from 'tone';
import { get, set, del } from 'idb-keyval';
import { trimSilence } from './mediaMath.js';

const takeKey = (id) => `p4:take:${id}`;
const TAG_KEY = 'p4:tag';
const cache = new Map();
let tagCache = null;

async function decode(blob) {
  const audio = await Tone.getContext().rawContext.decodeAudioData(await blob.arrayBuffer());
  return new Tone.ToneAudioBuffer(audio);
}

export async function saveTakeAudio(id, blob) { await set(takeKey(id), blob); }
export async function deleteTakeAudio(id) {
  [...cache.keys()].filter((k) => k.startsWith(`${id}:`)).forEach((k) => cache.delete(k));
  try { await del(takeKey(id)); } catch { /* déjà absent */ }
}

/** Prise prête à jouer : début coupé (`trim`) et longueur bornée (`length`). */
export async function takeBuffer(take) {
  const k = `${take.id}:${take.trim}:${take.length ?? ''}`;
  if (cache.has(k)) return cache.get(k);
  const blob = await get(takeKey(take.id));
  if (!blob) return null;
  const buf = await decode(blob);
  const end = take.length ? Math.min(buf.duration, take.trim + take.length) : buf.duration;
  const out = buf.slice(Math.min(take.trim, end), end);
  cache.set(k, out);
  return out;
}

/** Enregistre le tag (fichier enregistré ou importé) : on garde seulement la partie utile. */
export async function saveTag(blob, name = 'Mon tag') {
  const buf = await decode(blob);
  const { start, end: last } = trimSilence(buf.getChannelData(0), buf.sampleRate);
  if (last - start < 0.15) throw new Error('silence');
  const end = Math.min(last, start + 8); // un tag dure quelques secondes
  await set(TAG_KEY, { blob, start, end, name, at: Date.now() });
  tagCache = buf.slice(start, end);
  return tagCache;
}
export async function tagInfo() { try { const t = await get(TAG_KEY); return t ? { name: t.name, duration: t.end - t.start, at: t.at } : null; } catch { return null; } }
export async function tagBuffer() {
  if (tagCache) return tagCache;
  const t = await get(TAG_KEY);
  if (!t) return null;
  tagCache = (await decode(t.blob)).slice(t.start, t.end);
  return tagCache;
}
export async function deleteTag() { tagCache = null; await del(TAG_KEY); }

/** Sons à jouer avec ce projet : la prise choisie et le tag (s'il est activé). */
export async function mediaFor(project) {
  const take = project.voice?.takes?.find((t) => t.id === project.voice.takeId);
  const [voice, tag] = await Promise.all([take ? takeBuffer(take) : null, project.tag?.on ? tagBuffer() : null]);
  return { voice, tag };
}
