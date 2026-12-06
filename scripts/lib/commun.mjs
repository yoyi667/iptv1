// Outils partagés par les scripts du catalogue ISSACHANEL.
// Écrits pour ce projet : aucun code n'est repris d'un autre dépôt.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
// Le dossier des données peut être changé pour des essais (variable ISSACHANEL_DATA).
export const DATA = process.env.ISSACHANEL_DATA || join(RACINE, 'data');
export const TRAVAIL = join(DATA, 'travail');

// Pays francophones, dans l'ordre d'affichage voulu.
export const FRANCOPHONES = ['be', 'ma', 'fr', 'ch', 'lu', 'ca', 'mc', 'dz', 'tn', 'mr', 'sn', 'ci', 'cm', 'cd', 'cg',
  'ml', 'bf', 'ne', 'tg', 'bj', 'gn', 'td', 'gq', 'bi', 'rw', 'ht', 'mq', 'gp', 'gf', 'pf', 'nc'];

// Navigateur imité pour les requêtes (certains serveurs refusent les clients inconnus).
export const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';

// Nom du pays en français de Belgique, calculé par la bibliothèque de langues de Node.
const noms = new Intl.DisplayNames(['fr-BE'], { type: 'region' });
export function nomPays(code) {
  const speciaux = { xk: 'Kosovo', int: 'International' };
  if (speciaux[code]) return speciaux[code];
  try { return noms.of(code.toUpperCase()) || code.toUpperCase(); } catch { return code.toUpperCase(); }
}

// Traduction des catégories de la base iptv-org.
export const CATEGORIES = {
  animation: 'Animation', auto: 'Automobile', business: 'Économie', classic: 'Classiques', comedy: 'Humour',
  cooking: 'Cuisine', culture: 'Culture', documentary: 'Documentaires', education: 'Éducation',
  entertainment: 'Divertissement', family: 'Famille', general: 'Généraliste', interactive: 'Interactif',
  kids: 'Jeunesse', legislative: 'Parlement', lifestyle: 'Art de vivre', movies: 'Cinéma', music: 'Musique',
  news: 'Information', outdoor: 'Nature', public: 'Service public', relax: 'Détente', religious: 'Religion',
  science: 'Sciences', series: 'Séries', shop: 'Téléachat', sports: 'Sport', travel: 'Voyage',
  weather: 'Météo', xxx: 'Adulte', undefined: ''
};

// Téléchargement texte avec délai maximal.
export async function telechargerTexte(url, ms = 15000) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'user-agent': UA } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return await r.text();
}

// Lecture CSV simple mais correcte (guillemets, virgules et retours à la ligne dans les champs).
export function lireCsv(texte) {
  const lignes = []; let champ = '', ligne = [], guill = false;
  for (let i = 0; i < texte.length; i++) {
    const c = texte[i];
    if (guill) {
      if (c === '"') { if (texte[i + 1] === '"') { champ += '"'; i++; } else guill = false; }
      else champ += c;
    } else if (c === '"') guill = true;
    else if (c === ',') { ligne.push(champ); champ = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texte[i + 1] === '\n') i++;
      ligne.push(champ); champ = ''; if (ligne.length > 1 || ligne[0] !== '') lignes.push(ligne); ligne = [];
    } else champ += c;
  }
  if (champ !== '' || ligne.length) { ligne.push(champ); lignes.push(ligne); }
  const [tete, ...reste] = lignes;
  return reste.map(l => Object.fromEntries(tete.map((k, i) => [k, l[i] ?? ''])));
}

// Lecture d'une playlist M3U : renvoie les entrées avec leurs attributs et lignes d'options.
export function lireM3u(texte) {
  const sortie = []; let courant = null;
  for (const brut of texte.split(/\r?\n/)) {
    const l = brut.trim();
    if (!l) continue;
    if (l.startsWith('#EXTINF')) {
      const attr = {};
      for (const m of l.matchAll(/([a-z0-9-]+)="([^"]*)"/gi)) attr[m[1].toLowerCase()] = m[2];
      // le nom suit la dernière virgule qui n'est pas entre guillemets
      let v = -1, g = false;
      for (let i = 0; i < l.length; i++) { if (l[i] === '"') g = !g; else if (l[i] === ',' && !g) v = i; }
      const nom = v >= 0 ? l.slice(v + 1).trim() : '';
      courant = { nom: nom || attr['tvg-name'] || '', attr, options: [] };
    } else if (l.startsWith('#')) {
      if (courant && /^#(EXTVLCOPT|EXTHTTP|KODIPROP)/i.test(l)) courant.options.push(l);
    } else {
      if (courant) sortie.push({ ...courant, url: l });
      courant = null;
    }
  }
  return sortie;
}

// Nom d'affichage : sans la résolution ni les mentions entre crochets.
export function nettoyerNom(nom) {
  return nom.replace(/\s*\((\d{3,4}[pi]|SD|DVR)\)/gi, '').replace(/\s*\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
}

// Identifiant lisible pour une chaîne (ex. « 2MMonde.ma@HD » -> « 2mmonde-ma-hd »).
export function slug(s) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'chaine';
}

export function resolutionDuNom(nom) {
  const m = nom.match(/\((\d{3,4})[pi]\)/i); return m ? +m[1] : 0;
}

// Identifiant court et stable pour une adresse.
export function empreinte(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}

export async function lireJson(chemin, defaut) {
  if (!existsSync(chemin)) return defaut;
  try { return JSON.parse(await readFile(chemin, 'utf8')); } catch { return defaut; }
}

// JSON lisible et stable : un élément de tableau par ligne, pour des différences git courtes.
export async function ecrireJson(chemin, valeur) {
  await mkdir(dirname(chemin), { recursive: true });
  let txt;
  if (Array.isArray(valeur)) txt = '[\n' + valeur.map(v => JSON.stringify(v)).join(',\n') + '\n]\n';
  else if (valeur && typeof valeur === 'object' && Object.values(valeur).every(v => v && typeof v === 'object' && !Array.isArray(v)) && Object.keys(valeur).length > 50)
    txt = '{\n' + Object.entries(valeur).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n';
  else txt = JSON.stringify(valeur, null, 1) + '\n';
  await writeFile(chemin, txt);
}

export async function ecrireTexte(chemin, texte) {
  await mkdir(dirname(chemin), { recursive: true });
  await writeFile(chemin, texte);
}

// Exécute des tâches en parallèle avec une limite.
export async function enParallele(elements, limite, travail, { budgetMs = Infinity, surProgres } = {}) {
  const debut = Date.now(); let i = 0, fait = 0; const resultats = new Array(elements.length);
  async function ouvrier() {
    while (i < elements.length) {
      if (Date.now() - debut > budgetMs) return;
      const k = i++;
      try { resultats[k] = await travail(elements[k], k); } catch (e) { resultats[k] = { erreur: String(e && e.message || e) }; }
      fait++; if (surProgres) surProgres(fait, elements.length);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limite, elements.length) }, ouvrier));
  return resultats;
}

export function arguments_(defauts) {
  const o = { ...defauts };
  for (const a of process.argv.slice(2)) {
    const m = a.match(/^--([^=]+)(?:=(.*))?$/); if (m) o[m[1]] = m[2] === undefined ? true : m[2];
  }
  return o;
}

export const aujourdhui = () => new Date().toISOString().slice(0, 10);
