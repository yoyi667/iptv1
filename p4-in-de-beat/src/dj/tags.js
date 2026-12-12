/** Titre et artiste d'un fichier audio : étiquettes ID3 (MP3), commentaires Vorbis (FLAC, OGG) ou atomes MP4 (M4A). */
const clean = (s) => s.replace(/\0+$/g, '').replace(/\0/g, ' ').trim();
const latin1 = (b) => clean(String.fromCharCode(...b));
const utf8 = (b) => clean(new TextDecoder('utf-8').decode(b));
function utf16(b, be) {
  let s = '';
  for (let i = 0; i + 1 < b.length; i += 2) s += String.fromCharCode(be ? (b[i] << 8) | b[i + 1] : b[i] | (b[i + 1] << 8));
  return clean(s);
}
function text(enc, b) {
  if (enc === 0) return latin1(b);
  if (enc === 3) return utf8(b);
  if (enc === 2) return utf16(b, true);
  if (b[0] === 0xfe && b[1] === 0xff) return utf16(b.subarray(2), true);
  if (b[0] === 0xff && b[1] === 0xfe) return utf16(b.subarray(2), false);
  return utf16(b, false);
}
const syncsafe = (b, i) => ((b[i] & 0x7f) << 21) | ((b[i + 1] & 0x7f) << 14) | ((b[i + 2] & 0x7f) << 7) | (b[i + 3] & 0x7f);
const u32 = (b, i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;

function id3v2(b) {
  if (b[0] !== 0x49 || b[1] !== 0x44 || b[2] !== 0x33) return null;
  const v = b[3]; const flags = b[5];
  const end = Math.min(b.length, 10 + syncsafe(b, 6));
  let i = 10;
  if (flags & 0x40) i += v === 4 ? syncsafe(b, 10) : u32(b, 10) + 4;
  const out = {};
  const short = v === 2;
  const want = short ? { TT2: 'title', TP1: 'artist' } : { TIT2: 'title', TPE1: 'artist' };
  while (i + (short ? 6 : 10) <= end) {
    const id = String.fromCharCode(...b.subarray(i, i + (short ? 3 : 4)));
    if (!/^[A-Z0-9]{3,4}$/.test(id)) break;
    const size = short ? (b[i + 3] << 16) | (b[i + 4] << 8) | b[i + 5] : v === 4 ? syncsafe(b, i + 4) : u32(b, i + 4);
    const start = i + (short ? 6 : 10);
    if (want[id] && size > 1) out[want[id]] = text(b[start], b.subarray(start + 1, Math.min(end, start + size)));
    i = start + size;
  }
  return out;
}
function id3v1(b) {
  const t = b.length - 128;
  if (t < 0 || b[t] !== 0x54 || b[t + 1] !== 0x41 || b[t + 2] !== 0x47) return null;
  return { title: latin1(b.subarray(t + 3, t + 33)), artist: latin1(b.subarray(t + 33, t + 63)) };
}
const find = (b, pat, from = 0, to = b.length) => {
  outer: for (let i = from; i <= to - pat.length; i++) {
    for (let k = 0; k < pat.length; k++) if (b[i + k] !== pat[k]) continue outer;
    return i;
  }
  return -1;
};
const bytes = (s) => [...s].map((ch) => ch.charCodeAt(0));
function vorbis(b) {
  const out = {};
  const to = Math.min(b.length, 1 << 20);
  for (const [field, name] of [['ARTIST=', 'artist'], ['TITLE=', 'title'], ['artist=', 'artist'], ['title=', 'title']]) {
    if (out[name]) continue;
    const at = find(b, bytes(field), 4, to);
    if (at < 0) continue;
    const len = b[at - 4] | (b[at - 3] << 8) | (b[at - 2] << 16) | (b[at - 1] << 24);
    if (len > field.length && len < 1000) out[name] = utf8(b.subarray(at + field.length, at + len));
  }
  return out.artist || out.title ? out : null;
}
function mp4(b) {
  const out = {};
  const to = Math.min(b.length, 4 << 20);
  for (const [atom, name] of [[[0xa9, 0x41, 0x52, 0x54], 'artist'], [[0xa9, 0x6e, 0x61, 0x6d], 'title']]) {
    const at = find(b, atom, 0, to);
    if (at < 0) continue;
    const d = at + 4; // atome « data » : taille(4) « data »(4) type(4) langue(4) texte
    if (String.fromCharCode(...b.subarray(d + 4, d + 8)) !== 'data') continue;
    out[name] = utf8(b.subarray(d + 16, d + u32(b, d)));
  }
  return out.artist || out.title ? out : null;
}

/** WAV : morceau LIST/INFO (IART = artiste, INAM = titre), ou étiquette ID3 rangée dans le fichier. */
function riff(b) {
  if (String.fromCharCode(...b.subarray(0, 4)) !== 'RIFF') return null;
  const out = {};
  const le = (i) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;
  for (const [id, name] of [['IART', 'artist'], ['INAM', 'title']]) {
    const at = find(b, bytes(id), 12);
    if (at >= 0) out[name] = latin1(b.subarray(at + 8, at + 8 + Math.min(le(at + 4), 500)));
  }
  if (out.artist || out.title) return out;
  const tag = find(b, bytes('ID3'), 12);
  return tag >= 0 ? id3v2(b.subarray(tag)) : null;
}

/** { title, artist } lus dans le fichier ('' si absents). */
export function readTags(buffer) {
  const b = new Uint8Array(buffer);
  for (const read of [id3v2, riff, vorbis, mp4, id3v1]) {
    const t = read(b);
    if (t && (t.artist || t.title)) return { title: t.title ?? '', artist: t.artist ?? '' };
  }
  return { title: '', artist: '' };
}
