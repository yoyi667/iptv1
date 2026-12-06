// Prépare une copie du site contenant uniquement les fichiers publics (sans scripts de test ni données de travail).
//
//   node scripts/preparer.mjs            -> dist/site    : à mettre en ligne (Netlify, ou tout hébergeur de fichiers)
//   node scripts/preparer.mjs --adresse=https://monsite.netlify.app
//                                        -> idem, avec l'adresse du site dans la page (moteurs de recherche, partage)
//   node scripts/preparer.mjs --apercu   -> dist/apercu  : copie pour l'aperçu dans Claude (lecture désactivée,
//                                                         car le cadre de Claude bloque les vidéos d'autres sites)
//
// Netlify lance la première commande à chaque mise en ligne (voir netlify.toml).
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { RACINE } from './lib/commun.mjs';

const apercu = process.argv.includes('--apercu');
// Adresse publique du site. Netlify la fournit pendant la mise en ligne (variable URL, voir netlify.toml).
const adresse = ((process.argv.find(a => a.startsWith('--adresse=')) || '').slice(10).trim().replace(/\/?$/, '/'));
const ADRESSE_ORIGINALE = 'https://yoyi667.github.io/iptv1/';
const cible = join(RACINE, 'dist', apercu ? 'apercu' : 'site');

// Fichiers et dossiers publiés. Le catalogue (data/) est celui du dernier test enregistré.
const COMMUNS = ['index.html', 'style.css', 'main.js', 'textes.js', 'assets/img', 'pages',
  'data/catalogue.js', 'data/sites.js', 'data/pays'];
const SITE = ['404.html', 'manifest.webmanifest', 'sw.js', 'robots.txt', 'sitemap.xml', '_headers', 'assets/fonts', 'assets/vendor'];
// Aperçu : pas de copie de hls.js (lecture désactivée) ; les polices viennent du CDN que Claude autorise,
// fichiers identiques à ceux d'assets/fonts (paquets @fontsource 5.3.1).
const POLICES_CDN = 'https://cdn.jsdelivr.net/npm/@fontsource/{paquet}@5.3.1/files/';

await rm(cible, { recursive: true, force: true });
await mkdir(cible, { recursive: true });
let manquants = 0;
for (const f of COMMUNS.concat(apercu ? [] : SITE)) {
  const source = join(RACINE, f);
  if (!existsSync(source)) {
    // Sans catalogue, le site s'ouvre quand même et l'annonce (« catalogue en cours de vérification »).
    console.log('[préparation] absent, ignoré : ' + f); manquants++; continue;
  }
  await cp(source, join(cible, f), { recursive: true });
}

if (!apercu) {
  const lire = f => readFile(join(cible, f), 'utf8'), ecrire = (f, t) => writeFile(join(cible, f), t);
  if (adresse.length > 1) {
    for (const f of ['index.html', 'sitemap.xml', 'robots.txt']) await ecrire(f, (await lire(f)).split(ADRESSE_ORIGINALE).join(adresse));
  } else {
    // Adresse inconnue (dépôt par glisser-déposer) : pas d'adresse officielle plutôt qu'une adresse fausse.
    await ecrire('index.html', (await lire('index.html'))
      .replace(/<link rel="canonical"[^>]*>\n?/, '')
      .replace(ADRESSE_ORIGINALE + 'assets/img/apercu.jpg', 'assets/img/apercu.jpg'));
    await ecrire('robots.txt', (await lire('robots.txt')).replace(/^Sitemap:.*\n?/m, ''));
    await rm(join(cible, 'sitemap.xml'));
  }
}

if (apercu) {
  // Le drapeau est posé avant main.js (chargé en différé) : l'application sait qu'elle est un aperçu.
  const page = join(cible, 'index.html');
  const html = await readFile(page, 'utf8');
  await writeFile(page, html
    .replace(/<link rel="manifest"[^>]*>\n?/, '') // pas d'installation comme application dans l'aperçu
    .replace(/<script>\s*\/\/ Préchargement des deux polices[\s\S]*?<\/script>\n?/, '') // polices servies par le CDN
    .replace('</head>', '<script>window.ISSACHANEL_APERCU = true;</script>\n</head>'));
  const feuille = join(cible, 'style.css');
  await writeFile(feuille, (await readFile(feuille, 'utf8')).replace(/url\(assets\/fonts\/(([a-z-]+?)-latin-[a-z0-9-]+\.woff2)\)/g,
    (m, fichier, paquet) => 'url(' + POLICES_CDN.replace('{paquet}', paquet) + fichier + ')'));
}

console.log('[préparation] ' + (apercu ? 'aperçu' : 'site') + ' prêt dans ' + cible + (manquants ? ' (' + manquants + ' élément(s) absent(s))' : ''));
