/* Contrôle santé audio : studio puis platines pendant MINUTES (10 par défaut), avec mesures.
   Usage : npm run build && npm run audio-check   (rapide : MINUTES=1 npm run audio-check) */
import { createRequire } from 'node:module';
import { spawn, execSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(`${execSync('npm root -g').toString().trim()}/playwright`); }

const MINUTES = Number(process.env.MINUTES || 10);
const HALF = (MINUTES * 60 * 1000) / 2;
const PORT = 4188;
const BASE = `http://localhost:${PORT}`;
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`); };

try {
  for (let i = 0; i < 60; i++) { try { await fetch(BASE); break; } catch { await new Promise((r) => setTimeout(r, 250)); } }
  const browser = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await page.addInitScript({ path: new URL('./audio-probe.js', import.meta.url).pathname });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const snap = async (label) => {
    const s = await page.evaluate(() => window.__snap());
    const row = { vivants: s.live, sources: s.started - s.ended, pic: +s.peak.toFixed(3), depassements: s.overs, imagesLentes: s.slow, rendus: s.commits };
    console.log(`  ${label.padEnd(26)} ${JSON.stringify(row)}`);
    return s;
  };
  const busy = async (ms, fn) => { const end = Date.now() + ms; let i = 0; let last = Date.now(); const marks = [];
    while (Date.now() < end) { await fn(i++).catch(() => {}); await page.waitForTimeout(500); if (Date.now() - last > 30000) { last = Date.now(); marks.push(await snap(`… ${Math.round((Date.now() - end + ms) / 1000)} s`)); } }
    return marks; };

  // Accueil avec son, puis studio
  await page.goto(BASE);
  await page.waitForTimeout(1500);
  await page.click('.sound-btn').catch(() => {});
  await page.waitForTimeout(3000);
  await page.click('text=Ouvrir mon studio >> nth=0');
  await page.click('[data-style="drill"]');
  await page.waitForSelector('.play-btn.is-playing', { timeout: 8000 });
  const ctxInfo = await page.evaluate(() => ({ base: window.__m.ctxs[0]?.baseLatency, opts: window.__m.ctxOpts }));
  const marks = await busy(HALF, async (i) => {
    if (i % 4 === 0) await page.click(`[data-track="kick"] .pad >> nth=${(i * 3) % 16}`);
    if (i % 4 === 1) await page.keyboard.press(['q', 's', 'd', 'f', 'g'][i % 5]);
    if (i % 8 === 2) await page.click(`.chord >> nth=${i % 4}`);
  });
  const endStudio = await snap('studio fin');
  const ref = marks.length > 1 ? marks[Math.min(3, marks.length - 1)] : endStudio;
  await page.click('.play-btn');

  // Platines : fichier carré pleine échelle sur A et B, basses à fond, crossfader au centre
  const dir = mkdtempSync(join(tmpdir(), 'p4-audio-'));
  const wav = join(dir, 'carre-fort.wav');
  writeFileSync(wav, squareTrack(30));
  await page.click('.transport__nav >> text=DJ');
  await page.waitForSelector('.lib');
  await page.setInputFiles('.dj__files label:nth-of-type(1) input', wav);
  await page.setInputFiles('.dj__files label:nth-of-type(2) input', wav);
  await page.waitForFunction(() => [...document.querySelectorAll('.deck-play')].every((b) => !b.disabled), null, { timeout: 30000 });
  const djIdle = await snap('DJ chargé, à l’arrêt');
  for (const id of ['A', 'B']) { await page.focus(`.chan--${id} [aria-label="Basses"]`); for (let k = 0; k < 40; k++) await page.keyboard.press('ArrowUp'); }
  await page.locator('input[aria-label="Crossfader (A ↔ B)"]').fill('0.5');
  await page.click('.deck--A .deck-play');
  await page.click('.deck--B .deck-play');
  await busy(HALF, async (i) => { if (i % 10 === 0) await page.click(`.dj-pads button >> nth=${i % 8}`); });
  const end = await snap('DJ fin');
  await browser.close();

  check('Jamais au-dessus de 0 dB', end.overs === 0 && end.peak <= 0.99, `pic ${end.peak.toFixed(3)}, ${end.overs} dépassements`);
  check('Studio libéré sur la page DJ', djIdle.started - djIdle.ended < 100, `${djIdle.started - djIdle.ended} sources actives`);
  check('Mémoire stable', end.live <= ref.live * 1.2 && endStudio.live <= ref.live * 1.2, `réf ${ref.live}, fin studio ${endStudio.live}, fin DJ ${end.live} nœuds`);
  check('Latence jouable', ctxInfo.base <= 0.05, `${ctxInfo.base} s ${ctxInfo.opts}`);
  check('Aucune erreur JS', errors.length === 0, errors.slice(0, 3).join(' | '));
} finally {
  server.kill();
}
const failed = results.filter((r) => !r).length;
console.log(failed ? `\n${failed} contrôle(s) en échec.` : '\nSon sain.');
process.exit(failed ? 1 : 0);

/** WAV 44,1 kHz : onde carrée pleine échelle à 55 Hz (le pire cas pour la sortie). */
function squareTrack(seconds, sr = 44100) {
  const n = sr * seconds;
  const b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.floor(i / (sr / 110)) % 2 ? 32700 : -32700, 44 + i * 2);
  return b;
}
