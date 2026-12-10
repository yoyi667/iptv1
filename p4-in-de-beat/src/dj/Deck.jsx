import { useState } from 'react';
import { Play, Pause, Loader2, Eraser } from 'lucide-react';
import { useDJ, act } from './djStore.js';
import { FX } from './djEngine.js';
import Waveform from './Waveform.jsx';
import { Jog, Knob } from './controls.jsx';

const pct = (r) => `${r >= 1 ? '+' : '−'}${Math.abs((r - 1) * 100).toFixed(1).replace('.', ',')} %`;

/** Une platine : onde, lecture, CUE, jog, tempo, SYNC, key lock, 8 repères, boucles, effet. */
export default function Deck({ id, onFile }) {
  const d = useDJ((s) => s[id]);
  const loading = useDJ((s) => s.loading[id]);
  const [erase, setErase] = useState(false);
  const [syncFail, setSyncFail] = useState(false);
  const run = (fn) => act(id, fn);
  const sync = () => act(id, (deck, other) => {
    const ok = deck.sync(other);
    setSyncFail(!ok);
    if (!ok) setTimeout(() => setSyncFail(false), 2500);
  });

  const drop = (e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) onFile(id, f); };

  return (
    <section className={`deck deck--${id}`} aria-label={`Platine ${id}`} onDragOver={(e) => e.preventDefault()} onDrop={drop}>
      <header className="deck__head">
        <span className="deck__letter" aria-hidden="true">{id}</span>
        <div className="deck__title">
          <b>{loading || d.title || 'Platine vide'}</b>
          <small>{d.loaded ? <>{d.style && <>{d.style} · </>}Original {d.bpm.toFixed(1).replace('.', ',')} BPM{d.key && <> · <span className="deck__key" title="Tonalité du morceau">{d.key}</span></>} · <span data-clock={id}>0:00</span></> : 'Charge une instru ci-dessous, ou glisse un fichier ici.'}</small>
        </div>
        <div className="deck__bpm" aria-label="Tempo joué">
          {loading ? <Loader2 size={18} className="spin" aria-hidden="true" /> : <>{d.loaded ? (d.bpm * d.rate).toFixed(1).replace('.', ',') : '—'}<small>BPM</small></>}
        </div>
      </header>

      <Waveform id={id} mode="overview" label={`Morceau entier, platine ${id} (clique pour aller à un endroit)`} />

      {d.source === 'file' && (
        <div className="deck__bpmfix" role="group" aria-label="Corriger le BPM détecté">
          <span>BPM détecté. Faux ?</span>
          <button type="button" className="chip" onClick={() => run((k) => { k.st.bpm /= 2; })}>÷ 2</button>
          <button type="button" className="chip" onClick={() => run((k) => { k.st.bpm *= 2; })}>× 2</button>
        </div>
      )}

      <div className="deck__main">
        <Jog id={id} />
        <div className="deck__tempo">
          <label className="deck__tempo-label" htmlFor={`tempo-${id}`}>Tempo <output>{pct(d.rate)}</output></label>
          <input
            id={`tempo-${id}`} type="range" className="fader" min={1 - d.range} max={1 + d.range} step={0.0005} value={d.rate} data-midi={`${id}.tempo`}
            onChange={(e) => run((k) => k.setRate(Number(e.target.value)))} onDoubleClick={() => run((k) => k.setRate(1))}
          />
          <div className="deck__row">
            <div className="segmented segmented--sm" role="group" aria-label="Plage du tempo">
              {[0.08, 0.16].map((r) => <button key={r} type="button" aria-pressed={d.range === r} onClick={() => run((k) => k.setRange(r))}>±{r * 100} %</button>)}
            </div>
            <button type="button" className={`toggle ${d.keyLock ? 'is-on' : ''}`} aria-pressed={d.keyLock} data-midi={`${id}.keylock`} onClick={() => run((k) => k.setKeyLock(!d.keyLock))} title="Key lock : le tempo change, la tonalité (aigu / grave) reste la même">Key lock</button>
          </div>
          <button type="button" className={`sync-btn ${syncFail ? 'is-fail' : ''}`} data-midi={`${id}.sync`} onClick={sync} disabled={!d.loaded}>
            SYNC
          </button>
          {syncFail && <p className="deck__warn" role="status">Tempos trop éloignés : passe en ±16 % ou charge l’autre platine.</p>}
        </div>
      </div>

      <div className="deck__transport">
        <button type="button" className="cue-btn" data-midi={`${id}.cue`} onClick={() => run((k) => k.cue())} disabled={!d.loaded} title="En lecture : retour au repère. À l’arrêt : pose le repère ici.">CUE</button>
        <button type="button" className={`deck-play ${d.playing ? 'is-playing' : ''}`} data-midi={`${id}.play`} onClick={() => run((k) => k.toggle())} disabled={!d.loaded} aria-label={d.playing ? `Pause platine ${id}` : `Lecture platine ${id}`} aria-pressed={d.playing}>
          {d.playing ? <Pause size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}
        </button>
      </div>

      <div className="deck__section">
        <span className="deck__label">Repères</span>
        <div className="hotcues">
          {d.hot.map((t, i) => (
            <button
              key={i} type="button" className={`hotcue ${t != null ? 'is-set' : ''}`} data-midi={`${id}.hot${i + 1}`} disabled={!d.loaded}
              aria-label={t == null ? `Poser le repère ${i + 1}` : erase ? `Effacer le repère ${i + 1}` : `Aller au repère ${i + 1}`}
              onClick={(e) => run((k) => (erase || e.shiftKey ? k.clearHotCue(i) : k.hotCue(i)))}
              onContextMenu={(e) => { e.preventDefault(); run((k) => k.clearHotCue(i)); }}
            >{i + 1}</button>
          ))}
          <button type="button" className={`icon-btn ${erase ? 'is-on' : ''}`} aria-pressed={erase} onClick={() => setErase(!erase)} aria-label="Mode effacer les repères" title="Effacer un repère (ou clic droit / Maj + clic)"><Eraser size={15} aria-hidden="true" /></button>
        </div>
      </div>

      <div className="deck__section">
        <span className="deck__label">Boucle</span>
        <div className="segmented segmented--sm" role="group" aria-label="Boucle en temps">
          {[1, 2, 4, 8].map((b) => (
            <button key={b} type="button" data-midi={`${id}.loop${b}`} aria-pressed={d.loop?.beats === b} disabled={!d.loaded} onClick={() => run((k) => k.setLoop(d.loop?.beats === b ? null : b))}>{b} temps</button>
          ))}
        </div>
      </div>

      <div className="deck__section">
        <span className="deck__label">Effet</span>
        <div className="segmented segmented--sm" role="group" aria-label="Effet">
          {FX.map((f) => <button key={f.id} type="button" aria-pressed={d.fx.kind === f.id} data-midi={`${id}.fx-${f.id}`} onClick={() => run((k) => k.setFx(d.fx.kind === f.id ? null : f.id))}>{f.label}</button>)}
        </div>
        <Knob label="Dosage" value={d.fx.amount} min={0} max={1} def={0.5} midi={`${id}.fxamt`} format={(v) => `${Math.round(v * 100)} %`} onChange={(v) => run((k) => k.setFx(d.fx.kind, v))} />
      </div>
    </section>
  );
}
