/* Vérifie le correctif Tone.js (audio/toneFixes.js) dans un vrai navigateur :
   1) une note relancée juste après la précédente garde sa hauteur (pas de son coupé) ;
   2) les oscillateurs usés sont bien libérés (pas de fuite mémoire). */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(`${execSync('npm root -g').toString().trim()}/playwright`); }
const here = (p) => new URL(p, import.meta.url).pathname;
const fix = readFileSync(here('../src/audio/toneFixes.js'), 'utf8').replace(/^export /gm, '');
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`); };

const browser = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc'] });
try {
  const page = await browser.newPage();
  await page.addInitScript({ path: here('./audio-probe.js') });
  await page.goto('about:blank');
  await page.addScriptTag({ path: here('../node_modules/tone/build/Tone.js') });
  await page.addScriptTag({ content: `${fix}\nreleaseUsedOscillators(Tone.Oscillator);` });

  const rms = await page.evaluate(async () => {
    await Tone.start();
    const osc = new Tone.Oscillator(220).toDestination();
    const an = Tone.getContext().createAnalyser();
    osc.connect(an);
    const t = Tone.now() + 0.1;
    osc.start(t).stop(t + 0.2);
    osc.start(t + 0.2); // nouvelle note pile quand l'ancienne s'arrête
    await new Promise((r) => setTimeout(r, 900));
    const d = new Float32Array(an.fftSize); an.getFloatTimeDomainData(d);
    osc.dispose();
    return Math.sqrt(d.reduce((s, v) => s + v * v, 0) / d.length);
  });
  check('La note relancée garde sa hauteur', rms > 0.3, `niveau ${rms.toFixed(3)}`);

  const kept = await page.evaluate(async () => {
    const before = window.__m.liveKinds.createOscillator || 0;
    const osc = new Tone.Oscillator(330).toDestination();
    const t = Tone.now() + 0.05;
    for (let i = 0; i < 30; i++) osc.start(t + i * 0.05).stop(t + i * 0.05 + 0.03);
    await new Promise((r) => setTimeout(r, 2500));
    const s = await window.__snap();
    return s.liveKinds.createOscillator - before;
  });
  check('Oscillateurs usés libérés', kept <= 3, `${kept} gardés sur 30 notes`);
} finally { await browser.close(); }
console.log(results.every(Boolean) ? '\nCorrectif Tone OK.' : `\n${results.filter((r) => !r).length} contrôle(s) en échec.`);
process.exit(results.every(Boolean) ? 0 : 1);
