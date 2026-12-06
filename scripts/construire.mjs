// Étape 4 du catalogue : appliquer les règles de conservation et écrire les fichiers lus par l'application.
//
// Règles (voir aussi README) :
//  - un test réussi = test technique ET test navigateur réussis ;
//  - une chaîne est affichée si elle a réussi au moins 2 de ses 3 derniers tests
//    (une chaîne nouvelle ou revenue est affichée tant que tous ses tests ont réussi) ;
//  - une chaîne refusée depuis l'étranger (403/451 sur une chaîne marquée géobloquée) est gardée,
//    marquée « limitée à son pays » ;
//  - 3 échecs de suite : la chaîne est retirée et notée dans data/retraits.json ;
//    elle revient dès qu'elle réussit de nouveau (également notée).
//
// Fichiers écrits : data/chaines.json, data/stats.json, data/retraits.json, data/etat-tests.json,
//                   data/catalogue.js, data/pays/<code>.js, data/sites.js

import { readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import {
  DATA, TRAVAIL, FRANCOPHONES, lireJson, ecrireJson, ecrireTexte, nomPays, slug, aujourdhui
} from './lib/commun.mjs';

const candidats = await lireJson(join(TRAVAIL, 'candidats.json'), []);
if (!candidats.length) { console.error('[construction] Aucun candidat : lance d\'abord scripts/collecter.mjs'); process.exit(1); }
const tech = (await lireJson(join(TRAVAIL, 'resultats-techniques.json'), { resultats: {} })).resultats;
const navFichier = await lireJson(join(TRAVAIL, 'resultats-navigateur.json'), { resultats: {} });
const nav = navFichier.resultats;
const collecte = await lireJson(join(TRAVAIL, 'collecte.json'), {});
const base = await lireJson(join(TRAVAIL, 'base.json'), []);
const ecartees = await lireJson(join(DATA, 'ecartees.json'), []);
const etat = await lireJson(join(DATA, 'etat-tests.json'), { executions: [], flux: {} });
const retraits = await lireJson(join(DATA, 'retraits.json'), []);
// Résultats envoyés depuis un PC en Belgique (scripts/tester-chez-moi.mjs), valables 3 jours.
const belgique = await lireJson(join(DATA, 'resultats-belgique.json'), { date: null, resultats: {} });
const belgiqueValide = belgique.date && Date.now() - new Date(belgique.date) < 3 * 864e5;

const maintenant = new Date().toISOString(), jour = aujourdhui();
const aEteTeste = Object.keys(tech).length > 0;
if (aEteTeste) etat.executions = [...etat.executions, maintenant].slice(-3);

// --- 1. Historique de chaque flux --------------------------------------------------
const RANG = { ok: 0, limitee: 1, instable: 2, morte: 3, 'non testée': 4 };
const vus = new Set();
for (const c of candidats) {
  vus.add(c.id);
  const e = etat.flux[c.id] || (etat.flux[c.id] = { h: '', e: 0, s: 'non testée' });
  const t = tech[c.id], n = nav[c.id];
  const be = belgiqueValide && belgique.resultats[c.id];
  let symbole = null, raison = '';
  if (t && (!t.ok || n)) {
    const reussi = t.ok && n && n.ok;
    if (reussi) symbole = 'O';
    else if (be && be.ok) { symbole = 'O'; e.be = 1; }
    else if (t.classe === 'limitee') { symbole = 'G'; raison = t.raison; }
    else { symbole = 'X'; raison = !t.ok ? t.raison : n.raison; }
  } else if (be) { symbole = be.ok ? 'O' : null; if (be.ok) e.be = 1; }
  if (!symbole) { c._etat = e; continue; } // non testé cette fois : rien ne change
  const avant = e.s;
  e.h = (e.h + symbole).slice(-3);
  e.e = symbole === 'X' ? e.e + 1 : 0;
  if (symbole === 'O') { e.ok = jour; if (t && t.https) e.https = 1; if (t && t.hauteur) e.q = t.hauteur; if (t && t.adresse) e.a = t.adresse; }
  e.r = raison;
  const succes = [...e.h].filter(x => x === 'O').length;
  let statut;
  if (e.h.length >= 3 ? succes >= 2 : succes === e.h.length) statut = 'ok';
  else if (symbole === 'G' && !e.h.includes('X')) statut = 'limitee';
  else if (e.e >= 3) statut = 'morte';
  else statut = 'instable';
  if (statut === 'morte' && avant !== 'morte') {
    retraits.push({ date: jour, type: 'retrait', id: c.id, nom: c.nom, pays: c.pays, raison: '3 échecs de suite : ' + raison });
    e.h = ''; // l'historique repart de zéro : un seul succès suffira pour revenir
  }
  if (avant === 'morte' && statut === 'ok') retraits.push({ date: jour, type: 'retour', id: c.id, nom: c.nom, pays: c.pays, raison: 'fonctionne de nouveau' });
  e.s = statut;
  c._etat = e;
}
// Flux disparus des listes sources : on le note s'ils étaient affichés.
for (const id of Object.keys(etat.flux)) {
  if (vus.has(id)) continue;
  const e = etat.flux[id];
  if (e.s === 'ok' || e.s === 'limitee') retraits.push({ date: jour, type: 'retrait', id, nom: e.n || id, pays: e.p || '', raison: 'n\'est plus dans les listes sources' });
  delete etat.flux[id];
}
for (const c of candidats) { c._etat.n = c.nom; c._etat.p = c.pays; }

// --- 2. Regroupement des flux par chaîne ---------------------------------------------
const groupes = new Map();
for (const c of candidats) { if (!groupes.has(c.cle)) groupes.set(c.cle, []); groupes.get(c.cle).push(c); }
const chaines = [], ids = new Set();
for (const [cle, flux] of groupes) {
  flux.sort((a, b) => RANG[a._etat.s] - RANG[b._etat.s] || (b._etat.q || b.resolution || 0) - (a._etat.q || a.resolution || 0)
    || (a.source === 'iptv-org' ? -1 : 1));
  const p = flux[0], e = p._etat;
  let id = slug(cle); while (ids.has(id)) id += '-b'; ids.add(id);
  const garde = e.s === 'ok' || e.s === 'limitee';
  const adresse = e.a || (e.https && /^http:/.test(p.url) ? 'https:' + p.url.slice(5) : p.url);
  chaines.push({
    id, nom: p.nom, pays: p.pays, categorie: p.categorie || flux.find(f => f.categorie)?.categorie || '',
    logo: p.logo || flux.find(f => f.logo)?.logo || '', adresse,
    secours: flux.slice(1).filter(f => f._etat.s === 'ok').slice(0, 3).map(f => f._etat.a || f.url),
    guide: p.guide || '', statut: e.s, verifie: e.ok || null,
    limitee: e.s === 'limitee' || (garde && (p.geo || !!e.be)),
    qualite: e.q || p.resolution || 0, source: p.source, raison: garde ? '' : (e.r || ''), site: p.site || ''
  });
}
const ordrePays = code => { const i = FRANCOPHONES.indexOf(code); return i >= 0 ? i : 1000; };
chaines.sort((a, b) => ordrePays(a.pays) - ordrePays(b.pays) || nomPays(a.pays).localeCompare(nomPays(b.pays), 'fr')
  || a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' }));
const gardees = chaines.filter(c => c.statut === 'ok' || c.statut === 'limitee');

// --- 3. 2M : exigence du projet ------------------------------------------------------
const deuxM = chaines.filter(c => c.pays === 'ma' && /^2M\b/i.test(c.nom));
const deuxMGardees = deuxM.filter(c => c.statut === 'ok' || c.statut === 'limitee');
const site2M = (base.find(b => b.id === '2M.ma') || {}).site || 'https://2m.ma/';
const cartes = [];
if (!deuxMGardees.length) cartes.push({ pays: 'ma', nom: '2M', site: site2M, raison: 'Aucun flux 2M ne passe les tests aujourd\'hui : ce lien ouvre le direct officiel.' });

// --- 4. Sites officiels : chaînes francophones sans flux gardé ------------------------
const nomsGardes = new Set(gardees.map(c => (c.guide || '').split('@')[0]).filter(Boolean));
const sites = {};
for (const b of base) {
  if (nomsGardes.has(b.id)) continue;
  (sites[b.pays] = sites[b.pays] || []).push([b.nom, b.site, b.categorie]);
}
Object.values(sites).forEach(l => l.sort((a, b) => a[0].localeCompare(b[0], 'fr')));

// --- 5. Statistiques -------------------------------------------------------------------
const codes = [...new Set([...chaines.map(c => c.pays), ...ecartees.map(e => e.pays)])]
  .sort((a, b) => ordrePays(a) - ordrePays(b) || nomPays(a).localeCompare(nomPays(b), 'fr'));
const compter = (l, s) => l.filter(c => c.statut === s).length;
const parPays = codes.map(code => {
  const l = chaines.filter(c => c.pays === code);
  return { code, nom: nomPays(code), francophone: FRANCOPHONES.includes(code), gardees: compter(l, 'ok') + compter(l, 'limitee'),
    limitees: l.filter(c => c.limitee && (c.statut === 'ok' || c.statut === 'limitee')).length, instables: compter(l, 'instable'),
    mortes: compter(l, 'morte'), nonTestees: compter(l, 'non testée'), ecartees: ecartees.filter(e => e.pays === code).length };
});
const ecarteesParRaison = {};
ecartees.forEach(e => { ecarteesParRaison[e.raison] = (ecarteesParRaison[e.raison] || 0) + 1; });
const stats = {
  date: aEteTeste ? maintenant : (etat.executions.slice(-1)[0] || null), executions: etat.executions,
  navigateur: navFichier.navigateur || null, belgique: belgiqueValide ? belgique.date : null,
  totaux: { flux: candidats.length, chaines: chaines.length, gardees: gardees.length,
    ok: compter(chaines, 'ok'), limitees: gardees.filter(c => c.limitee).length, instables: compter(chaines, 'instable'),
    mortes: compter(chaines, 'morte'), nonTestees: compter(chaines, 'non testée'), ecartees: ecartees.length },
  ecarteesParRaison, pays: parPays, sansListe: collecte.sansListe || [],
  deuxM: { gardees: deuxMGardees.map(c => c.nom), toutes: deuxM.map(c => ({ nom: c.nom, statut: c.statut, raison: c.raison })), carte: cartes.length ? site2M : null }
};

// --- 6. Écriture -----------------------------------------------------------------------
await ecrireJson(join(DATA, 'chaines.json'), chaines.map(({ site, ...c }) => c));
await ecrireJson(join(DATA, 'stats.json'), stats);
await ecrireJson(join(DATA, 'retraits.json'), retraits);
await ecrireJson(join(DATA, 'etat-tests.json'), { executions: etat.executions, flux: etat.flux });

// Fichiers lus par l'application (scripts JavaScript : ils marchent aussi en ouvrant index.html sans serveur).
const paysAffiches = parPays.filter(p => p.gardees > 0 || cartes.some(c => c.pays === p.code));
const catalogue = {
  date: stats.date, executions: stats.executions, total: gardees.length,
  pays: paysAffiches.map(p => ({ code: p.code, nom: p.nom, n: p.gardees, fr: p.francophone })), cartes
};
await ecrireTexte(join(DATA, 'catalogue.js'), '// Fichier généré par scripts/construire.mjs : ne pas modifier à la main.\nwindow.ISSACHANEL_CATALOGUE = ' + JSON.stringify(catalogue) + ';\n');
for (const f of await readdir(join(DATA, 'pays')).catch(() => [])) await rm(join(DATA, 'pays', f));
for (const p of paysAffiches) {
  const l = gardees.filter(c => c.pays === p.code).map(c => {
    const o = { i: c.id, n: c.nom, u: c.adresse };
    if (c.logo) o.l = c.logo; if (c.categorie) o.c = c.categorie; if (c.guide) o.g = c.guide;
    if (c.limitee) o.x = 1; if (c.secours.length) o.s = c.secours; if (c.qualite) o.q = c.qualite;
    return o;
  });
  await ecrireTexte(join(DATA, 'pays', p.code + '.js'), '// Fichier généré : chaînes vérifiées de ' + p.nom + '.\n(window.ISSACHANEL_PAYS = window.ISSACHANEL_PAYS || {})[' + JSON.stringify(p.code) + '] = ' + JSON.stringify(l) + ';\n');
}
await ecrireTexte(join(DATA, 'sites.js'), '// Fichier généré : sites officiels des chaînes francophones sans flux ouvert vérifié (base iptv-org).\nwindow.ISSACHANEL_SITES = ' + JSON.stringify(sites) + ';\n');

console.log('[construction] ' + gardees.length + ' chaînes gardées (' + stats.totaux.limitees + ' limitées à leur pays) sur ' + chaines.length + ' ; '
  + stats.totaux.instables + ' instables, ' + stats.totaux.mortes + ' mortes, ' + stats.totaux.nonTestees + ' non testées.');
console.log('[construction] 2M : ' + (deuxMGardees.length ? 'gardée (' + deuxMGardees.map(c => c.nom).join(', ') + ')' : 'aucun flux ne passe, carte vers ' + site2M));
