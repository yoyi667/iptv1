/** Aide au survol : retrouve la fiche (info.json) de l'élément sous la souris ou le clavier. */
import data from './info.json';
import { getLesson } from '../learn/lessons.js';

export const INFO = data;
const BY_ID = Object.fromEntries(INFO.map((e) => [e.id, e]));
/** Éléments qu'on peut viser : leur nom (aria-label / title) sert d'aide quand aucune fiche n'existe. */
export const INTERACTIVE = 'button, a, input, select, textarea, [role="slider"], [role="tab"], [tabindex]';

const sentence = (s) => { const t = s.trim(); return t ? `${t[0].toUpperCase()}${t.slice(1)}${/[.!?…]$/.test(t) ? '' : '.'}` : ''; };
/** « Titre : explication » → { title, text } ; sans « : », tout est titre. */
export function splitLabel(label) {
  const i = label.indexOf(' : ');
  return i < 0 ? { title: label.trim(), text: '' } : { title: label.slice(0, i).trim(), text: sentence(label.slice(i + 3)) };
}

const card = (e) => {
  const l = e.lesson ? getLesson(e.lesson) : null;
  return { title: e.title, text: e.text, lesson: l ? { id: l.id, title: l.title } : null };
};

/** Fiche de l'élément `el` : on remonte ses parents ; à chaque niveau, data-info puis fiches, puis nom du bouton. */
export function resolveInfo(el, entries = INFO) {
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
    const key = n.getAttribute('data-info');
    if (key && BY_ID[key]) return card(BY_ID[key]);
    const hit = entries.find((e) => n.matches(e.sel));
    if (hit) return card(hit);
    if (n.matches(INTERACTIVE)) {
      const label = n.getAttribute('aria-label') || n.getAttribute('title') || n.textContent?.trim();
      if (label) return { ...splitLabel(label.slice(0, 160)), lesson: null };
    }
  }
  return null;
}
