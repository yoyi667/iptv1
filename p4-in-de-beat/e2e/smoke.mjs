/* Test de bout en bout : build servi par `vite preview`, piloté par Playwright. Usage : npm run build && npm run e2e */
import { createRequire } from 'node:module';
import { spawn, execSync } from 'node:child_process';
import { statSync, readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(`${execSync('npm root -g').toString().trim()}/playwright`); }

const PORT = 4179;
const URL = process.env.E2E_URL || `http://localhost:${PORT}`;
const server = process.env.E2E_URL ? { kill() {} } : spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const results = [];
let lastCheck = 'départ';
const check = (name, ok, detail = '') => { lastCheck = name; results.push(ok); console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`); };

try {
  for (let i = 0; i < 60; i++) { try { await fetch(URL); break; } catch { await new Promise((r) => setTimeout(r, 250)); } }
  const browser = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true, permissions: ['microphone'] });
  // Faux contrôleur MIDI : le test envoie ses messages avec window.__midi([status, d1, d2]).
  await ctx.addInitScript(() => {
    const input = { name: 'Contrôleur test', onmidimessage: null };
    window.__midi = (data) => input.onmidimessage?.({ data: new Uint8Array(data) });
    navigator.requestMIDIAccess = async () => ({ inputs: new Map([['t', input]]), onstatechange: null });
  });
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

  await page.click('.arrange__name >> text=Synthé');
  check('Arrangement : clic sur une piste ouvre son éditeur', await page.isVisible('.grid__lane'));
  await page.click('.chord >> nth=0');
  const label = await page.getAttribute('.grid__lane', 'aria-label');
  check('Accord en 1 clic : 3 notes dans le Synthé', label.includes('3 notes'), label);

  // V5 S3 : outils d'édition de la grille
  const count = async () => Number((await page.getAttribute('.grid__lane', 'aria-label')).match(/(\d+) notes/)[1]);
  const lane = await page.locator('.grid__lane').boundingBox();
  const top = (await page.locator('.grid').boundingBox()).y + 8;
  const n0 = await count();
  const sweep = async (from, to) => { await page.mouse.move(lane.x + lane.width * from, top); await page.mouse.down(); for (let f = from; f <= to; f += 0.04) await page.mouse.move(lane.x + lane.width * f, top, { steps: 2 }); await page.mouse.up(); };
  await page.click('.tool[title^="Pinceau"]');
  await sweep(0.5, 0.97);
  const n1 = await count();
  check('Pinceau : une suite de notes peinte', n1 >= n0 + 3, `${n0} → ${n1}`);
  await page.click('.tool[title^="Gomme"]');
  await sweep(0.49, 0.99);
  check('Gomme : notes effacées en glissant', (await count()) === n0, `${await count()}`);
  await page.click('.tool[title^="Découper"]');
  await page.locator('.grid__lane .note:not(.note--ghost)').first().scrollIntoViewIfNeeded();
  const first = await page.locator('.grid__lane .note:not(.note--ghost)').first().boundingBox();
  await page.mouse.click(first.x + first.width / 2, first.y + first.height / 2);
  check('Découper : la note est coupée en deux', (await count()) === n0 + 1);
  await page.click('.tool[title^="Muet"]');
  const half = page.locator('.grid__lane .note:not(.note--ghost)').first();
  await half.scrollIntoViewIfNeeded();
  const hb = await half.boundingBox();
  await page.mouse.click(hb.x + 4, hb.y + hb.height / 2);
  check('Muet : note rendue muette', (await page.$$('.note.is-muted')).length === 1);
  const nBefore = await count();
  await page.click('.tool[title^="Écouter"]');
  await page.locator('.note[data-note]').first().click();
  check('Outil Écouter : la note s’allume sans rien changer', (await page.locator('.note.is-heard').count()) === 1 && (await count()) === nBefore);
  await page.click('.tool[title^="Sélection"]');
  await page.focus('.grid__lane');
  await page.keyboard.press('Control+a');
  check('Sélection : tout sélectionner', (await page.textContent('.inspector__what')).includes(`${n0 + 1} notes`));
  await page.locator('.inspector__vel input').fill('0.3');
  check('Inspecteur : vélocité réglée', (await page.textContent('.inspector__vel output')) === '30');
  await page.keyboard.press('Escape');
  await page.click('.tool[title^="Crayon"]');
  const taps = [];
  for (let i = 0; i < 4; i++) { await page.click('.lcd__tap'); taps.push(Date.now()); await page.waitForTimeout(500); }
  const expected = 60000 / ((taps[3] - taps[0]) / 3);
  const tapped = Number(await page.inputValue('.lcd__bpm input'));
  check('Tap tempo : suit le rythme tapé', Math.abs(tapped - expected) < 6, `${tapped} pour ~${expected.toFixed(1)}`);

  // --- V5 S5 : panneau Info au survol ---
  await page.hover('.lcd__tap');
  const infoTap = await page.textContent('.infobar');
  check('Info : explique le bouton survolé + leçon liée', infoTap.includes('Tap tempo') && infoTap.includes('Leçon : Le tempo'), infoTap.slice(0, 80));
  await page.hover('.transport [aria-label^="Annuler"]');
  check('Info : bouton sans fiche → son libellé', (await page.textContent('.infobar')).includes('Annuler'));
  await page.click('[aria-label="Niveau d’affichage"] button:has-text("Avancé")');
  check('Info : cachée en mode Avancé', (await page.locator('.infobar').count()) === 0);
  await page.click('[aria-label="Niveau d’affichage"] button:has-text("Débutant")');

  // --- V5 S3b : automation ---
  await page.click('.vel__pick button[aria-label="Automation du volume"]');
  check('Automation : ligne vide expliquée', await page.isVisible('.auto__empty'));
  const al = await page.locator('.auto').boundingBox();
  await page.mouse.move(al.x + 4, al.y + al.height * 0.9);
  await page.mouse.down();
  await page.mouse.move(al.x + al.width * 0.5, al.y + al.height * 0.2, { steps: 8 });
  await page.mouse.up();
  check('Automation : courbe dessinée (16 points)', (await page.$$('.auto__dot')).length === 16);
  check('Automation : repère sur Vol.', await page.isVisible('.vel__pick button.has-curve'));
  await page.focus('.auto');
  const v0 = Number(await page.getAttribute('.auto', 'aria-valuenow'));
  await page.keyboard.press('ArrowUp');
  check('Automation : flèche haut monte le point', Number(await page.getAttribute('.auto', 'aria-valuenow')) > v0);
  await page.click('.vel__clear');
  check('Automation : courbe effacée', await page.isVisible('.auto__empty'));
  // --- V5 S3d : automation des effets et du tempo ---
  await page.click('.vel__pick button[aria-label="Automation de la reverb"]');
  const rl = await page.locator('.auto').boundingBox();
  await page.mouse.move(rl.x + 4, rl.y + rl.height * 0.8);
  await page.mouse.down();
  await page.mouse.move(rl.x + rl.width * 0.9, rl.y + rl.height * 0.1, { steps: 8 });
  await page.mouse.up();
  check('S3d : courbe de reverb dessinée', await page.isVisible('.vel__pick button[aria-label="Automation de la reverb"].has-curve'));
  await page.click('.vel__pick button[aria-label="Automation du tempo (tout le morceau)"]');
  const base = Number(await page.inputValue('[aria-label="BPM (vitesse)"]'));
  await page.focus('.auto');
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowUp');
  const tempoTxt = (await page.getAttribute('.auto', 'aria-valuetext')) || '';
  check('S3d : courbe de tempo en BPM, plus vite', tempoTxt.endsWith('BPM') && parseFloat(tempoTxt) > base, `${base} → ${tempoTxt}`);
  await page.click('.play-btn');
  await page.waitForTimeout(1200);
  await page.click('.play-btn');
  await page.click('.vel__clear');
  check('S3d : courbe de tempo effacée', await page.isVisible('.auto__empty'));
  // V5 S5b : armer l'automation (A) et écrire la courbe en jouant
  await page.click('.vel__pick button[aria-label="Automation du filtre"]');
  await page.click('.autow__arm');
  if (!(await page.isVisible('.play-btn.is-playing'))) await page.click('.play-btn');
  await page.waitForTimeout(400);
  await page.locator('.autow__range').fill('0.2');
  await page.waitForTimeout(300);
  if (await page.isVisible('.play-btn.is-playing')) await page.click('.play-btn');
  check('S5b : courbe du filtre écrite en jouant', await page.isVisible('.vel__pick button[aria-label="Automation du filtre"].has-curve'));
  await page.click('.vel__clear');
  await page.click('.vel__pick button[aria-label="Force des notes"]');
  await page.click('.vel__pick button[aria-label="Automation de la reverb"]');
  await page.click('.vel__clear');
  await page.click('.vel__pick button[aria-label="Force des notes"]');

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

  // V4 : exports avancés
  await page.click('.split-btn__more');
  const [mid] = await Promise.all([page.waitForEvent('download'), page.click('text=Notes en MIDI')]);
  const { Midi } = require('@tonejs/midi');
  const midi = new Midi(readFileSync(await mid.path()));
  const drums = midi.tracks.find((t) => t.channel === 9);
  check('Export MIDI : batterie + instruments', mid.suggestedFilename().endsWith('.mid') && drums?.notes.length > 0 && midi.tracks.length >= 3, midi.tracks.map((t) => `${t.name}:${t.notes.length}`).join(' '));
  await page.click('.split-btn__more');
  const [zip] = await Promise.all([page.waitForEvent('download', { timeout: 150000 }), page.click('text=Pistes séparées')]);
  const files = Object.keys(require('fflate').unzipSync(readFileSync(await zip.path())));
  check('Export pistes séparées (.zip)', files.includes('01-kick.wav') && files.includes('mix.wav') && files.includes('LISEZ-MOI.txt') && files.length >= 6, files.join(' '));

  await page.waitForTimeout(1200); // laisse la sauvegarde auto passer
  await page.reload();
  await page.waitForSelector('[data-track="kick"]');
  check('Rechargement : projet restauré', (await page.locator('[data-track="kick"] .pad').nth(1).getAttribute('aria-pressed')) === 'true');

  // --- V2 ---
  await page.click('.timeline >> text=Morceau');
  check('Morceau : 6 blocs', (await page.$$('.block:not(.block--add)')).length === 6);
  const clip = page.locator('.arrange__lane button[aria-label^="Piano dans"]').nth(1);
  const was = await clip.getAttribute('aria-pressed');
  await clip.click();
  check('Bloc par piste : un clic l’inverse', (await clip.getAttribute('aria-pressed')) !== was);
  await clip.click();
  check('Bloc par piste : un 2e clic le remet', (await clip.getAttribute('aria-pressed')) === was);
  await page.click('.dock__tab >> text=Mixage');
  check('Mixage vertical en dB', (await page.textContent('.strip__db')).includes('dB'));
  await page.click('[aria-label="Effets Synthé"]');
  await page.click('.fx button.toggle:has-text("Compresseur")');
  check('Effets : compresseur allumé', (await page.getAttribute('.fx button.toggle:has-text("Compresseur")', 'aria-pressed')) === 'true');
  await page.locator('.fx__slider:has-text("Flanger") input').fill('0.5');
  check('Effets : flanger à 50 %', (await page.textContent('.fx__slider:has-text("Flanger") output')).includes('50'));
  await page.click('.fx .segmented button:has-text("Avant")');
  check('Avant / Après', (await page.getAttribute('.fx .segmented button:has-text("Avant")', 'aria-pressed')) === 'true');
  // V5 S5c : volume général et hauteur générale
  const hK = page.locator('.master .knob__dial[aria-label="Hauteur"]');
  await hK.focus();
  for (let k = 0; k < 4; k++) await page.keyboard.press('ArrowUp');
  const hTxt = await hK.getAttribute('aria-valuetext');
  check('S5c : hauteur générale montée', hTxt.startsWith('+'), hTxt);
  await hK.dblclick();
  check('S5c : double-clic = hauteur d’origine', (await hK.getAttribute('aria-valuetext')) === '0 demi-ton');
  const vK = page.locator('.master .knob__dial[aria-label="Volume"]');
  await vK.focus();
  await page.keyboard.press('ArrowDown');
  check('S5c : volume général baissé', (await vK.getAttribute('aria-valuetext')).startsWith('−'), await vK.getAttribute('aria-valuetext'));
  await vK.dblclick();
  // V5 S5a : pan rond, bouton R et enregistrement en jouant
  const panK = page.locator('.strip .knob__dial[aria-label="Panoramique Synthé"]');
  await panK.focus();
  for (let k = 0; k < 4; k++) await page.keyboard.press('ArrowLeft');
  const panTxt = await panK.getAttribute('aria-valuetext');
  check('S5a : pan rond vers la gauche', panTxt.startsWith('G'), panTxt);
  await panK.dblclick();
  check('S5a : double-clic = pan au centre', (await panK.getAttribute('aria-valuetext')) === 'Centre');
  await page.click('.arrange__head [aria-label="Armer Synthé pour enregistrer"]');
  check('S5a : piste armée (REC)', await page.isVisible('.keys__rec'));
  const r0 = await count();
  await page.click('.play-btn');
  await page.waitForTimeout(500);
  for (const key of ['KeyG', 'KeyH', 'KeyJ']) { await page.keyboard.down(key); await page.waitForTimeout(260); await page.keyboard.up(key); await page.waitForTimeout(120); }
  await page.click('.play-btn');
  check('S5a : notes jouées enregistrées dans la piste', (await count()) >= r0 + 3, `${r0} → ${await count()}`);
  await page.click('.arrange__head [aria-label="Armer Synthé pour enregistrer"]');
  // V5 S5f : menus texte, boutons de vue, clavier flottant, vue détail des effets
  check('S5f : 7 menus texte', (await page.locator('.menubar__btn').count()) === 7);
  await page.click('.menubar__btn:has-text("Vue")');
  await page.click('.menubar__item:has-text("Effets de la piste")');
  check('S5f : Vue → Effets ouvre la vue détail', (await page.getAttribute('#dock-tab-fx', 'aria-selected')) === 'true' && await page.isVisible('.fxdetail .fx'));
  await page.focus('.menubar__btn:has-text("Fichier")');
  await page.keyboard.press('ArrowDown');
  const firstItem = await page.evaluate(() => document.activeElement?.textContent);
  await page.keyboard.press('ArrowRight');
  const editOpen = await page.getAttribute('.menubar__btn:has-text("Édition")', 'aria-expanded');
  await page.keyboard.press('Escape');
  check('S5f : menus au clavier (flèches, Échap)', firstItem.includes('Mes projets') && editOpen === 'true' && (await page.locator('.menubar__pop').count()) === 0, firstItem);
  await page.click('[aria-label="Zone du bas : éditeurs, mixage, effets"]');
  const dockGone = (await page.locator('.dock').count()) === 0;
  await page.click('[aria-label="Zone du bas : éditeurs, mixage, effets"]');
  check('S5f : bouton de vue masque puis remet la zone du bas', dockGone && await page.isVisible('.dock'));
  await page.click('.menubar__btn:has-text("Vue")');
  await page.click('.menubar__item:has-text("Clavier flottant")');
  const win = page.locator('.floatwin');
  const b0 = await win.boundingBox();
  const barBox = await page.locator('.floatwin__title').boundingBox();
  await page.mouse.move(barBox.x + 20, barBox.y + 5); await page.mouse.down(); await page.mouse.move(barBox.x - 180, barBox.y - 120, { steps: 6 }); await page.mouse.up();
  const b1 = await win.boundingBox();
  check('S5f : clavier détaché et déplacé', b1 && b1.x < b0.x - 100 && b1.y < b0.y - 60, `${Math.round(b0.x)},${Math.round(b0.y)} → ${Math.round(b1.x)},${Math.round(b1.y)}`);
  await page.click('.floatwin [aria-label="Rattacher le clavier en bas"]');
  check('S5f : clavier rattaché', (await page.locator('.floatwin').count()) === 0);
  await page.click('.menubar__btn:has-text("Aide")');
  await page.click('.menubar__item:has-text("Raccourcis clavier")');
  check('S5f : raccourcis clavier', await page.isVisible('.shortcuts >> text=Lecture / arrêt'));
  await page.keyboard.press('Escape');
  await page.click('.dock__tab >> text=Éditeur');
  // V5 S5g : navigateur — projet actuel, favoris, récents
  check('S5g : navigateur montre le projet actuel', (await page.textContent('.browser__meta')).includes('BPM'));
  await page.click('.browser [aria-label="Ajouter Harpe aux favoris"]');
  const favGroup = page.locator('.browser__group', { hasText: 'Favoris' });
  check('S5g : étoile → instrument dans les favoris', (await favGroup.locator('.browser__item:has-text("Harpe")').count()) === 1);
  await page.click('.browser__group:has-text("Favoris") [aria-label="Retirer Harpe des favoris"]');
  check('S5g : favori retiré', (await favGroup.locator('.browser__item:has-text("Harpe")').count()) === 0);
  await page.click('.idea-btn');
  await page.click('#idea-pop >> text=Des accords');
  check('Idée : accords proposés', /→/.test(await page.textContent('.idea-pop__result')));
  await page.keyboard.press('Escape');
  await page.click('.dock__tab >> text=Éditeur');
  await page.click('.dock__switch button:has-text("Mélodie")');
  await page.click('[aria-label="Ajouter un instrument"]');
  await page.click('#add-track >> text=Violoncelle');
  check('Instrument ajouté', (await page.getAttribute('.grid__lane', 'aria-label')).includes('Violoncelle'));

  await page.goto(`${URL}/instruments/piano`);
  await page.waitForSelector('.bigpiano');
  // --- V5 S6 : instruments en grand ---
  check('Piano en grand : 3 octaves par défaut', (await page.locator('.bigpiano__white').count()) === 22);
  await page.click('[aria-label="Nombre d’octaves affichées"] button:has-text("7 oct.")');
  check('Piano en grand : 7 octaves', (await page.locator('.bigpiano__white').count()) === 50);
  await page.click('[aria-label="Noms des notes"] button:has-text("C D E")');
  check('Noms des notes : C D E', (await page.getAttribute('.bigpiano__white >> nth=0', 'aria-label')) === 'C1');
  await page.click('[aria-label="Noms des notes"] button:has-text("Do Ré Mi")');
  const zone0 = await page.textContent('.keys__oct span');
  await page.keyboard.press('KeyX');
  check('Touche X : octave plus aiguë', zone0.includes('Do4') && (await page.textContent('.keys__oct span')).includes('Do5'), await page.textContent('.keys__oct span'));
  await page.keyboard.press('KeyZ');
  for (const k of ['KeyA', 'KeyD', 'KeyG']) { await page.keyboard.press(k); await page.waitForTimeout(80); }
  check('Instrument : exercice réussi au clavier', await page.isVisible('.ex__done'));
  await page.click('text=Utiliser dans le studio');
  await page.waitForSelector('.grid__lane');
  check('Instrument envoyé au studio', (await page.getAttribute('.grid__lane', 'aria-label')).includes('Piano'));
  check('Studio : clavier avec lettres du PC', (await page.locator('.keys .bigpiano kbd').count()) === 17);
  await page.goto(`${URL}/instruments/drums`);
  await page.waitForSelector('.pads--16');
  check('Pads 4×4 : 16 pads', (await page.locator('.pads--16 .drum-pad').count()) === 16);
  await page.keyboard.press('Digit1');
  await page.waitForTimeout(150);
  check('Pads 4×4 : touche 1 = Kick (exercice avance)', await page.isVisible('.ex__steps li.is-ok'));
  await page.goto(`${URL}/instruments/violin`);
  await page.waitForSelector('.neck', { timeout: 10000 }).catch(() => {});
  check('Violon : manche sans frettes', await page.isVisible('.neck--fretless'));

  await page.goto(`${URL}/apprendre/tempo`);
  await page.click('text=Faire l’exercice dans le studio');
  await page.waitForSelector('.lesson-banner');
  await page.waitForSelector('.lcd__cell--bpm.is-guide', { timeout: 2000 }).catch(() => {});
  check('Leçon : l’outil de l’étape est allumé', await page.isVisible('.lcd__cell--bpm.is-guide'));
  await page.fill('.lcd__bpm input', '100');
  await page.waitForSelector('.lesson-banner.is-done', { timeout: 3000 }).catch(() => {});
  check('Leçon : exercice validé dans le studio', await page.isVisible('.lesson-banner.is-done'));

  // --- V5 S7 : leçons en données, 4 niveaux, test à 80 % ---
  await page.goto(`${URL}/apprendre/mesure`);
  await page.click('text=Faire l’exercice dans le studio');
  await page.waitForSelector('.lesson-steps');
  await page.click('[title^="Métronome"]');
  await page.waitForTimeout(200);
  check('Étapes guidées : étape 1 cochée, étape 2 en cours', (await page.locator('.lesson-steps li.is-ok').count()) === 1 && (await page.locator('.lesson-steps li.is-now').count()) === 1);
  await page.goto(`${URL}/apprendre`);
  await page.waitForSelector('.level');
  check('Apprendre : 4 niveaux, le 2e verrouillé', (await page.locator('.level').count()) === 4 && (await page.locator('.level >> nth=1').getAttribute('class')).includes('is-locked'));
  await page.goto(`${URL}/apprendre/test/debutant`);
  await page.waitForSelector('.test__questions');
  for (const [q, a] of [[1, 3], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 1]]) await page.click(`.test__questions > li:nth-child(${q}) .quiz__opt:nth-child(${a})`);
  await page.click('text=Voir ma note');
  const pct = await page.textContent('.test__pct');
  check('Test Débutant : 7/7 sans l’exercice = 88 %, réussi', pct.includes('88 %'), pct.trim());
  await page.click('text=Voir les niveaux');
  await page.waitForSelector('.level');
  check('Test réussi : niveau 2 ouvert', !(await page.locator('.level >> nth=1').getAttribute('class')).includes('is-locked'));
  await page.waitForTimeout(300);
  await page.reload();
  await page.waitForSelector('.level');
  await page.waitForTimeout(300);
  check('Test réussi : gardé après rechargement', !(await page.locator('.level >> nth=1').getAttribute('class')).includes('is-locked'));

  // --- V5 S8 : mode entraînement (notes qui descendent, mode attente, score) ---
  await page.goto(`${URL}/apprendre`);
  await page.waitForSelector('.levels');
  await page.click('a:has-text("S’entraîner au piano")');
  await page.waitForSelector('.train-row');
  check('Entraînement : au moins 10 morceaux', (await page.locator('.train-row').count()) >= 10);
  await page.click('.train-row >> text=Au clair de la lune');
  await page.waitForSelector('canvas.train-stage');
  await page.click('button:has-text("Écouter la démo")');
  await page.waitForTimeout(3300);
  check('Entraînement : démo animée (touches allumées)', (await page.locator('.train-hud').textContent()).includes('Démo') && (await page.locator('.bigpiano .is-lit').count()) > 0);
  await page.click('button:has-text("Arrêter la démo")');
  await page.click('.train-toggle >> text=Mode attente');
  await page.click('.train-controls__main button:has-text("Jouer")');
  await page.waitForTimeout(3000); // décompte : 4 temps à 90 BPM
  const KEY = { 60: 'KeyA', 62: 'KeyS', 64: 'KeyD' };
  const lune = [60, 60, 60, 62, 64, 62, 60, 64, 62, 62, 60];
  for (const n of [...lune, ...lune]) { await page.keyboard.press(KEY[n]); await page.waitForTimeout(70); }
  await page.waitForSelector('.train-result', { timeout: 8000 }).catch(() => {});
  const res = (await page.locator('.train-result').textContent().catch(() => '')) ?? '';
  check('Entraînement : mode attente joué juste = 100 %', res.includes('100 %') && res.includes('22 notes justes sur 22'), res.slice(0, 90));
  check('Entraînement : pas de record en mode attente', res.includes('Pour un record'));

  // --- V5 S9 : leçons du niveau Débutant (données) ---
  await page.goto(`${URL}/apprendre/notes-piano`);
  await page.waitForSelector('.lesson__body');
  check('Leçon notes du piano : lien vers l’entraînement', (await page.locator('a[href="/apprendre/entrainement/gamme-do"]').count()) === 1);
  await page.goto(`${URL}/apprendre/muet-solo`);
  await page.click('text=Faire l’exercice dans le studio');
  await page.waitForSelector('.lesson-steps');
  await page.waitForTimeout(900);
  check('Muet / solo : le bouton M de la basse est allumé', (await page.locator('[aria-label="Muet Basse 808"].is-guide').count()) === 1);
  await page.click('[aria-label="Muet Basse 808"]');
  await page.waitForTimeout(900);
  check('Muet / solo : étape 1 cochée, puis le S du piano allumé', (await page.locator('.lesson-steps li.is-ok').count()) === 1 && (await page.locator('[aria-label="Solo Piano"].is-guide').count()) === 1);
  await page.click('[aria-label="Solo Piano"]');
  await page.waitForTimeout(600);
  check('Muet / solo : exercice réussi', (await page.locator('.lesson-banner__ok').count()) === 1);

  // --- V5 S10 : leçons du niveau Intermédiaire ---
  await page.goto(`${URL}/apprendre/pont-entrees`);
  await page.click('text=Faire l’exercice dans le studio');
  await page.waitForSelector('.lesson-steps');
  await page.waitForTimeout(900);
  check('Pont : le menu « + Bloc » est allumé', (await page.locator('[aria-label="Ajouter un bloc"].is-guide').count()) === 1);
  await page.selectOption('[aria-label="Ajouter un bloc"]', 'pont');
  await page.waitForTimeout(900);
  check('Pont : étape 1 cochée, puis les parties d’un bloc allumées', (await page.locator('.lesson-steps li.is-ok').count()) === 1 && (await page.locator('.block__parts.is-guide').count()) === 1);
  await page.click('.block__parts >> nth=0 >> button >> nth=0');
  await page.waitForTimeout(600);
  check('Pont : exercice réussi', (await page.locator('.lesson-banner__ok').count()) === 1);
  await page.goto(`${URL}/apprendre/automation`);
  await page.click('text=Faire l’exercice dans le studio');
  await page.waitForSelector('.lesson-banner'); // une seule étape : pas de liste
  await page.waitForTimeout(900);
  check('Automation : le bouton Mélodie est allumé (outil caché)', (await page.locator('[data-tool="notes"].is-guide').count()) === 1);
  await page.click('[data-tool="notes"]');
  await page.waitForTimeout(900);
  check('Automation : puis le bouton Filtre', (await page.locator('[aria-label="Automation du filtre"].is-guide').count()) === 1);
  await page.click('[aria-label="Automation du filtre"]');
  await page.focus('[role="slider"][aria-label^="Automation Filtre"]');
  for (let i = 0; i < 8; i += 1) await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(700);
  check('Automation : courbe dessinée au clavier, exercice réussi', (await page.locator('.lesson-banner__ok').count()) === 1);
  // --- V5 S11 : leçons du niveau Avancé ---
  await page.goto(`${URL}/apprendre/swing`);
  await page.click('text=Faire l’exercice dans le studio');
  await page.waitForSelector('.lesson-banner');
  await page.waitForTimeout(900);
  check('Swing : le choix Débutant / Avancé est allumé (curseur caché)', (await page.locator('[aria-label="Niveau d’affichage"].is-guide').count()) === 1);
  await page.click('[aria-label="Niveau d’affichage"] >> text=Avancé');
  await page.waitForTimeout(900);
  check('Swing : puis le curseur Swing', (await page.locator('.swing input.is-guide').count()) === 1);
  await page.fill('.swing input', '0.3');
  await page.waitForTimeout(700);
  check('Swing : 60 %, exercice réussi', (await page.locator('.lesson-banner__ok').count()) === 1);
  await page.click('[aria-label="Niveau d’affichage"] >> text=Débutant');

  // --- V5 S12 : leçons du niveau Expert ---
  await page.goto(`${URL}/apprendre/tresillo`);
  await page.click('text=Faire l’exercice dans le studio');
  await page.waitForSelector('.lesson-banner');
  await page.waitForTimeout(900);
  check('Tresillo : la boîte à rythmes est allumée', (await page.locator('.drum__steps.is-guide').count()) === 1);
  for (const c of [1, 4, 7, 9, 12, 15]) await page.click(`[aria-label="Percu, case ${c}"]`);
  await page.waitForTimeout(700);
  check('Tresillo : 3-3-2 posé, exercice réussi', (await page.locator('.lesson-banner__ok').count()) === 1);
  await page.goto(`${URL}/apprendre/tonalite`);
  await page.waitForSelector('.lesson__body');
  check('Leçon tonalité : lien vers Frère Jacques', (await page.locator('a[href="/apprendre/entrainement/frere-jacques"]').count()) === 1);
  await page.goto(`${URL}/decortiquer/drill`);
  await page.click('.layer__play >> nth=0');
  await page.waitForTimeout(600);
  check('Décortiquer : lecture couche 1', (await page.getAttribute('.layer__play >> nth=0', 'aria-pressed')) === 'true');

  // --- V3 : cabine ---
  await page.goto(`${URL}/studio`);
  await page.waitForSelector('.transport');
  await page.click('.timeline >> text=Boucle');
  await page.click('.transport button:has-text("Cabine")');
  await page.click('text=Activer le micro');
  await page.waitForSelector('.mic-level', { timeout: 5000 }).catch(() => {});
  check('Cabine : micro activé', await page.isVisible('.mic-level'));
  await page.click('.cabin .segmented button:has-text("1 boucle")');
  await page.click('text=Enregistrer une prise');
  await page.waitForSelector('.takes li', { timeout: 40000 }).catch(() => {});
  check('Cabine : prise enregistrée', (await page.$$('.takes li')).length === 1);
  await page.click('.dock__tab >> text=Mixage');
  check('Cabine : piste Voix au mixage', await page.isVisible('.strip:has-text("Voix")'));
  // --- V5 S3e : vocoder sur la voix ---
  await page.click('.strip:has-text("Voix") .ms--fx');
  const voc = page.locator('.fx__row--voc input[type="range"]');
  await voc.focus();
  await page.keyboard.press('End');
  check('S3e : vocoder réglé à fond, piste porteuse choisie', (await voc.inputValue()) === '1' && (await page.locator('.fx__row--voc option').count()) >= 1);
  await page.click('.play-btn');
  await page.waitForTimeout(1500);
  await page.click('.play-btn');
  await voc.focus();
  await page.keyboard.press('Home');
  await page.click('.strip:has-text("Voix") .ms--fx');
  await page.click('.dock__tab >> text=Éditeur');
  await page.click('text=Enregistrer mon tag');
  await page.waitForTimeout(1600);
  await page.click('.cabin button:has-text("Arrêter")');
  await page.waitForSelector('.cabin__tag', { timeout: 8000 }).catch(() => {});
  check('Tag producteur enregistré et placé au début', (await page.getAttribute('.cabin__tag .toggle', 'aria-pressed').catch(() => null)) === 'true');

  // --- V3 : DJ ---
  const dir = mkdtempSync(join(tmpdir(), 'p4-'));
  const wav = join(dir, 'clics-128.wav');
  writeFileSync(wav, withArtist(clickTrack(128, 20), 'DJ Test'));
  await page.click('.transport__nav >> text=DJ');
  await page.waitForSelector('.lib tbody tr');
  await page.click('.lib tbody tr [aria-label^="Charger"] >> nth=0');
  await page.waitForFunction(() => !document.querySelector('.deck--A .deck-play').disabled, null, { timeout: 60000 }).catch(() => {});
  check('DJ : instru chargée sur A', !(await page.isDisabled('.deck--A .deck-play')));
  await page.setInputFiles('.dj__files label:nth-of-type(2) input', wav);
  await page.waitForFunction(() => !document.querySelector('.deck--B .deck-play').disabled, null, { timeout: 30000 }).catch(() => {});
  const bpmB = await page.textContent('.deck--B .deck__bpm');
  check('DJ : BPM auto du fichier', bpmB.startsWith('128'), bpmB);
  check('DJ S4c : tonalité cherchée pour le fichier', ((await page.textContent('.deck--B .deck__key').catch(() => '')) || '').length > 2);
  // --- V5 S5h : artiste, pistes séparées, playlists ---
  check('DJ S5h : artiste du fichier affiché', ((await page.textContent('.deck--B .deck__artist').catch(() => '')) || '') === 'DJ Test');
  await page.click('.deck--A .stem >> nth=0');
  await page.waitForFunction(() => document.querySelector('.deck--A .stem')?.getAttribute('aria-pressed') === 'false', null, { timeout: 60000 }).catch(() => {});
  check('DJ S5h : batterie coupée (vraies pistes de l’instru)', (await page.getAttribute('.deck--A .stem >> nth=0', 'aria-pressed')) === 'false' && (await page.textContent('.deck--A .deck__stemnote')).includes('Vraies pistes'));
  await page.click('.deck--A .stem >> nth=0');
  await page.click('.deck--B .stem >> nth=1');
  check('DJ S5h : fichier, basse coupée (approché)', (await page.getAttribute('.deck--B .stem >> nth=1', 'aria-pressed')) === 'false' && (await page.textContent('.deck--B .deck__stemnote')).includes('Approché'));
  await page.click('.deck--B .stem >> nth=1');
  await page.click('.lib__tabs button:has-text("Playlists")');
  await page.fill('.pl__new input', 'Soirée');
  await page.click('.pl__new button');
  await page.click('.lib__tabs button:has-text("Mes instrus")');
  await page.click('.lib tbody tr [aria-label*="à la playlist"] >> nth=0');
  await page.click('.lib__tabs button:has-text("Playlists")');
  check('DJ S5h : playlist créée avec une instru', (await page.locator('.pl .lib tbody tr').count()) === 1 && (await page.textContent('.pl select')).includes('Soirée'));
  await page.click('.lib__tabs button:has-text("Mes instrus")');
  // --- V5 S4 ---
  check('DJ S4 : tonalité affichée sur A', ((await page.textContent('.deck--A .deck__key').catch(() => '')) || '').length > 2);
  check('DJ S4 : bibliothèque en colonnes (BPM, tonalité)', /\d/.test(await page.textContent('.lib tbody tr td.lib__c-bpm')) && (await page.textContent('.lib tbody tr td.lib__c-key')) !== '—');
  await page.fill('.lib__search input', 'zzz');
  check('DJ S4 : recherche sans résultat expliquée', await page.isVisible('text=Rien ne correspond'));
  await page.fill('.lib__search input', '');
  await page.click('.lib th button:has-text("BPM")');
  check('DJ S4 : tri par BPM', (await page.getAttribute('.lib th[aria-sort="ascending"]', 'class')) === 'lib__c-bpm');
  await page.click('.lib__tabs button:has-text("Historique")');
  check('DJ S4 : historique (instru + fichier)', (await page.$$('.lib tbody tr')).length >= 2);
  await page.click('.lib__tabs button:has-text("Mes instrus")');
  const gainKnob = page.locator('.chan--A [aria-label^="Gain"]').first();
  await gainKnob.focus();
  await page.keyboard.press('ArrowUp');
  check('DJ S4 : gain de la voie A', /\+\d/.test((await gainKnob.getAttribute('aria-valuetext')) ?? ''), await gainKnob.getAttribute('aria-valuetext'));
  const wav120 = join(dir, 'clics-120.wav');
  writeFileSync(wav120, clickTrack(120, 20));
  await page.setInputFiles('.dj__files label:nth-of-type(1) input', wav120);
  await page.waitForFunction(() => document.querySelector('.deck--A .deck__title b').textContent === 'clics-120', null, { timeout: 30000 }).catch(() => {});
  await page.click('.deck--A .deck-play');
  await page.click('.deck--B .deck-play');
  await page.click('.deck--B .sync-btn');
  const [ta, tb] = [await page.textContent('.deck--A .deck__bpm'), await page.textContent('.deck--B .deck__bpm')];
  check('DJ : SYNC', ta === tb, `${ta} / ${tb}`);
  await page.hover('.deck--B .sync-btn');
  check('DJ : panneau Info au survol', (await page.textContent('.infobar')).includes('SYNC'));
  await page.click('.deck--A [aria-label^="Mode des pads"] button:has-text("Boucles")');
  await page.click('.deck--A .pads8 button[aria-label="Boucle de 4 temps"]');
  check('DJ : boucle 4 temps (pads Boucles)', (await page.getAttribute('.deck--A .pads8 button[aria-label="Boucle de 4 temps"]', 'aria-pressed')) === 'true');
  // --- V5 S4b ---
  await page.click('.deck--A [aria-label^="Mode des pads"] button:has-text("Slicer")');
  await page.click('.deck--A .pads8 button[aria-label="Jouer la tranche 3"]');
  await page.waitForTimeout(200);
  check('DJ S4b : slicer allume la tranche jouée', Number(await page.getAttribute('.deck--A .pads8', 'data-now')) >= 2);
  await page.click('.deck--A [aria-label^="Mode des pads"] button:has-text("Pitch")');
  await page.click('.deck--A .pads8 button[aria-label="Repère 1 à +2 demi-tons"]');
  check('DJ S4b : pitch play +2', (await page.getAttribute('.deck--A .pads8 button[aria-label="Repère 1 à +2 demi-tons"]', 'aria-pressed')) === 'true');
  check('DJ S4b : pitch play passe en key lock', (await page.getAttribute('.deck--A button:has-text("Key lock")', 'aria-pressed')) === 'true');
  await page.click('.deck--A [aria-label^="Mode des pads"] button:has-text("Repères")');
  await page.selectOption('.deck--A .fxslot:nth-child(1) select', 'echo');
  await page.selectOption('.deck--A .fxslot:nth-child(2) select', 'phaser');
  await page.selectOption('.deck--A .fxslot:nth-child(3) select', 'reverb');
  check('DJ S4b : 3 effets en chaîne', (await page.$$('.deck--A .fxslot.is-on')).length === 3);
  await page.selectOption('.deck--A .fxslot:nth-child(2) select', '');
  check('DJ S4b : retirer l’effet du milieu', (await page.$$('.deck--A .fxslot.is-on')).length === 2);

  // --- V5 S4c : coupure d'EQ, pré-écoute casque, scratch ---
  await page.click('[aria-label="Couper les basses A"]');
  check('DJ S4c : basses de A coupées', (await page.getAttribute('[aria-label="Couper les basses A"]', 'aria-pressed')) === 'true');
  await page.click('[aria-label="Couper les basses A"]');
  check('DJ S4c : basses de A rendues', (await page.getAttribute('[aria-label="Couper les basses A"]', 'aria-pressed')) === 'false');
  await page.click('[aria-label="Pré-écoute A au casque"]');
  check('DJ S4c : Casque A allumé, sortie à choisir', (await page.getAttribute('[aria-label="Pré-écoute A au casque"]', 'aria-pressed')) === 'true' && (await page.textContent('.phones__hint')).includes('Choisis une sortie'));
  await page.selectOption('.phones select', 'split');
  await page.waitForTimeout(300);
  check('DJ S4c : écouteurs séparés', (await page.textContent('.phones__hint')).includes('Oreille gauche'));
  await page.selectOption('.phones select', 'off');
  await page.click('[aria-label="Pré-écoute A au casque"]');
  const playLabel = () => page.getAttribute('.deck--A .deck-play', 'aria-label');
  const wasPlaying = (await playLabel()).startsWith('Pause');
  const jog = await page.locator('.deck--A .jog').boundingBox();
  const cx = jog.x + jog.width / 2; const cy = jog.y + jog.height / 2; const rad = jog.width * 0.35;
  await page.mouse.move(cx + rad, cy);
  await page.mouse.down();
  for (let i = 1; i <= 12; i += 1) await page.mouse.move(cx + rad * Math.cos(i * 0.25), cy + rad * Math.sin(i * 0.25 * (i % 4 < 2 ? 1 : -1)));
  check('DJ S4c : main sur le vinyle = scratch', (await page.locator('.deck--A .jog.is-scratch').count()) === 1);
  await page.mouse.up();
  await page.waitForTimeout(300);
  check('DJ S4c : main levée, la lecture reprend comme avant', (await page.locator('.deck--A .jog.is-scratch').count()) === 0 && (await playLabel()).startsWith('Pause') === wasPlaying);
  await page.click('.rec-mix');
  await page.waitForTimeout(1500);
  const [mix] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.click('.rec-mix')]);
  check('DJ : mix enregistré en WAV', mix.suggestedFilename().endsWith('.wav') && statSync(await mix.path()).size > 50000, mix.suggestedFilename());
  await page.click('text=Contrôleur MIDI');
  await page.click('text=Apprendre (MIDI learn)');
  await page.click('.deck--A .deck-play');
  await page.evaluate(() => window.__midi([0x90, 36, 100]));
  await page.click('text=Apprendre (MIDI learn)');
  await page.evaluate(() => window.__midi([0x90, 36, 100]));
  await page.waitForTimeout(200);
  check('DJ : MIDI learn (touche → lecture A)', (await page.getAttribute('.deck--A .deck-play', 'aria-pressed')) === 'false');

  // --- V5 S3c : mesures 3/4 et 6/8 ---
  await page.goto(`${URL}/studio`);
  await page.waitForSelector('.transport');
  // --- V5 S3f : blocs coupables et déplaçables ---
  await page.click('.timeline >> text=Morceau');
  const markers = () => page.locator('.arrange__marker');
  const m0 = await markers().count();
  await markers().first().click();
  await page.click('.clipbar button:has-text("Couper")');
  check('S3f : bloc coupé en deux', (await markers().count()) === m0 + 1 && (await page.textContent('.clipbar__name')).includes('mesures 1 à 2'), await page.textContent('.clipbar__name'));
  await page.click('.clipbar button:has-text("Dupliquer")');
  check('S3f : bloc dupliqué', (await markers().count()) === m0 + 2);
  const mb = await markers().first().boundingBox();
  const rb = await page.locator('.arrange__ruler').boundingBox();
  await page.mouse.move(mb.x + 4, mb.y + mb.height / 2);
  await page.mouse.down();
  await page.mouse.move(rb.x + rb.width * 0.6, mb.y + mb.height / 2, { steps: 8 });
  await page.mouse.up();
  check('S3f : bloc glissé plus loin', !(await page.textContent('.clipbar__name')).includes('(bloc 1)'), await page.textContent('.clipbar__name'));
  // V5 S5e : zone de boucle sur la règle et lancement d'un bloc
  if (!(await page.isVisible('.loopband'))) await page.click('.toggle:has-text("Boucle")');
  const endGrip = page.locator('.loopband__grip--end');
  const e0 = Number(await endGrip.getAttribute('aria-valuenow'));
  await endGrip.focus();
  for (let k = 0; k < 3; k++) await page.keyboard.press('ArrowLeft');
  check('S5e : fin de la boucle réglée sur la règle', Number(await endGrip.getAttribute('aria-valuenow')) === e0 - 3, `${e0} → ${await endGrip.getAttribute('aria-valuenow')}`);
  await page.dblclick('.loopband__label', { force: true });
  check('S5e : double-clic = boucle sur tout le morceau', Number(await endGrip.getAttribute('aria-valuenow')) === e0);
  await page.selectOption('.arrange__q select', '0');
  if (await page.isVisible('.play-btn.is-playing')) await page.click('.play-btn');
  await page.locator('.arrange__marker').nth(4).click();
  const startBar = Number((await page.textContent('.clipbar__name')).match(/mesures (\d+)/)[1]);
  await page.click('[aria-label="Lancer ce bloc"]');
  await page.waitForTimeout(700);
  const posBar = parseInt(await page.textContent('.lcd__cell--pos output'), 10);
  check('S5e : « Lancer » démarre au bloc choisi', posBar >= startBar && posBar <= startBar + 2, `bloc mesure ${startBar}, lecture mesure ${posBar}`);
  await page.locator('.arrange__marker').nth(1).click();
  const start2 = Number((await page.textContent('.clipbar__name')).match(/mesures (\d+)/)[1]);
  await page.click('[aria-label="Lancer ce bloc"]');
  await page.waitForTimeout(600);
  const pos2 = parseInt(await page.textContent('.lcd__cell--pos output'), 10);
  check('S5e : en lecture, « Lancer » saute au bloc', pos2 >= start2 && pos2 <= start2 + 2, `bloc mesure ${start2}, lecture mesure ${pos2}`);
  await page.click('.play-btn');
  await page.selectOption('.arrange__q select', '1');
  await page.click('.timeline >> text=Boucle');
  await page.selectOption('#lcd-meter', '3/4');
  await page.click('[data-tool="drums"]').catch(() => {});
  const padsIn = () => page.locator('.drum__row').first().locator('.pad').count();
  check('S3c : 3/4 = 12 cases par mesure', (await padsIn()) === 12);
  await page.click('.play-btn');
  const beats = [];
  for (let i = 0; i < 10; i++) { await page.waitForTimeout(140); beats.push(Number(((await page.textContent('.lcd__cell--pos output')) || '').split('.')[1])); }
  await page.click('.play-btn');
  check('S3c : l’écran compte 3 temps', beats.some((b) => b === 3) && beats.every((b) => b >= 1 && b <= 3), beats.join(' '));
  await page.selectOption('#lcd-meter', '6/8');
  check('S3c : 6/8 = 12 cases, 2 temps', (await padsIn()) === 12 && (await page.locator('.drum__row').first().locator('.pad.is-beat').count()) === 2);
  await page.selectOption('#lcd-meter', '4/4');
  check('S3c : retour en 4/4 = 16 cases', (await padsIn()) === 16);

  check('Aucune erreur JS', errors.length === 0, errors.join(' | '));

  // V4 : appli installable, utilisable hors ligne
  check('PWA : manifeste', (await (await page.request.get(`${URL}/manifest.webmanifest`)).json()).name === 'P4 IN DE BEAT');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.goto(`${URL}/studio`);
  await ctx.setOffline(true);
  await page.reload();
  check('PWA : studio hors ligne', !!(await page.waitForSelector('.play-btn', { timeout: 8000 }).catch(() => null)));
  await ctx.setOffline(false);
  await browser.close();
} finally {
  server.kill();
}
/** Fichier WAV de test : un coup grave à chaque temps. */
function clickTrack(bpm, seconds, sr = 44100) {
  const n = sr * seconds;
  const b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const ph = (i / sr) % (60 / bpm);
    const v = ph < 0.12 ? Math.sin(2 * Math.PI * (60 + 200 * Math.exp(-ph * 40)) * ph) * Math.exp(-ph * 18) * 0.9 : 0;
    b.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  return b;
}
/** Ajoute un artiste (morceau LIST/INFO) à un WAV. */
function withArtist(wav, artist) {
  const txt = Buffer.from(`${artist}\0`, 'latin1');
  const pad = txt.length % 2 ? Buffer.alloc(1) : Buffer.alloc(0);
  const info = Buffer.concat([Buffer.from('INFO'), Buffer.from('IART'), Buffer.from(new Uint32Array([txt.length]).buffer), txt, pad]);
  const list = Buffer.concat([Buffer.from('LIST'), Buffer.from(new Uint32Array([info.length]).buffer), info]);
  const out = Buffer.concat([wav, list]);
  out.writeUInt32LE(out.length - 8, 4);
  return out;
}
const failed = results.filter((r) => !r).length;
console.log(failed ? `\n${failed} échec(s)` : '\nTout est vert.');
process.exit(failed ? 1 : 0);
