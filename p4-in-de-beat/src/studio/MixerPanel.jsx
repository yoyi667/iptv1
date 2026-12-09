import { Fragment, useEffect, useRef } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useProject } from '../store/projectStore.js';
import * as engine from '../audio/engine.js';
import { useUI, trackColor } from './uiStore.js';
import FxPanel from './FxPanel.jsx';

/** Un effet est-il allumé sur la piste ? */
const hasFx = (fx) => !!fx && (fx.filter.on || fx.eq.low || fx.eq.mid || fx.eq.high || fx.drive > 0 || fx.comp || fx.reverb > 0 || fx.delay > 0 || fx.sidechain);
import HelpButton from '../onboarding/HelpButton.jsx';

/** Table de mixage : volume, panoramique (avancé), muet, solo, VU-mètre. */
export default function MixerPanel() {
  const project = useProject((s) => s.project);
  const { applyLive, apply } = useProject();
  const { advanced, fxTrack, set } = useUI();
  const vuRefs = useRef({});
  const rows = [...project.drums, ...project.tracks, ...(project.voice?.takes.length ? [project.voice] : [])];

  // VU-mètres : une boucle d'animation qui lit les niveaux sans re-rendu React.
  useEffect(() => {
    let raf;
    const tick = () => {
      Object.entries(vuRefs.current).forEach(([id, el]) => el && el.style.setProperty('--level', engine.meter(id).toFixed(3)));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <section className="panel mixer" aria-labelledby="mixer-title">
      <header className="panel__head">
        <h2 id="mixer-title">Table de mixage</h2>
        <HelpButton title="Table de mixage">
          <p>Chaque ligne règle le <b>volume</b> d’un son. Le VU-mètre montre son niveau en direct.</p>
          <p><b>M</b> (muet) coupe la piste. <b>S</b> (solo) n’écoute qu’elle : pratique pour entendre un détail.</p>
          {advanced && <p><b>Pan</b> place le son à gauche ou à droite du casque.</p>}
          <p><b>FX</b> ouvre les effets de la piste (filtre, reverb, écho…), avec « Avant / Après » pour comparer.</p>
          <p>Le VU « Total » ne doit pas rester tout en haut (rose) : baisse un peu les pistes trop fortes.</p>
        </HelpButton>
      </header>
      <div className="mix-row mix-row--master">
        <span className="mix-row__name">Total</span>
        <div className="vu vu--master" ref={(el) => { vuRefs.current.master = el; }} aria-hidden="true"><i /></div>
      </div>
      <div className="mixer__rows">
        {rows.map((t) => (
          <Fragment key={t.id}>
          <div className={`mix-row ${t.mute ? 'is-muted' : ''}`} style={{ '--track': trackColor(t) }}>
            <span className="mix-row__name">{t.name}</span>
            <div className="vu" ref={(el) => { vuRefs.current[t.id] = el; }} aria-hidden="true"><i /></div>
            <input type="range" className="fader" min={0} max={1} step={0.01} value={t.volume} aria-label={`Volume ${t.name}`} onChange={(e) => applyLive(`vol-${t.id}`, 'setMixer', t.id, { volume: Number(e.target.value) })} />
            {advanced && (
              <input type="range" className="fader fader--pan" min={-1} max={1} step={0.05} value={t.pan} aria-label={`Panoramique ${t.name}`} title="Gauche ← → Droite" onChange={(e) => applyLive(`pan-${t.id}`, 'setMixer', t.id, { pan: Number(e.target.value) })} onDoubleClick={() => apply('setMixer', t.id, { pan: 0 })} />
            )}
            <button type="button" className="ms ms--mute" aria-pressed={t.mute} aria-label={`Muet ${t.name}`} onClick={() => apply('setMixer', t.id, { mute: !t.mute })}>M</button>
            <button type="button" className="ms ms--solo" aria-pressed={t.solo} aria-label={`Solo ${t.name}`} onClick={() => apply('setMixer', t.id, { solo: !t.solo })}>S</button>
            <button type="button" className={`ms ms--fx ${hasFx(t.fx) ? 'has-fx' : ''}`} aria-expanded={fxTrack === t.id} aria-controls={`fx-${t.id}`} aria-label={`Effets ${t.name}`} title="Effets" onClick={() => set({ fxTrack: fxTrack === t.id ? null : t.id })}><SlidersHorizontal size={12} aria-hidden="true" /></button>
          </div>
          {fxTrack === t.id && <FxPanel track={t} isKick={t.id === 'kick'} />}
          </Fragment>
        ))}
      </div>
    </section>
  );
}
