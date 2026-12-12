import { describe, it, expect } from 'vitest';
import { readTags } from './tags.js';

const enc = (s) => [...new TextEncoder().encode(s)];
const be32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const ss = (n) => [(n >> 21) & 127, (n >> 14) & 127, (n >> 7) & 127, n & 127];
const frame = (id, txt, v4) => { const body = [3, ...enc(txt)]; return [...enc(id), ...(v4 ? ss(body.length) : be32(body.length)), 0, 0, ...body]; };
const id3 = (v, frames) => { const f = frames.flat(); return new Uint8Array([...enc('ID3'), v, 0, 0, ...ss(f.length), ...f, 0xff, 0xfb, 0, 0]).buffer; };

describe('étiquettes des fichiers', () => {
  it('ID3 v2.3 : titre et artiste', () => {
    expect(readTags(id3(3, [frame('TIT2', 'Nuit à Miami', false), frame('TPE1', 'DJ Néon', false)]))).toEqual({ title: 'Nuit à Miami', artist: 'DJ Néon' });
  });
  it('ID3 v2.4 (tailles « syncsafe »)', () => {
    expect(readTags(id3(4, [frame('TPE1', 'Artiste 4', true)])).artist).toBe('Artiste 4');
  });
  it('ID3 v2.3 en UTF-16 avec BOM', () => {
    const txt = [0xff, 0xfe, ...[...'Zoé'].flatMap((ch) => [ch.charCodeAt(0), 0])];
    const body = [1, ...txt];
    const f = [...enc('TPE1'), ...be32(body.length), 0, 0, ...body];
    expect(readTags(id3(3, [f])).artist).toBe('Zoé');
  });
  it('ID3 v1 en fin de fichier', () => {
    const tag = new Uint8Array(128); tag.set(enc('TAG'), 0); tag.set(enc('Titre v1'), 3); tag.set(enc('Artiste v1'), 33);
    const all = new Uint8Array(500); all.set(tag, 372);
    expect(readTags(all.buffer)).toEqual({ title: 'Titre v1', artist: 'Artiste v1' });
  });
  it('FLAC / OGG : commentaires Vorbis', () => {
    const c = enc('ARTIST=Lune Rose');
    const le = [c.length & 255, (c.length >> 8) & 255, 0, 0];
    const b = new Uint8Array([...enc('fLaC'), 0, 0, 0, 0, ...le, ...c, 0, 0]);
    expect(readTags(b.buffer).artist).toBe('Lune Rose');
  });
  it('WAV : morceau LIST/INFO', () => {
    const le = (n) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >> 24) & 255];
    const art = [...enc('Tonton P4'), 0];
    const b = new Uint8Array([...enc('RIFF'), 0, 0, 0, 0, ...enc('WAVE'), ...enc('LIST'), ...le(art.length + 12), ...enc('INFO'), ...enc('IART'), ...le(art.length), ...art]);
    expect(readTags(b.buffer).artist).toBe('Tonton P4');
  });
  it('rien de lisible', () => expect(readTags(new Uint8Array(64).buffer)).toEqual({ title: '', artist: '' }));
});
