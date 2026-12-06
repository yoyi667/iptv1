// Étape 1 du catalogue : collecter les flux gratuits et écarter ceux qui ne doivent pas apparaître.
// Sources : listes par pays d'iptv-org, base iptv-org/database, listes Free-TV (entrées « [>] »).
// Résultat : data/travail/candidats.json (à tester), data/ecartees.json (écartées avec la raison),
//            data/travail/base.json (informations utiles : sites officiels, logos).
//
// Utilisation : node scripts/collecter.mjs [--pays=tous|francophones|be,ma,fr]

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  RACINE, DATA, TRAVAIL, FRANCOPHONES, CATEGORIES, telechargerTexte, lireCsv, lireM3u, nettoyerNom,
  resolutionDuNom, empreinte, ecrireJson, enParallele, arguments_, nomPays
} from './lib/commun.mjs';

const opts = arguments_({ pays: 'tous' });
const BASE = 'https://raw.githubusercontent.com/iptv-org/database/master/data/';
const FREETV = 'https://raw.githubusercontent.com/Free-TV/IPTV/master/';

const journal = (...a) => console.log('[collecte]', ...a);

// --- 1. Base iptv-org ------------------------------------------------------------
journal('Lecture de la base iptv-org...');
const [chCsv, logosCsv, feedsCsv, blocCsv, paysCsv] = await Promise.all(
  ['channels', 'logos', 'feeds', 'blocklist', 'countries'].map(f => telechargerTexte(BASE + f + '.csv', 60000)));
const canaux = new Map(lireCsv(chCsv).map(c => [c.id, c]));
const bloques = new Map(lireCsv(blocCsv).map(b => [b.channel, b.reason]));
const feedsPrincipaux = new Set(lireCsv(feedsCsv).filter(f => f.is_main === 'TRUE').map(f => f.channel + '@' + f.id));
const logos = new Map();
for (const l of lireCsv(logosCsv)) {
  if (l.in_use === 'FALSE') continue;
  const k = l.feed ? l.channel + '@' + l.feed : l.channel;
  if (!logos.has(k)) logos.set(k, l.url);
  if (!logos.has(l.channel)) logos.set(l.channel, l.url);
}
const codesPays = lireCsv(paysCsv).map(p => p.code.toLowerCase());
journal(canaux.size + ' chaînes dans la base, ' + bloques.size + ' bloquées, ' + codesPays.length + ' pays.');

// Pays à collecter
let pays;
if (opts.pays === 'tous') pays = [...FRANCOPHONES, ...codesPays.filter(c => !FRANCOPHONES.includes(c))];
else if (opts.pays === 'francophones') pays = FRANCOPHONES;
else pays = String(opts.pays).split(',').map(s => s.trim().toLowerCase());

// --- 2. Règles d'exclusion -------------------------------------------------------
const payantes = (await readFile(join(RACINE, 'scripts', 'payantes.txt'), 'utf8'))
  .split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#')).map(l => new RegExp(l, 'i'));

// Retraits demandés par des ayants droit (scripts/retraits-manuels.txt)
const manuels = (await readFile(join(RACINE, 'scripts', 'retraits-manuels.txt'), 'utf8').catch(() => ''))
  .split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
const manuelsIds = new Set(manuels.filter(l => l.startsWith('id:')).map(l => l.slice(3).trim()));
const manuelsNoms = manuels.filter(l => !l.startsWith('id:')).map(l => new RegExp(l, 'i'));

const RAISONS = {
  manuel: 'retirée à la demande d\'un ayant droit (ISSACHANEL)',
  ip: 'adresse IP brute (relais non officiel)',
  compte: 'lien de compte IPTV (utilisateur et mot de passe)',
  video: 'page YouTube, Twitch ou Dailymotion',
  entetes: 'exige des en-têtes que le navigateur ne peut pas envoyer',
  protocole: 'protocole ou format non lisible dans un navigateur',
  fermee: 'chaîne fermée',
  remplacee: 'chaîne remplacée',
  adulte: 'chaîne adulte',
  ayantdroit: 'retirée à la demande d\'un ayant droit (liste iptv-org)',
  payante: 'chaîne payante connue',
  doublon: 'adresse en double'
};

