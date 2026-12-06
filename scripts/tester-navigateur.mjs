// Étape 3 du catalogue : test dans un vrai navigateur (Chrome ou Chromium sans écran) avec hls.js.
// Chaque chaîne est lue pendant 10 secondes depuis une page https, comme sur le site en ligne :
// on vérifie que le temps de lecture avance et que l'image existe. Ce test détecte les flux
// bloqués par le navigateur (CORS, contenu mixte http, formats non pris en charge).
//
// Utilisation : node scripts/tester-navigateur.mjs [--paralleles=12] [--fenetre=10] [--budget=150]
//               [--tous] [--entree=...] [--techniques=...] [--sortie=...] [--navigateur=chrome|msedge|chromium]

import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { RACINE, TRAVAIL, lireJson, ecrireJson, arguments_ } from './lib/commun.mjs';

const opts = arguments_({ paralleles: 12, fenetre: 10, budget: 150, navigateur: 'auto', origine: 'https://issachanel.test' });
const entree = opts.entree ? resolve(RACINE, opts.entree) : join(TRAVAIL, 'candidats.json');
const techniques = opts.techniques ? resolve(RACINE, opts.techniques) : join(TRAVAIL, 'resultats-techniques.json');
const sortie = opts.sortie ? resolve(RACINE, opts.sortie) : join(TRAVAIL, 'resultats-navigateur.json');
// Origine de la page de test : https comme le site en ligne (modifiable pour un test local).
const ORIGINE = opts.origine;

const candidats = await lireJson(entree, []);
const tech = (await lireJson(techniques, { resultats: {} })).resultats;
// On ne teste dans le navigateur que les flux qui ont réussi le test technique (sauf --tous).
const aTester = candidats.filter(c => opts.tous || (tech[c.id] && tech[c.id].ok))
  .map(c => ({ id: c.id, url: (tech[c.id] && tech[c.id].adresse) || c.url }));

const hlsJs = await readFile(join(RACINE, 'node_modules', 'hls.js', 'dist', 'hls.min.js'), 'utf8');
const PAGE = `<!doctype html><meta charset="utf-8"><title>test</title><script src="/hls.min.js"></script><body><script>
window.lire = (url, fenetre) => new Promise(fin => {
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.autoplay = true;
  v.width = 160; v.height = 90; document.body.appendChild(v);
  let h = null, fini = false, erreur = '', mesure = false, recup = 0;
  const finir = r => { if (fini) return; fini = true; clearTimeout(tDem); try { h && h.destroy(); } catch (e) {}
    v.removeAttribute('src'); v.load(); v.remove(); fin(r); };
  const tDem = setTimeout(() => finir({ ok: false, raison: 'ne démarre pas en 15 s' + (erreur ? ' (' + erreur + ')' : '') }), 15000);
  const demarrer = () => {
    if (mesure) return; mesure = true; clearTimeout(tDem);
    const t0 = v.currentTime;
    setTimeout(() => {
      const avance = v.currentTime - t0;
      if (!v.videoWidth) finir({ ok: false, raison: 'pas d\\'image', avance });
      else if (avance < fenetre * 0.4) finir({ ok: false, raison: 'la lecture n\\'avance pas (' + avance.toFixed(1) + ' s sur ' + fenetre + ' s)', avance });
      else finir({ ok: true, avance, hauteur: v.videoHeight });
    }, fenetre * 1000);
  };
  v.addEventListener('playing', demarrer);
  v.addEventListener('timeupdate', () => { if (v.currentTime > 0) demarrer(); });
  const direct = /\\.(mp4|webm)(\\?|$)/i.test(url);
  if (!direct && window.Hls && Hls.isSupported()) {
    h = new Hls({ capLevelToPlayerSize: true, startLevel: 0, maxBufferLength: 8, lowLatencyMode: false });
    h.on(Hls.Events.ERROR, (e, d) => {
      erreur = d.details + (d.response && d.response.code !== undefined ? ' ' + d.response.code : '');
      if (!d.fatal) return;
      if (d.type === Hls.ErrorTypes.MEDIA_ERROR && recup++ < 1) { h.recoverMediaError(); return; }
      const bloque = /LoadError|LoadTimeOut/.test(d.details) && d.response && d.response.code === 0;
      finir({ ok: false, raison: bloque ? 'bloqué par le navigateur (CORS ou http)' :
        d.type === Hls.ErrorTypes.MEDIA_ERROR ? 'format non lisible dans le navigateur (' + d.details + ')' : 'erreur réseau (' + erreur + ')' });
    });
    h.loadSource(url); h.attachMedia(v);
    h.on(Hls.Events.MANIFEST_PARSED, () => v.play().catch(() => {}));
  } else {
    v.src = url; v.play().catch(() => {});
    v.onerror = () => finir({ ok: false, raison: 'erreur de lecture (' + (v.error && v.error.code) + ')' });
  }
});
</script>`;

