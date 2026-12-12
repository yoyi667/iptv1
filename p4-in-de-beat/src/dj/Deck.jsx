import { useState } from 'react';
import { STEMS } from './stems.js';
import { Play, Pause, Loader2, Eraser } from 'lucide-react';
import { useDJ, act } from './djStore.js';
import { FX } from './djEngine.js';
import { PAD_MODES, PAD_LOOPS, PITCH_STEPS, loopLabel, pitchLabel } from './padModes.js';
import Waveform from './Waveform.jsx';
import { Jog, Knob } from './controls.jsx';

const pct = (r) => `${r >= 1 ? '+' : '−'}${Math.abs((r - 1) * 100).toFixed(1).replace('.', ',')} %`;

/** Une platine : onde, lecture, CUE, jog, tempo, SYNC, key lock, 8 repères, boucles, effet. */
export default function Deck({ id, onFile, onStem }) {
  const d = useDJ((s) => s[id]);
  const loading = useDJ((s) => s.loading[id]);
  const [erase, setErase] = useState(false);
  const [mode, setMode] = useState('cues');
  /** Change le mode des pads : on quitte proprement le slicer (boucle) et le pitch play (hauteur). */
  const pickMode = (m) => {
    if (m === mode) return;
    run((k) => { if (mode === 'slicer') k.setSlicer(false); if (mode === 'pitch') k.resetPitch(); if (m === 'slicer') k.setSlicer(true); });
    setMode(m);
    setErase(false);
  };
  const pad = (i) => {
    const base = { key: i, type: 'button', 'data-midi': `${id}.hot${i + 1}`, disabled: !d.loaded };
    if (mode === 'loops') {
      const b = PAD_LOOPS[i];
      return <button {...base} className="hotcue" aria-pressed={d.loop?.beats === b} aria-label={`Boucle de ${loopLabel(b)} temps`} onClick={() => run((k) => k.setLoop(d.loop?.beats === b ? null : b))}>{loopLabel(b)}</button>;
    }
    if (mode === 'slicer') return <button {...base} className="hotcue" aria-label={`Jouer la tranche ${i + 1}`} onClick={() => run((k) => { if (!k.st.slicer) k.setSlicer(true); k.slice(i); })}>{i + 1}</button>;
    if (mode === 'pitch') {
      const s = PITCH_STEPS[i];
      return <button {...base} className="hotcue" aria-pressed={d.pitch === s && d.playing} aria-label={`Repère 1 à ${pitchLabel(s)} demi-tons`} onClick={() => run((k) => k.pitchPlay(s))}>{pitchLabel(s)}</button>;
    }
    const t = d.hot[i];
    return (
      <button
        {...base} className={`hotcue ${t != null ? 'is-set' : ''}`}
        aria-label={t == null ? `Poser le repère ${i + 1}` : erase ? `Effacer le repère ${i + 1}` : `Aller au repère ${i + 1}`}
        onClick={(e) => run((k) => (erase || e.shiftKey ? k.clearHotCue(i) : k.hotCue(i)))}
        onContextMenu={(e) => { e.preventDefault(); run((k) => k.clearHotCue(i)); }}
      >{i + 1}</button>
    );
  };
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
          <small>{d.loaded ? <>{d.artist && <><span className="deck__artist">{d.artist}</span> · </>}{d.style && <>{d.style} · </>}Original {d.bpm.toFixed(1).replace('.', ',')} BPM{d.key && <> · <span className="deck__key" title="Tonalité du morceau">{d.key}</span></>} · <span data-clock={id}>0:00</span></> : 'Charge une instru ci-dessous, ou glisse un fichier ici.'}</small>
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
            <button type="button" className={`toggle ${d.vinyl ? 'is-on' : ''}`} aria-pressed={d.vinyl} data-midi={`${id}.vinyl`} onClick={() => run((k) => k.setVinyl(!d.vinyl))} title="Vinyle : pose le doigt sur le jog et bouge pour scratcher. Éteint : le jog pousse ou freine.">Vinyle</button>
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

      <div className="deck__section deck__pads">
        <div className="deck__padbar">
          <div className="segmented segmented--sm" role="group" aria-label={`Mode des pads, platine ${id}`}>
            {PAD_MODES.map((m) => <button key={m.id} type="button" aria-pressed={mode === m.id} title={m.hint} onClick={() => pickMode(m.id)}>{m.label}</button>)}
          </div>
          {mode === 'cues' && <button type="button" className={`icon-btn ${erase ? 'is-on' : ''}`} aria-pressed={erase} onClick={() => setErase(!erase)} aria-label="Mode effacer les repères" title="Effacer un repère (ou clic droit / Maj + clic)"><Eraser size={15} aria-hidden="true" /></button>}
        </div>
        <div className={`pads8 pads8--${mode}`} data-pads={id}>{Array.from({ length: 8 }, (_, i) => pad(i))}</div>
        <p className="deck__padhint">{PAD_MODES.find((m) => m.id === mode).hint}</p>
      </div>

      <div className="deck__section deck__stems" role="group" aria-label={`Pistes séparées, platine ${id}`}>
        <span className="deck__label">Pistes</span>
        {STEMS.map((s, k) => (
          <button key={s.id} type="button" className={`stem ${d.stemOn[k] ? 'is-on' : ''}`} aria-pressed={d.stemOn[k]} disabled={!d.loaded} onClick={() => onStem(id, k)}
            aria-label={`${s.label}, platine ${id} : ${d.stemOn[k] ? 'appuie pour couper' : 'appuie pour remettre'}`} title={d.stemOn[k] ? `Couper : ${s.label.toLowerCase()}` : `Remettre : ${s.label.toLowerCase()}`}>{s.short}</button>
        ))}
        <small className="deck__stemnote">{!d.loaded ? '' : d.source === 'beat' ? 'Vraies pistes de ton instru' : 'Approché : séparé par fréquences'}</small>
      </div>
      <div className="deck__section deck__fx">
        <span className="deck__label">Effets</span>
        <div className="fxslots">
          {d.fx.map((f, i) => (
            <div key={i} className={`fxslot ${f.kind ? 'is-on' : ''}`}>
              <label className="select select--sm">
                <span className="sr-only">Effet {i + 1}, platine {id}</span>
                <select value={f.kind ?? ''} onChange={(e) => run((k) => k.setFx(i, e.target.value || null))}>
                  <option value="">Aucun</option>
                  {FX.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
                </select>
              </label>
              <Knob label={`FX ${i + 1}`} value={f.amount} min={0} max={1} def={0.5} midi={i ? `${id}.fxamt${i + 1}` : `${id}.fxamt`} format={(v) => `${Math.round(v * 100)} %`} onChange={(v) => run((k) => k.setFx(i, f.kind, v))} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