// Renvoie la clé de raison si l'entrée doit être écartée, sinon null.
function raisonExclusion(e) {
  let u;
  try { u = new URL(e.url); } catch { return 'protocole'; }
  if (!/^https?:$/.test(u.protocol)) return 'protocole';
  const hote = u.hostname.replace(/^\[|\]$/g, '');
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hote) || hote.includes(':')) return 'ip';
  if (/(^|\.)(youtube\.com|youtu\.be|twitch\.tv|dailymotion\.com|dai\.ly)$/i.test(hote)) return 'video';
  // comptes de services IPTV : /utilisateur/motdepasse/123 (avec ou sans /live/ et extension)
  if (/^\/(live\/|movie\/|series\/)?[^/]+\/[^/]+\/\d+(\.(ts|m3u8?))?$/i.test(u.pathname)) return 'compte';
  if (/[?&](username|password|pass|user|u)=[^&]+/i.test(u.search) && /[?&](password|pass|p|token)=/i.test(u.search)) return 'compte';
  if (e.options && e.options.length) return 'entetes';
  if (e.attr && (e.attr['http-referrer'] || e.attr['http-user-agent'] || e.attr['user-agent'] || e.attr['referrer'])) return 'entetes';
  if (/\.(mpd|ts|flv|rtmp)(\?|$)/i.test(u.pathname) && !/\.m3u8/i.test(u.pathname)) return 'protocole';
  const idCanal = (e.guide || '').split('@')[0];
  const c = canaux.get(idCanal);
  if (manuelsIds.has(idCanal) || manuelsNoms.some(r => r.test(nettoyerNom(e.nom)))) return 'manuel';
  if (bloques.has(idCanal)) return bloques.get(idCanal) === 'nsfw' ? 'adulte' : 'ayantdroit';
  if (c) {
    if (c.is_nsfw === 'TRUE' || /(^|;)xxx(;|$)/.test(c.categories)) return 'adulte';
    if (c.closed) return 'fermee';
    if (c.replaced_by) return 'remplacee';
  }
  if (/\b(xxx|porn|adult|erotic|sexy?|hustler|playboy|brazzers)\b/i.test(e.nom)) return 'adulte';
  const nom = nettoyerNom(e.nom);
  if (payantes.some(r => r.test(nom)) || (c && payantes.some(r => r.test(c.name)))) return 'payante';
  return null;
}

// --- 3. Listes iptv-org par pays -------------------------------------------------
async function listePays(code) {
  const adresses = ['https://iptv-org.github.io/iptv/countries/' + code + '.m3u',
    'https://raw.githubusercontent.com/iptv-org/iptv/master/streams/' + code + '.m3u'];
  for (const a of adresses) {
    try { const t = await telechargerTexte(a, 12000); return { code, entrees: lireM3u(t), source: a }; } catch {}
  }
  return { code, entrees: [], source: null };
}
journal('Téléchargement des listes iptv-org de ' + pays.length + ' pays...');
const listes = await enParallele(pays, 12, listePays);
const sansListe = listes.filter(l => !l.source).map(l => l.code);

// --- 4. Listes Free-TV (entrées marquées [>]) ------------------------------------
const NOMS_FREETV = { usa: 'us', uk: 'uk', korea: 'kr', north_korea: 'kp', trinidad: 'tt', czech_republic: 'cz',
  bosnia_and_herzegovina: 'ba', north_macedonia: 'mk', united_arab_emirates: 'ae', russia: 'ru', iran: 'ir',
  macau: 'mo', hong_kong: 'hk', taiwan: 'tw', kosovo: 'xk', vietnam: 'vn', moldova: 'md', turkey: 'tr' };
const parNomAnglais = new Map(lireCsv(paysCsv).map(p => [p.name.toLowerCase(), p.code.toLowerCase()]));
// Les listes ajoutent souvent le pays en anglais au nom (« ATV (Belgium) ») : inutile, la chaîne est déjà rangée sous son pays.
const nomAnglaisDuPays = new Map(lireCsv(paysCsv).map(p => [p.code.toLowerCase(), p.name]));
const sansPays = (nom, code) => {
  const a = nomAnglaisDuPays.get(code);
  if (!a) return nom;
  const r = nom.replace(new RegExp('\\s*\\(' + a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\)', 'i'), '').replace(/\s+/g, ' ').trim();
  return r || nom;
};
async function listesFreeTv() {
  let readme = '';
  try { readme = await telechargerTexte(FREETV + 'README.md'); } catch { journal('Free-TV injoignable.'); return []; }
  const fichiers = [...new Set([...readme.matchAll(/lists\/([a-z_]+)\.md/g)].map(m => m[1]))];
  const res = await enParallele(fichiers, 8, async f => {
    const code = NOMS_FREETV[f] || parNomAnglais.get(f.replace(/_/g, ' ')) || null;
    if (!code || !pays.includes(code)) return [];
    let md; try { md = await telechargerTexte(FREETV + 'lists/' + f + '.md'); } catch { return []; }
    const sortie = [];
    for (const ligne of md.split(/\r?\n/)) {
      if (!ligne.startsWith('|') || !ligne.includes('[>](')) continue;
      const cases = ligne.split('|').map(s => s.trim());
      const lien = (cases[3] || '').match(/\[>\]\(([^)\s]+)\)/); if (!lien) continue;
      const nomBrut = cases[2] || '';
      const logo = ((cases[4] || '').match(/src="([^"]+)"/) || [])[1] || '';
      const guide = (cases[5] || '').trim();
      sortie.push({ nom: nomBrut.replace(/[ⒼⓈⓎ]/g, '').trim(), url: lien[1], attr: {}, options: [], logoSource: logo,
        guide, geo: nomBrut.includes('Ⓖ'), code, source: 'free-tv' });
    }
    return sortie;
  });
  return res.flat().filter(Boolean);
}
journal('Lecture des listes Free-TV...');
const freeTv = await listesFreeTv();

