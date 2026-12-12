import { describe, it, expect } from 'vitest';
import { INFO, INTERACTIVE, resolveInfo, splitLabel } from './info.js';
import { getLesson } from '../learn/lessons.js';

/** Faux élément HTML : `sels` = sélecteurs auxquels il répond, `attrs` = attributs. */
const node = (sels = [], attrs = {}, parent = null, tag = 'div') => ({
  nodeType: 1, tagName: tag.toUpperCase(), parentElement: parent, textContent: attrs.text ?? '',
  matches: (s) => sels.includes(s) || (s === INTERACTIVE && tag === 'button'),
  getAttribute: (k) => attrs[k] ?? null,
});

describe('aide au survol : données (S5)', () => {
  it('chaque fiche a un id unique, un sélecteur, un titre et un texte court', () => {
    const ids = INFO.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    INFO.forEach((e) => {
      expect(e.sel, e.id).toBeTruthy();
      expect(e.title, e.id).toBeTruthy();
      expect(e.text.length, e.id).toBeGreaterThan(10);
      expect(e.text.length, e.id).toBeLessThanOrEqual(170);
    });
  });
  it('chaque leçon liée existe', () => {
    INFO.filter((e) => e.lesson).forEach((e) => expect(getLesson(e.lesson), `${e.id} → ${e.lesson}`).toBeTruthy());
  });
});

describe('aide au survol : moteur (S5)', () => {
  const tap = INFO.find((e) => e.id === 'tap');
  it('trouve la fiche de l’élément survolé, avec le titre de sa leçon', () => {
    const btn = node([tap.sel], {}, node(), 'button');
    const info = resolveInfo(btn);
    expect(info.title).toBe(tap.title);
    expect(info.lesson).toEqual({ id: 'tempo', title: getLesson('tempo').title });
  });
  it('remonte aux parents (icône dans un bouton)', () => {
    const btn = node([tap.sel], {}, null, 'button');
    const icon = node([], {}, btn, 'svg');
    expect(resolveInfo(icon).title).toBe(tap.title);
  });
  it('attribut data-info prioritaire', () => {
    const el = node([], { 'data-info': 'tap' });
    expect(resolveInfo(el).title).toBe(tap.title);
  });
  it('sans fiche : reprend le titre ou le nom du bouton', () => {
    const btn = node([], { title: 'Quantifier : caler le début des notes sur la grille' }, node(), 'button');
    expect(resolveInfo(btn)).toEqual({ title: 'Quantifier', text: 'Caler le début des notes sur la grille.', lesson: null });
    const plain = node([], { 'aria-label': 'Refaire (Ctrl+Y)' }, null, 'button');
    expect(resolveInfo(plain).title).toBe('Refaire (Ctrl+Y)');
  });
  it('rien d’utile : null', () => {
    expect(resolveInfo(node([], {}, node()))).toBeNull();
  });
  it('splitLabel coupe « Titre : explication »', () => {
    expect(splitLabel('Tempo')).toEqual({ title: 'Tempo', text: '' });
    expect(splitLabel('Mesure : 4 temps par mesure')).toEqual({ title: 'Mesure', text: '4 temps par mesure.' });
  });
});
