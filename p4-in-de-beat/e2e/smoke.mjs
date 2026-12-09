/* Test de bout en bout : build servi par `vite preview`, piloté par Playwright. Usage : npm run build && npm run e2e */
import { createRequire } from 'node:module';
import { spawn, execSync } from 'node:child_process';
import { statSync, readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(`${execSync('npm root -g').toString().trim()}/playwright`); }

const PORT = 4179;
const URL = process.env.E2E_URL || `http://localhost:${PORT}`;
const server = process.env.E2E_URL ? { kill() {} } : spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const results = [];
let lastCheck = 'départ';
const check = (name, ok, detail = '') => { lastCheck = name; results.push(ok); console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`); };

try {
  await new Promise((r) => setTimeout(r, 2500));
  const browser = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  if (process.env.E2E_DEBUG) page.on('console', (m) => (m.text().startsWith('DEBUG') || m.type() === 'error') && console.log(m.text()));
  page.on('pageerror', (e) => { errors.push(e.message); if (process.env.E2E_DEBUG) console.log(`  [erreur après « ${lastCheck} »]\n${e.stack.split('\n').slice(0, 8).join('\n')}`); });

  await page.goto(URL);
  await page.waitForTimeout(1500);
  check('Accueil : titre', (await page.textContent('h1')).includes('Ton premier beat,'));
  check('Accueil : texte de fin', (await page.content()).includes('Gratuit, sans compte. Tes projets restent sur ton appareil.'));

  await page.click('text=Ouvrir mon studio >> nth=0');
  await page.waitForSelector('text=Choisis un style pour commencer');
  check('Premier lancement : 6 styles', (await page.$$('.style-card')).length === 6);

  await page.click('[data-style="drill"]');
  await page.waitForSelector('.play-btn.is-playing', { timeout: 5000 }).catch(() => {});
  check('Beat de départ lancé', await page.isVisible('.play-btn.is-playing'));

  const kickPad = page.locator('[data-track="kick"] .pad').nth(1);
  await kickPad.click();
  check('Kick modifié', (await kickPad.getAttribute('aria-pressed')) === 'true');
  await page.keyboard.press('Control+z');
  check('Annuler', (await kickPad.getAttribute('aria-pressed')) === 'false');
  await page.keyboard.press('Control+y');
  check('Refaire', (await kickPad.getAttribute('aria-pressed')) === 'true');

  await page.click('.chord >> nth=0');
  const label = await page.getAttribute('.grid__lane', 'aria-label');
  check('Accord en 1 clic : 3 notes dans le Synthé', label.includes('3 notes'), label);

  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), page.click('text=Exporter en WAV')]);
  const wavPath = await download.path();
  const size = statSync(wavPath).size;
  const pcm = new Int16Array(readFileSync(wavPath).buffer.slice(44));
  let peak = 0; for (let i = 0; i < pcm.length; i += 7) peak = Math.max(peak, Math.abs(pcm[i]));
  check('WAV non silencieux', peak > 2000, `crête ${peak}`);
  check('Export WAV', download.suggestedFilename().endsWith('.wav') && size > 100000, `${download.suggestedFilename()} ${(size / 1e6).toFixed(1)} Mo`);

  await page.waitForSelector('dialog.celebrate[open]', { timeout: 4000 }).catch(() => {});
  check('Célébration + leçon proposée', await page.isVisible('text=Leçon 1'));
  await page.click('text=Plus tard').catch(() => {});

  await page.waitForTimeout(1200); // laisse la sauvegarde auto passer
  await page.reload();
  await page.waitForSelector('[data-track="kick"]');
  check('Rechargement : projet restauré', (await page.locator('[data-track="kick"] .pad').nth(1).getAttribute('aria-pressed')) === 'true');

  check('Aucune erreur JS', errors.length === 0, errors.join(' | '));
  await browser.close();
} finally {
  server.kill();
}
const failed = results.filter((r) => !r).length;
console.log(failed ? `\n${failed} échec(s)` : '\nTout est vert.');
process.exit(failed ? 1 : 0);
