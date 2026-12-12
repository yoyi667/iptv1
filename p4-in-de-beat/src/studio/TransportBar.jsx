import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Square, Undo2, Redo2, Download, Repeat, Volume2, Check, Loader2, Timer, Piano, GraduationCap, Mic, Disc3, ChevronDown, Layers, Music2, PanelLeft, PanelBottom, SlidersHorizontal, BadgeInfo } from 'lucide-react';
import { useProject } from '../store/projectStore.js';
import { useOnboarding } from '../onboarding/onboardingStore.js';
import { setMeta } from '../store/persistence.js';
import * as engine from '../audio/engine.js';
import { renderProjectToWav, downloadBlob, safeFileName } from '../audio/exportWav.js';
import { projectToMidiBlob } from '../audio/exportMidi.js';
import { usePlaying, useAudioReady } from './hooks.js';
import { useUI } from './uiStore.js';
import Tip from '../onboarding/Tip.jsx';
import HelpButton from '../onboarding/HelpButton.jsx';
import ProjectsMenu from './ProjectsMenu.jsx';
import IdeaButton from './IdeaButton.jsx';
import Lcd from './Lcd.jsx';
import MenuBar from './MenuBar.jsx';
import { Knob } from '../ui/Knob.jsx';
import { masterVolOf, transposeOf, masterVolText, transposeText, MASTER_MAX } from '../music/master.js';

