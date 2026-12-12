import { useRef } from 'react';
import { ChevronLeft, ChevronRight, Plus, Scissors, Copy, Minus, Trash2, X, Play } from 'lucide-react';
import * as engine from '../audio/engine.js';
import { useProject } from '../store/projectStore.js';
import { SECTION_TYPES, partOf, playsIn, songBars, lenOf, fromOf, sectionStartBar, loopRangeOf } from '../music/song.js';
import { barSteps } from '../music/meter.js';
import { usePlayPos } from './hooks.js';
import { useUI, trackColor } from './uiStore.js';
import Timeline from './Timeline.jsx';
import TrackIcon from './TrackIcon.jsx';
import { Knob, panText } from '../ui/Knob.jsx';
import HelpButton from '../onboarding/HelpButton.jsx';

const BARS_PER_BLOCK = 4;

/** Mini-notes dans une région : la batterie en traits, les instruments en barres placées selon la hauteur. */
function Minis({ drums, notes, bar, from = 0, len = 4 }) {
  const loop = bar * 4;
  const box = `${from * bar} 0 ${len * bar}`;
  if (drums) {
    return (
      <svg className="region__minis" viewBox={`${box} ${drums.length}`} preserveAspectRatio="none" aria-hidden="true">
        {drums.flatMap((d, row) => Array.from({ length: len }, (_, k) => from + k).map((b) => d.steps.slice(0, bar).map((on, i) => (on ? <rect key={`${d.id}-${b}-${i}`} x={b * bar + i + 0.1} y={row + 0.15} width={0.7} height={0.7} /> : null))))}
      </svg>
    );
  }
  if (!notes.length) return null;
  const pitches = notes.map((n) => n.pitch);
  const lo = Math.min(...pitches); const hi = Math.max(lo + 11, Math.max(...pitches));
  return (
    <svg className="region__minis" viewBox={`${box} ${hi - lo + 3}`} preserveAspectRatio="none" aria-hidden="true">
      {[0, ...(from + len > 4 ? [loop] : [])].flatMap((dx) => notes.map((n) => <rect key={`${n.id}-${dx}`} x={n.start + dx} y={hi - n.pitch} width={Math.max(0.6, n.length - 0.15)} height={3} />))}
    </svg>
  );
}

/** Étiquette d'un bloc sur la règle : clic = choisir le bloc, glisser = le déplacer. */
function Marker({ sec, i, left, width, label, selected, onPick, onDrop }) {
  const drag = useRef(null);
  return (
    <button
      type="button" className="arrange__marker" style={{ left, maxWidth: width }} aria-pressed={selected}
      aria-label={`${label} (bloc ${i + 1}) : choisir ce bloc. Glisse pour le déplacer.`} title="Clic : choisir le bloc · Glisser : le déplacer"
      onPointerDown={(e) => { drag.current = { x: e.clientX }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerUp={(e) => {
        const d = drag.current; drag.current = null;
        if (d && Math.abs(e.clientX - d.x) > 8) onDrop(sec.id, e.clientX); else onPick(sec.id);
      }}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(sec.id); } }}
    >{label}</button>
  );
}

/** Zone de boucle du morceau sur la règle : glisser ses bords (ou flèches du clavier), double-clic = tout le morceau. */
function LoopBand({ range, bars, rulerRef, onChange }) {
  const [from, to] = range;
  const edge = useRef(null);
  const barAt = (x) => { const r = rulerRef.current.getBoundingClientRect(); return Math.round(((x - r.left) / r.width) * bars); };
  const move = (side, b) => (side === 0 ? onChange([Math.max(0, Math.min(to - 1, b)), to]) : onChange([from, Math.max(from + 1, Math.min(bars, b))]));
  const grip = (side) => ({
    role: 'slider', tabIndex: 0, className: `loopband__grip loopband__grip--${side ? 'end' : 'start'}`,
    'aria-label': side ? 'Fin de la boucle' : 'Début de la boucle',
    'aria-valuemin': side ? from + 1 : 1, 'aria-valuemax': side ? bars : to, 'aria-valuenow': side ? to : from + 1,
    'aria-valuetext': side ? `fin de la mesure ${to}` : `mesure ${from + 1}`,
    onPointerDown: (e) => { e.stopPropagation(); edge.current = side; e.currentTarget.setPointerCapture(e.pointerId); },
    onPointerMove: (e) => { if (edge.current === side) move(side, barAt(e.clientX)); },
    onPointerUp: () => { edge.current = null; },
    onKeyDown: (e) => {
      const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
      if (d) { e.preventDefault(); move(side, (side ? to : from) + d); }
    },
  });
  return (
    <div className="loopband" style={{ left: `${(from / bars) * 100}%`, width: `${((to - from) / bars) * 100}%` }} onDoubleClick={() => onChange(null)}
      title={`Boucle : mesures ${from + 1} à ${to}. Glisse les bords pour la régler · double-clic = tout le morceau`}>
      <span {...grip(0)} />
      <span className="loopband__label" aria-hidden="true">Boucle</span>
      <span {...grip(1)} />
    </div>
  );
}

