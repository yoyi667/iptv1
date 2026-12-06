// Test depuis ta propre connexion (par exemple en Belgique).
// Les tests automatiques tournent à l'étranger : les chaînes réservées à la Belgique y échouent.
// Ce script refait les tests depuis ton PC et écrit data/resultats-belgique.json.
// Envoie ensuite ce fichier sur GitHub (voir LISEZMOI.md, partie 4) : le prochain test automatique en tiendra compte
// pendant 3 jours.
//
// Utilisation : node scripts/tester-chez-moi.mjs [--pays=francophones|be|be,fr,ma] [--paralleles-nav=6]
// Il faut : Node.js 20 ou plus récent, Google Chrome ou Microsoft Edge. ffmpeg est facultatif.

import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { RACINE, TRAVAIL, DATA, lireJson, ecrireJson, arguments_ } from './lib/commun.mjs';

const opts = arguments_({ pays: 'francophones', 'paralleles-nav': 6 });
const lancer = (script, ...args) => {
  const r = spawnSync(process.execPath, [join(RACINE, 'scripts', script), ...args], { stdio: 'inherit' });
  if (r.status !== 0) { console.error('Échec de ' + script); process.exit(1); }
};

console.log('1. Collecte des listes (' + opts.pays + ')');
lancer('collecter.mjs', '--pays=' + opts.pays);

const ffprobe = spawnSync('ffprobe', ['-version']).status === 0;
const techFichier = join(TRAVAIL, 'chez-moi-techniques.json');
if (ffprobe) {
  console.log('2. Test technique (ffprobe trouvé)');
  lancer('tester.mjs', '--paralleles=16', '--sortie=' + techFichier);
} else {
  console.log('2. ffprobe absent : test technique sauté, seul le test dans le navigateur compte.');
}
console.log('3. Test dans ton navigateur');
const navFichier = join(TRAVAIL, 'chez-moi-navigateur.json');
lancer('tester-navigateur.mjs', '--paralleles=' + opts['paralleles-nav'], '--sortie=' + navFichier,
  ...(ffprobe ? ['--techniques=' + techFichier] : ['--tous']));

const tech = (await lireJson(techFichier, { resultats: {} })).resultats;
const nav = (await lireJson(navFichier, { resultats: {} })).resultats;
const resultats = {}; let ok = 0;
for (const [id, n] of Object.entries(nav)) {
  const reussi = n.ok && (!ffprobe || (tech[id] && tech[id].ok));
  resultats[id] = { ok: reussi }; if (reussi) ok++;
}
await ecrireJson(join(DATA, 'resultats-belgique.json'), { date: new Date().toISOString(), pays: opts.pays, resultats });
console.log('\nTerminé : ' + ok + ' chaînes lisibles depuis ta connexion sur ' + Object.keys(nav).length + ' testées.');
console.log('Fichier écrit : data/resultats-belgique.json. Envoie-le sur GitHub pour qu\'il soit pris en compte.');
