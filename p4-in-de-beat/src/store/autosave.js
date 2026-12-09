/** Sauvegarde auto : 800 ms après chaque changement, + une version toutes les 5 min. */
import { useProject } from './projectStore.js';
import { saveProject, saveVersion } from './persistence.js';

export function startAutosave({ onSaved } = {}) {
  let timer = null;
  let lastVersionAt = Date.now();
  const unsub = useProject.subscribe((state, prev) => {
    const p = state.project;
    if (!p || p === prev.project) return;
    clearTimeout(timer);
    timer = setTimeout(async () => {
      await saveProject(p);
      if (Date.now() - lastVersionAt > 5 * 60000) { lastVersionAt = Date.now(); await saveVersion(p); }
      onSaved?.(p);
    }, 800);
  });
  return () => { clearTimeout(timer); unsub(); };
}