/** Tête de lecture : seul élément redessiné à chaque pas. */
function Playhead({ total }) {
  const raw = usePlayPos();
  if (raw < 0) return null;
  const at = (raw % total) / total;
  return <i className="arrange__playhead" style={{ left: `${at * 100}%` }} aria-hidden="true" />;
}

/** Vue Arrangement : pistes en lignes, temps de gauche à droite, régions colorées par piste. */
export default function Arrangement() {
  const project = useProject((s) => s.project);
  const { apply, applyLive } = useProject();
  const { editor, selectedTrack, drumsOpen, selSection, armed, launchQ, set } = useUI();
  const rulerRef = useRef(null);
  const song = project.song?.mode === 'song';
  const sections = song ? project.song.sections : [null];
  const bars = song ? songBars(project.song) : BARS_PER_BLOCK;
  const voice = project.voice?.takes.length ? project.voice : null;

  const arm = (row) => set(armed === row.id ? { armed: null } : { armed: row.id, editor: 'notes', selectedTrack: row.id, dock: 'editor' });
  const pick = (row) => set(row.drum ? { editor: 'drums', dock: 'editor' } : row.id === 'voice' ? { cabin: true } : { editor: 'notes', selectedTrack: row.id, dock: 'editor' });
  const plays = (sec, row) => (row.group ? row.drums.some((d) => playsIn(sec, d.id, 'drums')) : playsIn(sec, row.id, partOf(row.track, row.drum)));
  /** Mode Morceau : un clic allume / éteint la piste dans ce bloc. */
  const toggle = (e, sec, row) => {
    e.stopPropagation();
    const on = !plays(sec, row);
    if (row.group) apply('setSectionGroup', sec.id, 'drums', project.drums.map((d) => d.id), on);
    else apply('setSectionTrack', sec.id, row.id, on);
  };
  const blockName = (sec, i) => `${SECTION_TYPES[sec.type]?.label ?? sec.type} (bloc ${i + 1})`;
  const starts = song ? sections.map((_, i) => sectionStartBar(project.song, i)) : [0];
  const span = (sec, i) => (song ? { left: `${(starts[i] / bars) * 100}%`, width: `${(lenOf(sec) / bars) * 100}%` } : { left: 0, width: '100%' });
  const si = song ? sections.findIndex((s) => s.id === selSection) : -1;
  const sel = si >= 0 ? sections[si] : null;
  /** Lâché sur la règle : le bloc prend la place du bloc qui se trouve sous le pointeur. */
  const dropAt = (id, x) => {
    const r = rulerRef.current.getBoundingClientRect();
    const barAt = ((x - r.left) / r.width) * bars;
    const to = Math.max(0, starts.findLastIndex((b) => b <= barAt));
    apply('placeSection', id, to);
    set({ selSection: id });
  };

  const rows = [
    { id: 'drums', name: 'Batterie', group: true, drum: true, color: 'var(--accent)', drums: project.drums, track: project.drums[0], num: `1-${project.drums.length}` },
    ...(drumsOpen ? project.drums.map((d, i) => ({ id: d.id, name: d.name, drum: true, track: d, color: trackColor(d), drums: [d], num: i + 1 })) : []),
    ...project.tracks.map((t, i) => ({ id: t.id, name: t.name, track: t, color: trackColor(t), notes: t.notes, num: project.drums.length + i + 1, armable: true })),
    ...(voice ? [{ id: 'voice', name: 'Voix', track: voice, color: trackColor(voice), notes: [], num: project.drums.length + project.tracks.length + 1 }] : []),
  ];
  const isSelected = (row) => (row.drum ? editor === 'drums' : editor === 'notes' && row.id === selectedTrack);

  return (
    <section className="arrange" aria-labelledby="arrange-title">
      <header className="arrange__bar">
        <h2 id="arrange-title">Arrangement</h2>
        <Timeline />
        <HelpButton title="Arrangement">
          <p>Chaque <b>ligne</b> est une piste, le temps avance de gauche à droite. Les blocs colorés (les <b>régions</b>) montrent où la piste joue.</p>
          <p>Clique sur une ligne pour l’ouvrir dans l’<b>éditeur</b> en bas. <b>M</b> coupe la piste, <b>S</b> n’écoute qu’elle.</p>
          <p>En mode <b>Morceau</b>, clique sur le nom d’un bloc dans la règle pour le <b>couper</b>, le <b>dupliquer</b> ou changer sa <b>longueur</b> ; glisse ce nom pour le <b>déplacer</b>.</p>
          <p>Le bouton <b>Lancer</b> d’un bloc saute à ce bloc : tout de suite, au début de la mesure suivante ou des 2 suivantes (menu <b>Lancement</b>). Avec <b>Boucle</b> allumée, règle la zone qui se répète en glissant les bords de la bande turquoise sur la règle.</p>
          <p>Chaque bloc (intro, couplet, refrain…) dure 4 mesures au départ. Clique sur un bloc pour <b>éteindre</b> la piste à cet endroit, ou sur une case vide pour l’<b>allumer</b>.</p>
        </HelpButton>
      </header>
      {sel && (
        <div className="clipbar" role="toolbar" aria-label={`Bloc choisi : ${blockName(sel, si)}`}>
          <span className="clipbar__name">{blockName(sel, si)} · mesures {starts[si] + 1} à {starts[si] + lenOf(sel)}</span>
          <button type="button" className="icon-btn" onClick={() => engine.jumpTo(starts[si] * barSteps(project), launchQ)} aria-label="Lancer ce bloc" title="Lancer : la lecture saute à ce bloc"><Play size={14} aria-hidden="true" /></button>
          <label className="select select--sm arrange__q" title="Quand tu lances un bloc pendant la lecture, il démarre…">
            <span className="sr-only">Lancement</span>
            <select value={launchQ} onChange={(e) => set({ launchQ: Number(e.target.value) })} aria-label="Lancement du bloc">
              <option value={0}>Tout de suite</option>
              <option value={1}>À la mesure</option>
              <option value={2}>Toutes les 2 mesures</option>
            </select>
          </label>
          <button type="button" className="icon-btn" disabled={si === 0} onClick={() => apply('placeSection', sel.id, si - 1)} aria-label="Déplacer le bloc vers la gauche" title="Vers la gauche"><ChevronLeft size={16} aria-hidden="true" /></button>
          <button type="button" className="icon-btn" disabled={si === sections.length - 1} onClick={() => apply('placeSection', sel.id, si + 1)} aria-label="Déplacer le bloc vers la droite" title="Vers la droite"><ChevronRight size={16} aria-hidden="true" /></button>
          <button type="button" className="btn btn--ghost btn--sm" disabled={lenOf(sel) < 2} onClick={() => apply('splitSection', sel.id, Math.floor(lenOf(sel) / 2))} title="Couper le bloc en deux : chaque moitié se déplace et s’allume à part"><Scissors size={14} aria-hidden="true" /> Couper</button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => apply('duplicateSection', sel.id)} title="Copier le bloc juste après (répéter)"><Copy size={14} aria-hidden="true" /> Dupliquer</button>
          <span className="clipbar__len" role="group" aria-label="Longueur du bloc">
            <button type="button" className="icon-btn" disabled={lenOf(sel) <= 1} onClick={() => apply('setSectionLen', sel.id, lenOf(sel) - 1)} aria-label="Raccourcir le bloc d’une mesure" title="1 mesure de moins"><Minus size={14} aria-hidden="true" /></button>
            <output aria-live="polite">{lenOf(sel)} mes.</output>
            <button type="button" className="icon-btn" disabled={lenOf(sel) >= 8} onClick={() => apply('setSectionLen', sel.id, lenOf(sel) + 1)} aria-label="Allonger le bloc d’une mesure (la boucle se répète)" title="1 mesure de plus : la boucle reprend"><Plus size={14} aria-hidden="true" /></button>
          </span>
          <button type="button" className="icon-btn" disabled={sections.length <= 1} onClick={() => { apply('removeSection', sel.id); set({ selSection: null }); }} aria-label="Retirer le bloc" title="Retirer le bloc"><Trash2 size={14} aria-hidden="true" /></button>
          <button type="button" className="icon-btn" onClick={() => set({ selSection: null })} aria-label="Fermer" title="Fermer"><X size={14} aria-hidden="true" /></button>
        </div>
      )}
      <div className="arrange__scroll">
        <div className={`arrange__grid ${song ? 'is-song' : ''}`} style={{ '--bars': bars, '--rows': rows.length }}>
          <div className="arrange__corner">Pistes</div>
          <div className="arrange__ruler" ref={rulerRef}>
            {project.loop && !song && <span className="arrange__loop" title="Boucle" aria-hidden="true" />}
            {project.loop && song && <LoopBand range={loopRangeOf(project) ?? [0, bars]} bars={bars} rulerRef={rulerRef} onChange={(r) => applyLive('loop-range', 'setLoopRange', r && r[0] === 0 && r[1] === bars ? null : r)} />}
            {song && sections.map((sec, i) => (
              <Marker key={sec.id} sec={sec} i={i} left={span(sec, i).left} width={span(sec, i).width} label={SECTION_TYPES[sec.type]?.label ?? sec.type} selected={sec.id === selSection} onPick={(id) => set({ selSection: id === selSection ? null : id })} onDrop={dropAt} />
            ))}
            {Array.from({ length: bars }, (_, i) => <span key={i} className="arrange__bar-num" style={{ left: `${(i / bars) * 100}%` }} aria-hidden="true">{i + 1}</span>)}
          </div>
          {rows.map((row, r) => (
            <div key={row.id} className={`arrange__row ${isSelected(row) ? 'is-selected' : ''} ${row.track?.mute ? 'is-muted' : ''} ${row.group ? 'arrange__row--group' : ''} ${row.drum && !row.group ? 'arrange__row--sub' : ''}`} style={{ '--track': row.color, gridRow: r + 2 }}>
              <div className="arrange__head">
                {row.group ? (
                  <button type="button" className="arrange__fold" aria-expanded={drumsOpen} aria-label={drumsOpen ? 'Replier la batterie' : 'Déplier la batterie en 6 sons'} onClick={() => set({ drumsOpen: !drumsOpen })}>
                    <ChevronRight size={14} aria-hidden="true" />
                  </button>
                ) : <TrackIcon track={row.track} drum={row.drum} />}
                <span className="arrange__num" aria-hidden="true">{row.num}</span>
                <button type="button" className="arrange__name" aria-pressed={isSelected(row)} onClick={() => pick(row)} title={row.group ? 'Ouvrir la boîte à rythmes' : `Ouvrir ${row.name} dans l’éditeur`}>
                  {row.name}{row.group && <small> · {project.drums.length} sons</small>}
                </button>
                {!row.group && (
                  <>
                    <button type="button" className="ms ms--mute" aria-pressed={row.track.mute} aria-label={`Muet ${row.name}`} onClick={() => apply('setMixer', row.id, { mute: !row.track.mute })}>M</button>
                    <button type="button" className="ms ms--solo" aria-pressed={row.track.solo} aria-label={`Solo ${row.name}`} onClick={() => apply('setMixer', row.id, { solo: !row.track.solo })}>S</button>
                    {row.armable && <button type="button" className="ms ms--rec" aria-pressed={armed === row.id} aria-label={`Armer ${row.name} pour enregistrer`} title="R : enregistre le clavier dans cette piste pendant la lecture" onClick={() => arm(row)}>R</button>}
                    <Knob small hideLabel label={`Panoramique ${row.name}`} value={row.track.pan ?? 0} min={-1} max={1} def={0} center={0} format={panText} onChange={(v) => applyLive(`pan-${row.id}`, 'setMixer', row.id, { pan: Math.round(v * 20) / 20 })} />
                    <input type="range" className="arrange__vol" min={0} max={1} step={0.01} value={row.track.volume} aria-label={`Volume ${row.name}`} title="Volume" onChange={(e) => applyLive(`vol-${row.id}`, 'setMixer', row.id, { volume: Number(e.target.value) })} />
                  </>
                )}
              </div>
              <div className="arrange__lane" onClick={() => pick(row)}>
                {sections.map((sec, i) => {
                  const pos = span(sec, i);
                  const on = plays(sec, row);
                  const body = (
                    <>
                      <span className="region__name">{row.name}</span>
                      {row.id === 'voice' ? <span className="region__voice">{voice.takes.length} prise{voice.takes.length > 1 ? 's' : ''}</span> : <Minis drums={row.drums} notes={row.notes ?? []} bar={barSteps(project)} from={fromOf(sec)} len={song ? lenOf(sec) : 4} />}
                    </>
                  );
                  if (!song || row.id === 'voice') return on ? <div key={sec?.id ?? 'loop'} className="region" style={pos}>{body}</div> : null;
                  return (
                    <button
                      key={sec.id} type="button" className={on ? 'region region--clip' : 'slot'} style={pos} aria-pressed={on}
                      aria-label={`${row.name} dans ${blockName(sec, i)} : ${on ? 'joue. Clique pour l’éteindre' : 'silence. Clique pour l’allumer'}`}
                      title={on ? 'Clique pour éteindre ce bloc' : 'Clique pour allumer ce bloc'} onClick={(e) => toggle(e, sec, row)}
                    >
                      {on ? body : <Plus size={14} aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <div className="arrange__overlay" style={{ gridRow: `1 / span ${rows.length + 1}` }} aria-hidden="true">
            <Playhead total={bars * barSteps(project)} />
          </div>
        </div>
      </div>
    </section>
  );
}
