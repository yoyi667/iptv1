// Petit serveur local pour ouvrir ISSACHANEL sur http://localhost:8080
// Utilisation : node scripts/serveur.mjs [--port=8080] [--racine=.] [--cors] [--entetes]
// --entetes : applique le fichier _headers de la racine, comme Netlify (pour essayer la politique de sécurité).

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import { RACINE, arguments_ } from './lib/commun.mjs';

const opts = arguments_({ port: 8080, racine: RACINE });
const racine = normalize(opts.racine);

// Lecture simple du format _headers de Netlify : une ligne de chemin (« /* » ou « /dossier/* »), puis des lignes
// « Nom: valeur » indentées. Les lignes qui commencent par # sont des commentaires.
const regles = [];
if (opts.entetes) {
  let courante = null;
  for (const ligne of (await readFile(join(racine, '_headers'), 'utf8')).split('\n')) {
    if (!ligne.trim() || ligne.trim().startsWith('#')) continue;
    if (!/^\s/.test(ligne)) { courante = { motif: ligne.trim(), entetes: {} }; regles.push(courante); continue; }
    const i = ligne.indexOf(':'); if (courante && i > 0) courante.entetes[ligne.slice(0, i).trim().toLowerCase()] = ligne.slice(i + 1).trim();
  }
}
const correspond = (motif, chemin) => motif.endsWith('*') ? chemin.startsWith(motif.slice(0, -1)) : chemin === motif;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.m3u8': 'application/vnd.apple.mpegurl', '.ts': 'video/mp2t', '.m4s': 'video/iso.segment', '.mp4': 'video/mp4',
  '.key': 'application/octet-stream', '.vtt': 'text/vtt'
};

createServer(async (req, res) => {
  let chemin = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (chemin.endsWith('/')) chemin += 'index.html';
  const fichier = normalize(join(racine, chemin));
  if (!fichier.startsWith(racine)) { res.writeHead(403).end(); return; }
  const entetes = { 'cache-control': 'no-cache' };
  if (opts.cors) entetes['access-control-allow-origin'] = '*';
  for (const r of regles) if (correspond(r.motif, chemin)) Object.assign(entetes, r.entetes);
  let contenu = null;
  try { if ((await stat(fichier)).isFile()) contenu = await readFile(fichier); } catch {}
  if (contenu) {
    res.writeHead(200, { ...entetes, 'content-type': TYPES[extname(fichier)] || 'application/octet-stream' });
    res.end(contenu); return;
  }
  let page = 'Introuvable';
  try { page = await readFile(join(racine, '404.html')); } catch {}
  res.writeHead(404, { ...entetes, 'content-type': TYPES['.html'] }); res.end(page);
}).on('clientError', (e, s) => { s.destroy(); }).listen(+opts.port, () => console.log('ISSACHANEL : http://localhost:' + opts.port + '/'));
