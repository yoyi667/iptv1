// Netlify lance ce script avant chaque mise en ligne (réglage « ignore » de netlify.toml).
// Code de sortie 1 : on publie. Code de sortie 0 : Netlify annule cette mise en ligne (elle ne coûte rien).
//
// Pourquoi : dans l'offre gratuite de Netlify, chaque mise en ligne coûte 15 crédits sur 300 par mois, et le
// site est suspendu quand les crédits sont épuisés. Le test des chaînes enregistre un nouveau catalogue
// 3 fois par jour : le publier à chaque fois épuiserait les crédits en une semaine. On publie donc :
//   - tout de suite, toute modification du site lui-même (fichiers hors du dossier data/) ;
//   - un nouveau catalogue seulement si celui en ligne a au moins ISSACHANEL_JOURS jours (3 par défaut).
import { execFileSync } from 'node:child_process';

const jours = Number(process.env.ISSACHANEL_JOURS || 3);
const publier = raison => { console.log('[ISSACHANEL] Mise en ligne : ' + raison + '.'); process.exit(1); };
const reporter = raison => { console.log('[ISSACHANEL] Mise en ligne reportée : ' + raison + '.'); process.exit(0); };
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

// 1. Qu'est-ce qui a changé depuis la dernière mise en ligne ?
const avant = process.env.CACHED_COMMIT_REF, maintenant = process.env.COMMIT_REF || 'HEAD';
if (avant && avant === maintenant) publier('nouvelle demande pour le même état du dépôt');
let fichiers = null;
if (avant) { try { fichiers = git('diff', '--name-only', avant, maintenant).split('\n').filter(Boolean); } catch { /* historique absent */ } }
if (fichiers) {
  const site = fichiers.filter(f => !f.startsWith('data/'));
  if (site.length) publier('le site a changé (' + site.slice(0, 5).join(', ') + (site.length > 5 ? '…' : '') + ')');
} else {
  // Historique indisponible : les enregistrements du test automatique portent toujours ce titre.
  let sujet = '';
  try { sujet = git('log', '-1', '--format=%s'); } catch { publier('dépôt illisible'); }
  if (!sujet.startsWith('Catalogue : test du')) publier('modification du site (« ' + sujet + ' »)');
}

// 2. Seul le catalogue a changé : quel âge a celui qui est en ligne ?
const adresse = process.env.URL;
if (!adresse) publier('adresse du site inconnue');
let texte = '';
try {
  const r = await fetch(adresse.replace(/\/$/, '') + '/data/catalogue.js', { signal: AbortSignal.timeout(15000) });
  if (!r.ok) publier('catalogue en ligne introuvable (' + r.status + ')');
  texte = await r.text();
} catch { publier('site en ligne injoignable'); }
const date = (texte.match(/"date":"([^"]+)"/) || [])[1];
const age = date ? (Date.now() - new Date(date)) / 864e5 : NaN;
if (!(age >= 0)) publier('date du catalogue en ligne illisible');
// Marge de 5 heures : le test du troisième jour arrive un peu avant l'heure exacte.
if (age >= jours - 0.2) publier('le catalogue en ligne date de ' + age.toFixed(1) + ' jours');
reporter('le catalogue en ligne n\'a que ' + age.toFixed(1) + ' jour(s), prochaine mise en ligne après ' + jours + ' jours');
