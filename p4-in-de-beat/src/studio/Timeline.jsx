import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useProject } from '../store/projectStore.js';
import { SECTION_TYPES, PARTS, MAX_SECTIONS, lenOf } from '../music/song.js';
import { usePlaySection } from './hooks.js';
import { playSeconds } from '../music/automation.js';
import HelpButton from '../onboarding/HelpButton.jsx';

const SHORT = { drums: 'Batt.', bass: 'Basse', melody: 'Mélo' };
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

/** Structure : jouer la boucle, ou un morceau fait de blocs (intro, couplet, refrain…). */
export default function Timeline() {
  const project = useProject((s) => s.project);
  const apply = useProject((s) => s.apply);
  const now = usePlaySection();
  const { mode, sections } = project.song;
  const duration = playSeconds(project);

  return (
    <section className="timeline" aria-labelledby="timeline-title">
      <h2 id="timeline-title" className="timeline__title">Structure</h2>
      <div className="segmented segmented--sm" role="group" aria-label="Que jouer ?">
        <button type="button" aria-pressed={mode === 'loop'} onClick={() => apply('setSongMode', 'loop')}>Boucle</button>
        <button type="button" aria-pressed={mode === 'song'} onClick={() => apply('setSongMode', 'song')}>Morceau</button>
      </div>
      {mode === 'loop' ? (
        <p className="timeline__hint">Tu travailles une boucle de 4 mesures. Passe en <b>Morceau</b> pour l’enchaîner en intro, couplet, refrain…</p>
      ) : (
        <ol className="timeline__blocks">
          {sections.map((s, i) => {
            const label = SECTION_TYPES[s.type].label;
            return (
              <li key={s.id} className={`block block--${s.type} ${now === i ? 'is-now' : ''}`} aria-current={now === i ? 'step' : undefined}>
                <span className="block__name">{label}{lenOf(s) !== 4 && <small> · {lenOf(s)} mes.</small>}</span>
                <div className="block__parts">
                  {PARTS.map((pt) => (
                    <button key={pt.id} type="button" aria-pressed={s.parts[pt.id]} aria-label={`${pt.label} dans le bloc ${i + 1} (${label})`} title={pt.label} onClick={() => apply('toggleSectionPart', s.id, pt.id)}>{SHORT[pt.id]}</button>
                  ))}
                </div>
                <div className="block__tools">
                  <button type="button" className="icon-btn" disabled={i === 0} onClick={() => apply('moveSection', s.id, -1)} aria-label={`Déplacer ${label} vers la gauche`}><ChevronLeft size={14} aria-hidden="true" /></button>
                  <button type="button" className="icon-btn" disabled={i === sections.length - 1} onClick={() => apply('moveSection', s.id, 1)} aria-label={`Déplacer ${label} vers la droite`}><ChevronRight size={14} aria-hidden="true" /></button>
                  <button type="button" className="icon-btn" disabled={sections.length <= 1} onClick={() => apply('removeSection', s.id)} aria-label={`Retirer ${label}`}><X size={14} aria-hidden="true" /></button>
                </div>
              </li>
            );
          })}
          <li className="block block--add">
            <select value="" disabled={sections.length >= MAX_SECTIONS} onChange={(e) => e.target.value && apply('addSection', e.target.value)} aria-label="Ajouter un bloc">
              <option value="">+ Bloc</option>
              {Object.entries(SECTION_TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </li>
        </ol>
      )}
      {mode === 'song' && <span className="timeline__dur" title="Durée du morceau">{mmss(duration)}</span>}
      <HelpButton title="Structure du morceau">
        <p>Un morceau = une suite de <b>blocs</b>. Chaque bloc rejoue ta boucle de 4 mesures, avec seulement les parties allumées : <b>Batterie</b>, <b>Basse</b>, <b>Mélodie</b>.</p>
        <p><b>Intro</b> : souvent sans batterie, on installe l’ambiance. <b>Couplet</b> : de la place pour la voix. <b>Refrain</b> : tout le monde joue. <b>Pont</b> : une pause qui relance le dernier refrain.</p>
        <p>En mode Morceau, l’export WAV enregistre le morceau entier.</p>
      </HelpButton>
    </section>
  );
}
