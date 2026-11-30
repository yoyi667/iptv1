// Prépare la timeline de la vidéo :
//  1. détecte les fichiers présents dans /public (voix.mp3, musique.mp3, logo.png)
//  2. si voix.mp3 existe : transcription Whisper (whisper.cpp) avec timestamps par mot
//  3. aligne les mots de Whisper sur le texte de src/data/script.json
//  4. écrit src/data/timeline.json, lu par la composition Remotion
//
// Options :
//   --skip-whisper   n'exécute pas Whisper (réutilise le cache s'il correspond, sinon timings estimés)
//   WHISPER_MODEL=small node scripts/transcribe.mjs   (défaut : medium)

import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = (f) => path.join(root, 'public', f);
const scriptPath = path.join(root, 'src/data/script.json');
const timelinePath = path.join(root, 'src/data/timeline.json');

const script = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
const skipWhisper = process.argv.includes('--skip-whisper');
const WHISPER_VERSION = '1.5.5';
const WHISPER_MODEL = process.env.WHISPER_MODEL ?? 'medium';
const WHISPER_DIR = path.join(root, 'whisper.cpp');

const assets = {
  voice: fs.existsSync(pub('voix.mp3')),
  music: fs.existsSync(pub('musique.mp3')),
  logo: fs.existsSync(pub('logo.png')),
};

// ---------- texte du script -> mots ----------
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '');

const scriptWords = [];
script.scenes.forEach((scene, sceneIndex) => {
  const raw = scene.text.split(/\s+/).filter(Boolean);
  for (const token of raw) {
    // Une ponctuation isolée (« : ») est rattachée au mot précédent
    if (!normalize(token) && scriptWords.length) {
      scriptWords[scriptWords.length - 1].text += ` ${token}`;
      continue;
    }
    scriptWords.push({
      sceneIndex,
      text: token,
      norm: normalize(token),
      highlight: scene.highlight.some((h) => normalize(h) === normalize(token)),
    });
  }
});

// ---------- timings estimés (sans voix off) ----------
const fallbackTimings = () => {
  script.scenes.forEach((scene, i) => {
    const words = scriptWords.filter((w) => w.sceneIndex === i);
    const [a, b] = scene.fallback;
    const weights = words.map((w) => w.norm.length + 4);
    const total = weights.reduce((x, y) => x + y, 0);
    let t = a;
    words.forEach((w, k) => {
      const d = ((b - a) * weights[k]) / total;
      w.startMs = Math.round(t * 1000);
      w.endMs = Math.round((t + d) * 1000);
      t += d;
    });
  });
};

// ---------- alignement caractère par caractère ----------
// On aligne le texte du script sur la transcription Whisper (distance d'édition),
// ce qui tolère les fautes de transcription, les mots coupés ou fusionnés.
const alignToCaptions = (captions) => {
  const sChars = [];
  scriptWords.forEach((w, wi) => {
    for (const c of w.norm) sChars.push({c, wi});
  });
  const tChars = [];
  for (const cap of captions) {
    const n = normalize(cap.text);
    for (let k = 0; k < n.length; k++) {
      const t = cap.startMs + ((cap.endMs - cap.startMs) * k) / Math.max(1, n.length);
      const tEnd = cap.startMs + ((cap.endMs - cap.startMs) * (k + 1)) / Math.max(1, n.length);
      tChars.push({c: n[k], t, tEnd});
    }
  }
  const S = sChars.length;
  const T = tChars.length;
  const dp = Array.from({length: S + 1}, () => new Int32Array(T + 1));
  for (let i = 0; i <= S; i++) dp[i][0] = i;
  for (let j = 0; j <= T; j++) dp[0][j] = j;
  for (let i = 1; i <= S; i++) {
    for (let j = 1; j <= T; j++) {
      const sub = dp[i - 1][j - 1] + (sChars[i - 1].c === tChars[j - 1].c ? 0 : 1);
      dp[i][j] = Math.min(sub, dp[i - 1][j] + 1, dp[i][j - 1] + 1);
    }
  }
  const start = new Array(scriptWords.length).fill(null);
  const end = new Array(scriptWords.length).fill(null);
  let i = S;
  let j = T;
  while (i > 0 && j > 0) {
    const same = sChars[i - 1].c === tChars[j - 1].c;
    if (dp[i][j] === dp[i - 1][j - 1] + (same ? 0 : 1)) {
      if (same) {
        const wi = sChars[i - 1].wi;
        const {t, tEnd} = tChars[j - 1];
        start[wi] = start[wi] === null ? t : Math.min(start[wi], t);
        end[wi] = end[wi] === null ? tEnd : Math.max(end[wi], tEnd);
      }
      i--;
      j--;
    } else if (dp[i][j] === dp[i - 1][j] + 1) {
      i--;
    } else {
      j--;
    }
  }
  // Mots non retrouvés : interpolation entre voisins
  const n = scriptWords.length;
  for (let k = 0; k < n; k++) {
    if (start[k] !== null) continue;
    let p = k - 1;
    while (p >= 0 && end[p] === null) p--;
    let q = k + 1;
    while (q < n && start[q] === null) q++;
    const from = p >= 0 ? end[p] : 0;
    const to = q < n ? start[q] : from + 600 * (q - p);
    const step = (to - from) / (q - p);
    start[k] = from + step * (k - p - 1);
    end[k] = start[k] + step;
  }
  scriptWords.forEach((w, k) => {
    w.startMs = Math.round(start[k]);
    w.endMs = Math.round(Math.max(end[k], start[k] + 80));
  });
};

