import { useEffect, useRef, useState } from 'react';
import { Magnet, Trash2, Spline, Plus, X, Minus, Pencil, Paintbrush, Eraser, Scissors, SquareDashed, VolumeX, ZoomIn, ZoomOut, MoveVertical, Ghost, Ear } from 'lucide-react';
import { useProject } from '../store/projectStore.js';
import { fitNote } from '../store/projectOps.js';
import { isInScale, snapToScale, midiToName, ROOTS, FR_NAMES, MODES } from '../music/theory.js';
import * as engine from '../audio/engine.js';
import { CATALOG, getInstrument } from '../music/catalog.js';
import { usePlaying, usePlayStep, useSelectedTrack } from './hooks.js';
import { useUI, trackColor } from './uiStore.js';
import HelpButton from '../onboarding/HelpButton.jsx';
import AutoLane from './AutoLane.jsx';
import AutoWriter from './AutoWriter.jsx';
import { meterOf } from '../music/meter.js';
import { autoOf } from '../music/automation.js';

const BLACK = [1, 3, 6, 8, 10];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const BASE_W = 768;
export const TOOLS = [
  { id: 'pencil', label: 'Crayon', icon: Pencil, help: 'dessine, déplace, allonge' },
  { id: 'brush', label: 'Pinceau', icon: Paintbrush, help: 'glisse pour peindre une suite de notes' },
  { id: 'erase', label: 'Gomme', icon: Eraser, help: 'clique ou glisse sur les notes à effacer' },
  { id: 'cut', label: 'Découper', icon: Scissors, help: 'clique dans une note pour la couper en deux' },
  { id: 'select', label: 'Sélection', icon: SquareDashed, help: 'trace un cadre, puis déplace ou règle les notes' },
  { id: 'mute', label: 'Muet', icon: VolumeX, help: 'clique une note pour la rendre muette (ou la rallumer)' },
  { id: 'listen', label: 'Écouter', icon: Ear, help: 'clique une note (ou une ligne vide) pour l’entendre, sans rien changer' },
];
/** Lignes sous la grille : force des notes, puis les courbes d'automation (le tempo vaut pour tout le morceau). */
const LANES = [['vel', 'Force', 'Force des notes'], ['volume', 'Vol.', 'Automation du volume'], ['filter', 'Filtre', 'Automation du filtre'], ['reverb', 'Reverb', 'Automation de la reverb'], ['delay', 'Écho', 'Automation de l’écho'], ['tempo', 'Tempo', 'Automation du tempo (tout le morceau)']];
/** Aimantation : en 6/8 le temps dure 6 cases (3 croches). */
export const snapsFor = (m) => [[1, '1 pas'], [2, m.beat === 6 ? 'Croche' : '½ temps'], [m.beat, 'Temps'], [m.bar, 'Mesure']];

function Playhead({ steps }) {
  const playing = usePlaying();
  const step = usePlayStep();
  if (!playing || step < 0) return null;
  return <div className="grid__playhead" style={{ left: `${(step / steps) * 100}%` }} aria-hidden="true" />;
}