async function lancerNavigateur() {
  // L'accès au réseau local est autorisé seulement pour les essais avec des flux sur localhost.
  const args = ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-features=LocalNetworkAccessChecks'];
  const essais = opts.navigateur === 'auto' ? ['chrome', 'msedge', null] : [opts.navigateur === 'chromium' ? null : opts.navigateur];
  for (const canal of essais) {
    try { const b = await chromium.launch({ channel: canal || undefined, args }); return { b, nom: canal || 'chromium' }; } catch {}
  }
  throw new Error('Aucun navigateur trouvé : installe Google Chrome ou lance « npx playwright install chromium ».');
}

const { b: navigateur, nom } = await lancerNavigateur();
console.log('[test navigateur] ' + aTester.length + ' flux, ' + opts.paralleles + ' onglets, navigateur : ' + nom);
const contexte = await navigateur.newContext({ ignoreHTTPSErrors: false });
await contexte.route(ORIGINE + '/**', route => {
  const u = route.request().url();
  if (u.endsWith('/hls.min.js')) return route.fulfill({ contentType: 'text/javascript', body: hlsJs });
  return route.fulfill({ contentType: 'text/html', body: PAGE });
});

async function nouvelOnglet() { const p = await contexte.newPage(); await p.goto(ORIGINE + '/test.html'); return p; }

const resultats = {}; const debut = Date.now(); let i = 0, fait = 0;
const budget = +opts.budget * 60000, fenetre = +opts.fenetre;
async function ouvrier() {
  let onglet = await nouvelOnglet();
  while (i < aTester.length && Date.now() - debut < budget) {
    const c = aTester[i++];
    try {
      resultats[c.id] = await Promise.race([
        onglet.evaluate(([u, f]) => window.lire(u, f), [c.url, fenetre]),
        new Promise((_, ko) => setTimeout(() => ko(new Error('délai')), (fenetre + 25) * 1000))
      ]);
    } catch (e) {
      resultats[c.id] = { ok: false, raison: 'le navigateur a bloqué sur ce flux' };
      try { await onglet.close(); } catch {}
      onglet = await nouvelOnglet();
    }
    if (++fait % 100 === 0) console.log('[test navigateur] ' + fait + '/' + aTester.length + ' (' + Math.round((Date.now() - debut) / 1000) + ' s)');
  }
  await onglet.close().catch(() => {});
}
await Promise.all(Array.from({ length: Math.min(+opts.paralleles, aTester.length || 1) }, ouvrier));
await navigateur.close();

const ok = Object.values(resultats).filter(r => r.ok).length;
await ecrireJson(sortie, { date: new Date().toISOString(), navigateur: nom, resultats });
console.log('[test navigateur] terminé : ' + ok + ' lisibles sur ' + Object.keys(resultats).length + ' testés, ' + (aTester.length - Object.keys(resultats).length) + ' non testés (budget).');
