import { useRef, useState } from 'react';
import { FolderOpen, FilePlus2, Upload, FileDown, History, Trash2, ListChecks } from 'lucide-react';
import { useProject } from '../store/projectStore.js';
import { useOnboarding } from '../onboarding/onboardingStore.js';
import * as db from '../store/persistence.js';
import { downloadBlob, safeFileName } from '../audio/exportWav.js';
import { getStyle } from '../music/styles.js';
import * as engine from '../audio/engine.js';
import { useUI } from './uiStore.js';
import InstallButton from '../pwa/InstallButton.jsx';

const fmt = (t) => new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Menu Projets : nouveau, ouvrir, importer/exporter un fichier, historique des versions. */
export default function ProjectsMenu() {
  const project = useProject((s) => s.project);
  const load = useProject((s) => s.load);
  const { set, notify } = useUI();
  const [list, setList] = useState([]);
  const [versions, setVersions] = useState([]);
  const fileRef = useRef(null);
  const popRef = useRef(null);

  const refresh = async (e) => {
    if (e.newState !== 'open') return;
    setList(await db.listProjects());
    setVersions(await db.listVersions(project.id));
  };
  const close = () => popRef.current?.hidePopover();
  const open = async (id) => {
    const p = await db.loadProject(id);
    if (!p) { notify('Ce projet est abîmé et ne peut pas s’ouvrir.', 'error'); return; }
    engine.stop(); load(p); close();
  };
  const remove = async (id, name) => {
    if (id === project.id) return;
    if (!window.confirm(`Supprimer « ${name} » ? C’est définitif.`)) return;
    await db.deleteProject(id);
    setList(await db.listProjects());
  };
  const exportFile = async () => {
    downloadBlob(db.exportProjectFile(project), `${safeFileName(project.name)}.p4beat.json`);
    await db.setMeta({ lastBackupAt: Date.now() });
    notify('Copie de sécurité téléchargée. Garde-la précieusement.', 'success');
    close();
  };
  const importFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const p = await db.importProjectFile(file);
      await db.saveProject(p);
      engine.stop(); load(p); close();
      notify(`« ${p.name} » est ouvert.`, 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };
  const restore = async (v) => {
    await db.saveVersion(project, 'Avant restauration');
    load({ ...v.project, updatedAt: Date.now() });
    notify(`Version du ${fmt(v.at)} restaurée.`, 'success');
    close();
  };
  const snapshot = async () => {
    await db.saveVersion(project, 'Version enregistrée');
    setVersions(await db.listVersions(project.id));
    notify('Version enregistrée dans l’historique.', 'success');
  };

  return (
    <>
      <button type="button" className="btn btn--ghost" popoverTarget="projects-pop" title="Mes projets"><FolderOpen size={16} aria-hidden="true" /> <span className="transport__label">Projets</span></button>
      <div id="projects-pop" popover="auto" className="menu-pop" ref={popRef} onToggle={refresh}>
        <div className="menu-pop__actions">
          <button type="button" className="menu-item" onClick={() => { set({ picker: true }); close(); }}><FilePlus2 size={16} aria-hidden="true" /> Nouveau beat</button>
          <button type="button" className="menu-item" onClick={exportFile}><FileDown size={16} aria-hidden="true" /> Exporter le projet (copie de sécurité)</button>
          <button type="button" className="menu-item" onClick={() => fileRef.current?.click()}><Upload size={16} aria-hidden="true" /> Importer un projet</button>
          <button type="button" className="menu-item" onClick={() => { useOnboarding.getState().reopen(); close(); }}><ListChecks size={16} aria-hidden="true" /> Revoir la liste de démarrage</button>
          <InstallButton className="menu-item" label="Installer l’appli sur cet appareil" />
          <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={importFile} />
        </div>
        <h3 className="menu-pop__title">Mes projets</h3>
        <ul className="menu-pop__list">
          {list.map((p) => (
            <li key={p.id} className={p.id === project.id ? 'is-current' : ''}>
              <button type="button" className="menu-item" onClick={() => open(p.id)} disabled={p.id === project.id}>
                <span>{p.name}</span><small>{getStyle(p.styleId).name} · {fmt(p.updatedAt)}</small>
              </button>
              {p.id !== project.id && <button type="button" className="icon-btn" onClick={() => remove(p.id, p.name)} aria-label={`Supprimer ${p.name}`}><Trash2 size={14} aria-hidden="true" /></button>}
            </li>
          ))}
        </ul>
        <h3 className="menu-pop__title"><History size={14} aria-hidden="true" /> Historique de ce projet</h3>
        <button type="button" className="btn btn--sm btn--ghost" onClick={snapshot}>Enregistrer une version maintenant</button>
        <ul className="menu-pop__list">
          {versions.length === 0 && <li className="menu-pop__empty">Une version est gardée toutes les 5 minutes de travail.</li>}
          {versions.map((v) => (
            <li key={v.at}><button type="button" className="menu-item" onClick={() => restore(v)}><span>{v.label}</span><small>{fmt(v.at)}</small></button></li>
          ))}
        </ul>
      </div>
    </>
  );
}
