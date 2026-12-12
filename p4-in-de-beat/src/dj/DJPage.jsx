import { useEffect, useRef, useState } from 'react';
import * as Tone from 'tone';
import toWav from 'audiobuffer-to-wav';
import { guess } from 'web-audio-beat-detector';
import { Circle, Square, Upload, Cable, Loader2, Eraser, VolumeX, Headphones } from 'lucide-react';
import SiteHeader from '../components/SiteHeader.jsx';
import HelpButton from '../onboarding/HelpButton.jsx';
import InfoBar from '../help/InfoBar.jsx';
import * as db from '../store/persistence.js';
import * as studio from '../audio/engine.js';
import { renderForDJ, downloadBlob } from '../audio/exportWav.js';
import { getStyle } from '../music/styles.js';
import { dj, level, canPickOutput, audioOutputs } from './djEngine.js';
import { useDJ, act } from './djStore.js';
import { PADS, playPad } from './pads.js';
import { parseMidi, fmtTime, sliceAt } from './math.js';
import { loadMidiMap, saveMidiMap, clearMidiMap, connectMidi } from './midi.js';
import Deck from './Deck.jsx';
import Waveform from './Waveform.jsx';
import { Knob } from './controls.jsx';
import Library from './Library.jsx';
import { keyName, pushHistory } from './library.js';
import { detectKey } from './keyDetect.js';
import { readTags } from './tags.js';
import { stemGroups, packStems } from './stems.js';

const HISTORY_KEY = 'p4:dj-history';
const readHistory = () => { try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) ?? []; } catch { return []; } };
import '../studio/studio.css';
import './dj.css';

const rendered = new Map(); // instrus déjà préparées (id + date de modif)
const onDeck = {}; // V5 S5h : instru P4 chargée sur chaque platine (pour la séparer en pistes)
const DECKS = ['A', 'B'];
const db2 = (v) => `${v > 0 ? '+' : ''}${Math.round(v)} dB`;

/** Commandes continues reliables au MIDI (les autres sont des boutons : on « clique » dessus). */
function continuous(target, value, raw) {
  const [id, ctl] = target.split('.');
  if (target === 'xfade') { dj().xfade.fade.value = value; useDJ.getState().set({ xfade: value }); return true; }
  const map = {
    tempo: (k) => k.setRate(1 - k.st.range + value * 2 * k.st.range),
    vol: (k) => k.setVolume(value),
    low: (k) => k.setEq('low', -24 + value * 30), mid: (k) => k.setEq('mid', -24 + value * 30), high: (k) => k.setEq('high', -24 + value * 30),
    filter: (k) => k.setFilter(value * 2 - 1),
    fxamt: (k) => k.setFx(0, k.st.fx[0].kind, value),
    fxamt2: (k) => k.setFx(1, k.st.fx[1].kind, value),
    fxamt3: (k) => k.setFx(2, k.st.fx[2].kind, value),
    jog: (k) => k.jog((raw >= 64 ? raw - 128 : raw) * 3),
  };
  if (!map[ctl]) return false;
  act(id, map[ctl]);
  return true;
}

const BANDS = [['high', 'Aigus', 'les aigus'], ['mid', 'Médiums', 'les médiums'], ['low', 'Basses', 'les basses']];

/** V5 S4c : où va la pré-écoute. Écouteurs séparés partout ; 2e sortie si le navigateur sait la choisir. */
function PhonesOut() {
  const phones = useDJ((s) => s.phones);
  const pfl = useDJ((s) => s.A.pfl || s.B.pfl);
  const [outs, setOuts] = useState([]);
  const [failed, setFailed] = useState(false);
  const list = () => { if (canPickOutput()) audioOutputs().then(setOuts).catch(() => setOuts([])); };
  useEffect(list, []);
  const choose = async (mode) => {
    await Tone.start();
    const ok = await dj().setPhones(mode);
    setFailed(!ok);
    useDJ.getState().set({ phones: dj().phones });
  };
  const hint = failed ? 'Cette sortie ne répond pas : choisis-en une autre.'
    : phones === 'split' ? 'Oreille gauche : la pré-écoute. Oreille droite : la salle (en mono). Avec des écouteurs seulement.'
      : phones !== 'off' ? 'La pré-écoute part sur cette sortie ; la salle reste sur la sortie normale.'
        : pfl ? 'Choisis une sortie casque pour entendre la pré-écoute.' : 'Le bouton Casque d’une voie l’envoie ici.';
  return (
    <div className="phones">
      <label className="phones__pick select select--sm">
        <Headphones size={15} aria-hidden="true" />
        <span>Sortie casque</span>
        <select value={phones} onFocus={list} onChange={(e) => choose(e.target.value)}>
          <option value="off">Coupée</option>
          <option value="split">Écouteurs séparés (G / D)</option>
          {outs.map((o, i) => <option key={o.deviceId} value={o.deviceId}>{o.label || `Sortie audio ${i + 1}`}</option>)}
        </select>
      </label>
      <p className={`phones__hint ${failed || (pfl && phones === 'off') ? 'is-warn' : ''}`} role="status">{hint}</p>
    </div>
  );
}

