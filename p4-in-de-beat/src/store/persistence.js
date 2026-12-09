/** Sauvegarde locale (IndexedDB via idb-keyval) + fichiers projet. */
import { get, set, del } from 'idb-keyval';
import { uid } from './uid.js';
import { migrate } from './migrate.js';

const K = { index: 'p4:index', meta: 'p4:meta', project: (id) => `p4:project:${id}`, versions: (id) => `p4:versions:${id}` };
const MAX_VERSIONS = 20;
const DAY = 86400000;

const isSteps = (s) => Array.isArray(s) && s.length === 16 && s.every((v) => Number.isInteger(v) && v >= 0 && v <= 4);
const isNote = (n) => n && ['pitch', 'start', 'length'].every((k) => Number.isFinite(n[k]));

/** Vérifie la forme d'un projet (protège contre les données abîmées). */
export function isValidProject(p) {
  return !!p && typeof p === 'object' && typeof p.id === 'string' && Number.isFinite(p.bpm)
    && Array.isArray(p.drums) && p.drums.every((d) => typeof d.id === 'string' && isSteps(d.steps))
    && Array.isArray(p.tracks) && p.tracks.every((t) => typeof t.id === 'string' && Array.isArray(t.notes) && t.notes.every(isNote))
    && p.scale && typeof p.scale.root === 'string';
}

export async function saveProject(p) {
  await set(K.project(p.id), p);
  const index = (await get(K.index)) ?? [];
  const entry = { id: p.id, name: p.name, styleId: p.styleId, updatedAt: p.updatedAt };
  await set(K.index, [entry, ...index.filter((e) => e.id !== p.id)].sort((a, b) => b.updatedAt - a.updatedAt));
  await setMeta({ lastProjectId: p.id });
}

export async function loadProject(id) {
  try {
    const p = migrate(await get(K.project(id)));
    return isValidProject(p) ? p : null;
  } catch {
    return null;
  }
}

export const listProjects = async () => (await get(K.index)) ?? [];

export async function deleteProject(id) {
  const p = await get(K.project(id)).catch(() => null);
  await Promise.all((p?.voice?.takes ?? []).map((t) => del(`p4:take:${t.id}`)));
  await del(K.project(id));
  await del(K.versions(id));
  await set(K.index, (await listProjects()).filter((e) => e.id !== id));
}

/** Ajoute une version à l'historique du projet (20 max). */
export async function saveVersion(p, label = 'Sauvegarde auto') {
  const list = (await get(K.versions(p.id))) ?? [];
  await set(K.versions(p.id), [{ at: Date.now(), label, project: p }, ...list].slice(0, MAX_VERSIONS));
}
export const listVersions = async (id) => (await get(K.versions(id))) ?? [];

export function exportProjectFile(p) {
  return new Blob([JSON.stringify({ app: 'p4-in-de-beat', format: 1, project: p }, null, 1)], { type: 'application/json' });
}

/** Lit un fichier .p4beat.json (File ou texte). Lève une erreur si ce n'est pas un projet. */
export async function importProjectFile(fileOrText) {
  const text = typeof fileOrText === 'string' ? fileOrText : await fileOrText.text();
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('Ce fichier n’est pas un projet P4 IN DE BEAT.'); }
  const p = migrate(data?.project);
  if (!isValidProject(p)) throw new Error('Ce fichier n’est pas un projet P4 IN DE BEAT.');
  return { ...p, id: uid(), name: `${p.name} (importé)`, updatedAt: Date.now() };
}

export const getMeta = async () => (await get(K.meta)) ?? {};
export async function setMeta(patch) {
  const meta = await getMeta();
  await set(K.meta, { ...meta, ...patch });
}

/** Rappel « Exporte une copie de sécurité » : 3 jours après la dernière copie (ou le 1er usage). */
export const shouldRemindBackup = (since, now) => now - since >= 3 * DAY;

/** Demande au navigateur de ne pas effacer nos données. */
export async function requestPersistentStorage() {
  try { return (await navigator.storage?.persist?.()) ?? false; } catch { return false; }
}
