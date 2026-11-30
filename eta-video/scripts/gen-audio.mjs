// Génère une musique douce + bruitages (whoosh, clic) si absents de /public.
import fs from 'node:fs';
import {execSync} from 'node:child_process';
const SR = 44100;
const wav = (name, data) => {
  const b = Buffer.alloc(44 + data.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + data.length * 2, 4); b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(data.length * 2, 40);
  data.forEach((v, i) => b.writeInt16LE(Math.max(-1, Math.min(1, v)) * 32767, 44 + i * 2));
  fs.writeFileSync(`/tmp/${name}.wav`, b);
  execSync(`ffmpeg -y -loglevel error -i /tmp/${name}.wav -b:a 160k public/${name}.mp3`);
};
const f = (n) => 440 * 2 ** ((n - 69) / 12);
const exists = (n) => fs.existsSync(`public/${n}.mp3`);

if (!exists('musique')) {
  // Progression douce : Cmaj7 – Am7 – Fmaj7 – G6, 7,5 s par accord
  const chords = [[48, 55, 64, 71], [45, 57, 60, 67], [41, 57, 64, 69], [43, 55, 62, 64]];
  const len = 60 * SR, out = new Float32Array(len), cd = 7.5;
  for (let i = 0; i < len; i++) {
    const t = i / SR, k = Math.floor(t / cd), lt = t - k * cd;
    let v = 0;
    for (const [idx, off] of [[k, 0], [k - 1, cd]]) {
      if (idx < 0) continue;
      const tt = lt + off;
      const env = Math.min(1, tt / 2) * Math.exp(-Math.max(0, tt - cd) * 1.2) * (tt < cd + 4 ? 1 : 0);
      chords[idx % 4].forEach((n, j) => {
        const fr = f(n);
        v += env * 0.05 * (Math.sin(2 * Math.PI * fr * t) + 0.3 * Math.sin(2 * Math.PI * fr * 2.003 * t)) * (1 + 0.2 * Math.sin(t * 0.7 + j));
      });
    }
    // petites notes de « piano » arpégées
    const step = 60 / 128 / 2, s = Math.floor(t / step), st = t - s * step;
    const notes = chords[Math.floor((s * step) / cd) % 4];
    v += 0.05 * Math.sin(2 * Math.PI * f(notes[s % 4] + 12) * t) * Math.exp(-st * 6);
    const beat = 60 / 128, bt = t % beat, half = (t + beat / 2) % beat;
    v += 0.22 * Math.sin(2 * Math.PI * (50 + 90 * Math.exp(-bt * 30)) * bt) * Math.exp(-bt * 9);
    v += 0.025 * (Math.random() * 2 - 1) * Math.exp(-half * 60);
    const fade = Math.min(1, t / 3, (60 - t) / 4);
    out[i] = v * fade;
  }
  wav('musique', out);
}
if (!exists('whoosh')) {
  const len = Math.floor(0.9 * SR), out = new Float32Array(len);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const t = i / len, a = 0.02 + 0.25 * Math.sin(Math.PI * t) ** 2;
    lp += a * ((Math.random() * 2 - 1) - lp);
    out[i] = lp * Math.sin(Math.PI * t) ** 2 * 0.9;
  }
  wav('whoosh', out);
}
if (!exists('clic')) {
  const len = Math.floor(0.12 * SR), out = new Float32Array(len);
  for (let i = 0; i < len; i++) { const t = i / SR; out[i] = 0.35 * Math.sin(2 * Math.PI * 1800 * t) * Math.exp(-t * 60); }
  wav('clic', out);
}
console.log('audio ok');
