import { describe, it, expect } from 'vitest';
import { bandPeaks, poolBands } from './math.js';
import { keyName, sortRows, filterRows, pushHistory } from './library.js';

const SR = 44100;
const sine = (f, secs = 1) => Float32Array.from({ length: SR * secs }, (_, i) => Math.sin((2 * Math.PI * f * i) / SR));

describe('ondes colorées par fréquence (S4)', () => {
  it('un son grave remplit les graves, un son aigu les aigus', () => {
    const lo = bandPeaks(sine(60), SR, 10);
    expect(lo.low[5]).toBeGreaterThan(lo.high[5] * 4);
    const hi = bandPeaks(sine(3500), SR, 10);
    expect(hi.high[5]).toBeGreaterThan(hi.low[5] * 4);
  });
  it('valeurs entre 0 et 1, une case par tranche', () => {
    const b = bandPeaks(sine(440), SR, 20);
    expect(b.low).toHaveLength(20);
    const all = [...b.low, ...b.mid, ...b.high];
    expect(Math.max(...all)).toBeCloseTo(1);
    expect(Math.min(...all)).toBeGreaterThanOrEqual(0);
  });
  it('poolBands réduit en gardant les crêtes', () => {
    const b = { low: Float32Array.from([0.1, 0.9, 0.2, 0.3]), mid: new Float32Array(4), high: new Float32Array(4) };
    expect([...poolBands(b, 2).low].map((v) => Math.round(v * 10))).toEqual([9, 3]);
  });
});

describe('bibliothèque (S4)', () => {
  const rows = [
    { id: 'a', title: 'Zouk nuit', style: 'RnB', bpm: 75, key: 'Ré# majeur', duration: 51 },
    { id: 'b', title: 'Attaque', style: 'Drill', bpm: 142, key: 'Do mineur', duration: 27 },
    { id: 'c', title: 'Bounce', style: 'Rap US', bpm: 140, key: 'Sol mineur', duration: 27 },
  ];
  it('keyName donne la tonalité en français', () => {
    expect(keyName({ root: 'C', mode: 'harmonicMinor' })).toBe('Do mineur harmonique');
    expect(keyName({ root: 'D#', mode: 'major' })).toBe('Ré# majeur');
    expect(keyName(null)).toBe('');
  });
  it('tri par colonne, dans les deux sens', () => {
    expect(sortRows(rows, 'bpm', 1).map((r) => r.id)).toEqual(['a', 'c', 'b']);
    expect(sortRows(rows, 'title', -1).map((r) => r.id)).toEqual(['a', 'c', 'b']);
  });
  it('recherche dans le titre, le style et la tonalité, sans accents ni majuscules', () => {
    expect(filterRows(rows, 'drill').map((r) => r.id)).toEqual(['b']);
    expect(filterRows(rows, 're#').map((r) => r.id)).toEqual(['a']);
    expect(filterRows(rows, '  ')).toHaveLength(3);
  });
  it('historique : le plus récent en premier, 50 max', () => {
    let h = [];
    for (let i = 0; i < 60; i++) h = pushHistory(h, { title: `t${i}`, deck: 'A', at: i });
    expect(h).toHaveLength(50);
    expect(h[0].title).toBe('t59');
  });
});

describe('playlists', async () => {
  const { newPlaylist, addToPlaylist, removeFromPlaylist, moveInPlaylist, deletePlaylist, parsePlaylists } = await import('./library.js');
  it('crée, remplit, range et vide une playlist', () => {
    let l = newPlaylist([], '  Soirée  ');
    expect(l[0].name).toBe('Soirée');
    const id = l[0].id;
    l = addToPlaylist(addToPlaylist(addToPlaylist(l, id, 'a'), id, 'b'), id, 'a');
    expect(l[0].items).toEqual(['a', 'b']);
    expect(moveInPlaylist(l, id, 'b', -1)[0].items).toEqual(['b', 'a']);
    expect(moveInPlaylist(l, id, 'a', -1)[0].items).toEqual(['a', 'b']);
    expect(removeFromPlaylist(l, id, 'a')[0].items).toEqual(['b']);
    expect(deletePlaylist(l, id)).toEqual([]);
    expect(newPlaylist(l, '')[1].name).toBe('Playlist 2');
  });
  it('relit les playlists enregistrées sans planter', () => {
    expect(parsePlaylists('nope')).toEqual([]);
    expect(parsePlaylists('[{"id":"x","name":"A","items":["a",3]}, 5]')).toEqual([{ id: 'x', name: 'A', items: ['a'] }]);
  });
});