// --- 5. Tri ------------------------------------------------------------------------
const candidats = [], ecartees = [], vues = new Set();
function traiter(e, codeListe, source) {
  const guide = e.attr && e.attr['tvg-id'] || e.guide || '';
  e.guide = guide;
  const idCanal = guide.split('@')[0];
  const c = canaux.get(idCanal);
  const paysCanal = (c && c.country ? c.country.toLowerCase() : codeListe);
  const p = pays.includes(paysCanal) ? paysCanal : codeListe;
  const raison = raisonExclusion(e);
  const cleUrl = e.url.trim();
  let hote = ''; try { hote = new URL(cleUrl).host; } catch {}
  if (raison) { ecartees.push({ nom: nettoyerNom(e.nom) || '(sans nom)', pays: p, source, raison: RAISONS[raison], hote }); return; }
  if (vues.has(cleUrl)) return; // doublon silencieux : même adresse déjà retenue (pas une chaîne écartée)
  vues.add(cleUrl);
  const principal = !guide.includes('@') || feedsPrincipaux.has(guide);
  const cle = idCanal ? (principal ? idCanal : guide) : p + ':' + nettoyerNom(e.nom).toLowerCase();
  const cats = c ? c.categories.split(';').map(k => CATEGORIES[k] ?? '').filter(Boolean) : [];
  candidats.push({
    id: empreinte(cleUrl), cle, nom: sansPays(nettoyerNom(e.nom), p) || (c && c.name) || 'Sans nom', pays: p,
    categorie: cats[0] || (e.attr && e.attr['group-title'] && e.attr['group-title'] !== 'Undefined' ? e.attr['group-title'] : ''),
    logo: logos.get(guide) || logos.get(idCanal) || e.logoSource || (e.attr && e.attr['tvg-logo']) || '',
    url: cleUrl, guide, source,
    geo: !!e.geo || /geo-?blocked/i.test(e.nom), pas247: /not 24\/7/i.test(e.nom),
    resolution: resolutionDuNom(e.nom), site: c ? c.website : ''
  });
}
for (const l of listes) for (const e of l.entrees) traiter(e, l.code, 'iptv-org');
for (const e of freeTv) traiter(e, e.code, 'free-tv');

// --- 6. Informations de la base pour les sites officiels (pays francophones) ---------
const base = [];
for (const c of canaux.values()) {
  const p = (c.country || '').toLowerCase();
  if (!FRANCOPHONES.includes(p) || !c.website || c.closed || c.replaced_by || c.is_nsfw === 'TRUE' || bloques.has(c.id)) continue;
  if (payantes.some(r => r.test(c.name))) continue;
  base.push({ id: c.id, nom: c.name, pays: p, site: c.website, categorie: CATEGORIES[c.categories.split(';')[0]] || '' });
}

await ecrireJson(join(TRAVAIL, 'candidats.json'), candidats);
await ecrireJson(join(TRAVAIL, 'base.json'), base);
await ecrireJson(join(DATA, 'ecartees.json'), ecartees);
await ecrireJson(join(TRAVAIL, 'collecte.json'), {
  date: new Date().toISOString(), pays, sansListe, freeTv: freeTv.length,
  candidats: candidats.length, ecartees: ecartees.length,
  sources: listes.filter(l => l.source).map(l => [l.code, l.source.includes('github.io') ? 'iptv-org (pays)' : 'iptv-org (streams)'])
});

const parRaison = {};
ecartees.forEach(e => { parRaison[e.raison] = (parRaison[e.raison] || 0) + 1; });
journal(candidats.length + ' flux à tester, ' + ecartees.length + ' écartés.');
Object.entries(parRaison).sort((a, b) => b[1] - a[1]).forEach(([r, n]) => journal('  ' + n + ' : ' + r));
if (sansListe.length) journal('Pas de liste pour : ' + sansListe.map(nomPays).join(', '));
