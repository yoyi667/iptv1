import { useEffect, useRef } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useProject } from '../store/projectStore.js';
import * as engine from '../audio/engine.js';
import { useUI, trackColor } from './uiStore.js';
import FxPanel from './FxPanel.jsx';
import TrackIcon from './TrackIcon.jsx';
import { Knob, panText } from '../ui/Knob.jsx';

/** Un effet est-il allumé sur la piste ? */
const hasFx = (fx) => !!fx && (fx.filter.on || fx.eq.low || fx.eq.mid || fx.eq.high || fx.drive > 0 || fx.comp || fx.reverb > 0 || fx.delay > 0 || fx.sidechain);
import HelpButton from '../onboarding/HelpButton.jsx';

/** Volume (gain 0-1) en décibels lisibles. */
const dbText = (v) => (v <= 0.001 ? '−∞ dB' : `${(20 * Math.log10(v)).toFixed(1).replace('-', '−')} dB`);
const MARKS = [0, -6, -12, -24];
/** Graduation en dB, alignée sur le fader (position = gain). */
const Scale = () => (
  <div className="strip__scale" aria-hidden="true">
    {MARKS.map((d) => <span key={d} style={{ bottom: `${10 ** (d / 20) * 100}%` }}>{d}</span>)}
  </div>
);

/** Table de mixage : volume, panoramique (avancé), muet, solo, VU-mètre. */
export default function MixerPanel() {
  const project = useProject((s) => s.project);
  const { applyLive, apply } = useProject();
  const { fxTrack, armed, set } = useUI();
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
          <p>Le bouton rond <b>Pan</b> place le son à gauche ou à droite du casque (double-clic = centre). <b>R</b> arme la piste pour enregistrer au clavier.</p>
          <p><b>FX</b> ouvre les effets de la piste (filtre, reverb, écho…), avec « Avant / Après » pour comparer.</p>
          <p>Les chiffres sont en <b>dB</b> (décibels) : 0 dB = volume plein, −6 dB = moitié moins fort.</p>
          <p>Le VU « Total » ne doit pas rester tout en haut (rose) : baisse un peu les pistes trop fortes.</p>
        </HelpButton>
      </header>
      <div className="mixer__body">
        <div className="mixer__strips">
          {rows.map((t, i) => (
            <div key={t.id} className={`strip ${t.mute ? 'is-muted' : ''} ${fxTrack === t.id ? 'is-fx' : ''}`} style={{ '--track': trackColor(t) }}>
              <span className="strip__num" aria-hidden="true"><TrackIcon track={t} drum={!t.instrument && t.id !== 'voice'} size={12} />{i + 1}</span>
              <button type="button" className={`ms ms--fx ${hasFx(t.fx) ? 'has-fx' : ''}`} aria-expanded={fxTrack === t.id} aria-controls={`fx-${t.id}`} aria-label={`Effets ${t.name}`} title="Effets" onClick={() => set({ fxTrack: fxTrack === t.id ? null : t.id })}><SlidersHorizontal size={13} aria-hidden="true" /></button>
              <Knob small hideLabel label={`Panoramique ${t.name}`} value={t.pan ?? 0} min={-1} max={1} def={0} center={0} format={panText} onChange={(v) => applyLive(`pan-${t.id}`, 'setMixer', t.id, { pan: Math.round(v * 20) / 20 })} />
              <div className="strip__ms">
                <button type="button" className="ms ms--mute" aria-pressed={t.mute} aria-label={`Muet ${t.name}`} onClick={() => apply('setMixer', t.id, { mute: !t.mute })}>M</button>
                <button type="button" className="ms ms--solo" aria-pressed={t.solo} aria-label={`Solo ${t.name}`} onClick={() => apply('setMixer', t.id, { solo: !t.solo })}>S</button>
                {t.instrument && <button type="button" className="ms ms--rec" aria-pressed={armed === t.id} aria-label={`Armer ${t.name} pour enregistrer`} title="R : enregistre le clavier dans cette piste pendant la lecture" onClick={() => set(armed === t.id ? { armed: null } : { armed: t.id, editor: 'notes', selectedTrack: t.id })}>R</button>}
              </div>
              <div className="strip__fader">
                <Scale />
                <input type="range" className="fader fader--v" min={0} max={1} step={0.01} value={t.volume} aria-label={`Volume ${t.name}`} aria-valuetext={dbText(t.volume)} onChange={(e) => applyLive(`vol-${t.id}`, 'setMixer', t.id, { volume: Number(e.target.value) })} />
                <div className="vu vu--v" ref={(el) => { vuRefs.current[t.id] = el; }} aria-hidden="true"><i /></div>
              </div>
              <output className="strip__db">{dbText(t.volume)}</output>
              <span className="strip__name" title={t.name}>{t.name}</span>
            </div>
          ))}
          <div className="strip strip--master">
            <span className="strip__num" aria-hidden="true">T</span>
            <div className="strip__fader">
              <Scale />
              <div className="vu vu--v vu--master" ref={(el) => { vuRefs.current.master = el; }} aria-hidden="true"><i /></div>
            </div>
            <span className="strip__name">Total</span>
          </div>
        </div>
        {rows.filter((t) => t.id === fxTrack).map((t) => <FxPanel key={t.id} track={t} isKick={t.id === 'kick'} />)}
      </div>
    </section>
  );
}