export default function NoteGrid() {
  const project = useProject((s) => s.project);
  const meter = meterOf(project);
  const STEPS = meter.bar * 4;
  const apply = useProject((s) => s.apply);
  const applyLive = useProject((s) => s.applyLive);
  const { magnet, slideTool, advanced, tool, gridSnap, zoomX, rowH: ROW, ghosts, set } = useUI();
  const track = useSelectedTrack();
  const selectedTrack = track.id;
  const { root, mode } = project.scale;
  const [lo, hi] = getInstrument(track.instrument).range;
  const pitches = [];
  for (let p = hi; p >= lo; p--) pitches.push(p);

  const laneRef = useRef(null);
  const scrollRef = useRef(null);
  const velRef = useRef(null);
  const lastLen = useRef(2);
  const lastPreview = useRef(null);
  const [drag, setDrag] = useState(null);
  const [sel, setSel] = useState(() => new Set());
  const [heard, setHeard] = useState(null); // outil Écouter : note qui sonne
  const heardT = useRef(0);
  const [lane, setLane] = useState('vel');

  // À chaque changement de piste, on fait défiler vers ses notes et on vide la sélection.
  useEffect(() => {
    setSel(new Set());
    const el = scrollRef.current;
    if (!el) return;
    const notes = track.notes;
    const center = notes.length ? notes.reduce((a, n) => a + n.pitch, 0) / notes.length : (lo + hi) / 2;
    el.scrollTop = (hi - center) * ROW - el.clientHeight / 2;
  }, [selectedTrack]); // eslint-disable-line react-hooks/exhaustive-deps

  const snap = (p) => (magnet ? snapToScale(p, root, mode) : p);
  const snapStep = (st) => Math.floor(st / gridSnap) * gridSnap;
  const roundSteps = (d) => Math.round(d / gridSnap) * gridSnap;
  const pos = (e) => {
    const r = laneRef.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * STEPS;
    return { x: clamp(x, 0, STEPS), step: clamp(Math.floor(x), 0, STEPS - 1), y: clamp(hi - (e.clientY - r.top) / ROW, lo - 1, hi + 1), pitch: clamp(hi - Math.floor((e.clientY - r.top) / ROW), lo, hi) };
  };
  const hear = (pitch) => {
    if (lastPreview.current === pitch) return;
    lastPreview.current = pitch;
    engine.preview(track.id, pitch, 0.3);
  };
  const noteAt = (e) => track.notes.find((x) => x.id === e.target.closest('[data-note]')?.dataset.note);
  const ids = [...sel].filter((id) => track.notes.some((n) => n.id === id));
  const targets = ids.length ? ids : track.notes.map((n) => n.id);
  const capture = (e) => { laneRef.current.setPointerCapture(e.pointerId); lastPreview.current = null; };

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    laneRef.current.focus({ preventScroll: true });
    const at = pos(e);
    const n = noteAt(e);
    if (tool === 'listen') {
      const dur = n ? Math.min(2, (n.length * 15) / project.bpm) : 0.3;
      engine.preview(track.id, n ? n.pitch : at.pitch, dur);
      if (n) { setHeard(n.id); clearTimeout(heardT.current); heardT.current = setTimeout(() => setHeard(null), Math.max(200, dur * 1000)); }
      return;
    }
    if (tool === 'mute') {
      if (n) apply('updateNotes', track.id, sel.has(n.id) ? ids : [n.id], { mute: !n.mute });
      return;
    }
    if (tool === 'cut') {
      if (n) apply('splitNote', track.id, n.id, Math.max(n.start + 1, Math.round(at.x / gridSnap) * gridSnap));
      return;
    }
    if (tool === 'erase') {
      capture(e);
      setDrag({ mode: 'erase', gone: new Set(n ? [n.id] : []) });
      return;
    }
    if (n && (tool === 'pencil' || tool === 'select')) {
      if (tool === 'pencil' && (slideTool || e.altKey)) { apply('updateNote', track.id, n.id, { slide: !n.slide }); return; }
      const group = tool === 'select' && sel.has(n.id) ? ids : [n.id];
      if (!sel.has(n.id) || tool === 'pencil') setSel(new Set(e.shiftKey ? [...sel, n.id] : [n.id]));
      const r = e.target.closest('[data-note]').getBoundingClientRect();
      capture(e);
      hear(n.pitch);
      const resize = tool === 'pencil' && e.clientX > r.right - 8;
      setDrag({ mode: resize ? 'resize' : 'move', id: n.id, group, origin: at, base: n, draft: n, dStep: 0, dPitch: 0 });
      return;
    }
    if (tool === 'select') {
      if (!e.shiftKey) setSel(new Set());
      capture(e);
      setDrag({ mode: 'marquee', origin: at, at });
      return;
    }
    // Crayon ou pinceau sur une case vide : nouvelle note.
    const pitch = snap(at.pitch);
    const start = snapStep(at.step);
    const len = tool === 'brush' ? Math.max(gridSnap, lastLen.current) : Math.max(gridSnap, roundSteps(lastLen.current));
    const draft = fitNote({ id: 'draft', pitch, start, length: len, velocity: 0.8, slide: false }, STEPS);
    capture(e);
    hear(pitch);
    setDrag(tool === 'brush' ? { mode: 'brush', drafts: [draft], len } : { mode: 'create', origin: at, base: draft, draft });
  };

  const onPointerMove = (e) => {
    if (!drag) return;
    const at = pos(e);
    if (drag.mode === 'erase') {
      // Pendant un glissé, l'événement vise la grille (capture) : on cherche la note sous le pointeur.
      const under = document.elementFromPoint(e.clientX, e.clientY);
      const n = track.notes.find((x) => x.id === under?.closest?.('[data-note]')?.dataset.note);
      if (n && !drag.gone.has(n.id)) setDrag({ ...drag, gone: new Set([...drag.gone, n.id]) });
      return;
    }
    if (drag.mode === 'marquee') { setDrag({ ...drag, at }); return; }
    if (drag.mode === 'brush') {
      const last = drag.drafts.at(-1);
      const next = last.start + drag.len;
      if (at.step >= next && next < STEPS) {
        const pitch = snap(at.pitch);
        hear(pitch);
        setDrag({ ...drag, drafts: [...drag.drafts, fitNote({ ...last, id: `draft-${next}`, start: next, pitch }, STEPS)] });
      }
      return;
    }
    if (drag.mode === 'move') {
      const dStep = roundSteps(at.step - drag.origin.step);
      const dPitch = snap(drag.base.pitch + at.pitch - drag.origin.pitch) - drag.base.pitch;
      hear(drag.base.pitch + dPitch);
      setDrag({ ...drag, dStep, dPitch, draft: fitNote({ ...drag.base, start: drag.base.start + dStep, pitch: drag.base.pitch + dPitch }, STEPS) });
      return;
    }
    const length = Math.max(gridSnap, roundSteps(at.step - drag.base.start + 1));
    setDrag({ ...drag, draft: fitNote({ ...drag.base, length: drag.mode === 'create' && gridSnap === 1 ? Math.max(1, at.step - drag.base.start + 1) : length }, STEPS) });
  };

  const onPointerUp = () => {
    if (!drag) return;
    if (drag.mode === 'erase') { if (drag.gone.size) apply('removeNotes', track.id, [...drag.gone]); }
    else if (drag.mode === 'brush') { apply('addNotes', track.id, drag.drafts.map(({ pitch, start, length }) => ({ pitch, start, length }))); }
    else if (drag.mode === 'marquee') {
      const [x0, x1] = [Math.min(drag.origin.x, drag.at.x), Math.max(drag.origin.x, drag.at.x)];
      const [y0, y1] = [Math.min(drag.origin.y, drag.at.y), Math.max(drag.origin.y, drag.at.y)];
      const hit = track.notes.filter((n) => n.start < x1 && n.start + n.length > x0 && n.pitch + 1 > y0 && n.pitch < y1).map((n) => n.id);
      setSel((old) => new Set([...old, ...hit]));
    } else if (drag.mode === 'create') {
      const { pitch, start, length } = drag.draft;
      apply('addNote', track.id, { pitch, start, length });
      lastLen.current = length;
    } else if (drag.mode === 'move' && (drag.dStep || drag.dPitch)) {
      if (drag.group.length > 1) apply('updateNotes', track.id, drag.group, (n) => ({ start: n.start + drag.dStep, pitch: n.pitch + drag.dPitch }));
      else apply('updateNote', track.id, drag.id, { pitch: drag.draft.pitch, start: drag.draft.start });
    } else if (drag.mode === 'resize' && drag.draft.length !== drag.base.length) {
      apply('updateNote', track.id, drag.id, { length: drag.draft.length });
      lastLen.current = drag.draft.length;
    }
    setDrag(null);
  };

  // Clavier dans la grille : Suppr efface, flèches déplacent / transposent, Ctrl+A sélectionne tout.
  const onKeyDown = (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'a') { e.preventDefault(); setSel(new Set(track.notes.map((n) => n.id))); return; }
    if (e.key === 'Escape') { setSel(new Set()); return; }
    if (!ids.length) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); apply('removeNotes', track.id, ids); setSel(new Set()); return; }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); apply('transposeNotes', track.id, ids, (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 12 : 1)); return; }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); apply('updateNotes', track.id, ids, (n) => ({ start: n.start + (e.key === 'ArrowRight' ? gridSnap : -gridSnap) })); }
  };

  // Ligne de vélocité : glisser verticalement sur une barre règle la force des notes qui commencent là.
  const velAt = (e) => {
    const r = velRef.current.getBoundingClientRect();
    const step = clamp(Math.floor(((e.clientX - r.left) / r.width) * STEPS), 0, STEPS - 1);
    const velocity = Math.round(clamp(1 - (e.clientY - r.top) / r.height, 0.05, 1) * 100) / 100;
    const hit = track.notes.filter((n) => step >= n.start && step < n.start + Math.max(1, Math.min(n.length, 2)));
    return { velocity, ids: hit.some((n) => sel.has(n.id)) ? ids : hit.map((n) => n.id) };
  };
  const onVelDown = (e) => {
    if (e.button !== 0) return;
    const v = velAt(e);
    if (!v.ids.length) return;
    velRef.current.setPointerCapture(e.pointerId);
    setDrag({ mode: 'vel', ids: v.ids, velocity: v.velocity });
  };
  const onVelMove = (e) => { if (drag?.mode === 'vel') setDrag({ ...drag, velocity: velAt(e).velocity }); };
  const onVelUp = () => {
    if (drag?.mode !== 'vel') return;
    apply('updateNotes', track.id, drag.ids, { velocity: drag.velocity });
    setDrag(null);
  };

  const remove = (e, id) => { e.preventDefault(); apply('removeNote', track.id, id); };
  const moving = drag?.mode === 'move' ? new Set(drag.group) : null;
  const notes = track.notes
    .filter((n) => !(drag?.mode === 'erase' && drag.gone.has(n.id)))
    .map((n) => {
      if (moving?.has(n.id)) return n.id === drag.id ? drag.draft : fitNote({ ...n, start: n.start + drag.dStep, pitch: n.pitch + drag.dPitch }, STEPS);
      if (drag?.mode === 'resize' && drag.id === n.id) return drag.draft;
      if (drag?.mode === 'vel' && drag.ids.includes(n.id)) return { ...n, velocity: drag.velocity };
      return n;
    });
  if (drag?.mode === 'create') notes.push(drag.draft);
  if (drag?.mode === 'brush') notes.push(...drag.drafts);
  const ghostNotes = ghosts ? project.tracks.filter((t) => t.id !== track.id).flatMap((t) => t.notes.filter((n) => n.pitch >= lo && n.pitch <= hi).map((n) => ({ ...n, color: trackColor(t), key: `${t.id}-${n.id}` }))) : [];
  const targetNotes = track.notes.filter((n) => targets.includes(n.id));
  const allMuted = targetNotes.length > 0 && targetNotes.every((n) => n.mute);
  const avgVel = targetNotes.length ? Math.round((targetNotes.reduce((a, n) => a + (n.velocity ?? 0.8), 0) / targetNotes.length) * 100) / 100 : 0.8;
  const mq = drag?.mode === 'marquee' ? { left: Math.min(drag.origin.x, drag.at.x), right: Math.max(drag.origin.x, drag.at.x), top: hi + 1 - Math.max(drag.origin.y, drag.at.y), bottom: hi + 1 - Math.min(drag.origin.y, drag.at.y) } : null;
  const color = trackColor(track);
  const addTrack = (instrument) => {
    apply('addTrack', instrument);
    set({ selectedTrack: useProject.getState().project.tracks.at(-1).id, slideTool: false });
    document.getElementById('add-track')?.hidePopover?.();
  };
  const removeTrack = () => {
    if (!window.confirm(`Retirer la piste « ${track.name} » et ses notes ? (Ctrl+Z pour annuler)`)) return;
    apply('removeTrack', track.id);
    set({ selectedTrack: useProject.getState().project.tracks[0].id });
  };
  const modes = advanced ? Object.keys(MODES) : ['major', 'minor'];

  return (
    <section className="panel notes" aria-labelledby="notes-title" style={{ '--track': color }}>
      <header className="panel__head">
        <h2 id="notes-title">Grille de notes</h2>
        <div className="tabs" role="tablist" aria-label="Instrument">
          {project.tracks.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={t.id === selectedTrack} className="tab" style={{ '--track': trackColor(t) }} onClick={() => set({ selectedTrack: t.id, slideTool: false })}>
              <span className="tab__dot" aria-hidden="true" />{t.name}
            </button>
          ))}
          <button type="button" className="tab tab--add" popoverTarget="add-track" aria-label="Ajouter un instrument"><Plus size={14} aria-hidden="true" /></button>
          <div id="add-track" popover="auto" className="menu-pop add-track">
            <p className="menu-pop__title">Ajouter un instrument</p>
            {CATALOG.filter((c) => c.id !== 'drums').map((c) => (
              <button key={c.id} type="button" className="menu-item" style={{ '--track': c.color }} onClick={() => addTrack(c.id)}>
                <span><span className="tab__dot" aria-hidden="true" />{c.name}</span><small>{c.family}</small>
              </button>
            ))}
          </div>
        </div>
        <HelpButton title="Grille de notes">
          <p>Chaque ligne est une note (grave en bas, aigu en haut). Le temps avance de gauche à droite : 4 mesures.</p>
          <p><b>Clique</b> pour dessiner une note, <b>glisse</b> pour la déplacer, tire son <b>bord droit</b> pour l’allonger. <b>Double-clic</b> ou clic droit pour l’effacer.</p>
          <p>Les lignes éclairées sont les notes de ta <b>gamme</b> : elles sonnent juste ensemble. L’<b>aimant</b> colle tes notes sur ces lignes.</p>
          <p><b>Slide 808</b> (basse) : la note glisse vers la suivante, comme en drill.</p>
        </HelpButton>
      </header>

      <div className="notes__tools">
        <label className="select">
          <span>Gamme</span>
          <select value={root} onChange={(e) => apply('setScale', e.target.value, mode)} aria-label="Note de départ de la gamme">
            {ROOTS.map((r, i) => <option key={r} value={r}>{FR_NAMES[i]}</option>)}
          </select>
          <select value={mode} onChange={(e) => apply('setScale', root, e.target.value)} aria-label="Couleur de la gamme">
            {(modes.includes(mode) ? modes : [...modes, mode]).map((m) => <option key={m} value={m}>{MODES[m].label}</option>)}
          </select>
        </label>
        <button type="button" className={`toggle ${magnet ? 'is-on' : ''}`} aria-pressed={magnet} onClick={() => set({ magnet: !magnet })} title="Aimant : les notes se collent à la gamme">
          <Magnet size={16} aria-hidden="true" /> <span className="toggle__label">Rester dans la gamme</span>
        </button>
        {track.instrument === 'bass' && (
          <button type="button" data-tool="slide" className={`toggle ${slideTool ? 'is-on' : ''}`} aria-pressed={slideTool} onClick={() => set({ slideTool: !slideTool })} title="Clique une note pour la faire glisser vers la suivante">
            <Spline size={16} aria-hidden="true" /> <span className="toggle__label">Slide 808</span>
          </button>
        )}
        <button type="button" className="toggle toggle--danger" onClick={() => apply('clearTrack', track.id)} disabled={!track.notes.length}>
          <Trash2 size={16} aria-hidden="true" /> <span className="toggle__label">Vider la piste</span>
        </button>
        <button type="button" className="toggle toggle--danger" onClick={removeTrack} disabled={project.tracks.length <= 1} title="Retirer cet instrument du projet">
          <X size={16} aria-hidden="true" /> <span className="toggle__label">Retirer</span>
        </button>
      </div>

      <div className="notes__edit" role="toolbar" aria-label="Outils de la grille">
        <div className="tools" role="group" aria-label="Outil">
          {TOOLS.map(({ id, label, icon: Icon, help }) => (
            <button key={id} type="button" className="tool" aria-pressed={tool === id} onClick={() => set({ tool: id })} title={`${label} : ${help}`}>
              <Icon size={15} aria-hidden="true" /><span className="tool__label">{label}</span>
            </button>
          ))}
        </div>
        <label className="select select--sm" title="Aimantation : où se calent le début et la longueur des notes">
          <span>Grille</span>
          <select value={gridSnap} onChange={(e) => set({ gridSnap: Number(e.target.value) })} aria-label="Aimantation du temps">
            {snapsFor(meter).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <div className="zoom" role="group" aria-label="Zoom">
          <button type="button" className="icon-btn" onClick={() => set({ zoomX: Math.max(1, zoomX - 0.5) })} disabled={zoomX <= 1} aria-label="Dézoomer (temps)" title="Dézoomer (temps)"><ZoomOut size={15} aria-hidden="true" /></button>
          <button type="button" className="icon-btn" onClick={() => set({ zoomX: Math.min(4, zoomX + 0.5) })} disabled={zoomX >= 4} aria-label="Zoomer (temps)" title="Zoomer (temps)"><ZoomIn size={15} aria-hidden="true" /></button>
          <button type="button" className="icon-btn" onClick={() => set({ rowH: Math.max(10, ROW - 3) })} disabled={ROW <= 10} aria-label="Lignes plus fines" title="Lignes plus fines"><MoveVertical size={13} aria-hidden="true" /><Minus size={11} aria-hidden="true" /></button>
          <button type="button" className="icon-btn" onClick={() => set({ rowH: Math.min(25, ROW + 3) })} disabled={ROW >= 25} aria-label="Lignes plus hautes" title="Lignes plus hautes"><MoveVertical size={13} aria-hidden="true" /><Plus size={11} aria-hidden="true" /></button>
        </div>
        <button type="button" className={`toggle ${ghosts ? 'is-on' : ''}`} aria-pressed={ghosts} onClick={() => set({ ghosts: !ghosts })} title="Notes fantômes : voir en transparence les notes des autres pistes">
          <Ghost size={16} aria-hidden="true" /> <span className="toggle__label">Fantômes</span>
        </button>
      </div>

      <div className="inspector" role="group" aria-label="Inspecteur des notes">
        <span className="inspector__what">{ids.length ? `${ids.length} note${ids.length > 1 ? 's' : ''} choisie${ids.length > 1 ? 's' : ''}` : 'Toute la piste'}</span>
        <button type="button" className="btn btn--ghost btn--sm" disabled={!targets.length} onClick={() => apply('quantizeNotes', track.id, targets, gridSnap)} title="Quantifier : caler le début des notes sur la grille">Quantifier</button>
        <div className="inspector__tr" role="group" aria-label="Transposer">
          <span>Transposer</span>
          {[-12, -1, 1, 12].map((d) => (
            <button key={d} type="button" className="icon-btn icon-btn--text" disabled={!targets.length} onClick={() => apply('transposeNotes', track.id, targets, d)} aria-label={`${d > 0 ? 'Monter' : 'Descendre'} de ${Math.abs(d) === 12 ? 'une octave' : 'un demi-ton'}`}>{d > 0 ? `+${d}` : `−${-d}`}</button>
          ))}
        </div>
        <label className="inspector__vel" title="Vélocité : la force des notes">
          <span>Vélocité</span>
          <input type="range" min={0.05} max={1} step={0.05} value={avgVel} disabled={!targets.length} onChange={(e) => applyLive(`vel-${track.id}`, 'updateNotes', track.id, targets, { velocity: Number(e.target.value) })} aria-label="Vélocité" />
          <output>{Math.round(avgVel * 100)}</output>
        </label>
        <button type="button" className={`toggle ${allMuted ? 'is-on' : ''}`} aria-pressed={allMuted} disabled={!targets.length} onClick={() => apply('updateNotes', track.id, targets, { mute: !allMuted })} title="Rendre muettes (ou rallumer) les notes">
          <VolumeX size={15} aria-hidden="true" /> <span className="toggle__label">Muet</span>
        </button>
        {ids.length > 0 && (
          <button type="button" className="toggle toggle--danger" onClick={() => { apply('removeNotes', track.id, ids); setSel(new Set()); }}>
            <Trash2 size={15} aria-hidden="true" /> <span className="toggle__label">Effacer</span>
          </button>
        )}
      </div>

      <div className="grid" ref={scrollRef} style={{ '--row': `${ROW}px` }}>
        <div className="grid__keys" aria-hidden="true">
          {pitches.map((p) => (
            <div key={p} className={`key ${BLACK.includes(p % 12) ? 'is-black' : ''} ${isInScale(p, root, mode) ? 'in-scale' : ''} ${p % 12 === ROOTS.indexOf(root) ? 'is-root' : ''}`} style={{ height: ROW }}>
              {ROW >= 13 && (isInScale(p, root, mode) || p % 12 === 0) && <span>{midiToName(p)}</span>}
            </div>
          ))}
        </div>
        <div className="grid__scroll" onScroll={(e) => { if (velRef.current) velRef.current.parentElement.scrollLeft = e.currentTarget.scrollLeft; }}>
          <div
            ref={laneRef} tabIndex={0} className={`grid__lane tool-${tool} ${slideTool ? 'is-slide-tool' : ''}`} style={{ height: pitches.length * ROW, minWidth: BASE_W * zoomX }}
            onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={() => setDrag(null)} onKeyDown={onKeyDown}
            onContextMenu={(e) => e.preventDefault()}
            role="application" aria-label={`Grille de notes : ${track.name}. ${track.notes.length} notes. Outil : ${TOOLS.find((t) => t.id === tool)?.label}.`}
          >
            {pitches.map((p, i) => (
              <div key={p} className={`row ${isInScale(p, root, mode) ? 'in-scale' : ''} ${p % 12 === ROOTS.indexOf(root) ? 'is-root' : ''}`} style={{ top: i * ROW, height: ROW }} />
            ))}
            <div className="grid__bars" aria-hidden="true" style={{ '--beat-w': `${(meter.beat / STEPS) * 100}%`, '--step-w': `${100 / STEPS}%` }} />
            {ghostNotes.map((n) => (
              <div key={n.key} className="note note--ghost" aria-hidden="true" style={{ '--track': n.color, top: (hi - n.pitch) * ROW + 1, left: `${(n.start / STEPS) * 100}%`, width: `calc(${(n.length / STEPS) * 100}% - 2px)`, height: ROW - 2 }} />
            ))}
            {notes.filter((n) => n.pitch >= lo && n.pitch <= hi).map((n) => (
              <div
                key={n.id} data-note={n.id}
                className={`note ${n.slide ? 'is-slide' : ''} ${n.mute ? 'is-muted' : ''} ${sel.has(n.id) ? 'is-selected' : ''} ${heard === n.id ? 'is-heard' : ''} ${(drag?.id === n.id || moving?.has(n.id) || String(n.id).startsWith('draft')) ? 'is-drag' : ''}`}
                style={{ top: (hi - n.pitch) * ROW + 1, left: `${(n.start / STEPS) * 100}%`, width: `calc(${(n.length / STEPS) * 100}% - 2px)`, height: ROW - 2, '--vel': n.velocity ?? 0.8 }}
                title={`${midiToName(n.pitch)} · force ${Math.round((n.velocity ?? 0.8) * 100)}${n.slide ? ' · slide' : ''}${n.mute ? ' · muette' : ''}`}
                onDoubleClick={(e) => tool === 'pencil' && remove(e, n.id)} onContextMenu={(e) => remove(e, n.id)}
              />
            ))}
            {mq && <div className="grid__marquee" aria-hidden="true" style={{ left: `${(mq.left / STEPS) * 100}%`, width: `${((mq.right - mq.left) / STEPS) * 100}%`, top: mq.top * ROW, height: (mq.bottom - mq.top) * ROW }} />}
            <Playhead steps={STEPS} />
          </div>
        </div>
      </div>
      <div className="vel__pick" role="group" aria-label="Ligne sous la grille">
        {LANES.map(([id, short, full]) => (
          <button key={id} type="button" aria-pressed={lane === id} aria-label={full} title={full} className={autoOf(project, track, id) ? 'has-curve' : ''} onClick={() => setLane(id)}>{short}</button>
        ))}
        {lane !== 'vel' && <AutoWriter key={`${track.id}-${lane}`} track={track} param={lane} label={LANES.find(([id]) => id === lane)[2].replace('Automation d', 'l’automation d').replace(' (tout le morceau)', '')} />}
      </div>
      <div className="vel">
        <span className="vel__label" aria-hidden="true">{LANES.find(([id]) => id === lane)[1]}</span>
        {lane !== 'vel' && autoOf(project, track, lane) && (
          <button type="button" className="vel__clear" onClick={() => apply('clearAuto', track.id, lane)} title={lane === 'tempo' ? 'Effacer la courbe : le tempo reste fixe' : 'Effacer la courbe : la piste revient à la normale'}>
            <X size={12} aria-hidden="true" /> Effacer
          </button>
        )}
        <div className="vel__scroll">
          {lane !== 'vel' ? <AutoLane ref={velRef} track={track} param={lane} width={BASE_W * zoomX} /> : (
          <div
            ref={velRef} className="vel__lane" style={{ minWidth: BASE_W * zoomX }}
            onPointerDown={onVelDown} onPointerMove={onVelMove} onPointerUp={onVelUp} onPointerCancel={() => setDrag(null)}
            role="application" aria-label="Ligne de vélocité : glisse une barre vers le haut ou le bas pour changer la force d’une note"
          >
            {notes.filter((n) => !String(n.id).startsWith('draft')).map((n) => (
              <i key={n.id} className={`vel__bar ${sel.has(n.id) ? 'is-selected' : ''} ${n.mute ? 'is-muted' : ''}`} style={{ left: `${(n.start / STEPS) * 100}%`, height: `${(n.velocity ?? 0.8) * 100}%` }} />
            ))}
          </div>
          )}
        </div>
      </div>
    </section>
  );
}
