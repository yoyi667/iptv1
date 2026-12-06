// Étape 2 du catalogue : test technique de chaque flux.
// Pour chaque chaîne : playlist (délai 8 s) -> playlist de segments -> deux premiers segments
// -> ffprobe confirme qu'ils contiennent de la vidéo et du son décodables.
// Classement : ok, limitee (limitée à son pays), instable, morte.
//
// Utilisation : node scripts/tester.mjs [--pays=be,ma] [--limite=100] [--paralleles=48] [--budget=120]
//               [--entree=data/travail/candidats.json] [--sortie=data/travail/resultats-techniques.json]

import { spawn } from 'node:child_process';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createDecipheriv } from 'node:crypto';
import { TRAVAIL, RACINE, UA, lireJson, ecrireJson, enParallele, arguments_ } from './lib/commun.mjs';

const opts = arguments_({ paralleles: 48, budget: 150, delai: 8000 });
const DELAI = +opts.delai;
const entree = opts.entree ? resolve(RACINE, opts.entree) : join(TRAVAIL, 'candidats.json');
const sortie = opts.sortie ? resolve(RACINE, opts.sortie) : join(TRAVAIL, 'resultats-techniques.json');

let candidats = await lireJson(entree, []);
if (opts.pays) { const p = String(opts.pays).split(','); candidats = candidats.filter(c => p.includes(c.pays)); }
if (opts.limite) candidats = candidats.slice(0, +opts.limite);

// Téléchargement limité en taille et en temps.
async function charger(url, { max = 8e6 } = {}) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), DELAI);
  try {
    const r = await fetch(url, { signal: ctl.signal, redirect: 'follow', headers: { 'user-agent': UA, accept: '*/*' } });
    if (!r.ok) { r.body && r.body.cancel().catch(() => {}); return { statut: r.status }; }
    const morceaux = []; let taille = 0;
    const lecteur = r.body.getReader();
    while (true) {
      const { done, value } = await lecteur.read();
      if (done) break;
      morceaux.push(value); taille += value.length;
      if (taille >= max) { lecteur.cancel().catch(() => {}); break; }
    }
    return { statut: r.status, octets: Buffer.concat(morceaux), url: r.url || url, type: r.headers.get('content-type') || '' };
  } catch (e) {
    return { statut: 0, erreur: e.name === 'AbortError' ? 'délai dépassé' : (e.cause && e.cause.code) || e.message };
  } finally { clearTimeout(t); }
}

