import { useEffect, useRef, useState } from 'react';
import { Magnet, Trash2, Spline, Plus, X } from 'lucide-react';
import { useProject } from '../store/projectStore.js';
import { fitNote } from '../store/projectOps.js';
import { isInScale, snapToScale, midiToName, ROOTS, FR_NAMES, MODES } from '../music/theory.js';
import * as engine from '../audio/engine.js';
import { CATALOG, getInstrument } from '../music/catalog.js';
import { usePlaying, usePlayStep, useSelectedTrack } from './hooks.js';
import { useUI, trackColor } from './uiStore.js';
import HelpButton from '../onboarding/HelpButton.jsx';

const ROW = 16;
const STEPS = 64;
const BLACK = [1, 3, 6, 8, 10];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function Playhead() {
  const playing = usePlaying();
  const step = usePlayStep();
  if (!playing || step < 0) return null;
  return <div className="grid__playhead" style={{ left: `${(step / STEPS) * 100}%` }} aria-hidden="true" />;
}

export default function NoteGrid() {
  const project = useProject((s) => s.project);
  const apply = useProject((s) => s.apply);
  const { magnet, slideTool, advanced, set } = useUI();
  const track = useSelectedTrack();
  const selectedTrack = track.id;
  const { root, mode } = project.scale;
  const [lo, hi] = getInstrument(track.instrument).range;
  const pitches = [];
  for (let p = hi; p >= lo; p--) pitches.push(p);

  const laneRef = useRef(null);
  const scrollRef = useRef(null);
  const lastLen = useRef(2);
  const lastPreview = useRef(null);
  const [drag, setDrag] = useState(null);

  // À chaque changement de piste, on fait défiler vers ses notes.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const notes = track.notes;
    const center = notes.length ? notes.reduce((a, n) => a + n.pitch, 0) / notes.length : (lo + hi) / 2;
    el.scrollTop = (hi - center) * ROW - el.clientHeight / 2;
  }, [selectedTrack]); // eslint-disable-line react-hooks/exhaustive-deps

  const snap = (p) => (magnet ? snapToScale(p, root, mode) : p);
  const pos = (e) => {
    const r = laneRef.current.getBoundingClientRect();
    return { step: clamp(Math.floor(((e.clientX - r.left) / r.width) * STEPS), 0, STEPS - 1), pitch: clamp(hi - Math.floor((e.clientY - r.top) / ROW), lo, hi) };
  };
  const hear = (pitch) => {
    if (lastPreview.current === pitch) return;
    lastPreview.current = pitch;
    engine.preview(track.id, pitch, 0.3);
  };

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    const at = pos(e);
    const el = e.target.closest('[data-note]');
    if (el) {
      const n = track.notes.find((x) => x.id === el.dataset.note);
      if (!n) return;
      if (slideTool || e.altKey) { apply('updateNote', track.id, n.id, { slide: !n.slide }); return; }
      const r = el.getBoundingClientRect();
      laneRef.current.setPointerCapture(e.pointerId);
      lastPreview.current = null;
      hear(n.pitch);
      setDrag({ mode: e.clientX > r.right - 8 ? 'resize' : 'move', id: n.id, origin: at, base: n, draft: n });
    } else {
      const pitch = snap(at.pitch);
      const draft = fitNote({ id: 'draft', pitch, start: at.step, length: lastLen.current, velocity: 0.8, slide: false });
      laneRef.current.setPointerCapture(e.pointerId);
      lastPreview.current = null;
      hear(pitch);
      setDrag({ mode: 'create', origin: at, base: draft, draft });
    }
  };

  const onPointerMove = (e) => {
    if (!drag) return;
    const at = pos(e);
    let draft;
    if (drag.mode === 'move') {
      draft = fitNote({ ...drag.base, start: drag.base.start + at.step - drag.origin.step, pitch: snap(drag.base.pitch + at.pitch - drag.origin.pitch) });
      hear(draft.pitch);
    } else {
      draft = fitNote({ ...drag.base, length: Math.max(1, at.step - drag.base.start + 1) });
    }
    setDrag({ ...drag, draft });
  };

  const onPointerUp = () => {
    if (!drag) return;
    const { pitch, start, length } = drag.draft;
    if (drag.mode === 'create') { apply('addNote', track.id, { pitch, start, length }); lastLen.current = length; }
    else if (pitch !== drag.base.pitch || start !== drag.base.start || length !== drag.base.length) {
      apply('updateNote', track.id, drag.id, { pitch, start, length });
      if (drag.mode === 'resize') lastLen.current = length;
    }
    setDrag(null);
  };

  const remove = (e, id) => { e.preventDefault(); apply('removeNote', track.id, id); };
  const notes = track.notes.map((n) => (drag && drag.id === n.id ? drag.draft : n));
  if (drag?.mode === 'create') notes.push(drag.draft);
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
          <button type="button" className={`toggle ${slideTool ? 'is-on' : ''}`} aria-pressed={slideTool} onClick={() => set({ slideTool: !slideTool })} title="Clique une note pour la faire glisser vers la suivante">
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

      <div className="grid" ref={scrollRef}>
        <div className="grid__keys" aria-hidden="true">
          {pitches.map((p) => (
            <div key={p} className={`key ${BLACK.includes(p % 12) ? 'is-black' : ''} ${isInScale(p, root, mode) ? 'in-scale' : ''} ${p % 12 === ROOTS.indexOf(root) ? 'is-root' : ''}`} style={{ height: ROW }}>
              {(isInScale(p, root, mode) || p % 12 === 0) && <span>{midiToName(p)}</span>}
            </div>
          ))}
        </div>
        <div className="grid__scroll">
          <div
            ref={laneRef} className={`grid__lane ${slideTool ? 'is-slide-tool' : ''}`} style={{ height: pitches.length * ROW }}
            onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={() => setDrag(null)}
            onContextMenu={(e) => e.preventDefault()}
            role="application" aria-label={`Grille de notes : ${track.name}. ${track.notes.length} notes.`}
          >
            {pitches.map((p, i) => (
              <div key={p} className={`row ${isInScale(p, root, mode) ? 'in-scale' : ''} ${p % 12 === ROOTS.indexOf(root) ? 'is-root' : ''}`} style={{ top: i * ROW, height: ROW }} />
            ))}
            <div className="grid__bars" aria-hidden="true" />
            {notes.filter((n) => n.pitch >= lo && n.pitch <= hi).map((n) => (
              <div
                key={n.id} data-note={n.id}
                className={`note ${n.slide ? 'is-slide' : ''} ${drag?.id === n.id || n.id === 'draft' ? 'is-drag' : ''}`}
                style={{ top: (hi - n.pitch) * ROW + 1, left: `${(n.start / STEPS) * 100}%`, width: `calc(${(n.length / STEPS) * 100}% - 2px)`, height: ROW - 2 }}
                title={`${midiToName(n.pitch)}${n.slide ? ' · slide' : ''}`}
                onDoubleClick={(e) => remove(e, n.id)} onContextMenu={(e) => remove(e, n.id)}
              />
            ))}
            <Playhead />
          </div>
        </div>
      </div>
    </section>
  );
}
