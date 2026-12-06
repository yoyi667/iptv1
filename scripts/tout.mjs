// Lance tout le traitement du catalogue dans l'ordre : collecte, test technique, test navigateur,
// construction des fichiers, rapport.
// Utilisation : node scripts/tout.mjs [--pays=tous|francophones|be,ma] [--paralleles-nav=12] [--budget=150]

import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { RACINE, arguments_ } from './lib/commun.mjs';

const opts = arguments_({ pays: 'tous', 'paralleles-nav': 12, budget: 150 });
const etapes = [
  ['collecter.mjs', '--pays=' + opts.pays],
  ['tester.mjs', '--budget=' + opts.budget],
  ['tester-navigateur.mjs', '--paralleles=' + opts['paralleles-nav'], '--budget=' + opts.budget],
  ['construire.mjs'],
  ['rapport.mjs']
];
for (const [script, ...args] of etapes) {
  console.log('\n=== ' + script + ' ===');
  const r = spawnSync(process.execPath, [join(RACINE, 'scripts', script), ...args], { stdio: 'inherit' });
  if (r.status !== 0) { console.error('Échec de ' + script); process.exit(r.status || 1); }
}