function Channel({ id }) {
  const d = useDJ((s) => s[id]);
  const run = (fn) => act(id, fn);
  return (
    <div className={`chan chan--${id}`} aria-label={`Voie ${id}`} role="group">
      <span className="chan__name">{id}</span>
      <Knob label="Gain" value={d.gain} min={-12} max={12} center={0} midi={`${id}.gain`} format={db2} onChange={(v) => run((k) => k.setGain(v))} />
      {BANDS.map(([b, label, words]) => (
        <div className="chan__band" key={b}>
          <Knob label={label} value={d.eq[b]} min={-24} max={6} center={0} midi={`${id}.${b}`} format={db2} onChange={(v) => run((k) => k.setEq(b, v))} />
          <button
            type="button" className={`kill ${d.kill[b] ? 'is-on' : ''}`} aria-pressed={d.kill[b]} data-midi={`${id}.kill-${b}`}
            aria-label={`Couper ${words} ${id}`} title={`Couper ${words} d’un coup (rappuie pour les rendre)`} onClick={() => run((k) => k.setKill(b, !d.kill[b]))}
          ><VolumeX size={13} aria-hidden="true" /></button>
        </div>
      ))}
      <Knob label="Filtre" value={d.filter} min={-1} max={1} midi={`${id}.filter`} format={(v) => (Math.abs(v) < 0.03 ? 'neutre' : v < 0 ? 'étouffé' : 'aminci')} onChange={(v) => run((k) => k.setFilter(v))} />
      <div className="chan__fader">
        <div className="vu-v" data-level={id} aria-hidden="true"><i /></div>
        <input type="range" className="fader fader--v" min={0} max={1} step={0.01} value={d.volume} aria-label={`Volume ${id}`} data-midi={`${id}.vol`} onChange={(e) => run((k) => k.setVolume(Number(e.target.value)))} />
      </div>
      <button
        type="button" className={`toggle chan__pfl ${d.pfl ? 'is-on' : ''}`} aria-pressed={d.pfl} data-midi={`${id}.pfl`}
        aria-label={`Pré-écoute ${id} au casque`} title="Pré-écoute : entends cette platine au casque, même volume baissé" onClick={() => run((k) => k.setPfl(!d.pfl))}
      ><Headphones size={14} aria-hidden="true" />Casque</button>
    </div>
  );
}