const absolu = (u, base) => new URL(u, base).href;
const attrs = l => Object.fromEntries([...l.matchAll(/([A-Z0-9-]+)=("[^"]*"|[^,]*)/g)].map(m => [m[1], m[2].replace(/^"|"$/g, '')]));

// Analyse d'une playlist HLS (maître ou segments).
function analyser(texte, base) {
  const lignes = texte.split(/\r?\n/).map(l => l.trim());
  const variantes = [], medias = [], segments = []; let cle = null, init = null, sequence = 0, attente = null;
  for (const l of lignes) {
    if (l.startsWith('#EXT-X-STREAM-INF')) attente = attrs(l.slice(18));
    else if (l.startsWith('#EXT-X-MEDIA:')) { const a = attrs(l.slice(13)); if (a.URI) a.URI = absolu(a.URI, base); medias.push(a); }
    else if (l.startsWith('#EXT-X-KEY')) { const a = attrs(l.slice(11)); cle = a.METHOD === 'NONE' ? null : { ...a, URI: a.URI ? absolu(a.URI, base) : '' }; }
    else if (l.startsWith('#EXT-X-MAP')) { const a = attrs(l.slice(11)); init = absolu(a.URI, base); }
    else if (l.startsWith('#EXT-X-MEDIA-SEQUENCE')) sequence = +l.split(':')[1] || 0;
    else if (l && !l.startsWith('#')) {
      if (attente) { variantes.push({ ...attente, url: absolu(l, base) }); attente = null; }
      else segments.push({ url: absolu(l, base), cle, init, numero: sequence + segments.length });
    }
  }
  return { variantes, medias, segments };
}

// ffprobe : décode les 5 premières secondes et compte les images et les trames audio.
const ffprobeMax = 6; let ffprobeActifs = 0; const ffprobeFile = [];
async function ffprobe(fichier) {
  if (ffprobeActifs >= ffprobeMax) await new Promise(ok => ffprobeFile.push(ok));
  ffprobeActifs++;
  try {
    return await new Promise(ok => {
      const p = spawn('ffprobe', ['-v', 'error', '-read_intervals', '%+5', '-count_frames', '-show_entries',
        'stream=codec_type,codec_name,width,height,nb_read_frames', '-of', 'json', fichier]);
      let out = ''; const t = setTimeout(() => p.kill('SIGKILL'), 20000);
      p.stdout.on('data', d => { out += d; });
      p.on('close', () => { clearTimeout(t); try { ok(JSON.parse(out).streams || []); } catch { ok([]); } });
      p.on('error', () => { clearTimeout(t); ok(null); });
    });
  } finally { ffprobeActifs--; const s = ffprobeFile.shift(); if (s) s(); }
}

// Déchiffrement AES-128 (clé publique fournie par la playlist, utilisée aussi par les navigateurs).
const cles = new Map();
async function dechiffrer(octets, seg) {
  if (!seg.cle) return octets;
  if (seg.cle.METHOD !== 'AES-128') throw new Error('flux protégé (DRM)');
  let k = cles.get(seg.cle.URI);
  if (!k) { const r = await charger(seg.cle.URI, { max: 64 }); if (!r.octets || r.octets.length !== 16) throw new Error('clé de chiffrement inaccessible'); k = r.octets; cles.set(seg.cle.URI, k); }
  let iv;
  if (seg.cle.IV) iv = Buffer.from(seg.cle.IV.replace(/^0x/i, '').padStart(32, '0'), 'hex');
  else { iv = Buffer.alloc(16); iv.writeUInt32BE(seg.numero >>> 0, 12); }
  const d = createDecipheriv('aes-128-cbc', k, iv);
  return Buffer.concat([d.update(octets), d.final()]);
}

// Récupère deux segments (avec le segment d'initialisation) et renvoie les pistes vues par ffprobe.
async function sonderSegments(segments, dossier, prefixe) {
  const deux = segments.slice(0, 2); const parties = [];
  if (deux[0].init) { const r = await charger(deux[0].init); if (!r.octets) return { erreur: 'segment d\'initialisation inaccessible', statut: r.statut }; parties.push(r.octets); }
  for (const s of deux) {
    const r = await charger(s.url);
    if (!r.octets || !r.octets.length) return { erreur: 'segment inaccessible (' + (r.statut || r.erreur) + ')', statut: r.statut };
    try { parties.push(await dechiffrer(r.octets, s)); } catch (e) { return { erreur: e.message, drm: true }; }
  }
  const f = join(dossier, prefixe + '.bin');
  await writeFile(f, Buffer.concat(parties));
  const pistes = await ffprobe(f);
  if (pistes === null) throw new Error('ffprobe introuvable : installe ffmpeg');
  return { pistes };
}

const lisible = (pistes, type) => pistes.some(p => p.codec_type === type && +p.nb_read_frames > 0 && (type !== 'video' || +p.width > 0));

async function tester(c) {
  const debut = Date.now();
  const essais = /^http:/i.test(c.url) ? ['https:' + c.url.slice(5), c.url] : [c.url];
  let dernier = { classe: 'morte', raison: 'injoignable' };
  for (const adresse of essais) {
    const r = await testerAdresse(c, adresse);
    r.https = adresse.startsWith('https:'); r.adresse = adresse; r.duree = Date.now() - debut;
    if (r.ok) return r;
    // on garde l'échec le plus « avancé »
    const rang = { morte: 0, limitee: 1, instable: 2 };
    if (rang[r.classe] >= rang[dernier.classe]) dernier = r;
  }
  return { ...dernier, ok: false, duree: Date.now() - debut };
}

async function testerAdresse(c, adresse) {
  const echec = (classe, raison) => ({ ok: false, classe, raison });
  const geo = (statut) => statut === 451 || ((statut === 403 || statut === 401) && c.geo);
  let r = await charger(adresse, { max: 2e6 });
  if (!r.octets) {
    if (geo(r.statut)) return echec('limitee', 'accès refusé depuis l\'étranger (' + r.statut + ')');
    return echec('morte', r.statut ? 'playlist en erreur ' + r.statut : 'playlist injoignable (' + r.erreur + ')');
  }
  const dossier = await mkdtemp(join(tmpdir(), 'issachanel-'));
  try {
    let texte = r.octets.toString('utf8'), base = r.url, hauteurMax = 0;
    // fichier vidéo direct (mp4) : sondage direct
    if (!texte.trimStart().startsWith('#EXTM3U')) {
      if (/video|mp4|octet-stream|mp2t/i.test(r.type)) {
        const f = join(dossier, 'direct.bin'); await writeFile(f, r.octets);
        const p = await ffprobe(f) || [];
        return lisible(p, 'video') && lisible(p, 'audio') ? { ok: true, classe: 'ok', raison: '', hauteur: (p.find(x => x.codec_type === 'video') || {}).height || 0 }
          : echec('instable', 'fichier vidéo illisible');
      }
      return echec('morte', 'ce n\'est pas une playlist HLS');
    }
    let pl = analyser(texte, base), audioSepare = null;
    for (let niveau = 0; pl.variantes.length && niveau < 3; niveau++) {
      const video = pl.variantes.filter(v => !v.CODECS || /avc|hvc|hev|vp0?9|av01|mp4v/i.test(v.CODECS) || v.RESOLUTION);
      const choix = (video.length ? video : pl.variantes).sort((a, b) => (+a.BANDWIDTH || 0) - (+b.BANDWIDTH || 0))[0];
      hauteurMax = Math.max(hauteurMax, ...pl.variantes.map(v => +(v.RESOLUTION || 'x0').split('x')[1] || 0));
      if (choix.AUDIO) {
        const m = pl.medias.filter(x => x.TYPE === 'AUDIO' && x['GROUP-ID'] === choix.AUDIO && x.URI);
        audioSepare = (m.find(x => x.DEFAULT === 'YES') || m[0] || {}).URI || audioSepare;
      }
      r = await charger(choix.url, { max: 2e6 });
      if (!r.octets) return geo(r.statut) ? echec('limitee', 'accès refusé depuis l\'étranger (' + r.statut + ')') : echec('instable', 'playlist de segments inaccessible (' + (r.statut || r.erreur) + ')');
      texte = r.octets.toString('utf8'); base = r.url; pl = analyser(texte, base);
    }
    if (!pl.segments.length) return echec('instable', 'playlist sans segment');
    const s = await sonderSegments(pl.segments, dossier, 'v');
    if (s.erreur) return s.drm ? echec('morte', s.erreur) : geo(s.statut) ? echec('limitee', 'segments refusés depuis l\'étranger') : echec('instable', s.erreur);
    let pistes = s.pistes;
    if (!lisible(pistes, 'audio') && audioSepare) {
      const ra = await charger(audioSepare, { max: 1e6 });
      if (ra.octets) {
        const pa = analyser(ra.octets.toString('utf8'), ra.url);
        if (pa.segments.length) { const sa = await sonderSegments(pa.segments, dossier, 'a'); if (sa.pistes) pistes = pistes.concat(sa.pistes); }
      }
    }
    const v = lisible(pistes, 'video'), a = lisible(pistes, 'audio');
    if (!v && !a) return echec('instable', 'segments illisibles');
    if (!v) return echec('instable', 'pas d\'image lisible');
    if (!a) return echec('instable', 'pas de son lisible');
    const pv = pistes.find(p => p.codec_type === 'video');
    return { ok: true, classe: 'ok', raison: '', hauteur: hauteurMax || +pv.height || 0, codec: pv.codec_name };
  } finally { await rm(dossier, { recursive: true, force: true }); }
}

console.log('[test technique] ' + candidats.length + ' flux, ' + opts.paralleles + ' en parallèle, budget ' + opts.budget + ' min.');
const debut = Date.now();
const res = await enParallele(candidats, +opts.paralleles, tester, {
  budgetMs: +opts.budget * 60000,
  surProgres: (f, t) => { if (f % 250 === 0 || f === t) console.log('[test technique] ' + f + '/' + t + ' (' + Math.round((Date.now() - debut) / 1000) + ' s)'); }
});
const resultats = {}; const compte = { ok: 0, limitee: 0, instable: 0, morte: 0, 'non testée': 0 };
candidats.forEach((c, i) => {
  const r = res[i];
  if (!r) { compte['non testée']++; return; }
  if (r.erreur) { resultats[c.id] = { ok: false, classe: 'instable', raison: 'erreur du test : ' + r.erreur }; compte.instable++; return; }
  resultats[c.id] = r; compte[r.classe]++;
});
await ecrireJson(sortie, { date: new Date().toISOString(), resultats });
console.log('[test technique] terminé :', JSON.stringify(compte));
