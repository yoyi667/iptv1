import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldAlert, X } from 'lucide-react';
import { useProject } from '../store/projectStore.js';
import { startAutosave } from '../store/autosave.js';
import * as db from '../store/persistence.js';
import { createStarterProject } from '../music/styles.js';
import * as engine from '../audio/engine.js';
import { downloadBlob, safeFileName } from '../audio/exportWav.js';
import { useOnboarding } from '../onboarding/onboardingStore.js';
import { isTyping } from './hooks.js';
import { useUI } from './uiStore.js';
import TransportBar from './TransportBar.jsx';
import Arrangement from './Arrangement.jsx';
import Dock from './Dock.jsx';
import Browser from './Browser.jsx';
import Splitter from './Splitter.jsx';
import ExerciseBanner from '../learn/ExerciseBanner.jsx';
import StylePicker from '../onboarding/StylePicker.jsx';
import Celebration from '../onboarding/Celebration.jsx';
import InfoBar from '../help/InfoBar.jsx';
import FloatWin from '../ui/FloatWin.jsx';
import InstrumentKeys from './InstrumentKeys.jsx';
import './studio.css';

const CabinPanel = lazy(() => import('../cabin/CabinPanel.jsx'));
import '../onboarding/onboarding.css';

export default function Studio() {
  const project = useProject((s) => s.project);
  const { picker, advanced, toast, cabin, browserOpen, arrangeH, browserHidden, dockHidden, quickHelp, keysFloat, keysPos, set, notify } = useUI();
  const centerRef = useRef(null);
  const [booting, setBooting] = useState(true);
  const [backupReminder, setBackupReminder] = useState(false);
  const allDone = useOnboarding((s) => s.loaded && s.isDone() && !s.celebrated);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const lessonId = params.get('lecon');

  // Démarrage : on rouvre le dernier projet, sinon on propose les styles.
  useEffect(() => {
    let alive = true;
    (async () => {
      await useOnboarding.getState().hydrate();
      const meta = await db.getMeta();
      if (!meta.firstUseAt) await db.setMeta({ firstUseAt: Date.now() });
      const p = meta.lastProjectId ? await db.loadProject(meta.lastProjectId) : null;
      if (!alive) return;
      if (p) { useProject.getState().load(p); set({ savedAt: p.updatedAt }); } else set({ picker: true });
      if (p && db.shouldRemindBackup(meta.lastBackupAt ?? meta.firstUseAt ?? Date.now(), Date.now())) setBackupReminder(true);
      setBooting(false);
    })();
    const stopAutosave = startAutosave({ onSaved: (p) => set({ savedAt: p.updatedAt }) });
    return () => { alive = false; stopAutosave(); engine.release(); };
  }, [set]);

  useEffect(() => { engine.sync(project); }, [project]);

  // Venu d'une page instrument (« Utiliser dans le studio ») : on ajoute la piste et on la sélectionne.
  useEffect(() => {
    const pending = useUI.getState().pendingTrack;
    if (!project || !pending) return;
    set({ pendingTrack: null });
    if (pending.instrument === 'drums') {
      if (pending.drums) useProject.getState().apply('applyDrums', pending.drums);
      set({ editor: 'drums', dock: 'editor' });
      notify(pending.drums ? 'Ton rythme est dans la boîte à rythmes.' : 'La batterie est ici : clique les cases pour créer ton rythme.', 'success');
      document.querySelector('.drum')?.scrollIntoView({ block: 'center' });
      return;
    }
    useProject.getState().apply('addTrack', pending.instrument, pending.notes ?? []);
    set({ selectedTrack: useProject.getState().project.tracks.at(-1).id, editor: 'notes', dock: 'editor' });
    notify(`${pending.name} ajouté : joue-le au clavier ou dessine dans la grille.`, 'success');
  }, [project, set, notify]);

  // Raccourcis : Espace = lecture, Ctrl+Z / Ctrl+Y = annuler / refaire.
  useEffect(() => {
    const onKey = (e) => {
      if (isTyping(e) || !useProject.getState().project) return;
      const mod = e.ctrlKey || e.metaKey;
      if (e.code === 'Space' && !mod) {
        if (e.target.closest?.('button, [role="tab"]')) e.target.blur();
        e.preventDefault();
        engine.toggle().then(() => engine.isPlaying() && useOnboarding.getState().complete('play'));
      } else if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); useProject.getState().undo(); }
      else if (mod && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) { e.preventDefault(); useProject.getState().redo(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const pick = async (styleId) => {
    const p = createStarterProject(styleId);
    engine.stop();
    useProject.getState().load(p);
    set({ picker: false, selectedTrack: 'synth', chordBar: 0, editor: 'drums', dock: 'editor' });
    await db.saveProject(p);
    db.requestPersistentStorage();
    await engine.play();
    useOnboarding.getState().complete('play');
  };

  const backupNow = async () => {
    downloadBlob(db.exportProjectFile(project), `${safeFileName(project.name)}.p4beat.json`);
    await db.setMeta({ lastBackupAt: Date.now() });
    setBackupReminder(false);
    notify('Copie de sécurité téléchargée.', 'success');
  };
  const later = async () => { await db.setMeta({ lastBackupAt: Date.now() }); setBackupReminder(false); };

  const startLesson = () => {
    useOnboarding.getState().markCelebrated();
    navigate('/apprendre/tempo');
  };

  if (booting) return <div className="boot">P4 IN DE BEAT</div>;
  if (picker || !project) return <StylePicker onPick={pick} onClose={project ? () => set({ picker: false }) : null} />;

  return (
    <div className="studio">
      <TransportBar />
      {backupReminder && (
        <div className="banner" role="status">
          <ShieldAlert size={18} aria-hidden="true" />
          <p><b>Exporte une copie de sécurité.</b> Tes projets vivent dans ce navigateur : effacer ses données efface tout.</p>
          <button type="button" className="btn btn--sm btn--primary" onClick={backupNow}>Exporter maintenant</button>
          <button type="button" className="icon-btn" onClick={later} aria-label="Me le rappeler plus tard"><X size={16} aria-hidden="true" /></button>
        </div>
      )}
      {lessonId && <ExerciseBanner key={`${lessonId}-${project.id}`} lessonId={lessonId} onClose={() => setParams({})} />}
      {cabin && <Suspense fallback={null}><CabinPanel /></Suspense>}
      <main className={`studio__main ${browserHidden ? 'no-browser' : ''}`}>
        <Browser />
        {browserOpen && <button type="button" className="studio__scrim" onClick={() => set({ browserOpen: false })} aria-label="Fermer le navigateur" />}
        <div className={`studio__center ${dockHidden ? 'no-dock' : ''}`} ref={centerRef} style={arrangeH ? { '--arrange-h': `${arrangeH}px` } : undefined}>
          <Arrangement />
          {!dockHidden && <Splitter boxRef={centerRef} />}
          {!dockHidden && <Dock />}
        </div>
      </main>
      {(quickHelp ?? !advanced) && <InfoBar />}
      {keysFloat && (
        <FloatWin title="Clavier flottant" pos={keysPos} onMove={(p) => set({ keysPos: p })}>
          <InstrumentKeys />
        </FloatWin>
      )}
      {allDone && <Celebration onClose={() => useOnboarding.getState().markCelebrated()} onLesson={startLesson} />}
      {toast && <p key={toast.id} className={`toast toast--${toast.kind}`} role="status">{toast.text}</p>}
    </div>
  );
}
