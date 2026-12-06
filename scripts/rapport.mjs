// Rapport lisible du dernier test : data/rapport.md
// Nombre de chaînes gardées et écartées par pays, état de 2M, ce qui n'a pas pu être testé.

import { join } from 'node:path';
import { DATA, lireJson, ecrireTexte, nomPays } from './lib/commun.mjs';

const s = await lireJson(join(DATA, 'stats.json'), null);
if (!s) { console.error('stats.json absent : lance d\'abord scripts/construire.mjs'); process.exit(1); }
const chaines = await lireJson(join(DATA, 'chaines.json'), []);
const ecartees = await lireJson(join(DATA, 'ecartees.json'), []);
const retraits = await lireJson(join(DATA, 'retraits.json'), []);
const date = d => d ? new Date(d).toLocaleString('fr-BE', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Brussels' }) : 'jamais';
const t = s.totaux;

let md = `# Rapport du catalogue ISSACHANEL\n\nDernier test : ${date(s.date)} (navigateur : ${s.navigateur || 'aucun'}).\n`;
md += `Tests pris en compte : ${s.executions.map(date).join(' ; ') || 'aucun'}.\n\n`;
md += `## En bref\n\n- **${t.gardees} chaînes gardées**, dont ${t.limitees} limitées à leur pays.\n`;
md += `- ${t.instables} instables et ${t.mortes} mortes (masquées), ${t.nonTestees} non testées.\n`;
md += `- ${t.ecartees} flux écartés avant les tests (règles du projet), sur ${t.flux + t.ecartees} flux trouvés dans les sources.\n\n`;
md += `Ce catalogue ne contient pas « toutes » les chaînes gratuites du monde : seulement celles des sources iptv-org et Free-TV qui passent les tests.\n\n`;

md += `## 2M (Maroc)\n\n`;
if (s.deuxM.gardees.length) md += `2M est dans l'application : ${s.deuxM.gardees.join(', ')}.\n\n`;
else md += `**Aucun flux 2M ne passe les tests.** L'application affiche une carte « 2M » qui ouvre le direct officiel : ${s.deuxM.carte}\n\n`;
if (s.deuxM.toutes.length) md += s.deuxM.toutes.map(c => `- ${c.nom} : ${c.statut}${c.raison ? ' (' + c.raison + ')' : ''}`).join('\n') + '\n';
const e2m = ecartees.filter(e => e.pays === 'ma' && /^2M\b/i.test(e.nom));
if (e2m.length) md += e2m.map(e => `- ${e.nom} : écarté, ${e.raison} (${e.hote})`).join('\n') + '\n';

md += `\n## Par pays\n\n| Pays | Gardées | dont limitées | Instables | Mortes | Non testées | Écartées |\n|---|---:|---:|---:|---:|---:|---:|\n`;
for (const p of s.pays) md += `| ${p.nom}${p.francophone ? ' (fr)' : ''} | ${p.gardees} | ${p.limitees} | ${p.instables} | ${p.mortes} | ${p.nonTestees} | ${p.ecartees} |\n`;
if (s.sansListe.length) md += `\nSans liste dans les sources : ${s.sansListe.map(nomPays).join(', ')}.\n`;

md += `\n## Flux écartés avant les tests, par raison\n\n`;
for (const [r, n] of Object.entries(s.ecarteesParRaison).sort((a, b) => b[1] - a[1])) md += `- ${n} : ${r}\n`;
md += `\nLe détail (nom, pays, raison, serveur) est dans data/ecartees.json.\n`;

const raisons = {};
// Raisons regroupées : « erreur 403 » et « erreur 404 » deviennent « erreur HTTP 4xx ».
chaines.filter(c => c.statut === 'instable' || c.statut === 'morte').forEach(c => {
  const r = (c.raison || 'inconnue').replace(/\(.*\)/, '').replace(/\b([1-5])\d\d\b/g, 'HTTP $1xx').trim(); raisons[r] = (raisons[r] || 0) + 1;
});
md += `\n## Chaînes masquées après les tests, par raison\n\n`;
for (const [r, n] of Object.entries(raisons).sort((a, b) => b[1] - a[1]).slice(0, 25)) md += `- ${n} : ${r}\n`;

const recents = retraits.slice(-30).reverse();
if (recents.length) md += `\n## Derniers retraits et retours\n\n` + recents.map(r => `- ${r.date} : ${r.type === 'retour' ? 'retour' : 'retrait'} de ${r.nom} (${nomPays(r.pays || 'int')}) : ${r.raison}`).join('\n') + '\n';

await ecrireTexte(join(DATA, 'rapport.md'), md);
console.log('[rapport] data/rapport.md écrit.');