export default function TransportBar() {
  const project = useProject((s) => s.project);
  const { apply, applyLive, undo, redo, past, future } = useProject();
  const { advanced, savedAt, cabin, browserOpen, browserHidden, dockHidden, dock, quickHelp, set, notify } = useUI();
  const wide = typeof window !== 'undefined' && window.matchMedia('(min-width: 1101px)').matches;
  const help = quickHelp ?? !advanced;
  const playing = usePlaying();
  const audioReady = useAudioReady();
  const [exporting, setExporting] = useState(false);
  const saved = savedAt >= project.updatedAt;

  const togglePlay = async () => {
    await engine.toggle();
    if (!playing) useOnboarding.getState().complete('play');
  };

  const closeExport = () => document.getElementById('export-pop')?.hidePopover?.();
  const exportStems = async () => {
    closeExport();
    setExporting('Pistes…');
    try {
      const { exportStemsZip } = await import('../audio/exportStems.js');
      const blob = await exportStemsZip(project, { onProgress: (n, total) => setExporting(`Piste ${n} / ${total}…`) });
      downloadBlob(blob, `${safeFileName(project.name)}-pistes.zip`);
      notify('Pistes séparées exportées : un fichier .zip avec un WAV par piste.', 'success');
    } catch {
      notify('L’export des pistes a échoué. Réessaie, ou recharge la page si ça continue.', 'error');
    } finally {
      setExporting(false);
    }
  };
  const exportMidi = () => {
    closeExport();
    try {
      downloadBlob(projectToMidiBlob(project), `${safeFileName(project.name)}.mid`);
      notify('Fichier MIDI exporté : ouvre-le dans un autre logiciel de musique.', 'success');
    } catch {
      notify('L’export MIDI a échoué. Réessaie.', 'error');
    }
  };

  const exportWav = async () => {
    setExporting(true);
    try {
      const blob = await renderProjectToWav(project, 2);
      if (project.song.mode === 'song') notify('Morceau entier exporté.', 'success');
      downloadBlob(blob, `${safeFileName(project.name)}.wav`);
      useOnboarding.getState().complete('export');
      setMeta({ lastWavAt: Date.now() });
      notify('Ton beat est enregistré en WAV dans tes téléchargements.', 'success');
    } catch {
      notify('L’export a échoué. Réessaie, ou recharge la page si ça continue.', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <header className="transport" aria-label="Commandes du studio">
      <MenuBar onExportWav={exportWav} onExportStems={exportStems} onExportMidi={exportMidi} />
      <div className="transport__row transport__row--app">
      <Link to="/" className="transport__logo" aria-label="P4 IN DE BEAT, retour à l’accueil">P4</Link>
      <nav className="transport__nav" aria-label="Sections">
        <Link to="/instruments"><Piano size={15} aria-hidden="true" /> Instruments</Link>
        <Link to="/apprendre"><GraduationCap size={15} aria-hidden="true" /> Apprendre</Link>
        <Link to="/dj"><Disc3 size={15} aria-hidden="true" /> DJ</Link>
      </nav>
      <input
        className="transport__name" value={project.name} aria-label="Nom du projet" maxLength={60}
        onChange={(e) => applyLive('name', 'setName', e.target.value)}
      />

      <div className="transport__group transport__group--end">
        <span className={`save-state ${saved ? 'is-saved' : ''}`} aria-live="polite">
          {saved ? <><Check size={14} aria-hidden="true" /> <span className="transport__label">Enregistré</span></> : <><Loader2 size={14} className="spin" aria-hidden="true" /> <span className="transport__label">Enregistrement…</span></>}
        </span>
        <button type="button" className={`toggle ${cabin ? 'is-on' : ''}`} aria-pressed={cabin} onClick={() => set({ cabin: !cabin })} title="Cabine : pose ta voix sur l’instru, enregistre ton tag">
          <Mic size={14} aria-hidden="true" /> <span className="toggle__label">Cabine</span>
        </button>
        <ProjectsMenu />
        <div className="tip-anchor">
          <div className="split-btn">
            <button type="button" className="btn btn--primary" onClick={exportWav} disabled={!!exporting}>
              {exporting ? <Loader2 size={16} className="spin" aria-hidden="true" /> : <Download size={16} aria-hidden="true" />}
              {exporting ? (typeof exporting === 'string' ? exporting : 'Export en cours…') : 'Exporter en WAV'}
            </button>
            <button type="button" className="btn btn--primary split-btn__more" popoverTarget="export-pop" disabled={!!exporting} aria-label="Autres exports : pistes séparées, MIDI"><ChevronDown size={16} aria-hidden="true" /></button>
          </div>
          <div id="export-pop" popover="auto" className="menu-pop export-pop">
            <button type="button" className="menu-item" onClick={exportStems}><Layers size={16} aria-hidden="true" /><span>Pistes séparées (.zip)<small>Un WAV par piste, pour finir le mix dans un autre logiciel.</small></span></button>
            <button type="button" className="menu-item" onClick={exportMidi}><Music2 size={16} aria-hidden="true" /><span>Notes en MIDI (.mid)<small>La batterie et les mélodies, à rejouer avec d’autres sons.</small></span></button>
          </div>
          <Tip step="export" placement="below-end" />
        </div>
        <div className="segmented" role="group" aria-label="Niveau d’affichage">
          <button type="button" aria-pressed={!advanced} onClick={() => set({ advanced: false })}>Débutant</button>
          <button type="button" aria-pressed={advanced} onClick={() => set({ advanced: true })}>Avancé</button>
        </div>
      </div>
      </div>
      <div className="transport__row transport__row--control">
        <div className="viewbtns" role="group" aria-label="Vues">
          <button type="button" className={`icon-btn transport__browser ${(wide ? !browserHidden : browserOpen) ? 'is-on' : ''}`} aria-pressed={wide ? !browserHidden : browserOpen} onClick={() => set(wide ? { browserHidden: !browserHidden } : { browserOpen: !browserOpen })} aria-label="Navigateur : sons, instruments, effets, projets" title="Navigateur"><PanelLeft size={18} aria-hidden="true" /></button>
          <button type="button" className={`icon-btn viewbtns__opt ${!dockHidden ? 'is-on' : ''}`} aria-pressed={!dockHidden} onClick={() => set({ dockHidden: !dockHidden })} aria-label="Zone du bas : éditeurs, mixage, effets" title="Éditeurs (zone du bas)"><PanelBottom size={18} aria-hidden="true" /></button>
          <button type="button" className={`icon-btn viewbtns__opt ${!dockHidden && dock === 'fx' ? 'is-on' : ''}`} aria-pressed={!dockHidden && dock === 'fx'} onClick={() => set(!dockHidden && dock === 'fx' ? { dock: 'editor' } : { dock: 'fx', dockHidden: false })} aria-label="Inspecteur : effets de la piste" title="Inspecteur (effets de la piste)"><SlidersHorizontal size={18} aria-hidden="true" /></button>
          <button type="button" className={`icon-btn viewbtns__opt ${help ? 'is-on' : ''}`} aria-pressed={help} onClick={() => set({ quickHelp: !help })} aria-label="Aide rapide : explique ce que tu survoles" title="Aide rapide"><BadgeInfo size={18} aria-hidden="true" /></button>
        </div>
        <div className="transport__history">
          <button type="button" className="icon-btn" onClick={undo} disabled={!past.length} aria-label="Annuler (Ctrl+Z)" title="Annuler (Ctrl+Z)"><Undo2 size={18} aria-hidden="true" /></button>
          <button type="button" className="icon-btn" onClick={redo} disabled={!future.length} aria-label="Refaire (Ctrl+Y)" title="Refaire (Ctrl+Y)"><Redo2 size={18} aria-hidden="true" /></button>
        </div>
        <div className="transport__group">
          {!audioReady && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => engine.startAudio()}>
              <Volume2 size={16} aria-hidden="true" /> Démarrer le son
            </button>
          )}
          <div className="tip-anchor">
            <button type="button" className={`play-btn ${playing ? 'is-playing' : ''}`} onClick={togglePlay} aria-label={playing ? 'Arrêter (Espace)' : 'Lecture (Espace)'} aria-pressed={playing}>
              {playing ? <Square size={18} fill="currentColor" aria-hidden="true" /> : <Play size={20} fill="currentColor" aria-hidden="true" />}
            </button>
            <Tip step="play" placement="below" />
          </div>
          {advanced && (
            <label className="swing">
              <span>Swing</span>
              <input type="range" min={0} max={0.5} step={0.01} value={project.swing} onChange={(e) => applyLive('swing', 'setSwing', Number(e.target.value))} />
              <output>{Math.round(project.swing * 200)} %</output>
            </label>
          )}
          <button type="button" className={`toggle ${project.metronome ? 'is-on' : ''}`} aria-pressed={project.metronome} onClick={() => apply('setFlag', 'metronome', !project.metronome)} title="Métronome : un clic sur chaque temps">
            <Timer size={16} aria-hidden="true" /> <span className="toggle__label">Métronome</span>
          </button>
          <button type="button" className={`toggle ${project.loop ? 'is-on' : ''}`} aria-pressed={project.loop} onClick={() => apply('setFlag', 'loop', !project.loop)} title="Boucle : rejoue les 4 mesures sans s’arrêter">
            <Repeat size={16} aria-hidden="true" /> <span className="toggle__label">Boucle</span>
          </button>
          <Lcd />
          <div className="master" role="group" aria-label="Réglages généraux">
            <Knob small label="Volume" value={masterVolOf(project)} min={0} max={MASTER_MAX} def={1} center={1} format={masterVolText} onChange={(v) => applyLive('master-vol', 'setMaster', { masterVol: v })} />
            <Knob small label="Hauteur" value={transposeOf(project)} min={-12} max={12} def={0} center={0} step={1} format={transposeText} onChange={(v) => applyLive('master-tr', 'setMaster', { transpose: v })} />
          </div>
          <IdeaButton />
          <HelpButton title="Lecture et tempo">
            <p><b>Lecture</b> (ou la barre Espace) lance ton beat. Il tourne en boucle sur 4 mesures.</p>
            <p><b>BPM</b> = la vitesse : le nombre de temps par minute. Drill ≈ 142, RnB ≈ 75.</p>
            <p>Les boutons ronds <b>Volume</b> et <b>Hauteur</b> règlent tout le morceau : le volume général, et la hauteur de toutes les notes (en demi-tons, sauf la batterie). Double-clic = remise à zéro.</p>
            <p><b>Métronome</b> : un clic sur chaque temps pour sentir la pulsation.</p>
            {advanced && <p><b>Swing</b> : décale une double-croche sur deux pour un groove plus « balancé ».</p>}
          </HelpButton>
        </div>
      </div>
    </header>
  );
}
