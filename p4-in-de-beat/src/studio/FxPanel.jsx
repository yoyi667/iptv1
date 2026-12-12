import { useEffect, useState } from 'react';
import { useProject } from '../store/projectStore.js';
import * as engine from '../audio/engine.js';
import HelpButton from '../onboarding/HelpButton.jsx';
import { vocoderTrack } from '../audio/vocoderMath.js';
import { trackColor } from './uiStore.js';

// Fréquence du filtre : réglette 0-1 → 80 Hz-12 kHz (échelle « à l'oreille », logarithmique).
const toFreq = (v) => Math.round(80 * 150 ** v);
const fromFreq = (f) => Math.log(f / 80) / Math.log(150);
const hz = (f) => (f >= 1000 ? `${(f / 1000).toFixed(1)} kHz` : `${f} Hz`);
const pct = (v, max) => `${Math.round((v / max) * 100)} %`;

function Slider({ label, value, min, max, step, show, onChange, reset }) {
  return (
    <label className="fx__slider">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} onDoubleClick={reset} aria-valuetext={show} />
      <output>{show}</output>
    </label>
  );
}

function Toggle({ on, onClick, children }) {
  return <button type="button" className={`toggle toggle--xs ${on ? 'is-on' : ''}`} aria-pressed={on} onClick={onClick}>{children}</button>;
}

/** Effets d'une piste, dans l'ordre où le son les traverse. « Avant / Après » compare sans et avec. */
export default function FxPanel({ track, isKick }) {
  const { apply, applyLive, project } = useProject();
  const [before, setBefore] = useState(engine.isBypassed(track.id));
  useEffect(() => () => engine.setBypass(track.id, false), [track.id]);
  const fx = track.fx;
  const set = (patch) => apply('setFx', track.id, patch);
  const live = (key, patch) => applyLive(`fx-${track.id}-${key}`, 'setFx', track.id, patch);
  const compare = (b) => { engine.setBypass(track.id, b); setBefore(b); };

  return (
    <div className="fx" id={`fx-${track.id}`} role="group" aria-label={`Effets : ${track.name}`} style={{ '--track': trackColor(track) }}>
      <div className="fx__head">
        <div className="segmented segmented--sm" role="group" aria-label="Comparer sans et avec les effets">
          <button type="button" aria-pressed={before} onClick={() => compare(true)}>Avant</button>
          <button type="button" aria-pressed={!before} onClick={() => compare(false)}>Après</button>
        </div>
        <HelpButton title="Les effets">
          <p>Le son traverse les effets <b>dans cet ordre</b> : Filtre → EQ → Saturation → Flanger → Phaser → Compresseur, puis une partie part vers la Reverb et l’Écho.</p>
          <p><b>Filtre</b> : passe-bas garde les graves (son étouffé), passe-haut garde les aigus (son fin). Un piano en passe-haut laisse la place à la 808.</p>
          <p><b>EQ</b> : monte ou baisse les graves, les médiums, les aigus. Baisse plutôt que monter.</p>
          <p><b>Saturation</b> : salit le son, le rend chaud et présent. Parfaite sur la 808.</p>
          <p><b>Flanger</b> : le son « avion qui passe », qui tourne lentement. <b>Phaser</b> : un balayage plus doux, comme un son qui respire. Parfaits sur un synthé ou une guitare.</p>
          <p><b>Compresseur</b> : rapproche les moments forts et faibles. Le son est plus régulier, plus « devant ».</p>
          <p><b>Reverb</b> : met le son dans une pièce. Un peu = de l’espace ; trop = son lointain.</p>
          <p><b>Écho</b> : répète le son en rythme, calé sur ton tempo.</p>
          <p><b>Pompe</b> (sidechain) : le son baisse à chaque kick puis remonte. Le kick respire ; typique sur la basse et les nappes.</p>
          <p><b>Avant / Après</b> : écoute la piste sans puis avec ses effets, pendant la lecture.</p>
        </HelpButton>
      </div>

      <div className="fx__row">
        <Toggle on={fx.filter.on} onClick={() => set({ filter: { on: !fx.filter.on } })}>Filtre</Toggle>
        <select value={fx.filter.type} onChange={(e) => set({ filter: { type: e.target.value, on: true } })} aria-label="Type de filtre">
          <option value="lowpass">Passe-bas</option>
          <option value="highpass">Passe-haut</option>
        </select>
        <Slider label="Fréquence" min={0} max={1} step={0.005} value={fromFreq(fx.filter.freq)} show={hz(fx.filter.freq)} onChange={(v) => live('freq', { filter: { freq: toFreq(v), on: true } })} reset={() => set({ filter: { freq: 1200 } })} />
      </div>
      <div className="fx__row fx__row--eq">
        {[['low', 'Graves'], ['mid', 'Médiums'], ['high', 'Aigus']].map(([k, l]) => (
          <Slider key={k} label={l} min={-12} max={12} step={0.5} value={fx.eq[k]} show={`${fx.eq[k] > 0 ? '+' : ''}${fx.eq[k]} dB`} onChange={(v) => live(`eq-${k}`, { eq: { [k]: v } })} reset={() => set({ eq: { [k]: 0 } })} />
        ))}
      </div>
      <div className="fx__row">
        <Slider label="Saturation" min={0} max={0.8} step={0.01} value={fx.drive} show={pct(fx.drive, 0.8)} onChange={(v) => live('drive', { drive: v })} reset={() => set({ drive: 0 })} />
        <Toggle on={fx.comp} onClick={() => set({ comp: !fx.comp })}>Compresseur</Toggle>
      </div>
      <div className="fx__row">
        <Slider label="Flanger" min={0} max={1} step={0.01} value={fx.flanger ?? 0} show={pct(fx.flanger ?? 0, 1)} onChange={(v) => live('flanger', { flanger: v })} reset={() => set({ flanger: 0 })} />
        <Slider label="Phaser" min={0} max={1} step={0.01} value={fx.phaser ?? 0} show={pct(fx.phaser ?? 0, 1)} onChange={(v) => live('phaser', { phaser: v })} reset={() => set({ phaser: 0 })} />
      </div>
      <div className="fx__row">
        <Slider label="Reverb" min={0} max={0.8} step={0.01} value={fx.reverb} show={pct(fx.reverb, 0.8)} onChange={(v) => live('reverb', { reverb: v })} reset={() => set({ reverb: 0 })} />
        <Slider label="Écho" min={0} max={0.6} step={0.01} value={fx.delay} show={pct(fx.delay, 0.6)} onChange={(v) => live('delay', { delay: v })} reset={() => set({ delay: 0 })} />
      </div>
      {track.id === 'voice' && (
        <div className="fx__row fx__row--voc">
          <Slider label="Vocoder" min={0} max={1} step={0.01} value={fx.vocoder ?? 0} show={pct(fx.vocoder ?? 0, 1)} onChange={(v) => live('vocoder', { vocoder: v })} reset={() => set({ vocoder: 0 })} />
          <label className="select select--sm">
            Notes de
            <select value={vocoderTrack(project) ?? ''} onChange={(e) => set({ vocoderTrack: e.target.value })} disabled={!project.tracks.length}>
              {project.tracks.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
          <p className="fx__hint">Ta voix « chante » les notes de cette piste, comme un robot. Coupe la piste au mixage pour n’entendre que la voix.</p>
        </div>
      )}
      {!isKick && (
        <div className="fx__row">
          <Toggle on={fx.sidechain} onClick={() => set({ sidechain: !fx.sidechain })}>Pompe sur le kick</Toggle>
        </div>
      )}
    </div>
  );
}
