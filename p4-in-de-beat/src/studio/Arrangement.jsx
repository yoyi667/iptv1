import { ChevronRight, Plus } from 'lucide-react';
import { useProject } from '../store/projectStore.js';
import { SECTION_TYPES, partOf, playsIn } from '../music/song.js';
import { barSteps } from '../music/meter.js';
import { usePlayStep, usePlaySection } from './hooks.js';
import { useUI, trackColor } from './uiStore.js';
import Timeline from './Timeline.jsx';
import HelpButton from '../onboarding/HelpButton.jsx';

const BARS_PER_BLOCK = 4;

/** Mini-notes dans une région : la batterie en traits, les instruments en barres placées selon la hauteur. */
function Minis({ drums, notes, bar }) {
  const loop = bar * 4;
  if (drums) {
    return (
      <svg className="region__minis" viewBox={`0 0 ${loop} ${drums.length}`} preserveAspectRatio="none" aria-hidden="true">
        {drums.flatMap((d, row) => Array.from({ length: BARS_PER_BLOCK }, (_, b) => d.steps.slice(0, bar).map((on, i) => (on ? <rect key={`${d.id}-${b}-${i}`} x={b * bar + i + 0.1} y={row + 0.15} width={0.7} height={0.7} /> : null))))}
      </svg>
    );
  }
  if (!notes.length) return null;
  const pitches = notes.map((n) => n.pitch);
  const lo = Math.min(...pitches); const hi = Math.max(lo + 11, Math.max(...pitches));
  return (
    <svg className="region__minis" viewBox={`0 0 ${loop} ${hi - lo + 3}`} preserveAspectRatio="none" aria-hidden="true">
      {notes.map((n) => <rect key={n.id} x={n.start} y={hi - n.pitch} width={Math.max(0.6, n.length - 0.15)} height={3} />)}
    </svg>
  );
}

/** Tête de lecture : seul élément redessiné à chaque pas. */
function Playhead({ blocks, loop }) {
  const step = usePlayStep();
  const section = usePlaySection();
  if (step < 0) return null;
  const at = (Math.max(0, section) * loop + step) / (blocks * loop);
  return <i className="arrange__playhead" style={{ left: `${at * 100}%` }} aria-hidden="true" />;
}

/** Vue Arrangement : pistes en lignes, temps de gauche à droite, régions colorées par piste. */
export default function Arrangement() {
  const project = useProject((s) => s.project);
  const { apply, applyLive } = useProject();
  const { editor, selectedTrack, drumsOpen, set } = useUI();
  const song = project.song?.mode === 'song';
  const sections = song ? project.song.sections : [null];
  const blocks = sections.length;
  const bars = blocks * BARS_PER_BLOCK;
  const voice = project.voice?.takes.length ? project.voice : null;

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

  const rows = [
    { id: 'drums', name: 'Batterie', group: true, drum: true, color: 'var(--accent)', drums: project.drums, track: project.drums[0] },
    ...(drumsOpen ? project.drums.map((d) => ({ id: d.id, name: d.name, drum: true, track: d, color: trackColor(d), drums: [d] })) : []),
    ...project.tracks.map((t) => ({ id: t.id, name: t.name, track: t, color: trackColor(t), notes: t.notes })),
    ...(voice ? [{ id: 'voice', name: 'Voix', track: voice, color: trackColor(voice), notes: [] }] : []),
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
          <p>En mode <b>Morceau</b>, chaque bloc (intro, couplet, refrain…) dure 4 mesures. Clique sur un bloc pour <b>éteindre</b> la piste à cet endroit, ou sur une case vide pour l’<b>allumer</b>.</p>
        </HelpButton>
      </header>
      <div className="arrange__scroll">
        <div className="arrange__grid" style={{ '--bars': bars, '--rows': rows.length }}>
          <div className="arrange__corner">Pistes</div>
          <div className="arrange__ruler" aria-hidden="true">
            {project.loop && <span className="arrange__loop" title="Boucle" />}
            {song && sections.map((sec, i) => (
              <span key={sec.id} className="arrange__marker" style={{ left: `${(i / blocks) * 100}%` }}>{SECTION_TYPES[sec.type]?.label ?? sec.type}</span>
            ))}
            {Array.from({ length: bars }, (_, i) => <span key={i} className="arrange__bar-num" style={{ left: `${(i / bars) * 100}%` }}>{i + 1}</span>)}
          </div>
          {rows.map((row, r) => (
            <div key={row.id} className={`arrange__row ${isSelected(row) ? 'is-selected' : ''} ${row.track?.mute ? 'is-muted' : ''} ${row.group ? 'arrange__row--group' : ''} ${row.drum && !row.group ? 'arrange__row--sub' : ''}`} style={{ '--track': row.color, gridRow: r + 2 }}>
              <div className="arrange__head">
                {row.group ? (
                  <button type="button" className="arrange__fold" aria-expanded={drumsOpen} aria-label={drumsOpen ? 'Replier la batterie' : 'Déplier la batterie en 6 sons'} onClick={() => set({ drumsOpen: !drumsOpen })}>
                    <ChevronRight size={14} aria-hidden="true" />
                  </button>
                ) : <span className="arrange__dot" aria-hidden="true" />}
                <button type="button" className="arrange__name" aria-pressed={isSelected(row)} onClick={() => pick(row)} title={row.group ? 'Ouvrir la boîte à rythmes' : `Ouvrir ${row.name} dans l’éditeur`}>
                  {row.name}{row.group && <small> · {project.drums.length} sons</small>}
                </button>
                {!row.group && (
                  <>
                    <button type="button" className="ms ms--mute" aria-pressed={row.track.mute} aria-label={`Muet ${row.name}`} onClick={() => apply('setMixer', row.id, { mute: !row.track.mute })}>M</button>
                    <button type="button" className="ms ms--solo" aria-pressed={row.track.solo} aria-label={`Solo ${row.name}`} onClick={() => apply('setMixer', row.id, { solo: !row.track.solo })}>S</button>
                    <input type="range" className="arrange__vol" min={0} max={1} step={0.01} value={row.track.volume} aria-label={`Volume ${row.name}`} title="Volume" onChange={(e) => applyLive(`vol-${row.id}`, 'setMixer', row.id, { volume: Number(e.target.value) })} />
                  </>
                )}
              </div>
              <div className="arrange__lane" onClick={() => pick(row)}>
                {sections.map((sec, i) => {
                  const pos = { left: `${(i / blocks) * 100}%`, width: `${100 / blocks}%` };
                  const on = plays(sec, row);
                  const body = (
                    <>
                      <span className="region__name">{row.name}</span>
                      {row.id === 'voice' ? <span className="region__voice">{voice.takes.length} prise{voice.takes.length > 1 ? 's' : ''}</span> : <Minis drums={row.drums} notes={row.notes ?? []} bar={barSteps(project)} />}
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
            <Playhead blocks={blocks} loop={barSteps(project) * 4} />
          </div>
        </div>
      </div>
    </section>
  );
}