const hashFile = (f) => createHash('sha1').update(fs.readFileSync(f)).digest('hex');

const probeDuration = (f) => {
  try {
    const out = execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f],
      {encoding: 'utf8'},
    );
    return parseFloat(out);
  } catch {
    return null;
  }
};

const runWhisper = async () => {
  const {installWhisperCpp, downloadWhisperModel, transcribe, toCaptions} = await import(
    '@remotion/install-whisper-cpp'
  );
  const tmp = path.join(root, '.whisper-tmp');
  fs.mkdirSync(tmp, {recursive: true});
  const wav = path.join(tmp, 'voix.wav');
  // whisper.cpp attend un WAV 16 kHz mono
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', pub('voix.mp3'), '-ar', '16000', '-ac', '1', wav]);
  await installWhisperCpp({to: WHISPER_DIR, version: WHISPER_VERSION});
  await downloadWhisperModel({model: WHISPER_MODEL, folder: WHISPER_DIR});
  const whisperCppOutput = await transcribe({
    inputPath: wav,
    whisperPath: WHISPER_DIR,
    whisperCppVersion: WHISPER_VERSION,
    model: WHISPER_MODEL,
    language: 'fr',
    tokenLevelTimestamps: true,
    splitOnWord: true,
  });
  const {captions} = toCaptions({whisperCppOutput});
  fs.writeFileSync(path.join(tmp, 'captions.json'), JSON.stringify(captions, null, 2));
  return captions;
};

// ---------- main ----------
let previous = null;
try {
  previous = JSON.parse(fs.readFileSync(timelinePath, 'utf8'));
} catch {}

let source = 'fallback';
let voiceHash = null;
let voiceDuration = null;

if (assets.voice) {
  voiceHash = hashFile(pub('voix.mp3'));
  voiceDuration = probeDuration(pub('voix.mp3'));
  const cached = path.join(root, '.whisper-tmp/captions.json');
  if (previous?.voiceHash === voiceHash && fs.existsSync(cached)) {
    console.log('↺ Transcription Whisper en cache réutilisée.');
    alignToCaptions(JSON.parse(fs.readFileSync(cached, 'utf8')));
    source = 'whisper';
  } else if (skipWhisper) {
    console.warn('⚠ voix.mp3 présent mais --skip-whisper : timings estimés (lancez `npm run transcribe`).');
    fallbackTimings();
  } else {
    console.log(`🎙  Transcription de voix.mp3 avec Whisper (${WHISPER_MODEL})…`);
    alignToCaptions(await runWhisper());
    source = 'whisper';
  }
} else {
  console.log('ℹ Pas de public/voix.mp3 : timings estimés à partir de script.json.');
  fallbackTimings();
}

const fps = script.fps;
const lastWordEnd = Math.max(...scriptWords.map((w) => w.endMs)) / 1000;
let seconds = script.durationInSeconds;
const needed = Math.max(lastWordEnd + 2, voiceDuration ? voiceDuration + 0.5 : 0);
if (needed > seconds) {
  console.warn(`⚠ La voix dure plus de ${seconds}s : vidéo allongée à ${needed.toFixed(1)}s.`);
  seconds = needed;
}

const timeline = {
  _doc: 'Fichier généré par scripts/transcribe.mjs — ne pas éditer à la main.',
  source,
  voiceHash,
  fps,
  durationInFrames: Math.ceil(seconds * fps),
  assets,
  scenes: script.scenes.map((scene, i) => ({
    id: scene.id,
    words: scriptWords
      .filter((w) => w.sceneIndex === i)
      .map(({text, startMs, endMs, highlight}) => ({text, startMs, endMs, highlight})),
  })),
};
fs.writeFileSync(timelinePath, JSON.stringify(timeline, null, 2) + '\n');
console.log(
  `✓ timeline.json écrit (${source}, ${timeline.durationInFrames} frames, voix:${assets.voice} musique:${assets.music} logo:${assets.logo})`,
);
