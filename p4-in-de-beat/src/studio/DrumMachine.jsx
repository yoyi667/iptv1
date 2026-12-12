import { useProject } from '../store/projectStore.js';
import { useOnboarding } from '../onboarding/onboardingStore.js';
import * as engine from '../audio/engine.js';
import { usePlaying, usePlayStep } from './hooks.js';
import { useUI } from './uiStore.js';
import { meterOf } from '../music/meter.js';
import Tip from '../onboarding/Tip.jsx';
import HelpButton from '../onboarding/HelpButton.jsx';

export default function DrumMachine() {
  const drums = useProject((s) => s.project.drums);
  const meter = meterOf({ meter: useProject((s) => s.project.meter) });
  const apply = useProject((s) => s.apply);
  const advanced = useUI((s) => s.advanced);
  const playing = usePlaying();
  const step = usePlayStep();
  const now = playing && step >= 0 ? step % meter.bar : -1;

  const toggle = (d, i) => {
    apply('toggleStep', d.id, i);
    if (!d.steps[i]) engine.preview(d.id);
    if (d.id === 'kick') useOnboarding.getState().complete('kick');
  };
  /** Clic droit : roulement x2 → x3 → x4 → simple. */
  const roll = (e, d, i) => {
    e.preventDefault();
    const next = d.steps[i] >= 4 ? 1 : Math.max(1, d.steps[i]) + 1;
    apply('setRoll', d.id, i, next);
    if (d.id === 'kick') useOnboarding.getState().complete('kick');
  };

  return (
    <section className="panel drum" aria-labelledby="drum-title">
      <header className="panel__head">
        <h2 id="drum-title">Boîte à rythmes</h2>
        <span className="panel__hint">{advanced ? 'Clic : allumer · Clic droit : roulement x2, x3, x4' : `${meter.bar} cases = 1 mesure`}</span>
        <HelpButton title="Boîte à rythmes">
          <p>Chaque ligne est un son de batterie. Chaque case est un moment de la mesure : <b>{meter.bar} cases = 1 mesure = {meter.bar / meter.beat} temps</b>.</p>
          <p>Clique sur une case pour l’allumer : le son joue à ce moment-là. Les cases plus claires marquent le début de chaque temps.</p>
          <p><b>Roulement</b> (clic droit) : la case joue 2, 3 ou 4 fois très vite. C’est la signature des hi-hats en drill et en trap.</p>
          <p>Clique sur le nom d’un son pour l’écouter seul.</p>
        </HelpButton>
      </header>
      <Tip step="kick" />
      <div className="drum__rows">
        {drums.map((d) => (
          <div className={`drum__row ${d.mute ? 'is-muted' : ''}`} key={d.id} data-track={d.id}>
            <button type="button" className="drum__name" onClick={() => engine.preview(d.id)} title={`Écouter : ${d.name}`}>{d.name}</button>
            <div className="drum__steps" role="group" aria-label={`Rythme : ${d.name}`} style={{ '--steps': meter.bar }}>
              {d.steps.slice(0, meter.bar).map((v, i) => (
                <button
                  type="button" key={i}
                  className={`pad ${v ? 'is-on' : ''} ${i % meter.beat === 0 ? 'is-beat' : ''} ${i && i % meter.beat === 0 ? 'is-group' : ''} ${now === i ? 'is-now' : ''}`}
                  aria-pressed={!!v} aria-label={`${d.name}, case ${i + 1}${v > 1 ? `, roulement x${v}` : ''}`}
                  onClick={() => toggle(d, i)} onContextMenu={(e) => roll(e, d, i)}
                >
                  {v > 1 && <span className="pad__roll">x{v}</span>}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
