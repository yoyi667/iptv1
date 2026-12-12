import { describe, it, expect } from 'vitest';
import { METERS, meterOf, barSteps, loopSteps, remapStart, position, clickAt } from './meter.js';
import { songSteps, sectionAt, defaultSong } from './song.js';
import { autoValue } from './automation.js';
import * as ops from '../store/projectOps.js';
import { createStarterProject } from './styles.js';

describe('S3c : mesures 4/4, 3/4, 6/8', () => {
  it('cases par mesure et par boucle de 4 mesures', () => {
    expect(Object.keys(METERS)).toEqual(['4/4', '3/4', '6/8']);
    expect(meterOf({}).id).toBe('4/4'); // anciens projets
    expect([barSteps({ meter: '4/4' }), barSteps({ meter: '3/4' }), barSteps({ meter: '6/8' })]).toEqual([16, 12, 12]);
    expect(loopSteps({ meter: '3/4' })).toBe(48);
  });
  it('une note garde sa place dans la mesure ; hors de la mesure, elle tombe', () => {
    expect(remapStart(18, 16, 12)).toBe(14); // mesure 2, 3e case
    expect(remapStart(28, 16, 12)).toBeNull(); // 13e case : n'existe plus en 3/4
    expect(remapStart(14, 12, 16)).toBe(18);
  });
  it('position affichée : mesure, temps, case', () => {
    expect(position(21, METERS['4/4'])).toEqual({ bar: 2, beat: 2, tick: 2 });
    expect(position(13, METERS['3/4'])).toEqual({ bar: 2, beat: 1, tick: 2 });
    expect(position(7, METERS['6/8'])).toEqual({ bar: 1, beat: 4, tick: 2 });
  });
  it('métronome : fort sur le 1, moyen sur les temps, léger sur les croches du 6/8', () => {
    expect([0, 4, 12, 16, 2].map((s) => clickAt(s, METERS['4/4']))).toEqual(['C6', 'G5', 'G5', 'C6', null]);
    expect([0, 4, 8, 12].map((s) => clickAt(s, METERS['3/4']))).toEqual(['C6', 'G5', 'G5', 'C6']);
    expect([0, 2, 6, 8, 12, 3].map((s) => clickAt(s, METERS['6/8']))).toEqual(['C6', 'D5', 'G5', 'D5', 'C6', null]);
  });
  it('le morceau compte les blocs avec la bonne longueur de boucle', () => {
    const song = { ...defaultSong(), mode: 'song' };
    expect(songSteps({ mode: 'loop' }, 48)).toBe(48);
    expect(songSteps(song, 48)).toBe(6 * 48);
    expect(sectionAt(song, 50, 48)).toMatchObject({ index: 1, step: 2 });
    expect(songSteps(song)).toBe(6 * 64); // 4/4 par défaut
  });
  it('automation : les 16 points couvrent toute la boucle, quelle que soit la mesure', () => {
    const v = Array.from({ length: 16 }, (_, i) => i / 15);
    expect(autoValue(v, 3, 48).now).toBeCloseTo(1 / 15);
    expect(autoValue(v, 45, 48)).toEqual({ now: 1, next: 0 });
    expect(autoValue(v, 4).now).toBeCloseTo(1 / 15); // 4/4 inchangé
  });
  it('changer de mesure : les notes suivent, la batterie garde ses cases', () => {
    const p = createStarterProject('rapfr');
    const q = ops.setMeter(p, '3/4');
    expect(q.meter).toBe('3/4');
    q.tracks.forEach((t) => t.notes.forEach((n) => { expect(n.start % 12).toBeLessThan(12); expect(n.start + n.length).toBeLessThanOrEqual(48); }));
    expect(q.drums[0].steps).toEqual(p.drums[0].steps); // rien d'effacé : les cases 13-16 reviennent en 4/4
    const back = ops.setMeter(q, '4/4');
    expect(back.tracks[0].notes.every((n) => n.start % 16 < 12)).toBe(true);
    expect(ops.setMeter(p, '5/4')).toBe(p); // mesure inconnue : rien ne change
  });
  it('accords posés par l’Idée : rangés dans les mesures de 12 cases', () => {
    const p = ops.setMeter(createStarterProject('rapfr'), '6/8');
    const q = ops.applyChords(p, 'piano', [{ notes: [57, 60, 64], start: 16, length: 16 }]);
    const piano = q.tracks.find((t) => t.id === 'piano').notes;
    expect(piano.map((n) => [n.start, n.length])).toEqual([[12, 12], [12, 12], [12, 12]]);
  });
});
