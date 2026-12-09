import 'fake-indexeddb/auto';
import { describe, it, expect } from 'vitest';
import { set } from 'idb-keyval';
import * as db from './persistence.js';
import { createStarterProject } from '../music/styles.js';

describe('sauvegarde', () => {
  it('aller-retour save/load + liste', async () => {
    const p = createStarterProject('rnb');
    await db.saveProject(p);
    expect(await db.loadProject(p.id)).toEqual(p);
    expect((await db.listProjects()).map((x) => x.id)).toContain(p.id);
  });
  it('projet corrompu → null', async () => {
    await set('p4:project:bad', { id: 'bad', bpm: 'oups' });
    expect(await db.loadProject('bad')).toBeNull();
    expect(await db.loadProject('inconnu')).toBeNull();
  });
  it('20 versions max, la plus récente en premier', async () => {
    const p = createStarterProject('drill');
    for (let i = 0; i < 21; i++) await db.saveVersion({ ...p, bpm: 100 + i });
    const v = await db.listVersions(p.id);
    expect(v).toHaveLength(20);
    expect(v[0].project.bpm).toBe(120);
  });
  it('export puis import d’un fichier', async () => {
    const p = createStarterProject('shatta');
    const text = await db.exportProjectFile(p).text();
    const back = await db.importProjectFile(text);
    expect(back.drums).toEqual(p.drums);
    expect(back.id).not.toBe(p.id);
    await expect(db.importProjectFile('{"pas":"un projet"}')).rejects.toThrow();
  });
  it('rappel de copie de sécurité à J+3', () => {
    const day = 86400000;
    expect(db.shouldRemindBackup(0, 2 * day)).toBe(false);
    expect(db.shouldRemindBackup(0, 3 * day)).toBe(true);
  });
  it('suppression', async () => {
    const p = createStarterProject('rapus');
    await db.saveProject(p);
    await db.deleteProject(p.id);
    expect(await db.loadProject(p.id)).toBeNull();
    expect((await db.listProjects()).some((x) => x.id === p.id)).toBe(false);
  });
});