export default function DJPage() {
  const xfade = useDJ((s) => s.xfade);
  const [beats, setBeats] = useState(null);
  const [history, setHistory] = useState(readHistory);
  const remember = (item) => setHistory((h) => { const next = pushHistory(h, { ...item, at: Date.now() }); try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch { /* stockage plein : l'historique reste en mémoire */ } return next; });
  const clearHistory = () => { setHistory([]); try { localStorage.removeItem(HISTORY_KEY); } catch { /* rien */ } };
  const [msg, setMsg] = useState(null);
  const [recAt, setRecAt] = useState(null);
  const [saving, setSaving] = useState(false);
  const [midi, setMidi] = useState({ status: 'off', name: null });
  const [learn, setLearn] = useState({ on: false, target: null });
  const recorder = useRef(null);
  const midiMap = useRef({});
  const learnRef = useRef(learn);
  learnRef.current = learn;
  const say = (text, kind = 'info') => setMsg({ text, kind, at: Date.now() });

  useEffect(() => {
    studio.release();
    db.listProjects().then(setBeats);
    loadMidiMap().then((m) => { midiMap.current = m; });
    const g = dj();
    let raf;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      DECKS.forEach((id) => {
        const k = g.decks[id];
        const was = k.st.playing;
        k.tick();
        if (was !== k.st.playing) useDJ.getState().refresh(id);
        const pads = document.querySelector(`[data-pads="${id}"]`);
        if (pads) pads.dataset.now = k.st.slicer ? sliceAt(k.pos(), k.st.loop) : -1; // tranche jouée, allumée en mode Slicer
        const el = document.querySelector(`[data-clock="${id}"]`);
        if (el && k.st.buffer) el.textContent = `${fmtTime(k.pos())} / −${fmtTime(Math.max(0, k.st.duration - k.pos()))}`;
      });
      document.querySelectorAll('[data-level]').forEach((el) => {
        const m = el.dataset.level === 'master' ? g.meter : g.decks[el.dataset.level].meter;
        el.style.setProperty('--level', level(m).toFixed(3));
      });
      const rc = document.querySelector('[data-rec-clock]');
      if (rc && recorder.current) rc.textContent = fmtTime((Date.now() - recorder.current.at) / 1000);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); DECKS.forEach((id) => act(id, (k) => k.pause())); };
  }, []);

  useEffect(() => { if (!msg) return undefined; const t = setTimeout(() => setMsg(null), 4500); return () => clearTimeout(t); }, [msg]);

  // ——— Chargement ———
  const loadBeat = async (deck, entry) => {
    const { setLoading } = useDJ.getState();
    setLoading(deck, 'Préparation de l’instru…');
    try {
      await Tone.start();
      const key = `${entry.id}:${entry.updatedAt}`;
      let item = rendered.get(key);
      if (!item) {
        const p = await db.loadProject(entry.id);
        if (!p) throw new Error('missing');
        item = { buffer: await renderForDJ(p, 4), bpm: p.bpm, title: p.name, key: keyName(p.scale), style: getStyle(p.styleId)?.name ?? '' };
        rendered.set(key, item);
      }
      act(deck, (k) => k.load(item.buffer, { title: item.title, bpm: item.bpm, firstBeat: 0, source: 'beat', key: item.key, style: item.style }));
      onDeck[deck] = { id: entry.id, key };
      remember({ title: item.title, style: item.style, bpm: item.bpm, key: item.key, deck, beatId: entry.id });
    } catch {
      say('Cette instru n’a pas pu être préparée. Ouvre-la dans le studio, puis réessaie.', 'error');
    } finally { setLoading(deck, null); }
  };
  const loadFile = async (deck, file) => {
    const { setLoading } = useDJ.getState();
    if (file.size > 80e6) { say('Fichier trop lourd (80 Mo max).', 'error'); return; }
    setLoading(deck, 'Analyse du fichier…');
    try {
      await Tone.start();
      const bytes = await file.arrayBuffer();
      const tags = readTags(bytes); // V5 S5h : titre et artiste écrits dans le fichier
      const audio = await Tone.getContext().rawContext.decodeAudioData(bytes);
      let bpm = 120;
      let firstBeat = 0;
      try { const g = await guess(audio); bpm = g.tempo ?? g.bpm; firstBeat = g.offset ?? 0; } catch { say('Tempo introuvable : 120 BPM par défaut. Corrige avec ÷ 2 / × 2 si besoin.'); }
      const title = tags.title || file.name.replace(/\.[^.]+$/, '');
      const { artist } = tags;
      setLoading(deck, 'Recherche de la tonalité…');
      await new Promise((r) => setTimeout(r, 30)); // laisse le message s'afficher
      const key = keyName(detectKey(audio.getChannelData(0), audio.sampleRate)); // V5 S4c : pour le mix harmonique
      act(deck, (k) => k.load(new Tone.ToneAudioBuffer(audio), { title, bpm, firstBeat, source: 'file', style: 'Fichier', key, artist }));
      onDeck[deck] = null;
      remember({ title, artist, style: 'Fichier', bpm, key, deck });
    } catch {
      say('Ce fichier ne peut pas être lu. Essaie un MP3, un WAV ou un M4A.', 'error');
    } finally { setLoading(deck, null); }
  };
  /** Coupe ou rend une piste (batterie, basse, voix). Instru P4 : ses vraies pistes, préparées au 1er appui. */
  const toggleStem = async (deck, k) => {
    const d = useDJ.getState()[deck];
    const src = onDeck[deck];
    if (d.source === 'beat' && !d.stemReal && src) {
      const { setLoading } = useDJ.getState();
      setLoading(deck, 'Séparation des pistes…');
      try {
        const item = rendered.get(src.key);
        if (!item.stems) {
          const p = await db.loadProject(src.id);
          const parts = [];
          for (const only of stemGroups(p)) parts.push(await renderForDJ(p, 4, { only, bare: true }));
          item.stems = Tone.ToneAudioBuffer.fromArray(packStems(parts.map((b) => [b.getChannelData(0), b.getChannelData(Math.min(1, b.numberOfChannels - 1))])));
        }
        act(deck, (kk) => kk.setStems(item.stems));
      } catch {
        say('Séparation impossible pour cette instru. Réessaie.', 'error');
        return;
      } finally { setLoading(deck, null); }
    }
    act(deck, (kk) => kk.setStem(k, !d.stemOn[k]));
  };
  const pickFile = (deck) => (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) loadFile(deck, f); };

  // ——— Enregistrement du mix ———
  const toggleRec = async () => {
    if (recorder.current) {
      const { rec } = recorder.current;
      recorder.current = null;
      setRecAt(null); setSaving(true);
      try {
        const blob = await rec.stop();
        const audio = await Tone.getContext().rawContext.decodeAudioData(await blob.arrayBuffer());
        const stamp = new Date().toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-');
        downloadBlob(new Blob([toWav(audio)], { type: 'audio/wav' }), `mix-p4-${stamp}.wav`);
        say('Ton mix est enregistré en WAV dans tes téléchargements.', 'success');
      } catch { say('L’enregistrement du mix a échoué. Réessaie.', 'error'); }
      finally { dj().master.disconnect(rec); rec.dispose(); setSaving(false); }
      return;
    }
    await Tone.start();
    const rec = new Tone.Recorder();
    dj().master.connect(rec);
    await rec.start();
    recorder.current = { rec, at: Date.now() };
    setRecAt(Date.now());
  };

  // ——— MIDI ———
  const onMidi = (data) => {
    const m = parseMidi(data);
    if (!m) return;
    const L = learnRef.current;
    if (L.on && L.target) {
      midiMap.current = { ...midiMap.current, [m.key]: L.target.id };
      saveMidiMap(midiMap.current);
      setLearn({ on: true, target: null });
      say(`« ${L.target.label} » est relié à ton contrôleur.`, 'success');
      return;
    }
    const target = midiMap.current[m.key];
    if (!target) return;
    if (continuous(target, m.value, Math.round(m.value * 127))) return;
    if (m.value > 0) document.querySelector(`[data-midi="${target}"]`)?.click();
  };
  const midiRef = useRef(onMidi);
  midiRef.current = onMidi;
  const plugMidi = async () => {
    setMidi({ status: 'asking', name: null });
    try {
      const name = await connectMidi((d) => midiRef.current(d));
      setMidi({ status: name ? 'on' : 'none', name });
    } catch (e) { setMidi({ status: e.message === 'unsupported' ? 'unsupported' : 'denied', name: null }); }
  };
  const pickTarget = (e) => {
    if (!learnRef.current.on) return;
    const el = e.target.closest('[data-midi]');
    if (!el || el.closest('.dj__top')) return;
    e.preventDefault(); e.stopPropagation();
    const label = el.getAttribute('aria-label') || el.querySelector('[aria-label]')?.getAttribute('aria-label') || el.textContent.trim() || el.dataset.midi;
    setLearn({ on: true, target: { id: el.dataset.midi, label } });
  };
  const midiText = { off: null, asking: 'Connexion…', none: 'Aucun contrôleur trouvé. Branche-le, puis réessaie.', unsupported: 'Ce navigateur ne gère pas le MIDI : essaie Chrome ou Edge.', denied: 'Accès MIDI refusé.' }[midi.status];

  return (
    <div className="dj-page">
      <SiteHeader />
      <main className={`dj ${learn.on ? 'is-learning' : ''}`} onClickCapture={pickTarget} onPointerDownCapture={(e) => learnRef.current.on && e.target.closest('[data-midi]') && !e.target.closest('.dj__top') && e.preventDefault()}>
        <header className="dj__top">
          <h1>Mode DJ</h1>
          <HelpButton title="Mode DJ">
            <p>Deux <b>platines</b> (A et B) et une table de mixage pour enchaîner tes instrus ou tes morceaux.</p>
            <p>Charge une instru sur chaque platine. Lance A, puis B : appuie sur <b>SYNC</b> pour que B prenne le tempo de A, temps calés.</p>
            <p>Le <b>crossfader</b> passe d’une platine à l’autre. Les <b>Basses</b> à fond à gauche coupent le grave : coupe celles d’une platine pendant la transition.</p>
            <p><b>CUE</b> : à l’arrêt, pose un repère ; en lecture, y revient. Les <b>repères 1-8</b> sautent à des endroits choisis.</p>
            <p><b>Key lock</b> garde la même tonalité quand tu changes le tempo.</p>
          </HelpButton>
          <div className="dj__tools">
            {midi.status === 'on' ? (
              <>
                <span className="dj__midi-name"><Cable size={14} aria-hidden="true" /> {midi.name}</span>
                <button type="button" className={`toggle ${learn.on ? 'is-on' : ''}`} aria-pressed={learn.on} onClick={() => setLearn({ on: !learn.on, target: null })}>Apprendre (MIDI learn)</button>
                <button type="button" className="icon-btn" onClick={() => { clearMidiMap(); midiMap.current = {}; say('Réglages MIDI effacés.'); }} aria-label="Effacer les réglages MIDI"><Eraser size={15} aria-hidden="true" /></button>
              </>
            ) : (
              <button type="button" className="btn btn--sm btn--ghost" onClick={plugMidi} disabled={midi.status === 'asking'}><Cable size={14} aria-hidden="true" /> Contrôleur MIDI</button>
            )}
            <button type="button" className={`rec-mix ${recAt ? 'is-rec' : ''}`} onClick={toggleRec} disabled={saving} data-midi="rec">
              {saving ? <Loader2 size={14} className="spin" aria-hidden="true" /> : recAt ? <Square size={14} aria-hidden="true" /> : <Circle size={14} aria-hidden="true" />}
              {saving ? 'Création du WAV…' : recAt ? <>Arrêter <span data-rec-clock>0:00</span></> : 'Enregistrer le mix'}
            </button>
          </div>
        </header>
        {(midiText || learn.on) && (
          <p className="dj__hint" role="status">
            {learn.on ? (learn.target ? <>Bouge maintenant un bouton ou une touche de ton contrôleur pour <b>« {learn.target.label} »</b>.</> : 'Clique sur une commande de l’écran (lecture, volume, crossfader…), puis bouge le bouton de ton contrôleur.') : midiText}
          </p>
        )}

        <div className="dj__waves">
          {DECKS.map((id) => <div key={id} className={`dj__wave deck--${id}`}><span>{id}</span><Waveform id={id} mode="zoom" label={`Onde zoomée de la platine ${id}, avec la grille des temps`} /></div>)}
        </div>
        <p className="dj__legend">
          <span className="dj__legend-low">Graves</span><span className="dj__legend-mid">Médiums</span><span className="dj__legend-high">Aigus</span>
          <span className="dj__legend-tip">La couleur de l’onde montre ce qui sonne : rose = kick et basse, orange = voix et mélodie, turquoise = charleys.</span>
        </p>

        <div className="dj__desk">
          <Deck id="A" onFile={loadFile} onStem={toggleStem} />
          <section className="djmix" aria-label="Table de mixage">
            <div className="djmix__chans"><Channel id="A" /><div className="vu-v vu-v--master" data-level="master" aria-label="Niveau total" role="img"><i /></div><Channel id="B" /></div>
            <label className="xfade">
              <span>A</span>
              <input type="range" min={0} max={1} step={0.01} value={xfade} aria-label="Crossfader (A ↔ B)" data-midi="xfade" onChange={(e) => continuous('xfade', Number(e.target.value))} onDoubleClick={() => continuous('xfade', 0.5)} />
              <span>B</span>
            </label>
            <PhonesOut />
          </section>
          <Deck id="B" onFile={loadFile} onStem={toggleStem} />
        </div>

        <section className="dj__pads" aria-labelledby="pads-title">
          <h2 id="pads-title">Pads</h2>
          <div className="dj-pads">
            {PADS.map((p) => <button key={p.id} type="button" className="pad-dj" data-midi={`pad.${p.id}`} onClick={async () => { await Tone.start(); playPad(p.id, dj().master); }}>{p.label}</button>)}
          </div>
        </section>

        <section className="dj__lib" aria-labelledby="lib-title">
          <Library beats={beats} history={history} onLoad={loadBeat} onClearHistory={clearHistory} />
          <div className="dj__files">
            {DECKS.map((id) => (
              <label key={id} className="btn btn--sm btn--ghost">
                <Upload size={14} aria-hidden="true" /> Fichier sur la platine {id}
                <input type="file" accept="audio/*" hidden onChange={pickFile(id)} />
              </label>
            ))}
            <span className="dj__note">MP3, WAV, M4A… Le fichier reste sur ton appareil.</span>
          </div>
        </section>
        {msg && <p key={msg.at} className={`toast toast--${msg.kind}`} role="status">{msg.text}</p>}
      </main>
      <InfoBar sticky />
    </div>
  );
}
