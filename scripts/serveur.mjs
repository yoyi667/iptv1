// Petit serveur local pour ouvrir ISSACHANEL sur http://localhost:8080
// Utilisation : node scripts/serveur.mjs [--port=8080] [--racine=.] [--cors]

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import { RACINE, arguments_ } from './lib/commun.mjs';

const opts = arguments_({ port: 8080, racine: RACINE });
const racine = normalize(opts.racine);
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
