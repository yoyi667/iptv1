import { useEffect, useRef, useState } from 'react';
import * as Tone from 'tone';
import { outputFor } from '../audio/output.js';
import { Mic, MicOff, Circle, Square, Trash2, Upload, Play, Headphones, X } from 'lucide-react';
import { useProject } from '../store/projectStore.js';
import { uid } from '../store/uid.js';
import * as engine from '../audio/engine.js';
import { saveTakeAudio, deleteTakeAudio, saveTag, tagInfo, tagBuffer, deleteTag } from '../audio/media.js';
import { songSteps } from '../music/song.js';
import { loopSteps } from '../music/meter.js';
import { bpmAt, loopSeconds } from '../music/automation.js';
import { fmtTime } from '../dj/math.js';
import { useUI } from '../studio/uiStore.js';
import HelpButton from '../onboarding/HelpButton.jsx';
import { openMic, closeMic, isMicOpen, micLevel, setMonitor, recordMic, roundTripLatency, micErrorText } from './mic.js';
import './cabin.css';

const TAG_MAX = 4;

/** Mode cabine : on pose sa voix sur l'instru (micro + casque), et on enregistre son tag producteur. */
export default function CabinPanel() {
  const project = useProject((s) => s.project);
  const { apply, applyLive } = useProject();
  const { set, notify } = useUI();
  const [mic, setMic] = useState(isMicOpen() ? 'on' : 'off');
  const [micError, setMicError] = useState('');
  const [monitorOn, setMonitorOn] = useState(false);
  const [passes, setPasses] = useState(2);
  const [rec, setRec] = useState(null);
  const [tag, setTag] = useState(null);
  const [tagRec, setTagRec] = useState(false);
  const levelRef = useRef(null);
  const session = useRef(null);
  const tagSession = useRef(null);
  const song = project.song.mode === 'song';
  const voice = project.voice;
  const takes = voice?.takes ?? [];

  useEffect(() => { tagInfo().then(setTag); }, []);
  useEffect(() => {
    let raf;
    const tick = () => { levelRef.current?.style.setProperty('--level', micLevel().toFixed(3)); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); finish(true); stopTag(true); closeMic(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const enableMic = async () => {
    setMic('asking'); setMicError('');
    try { await openMic(); setMic('on'); return true; } catch (e) { setMic('error'); setMicError(micErrorText(e)); return false; }
  };
  const toggleMonitor = () => { setMonitor(!monitorOn); setMonitorOn(!monitorOn); };

  // ——— Prise de voix ———
  const recordTake = async () => {
    if (!isMicOpen() && !(await enableMic())) return;
    engine.stop();
    const p = useProject.getState().project;
    const n = song ? 1 : passes;
    const length = (songSteps(p.song, loopSteps(p)) / loopSteps(p)) * n * loopSeconds(p);
    const take = await recordMic();
    const at = await engine.countIn(4);
    await engine.play({ at, voice: false, loop: true });
    const beat = 60 / bpmAt(p, 0);
    const ms = (t) => Math.max(0, (t - Tone.now()) * 1000);
    const timers = [0, 1, 2, 3].map((i) => setTimeout(() => setRec({ phase: 'count', count: 4 - i }), ms(at - (4 - i) * beat)));
    timers.push(setTimeout(() => setRec({ phase: 'rec', length }), ms(at)));
    timers.push(setTimeout(() => finish(false), ms(at + length) + 250));
    session.current = { take, at, length, n, timers, bpm: p.bpm, loopDur: loopSeconds(p) };
    setRec({ phase: 'count', count: 4 });
  };

  async function finish(cancel) {
    const s = session.current;
    if (!s) return;
    session.current = null;
    s.timers.forEach(clearTimeout);
    const elapsed = Tone.now() - s.at;
    engine.stop();
    const blob = await s.take.stop();
    setRec(null);
    if (cancel || elapsed < 0.5) { if (!cancel) notify('Prise trop courte : elle n’a pas été gardée.'); return; }
    let { n: count, length } = s;
    if (elapsed < s.length - 0.05) {
      if (song) length = elapsed;
      else { count = Math.max(1, Math.ceil(elapsed / s.loopDur)); length = count * s.loopDur; }
    }
    const id = uid();
    await saveTakeAudio(id, blob);
    const number = (useProject.getState().project.voice?.takes.length ?? 0) + 1;
    apply('addTake', { id, name: `Prise ${number}`, trim: Math.max(0, s.at - s.take.startedAt + roundTripLatency()), length, offset: 0, passes: count, bpm: s.bpm, createdAt: Date.now() });
    notify('Prise enregistrée. Appuie sur Lecture pour l’écouter avec l’instru.', 'success');
  }

  const removeTake = async (t) => {
    if (!window.confirm(`Supprimer « ${t.name} » ? Le son sera effacé.`)) return;
    apply('removeTake', t.id);
    await deleteTakeAudio(t.id);
  };

  // ——— Tag producteur ———
  const keepTag = async (blob) => {
    try {
      await saveTag(blob);
      setTag(await tagInfo());
      apply('setTag', { on: true });
      engine.reloadMedia();
      notify('Tag enregistré : il sera joué au début de tes instrus.', 'success');
    } catch (e) {
      notify(e.message === 'silence' ? 'On n’entend rien sur ce son : rapproche-toi du micro et réessaie.' : 'Ce fichier ne peut pas être lu. Essaie un MP3 ou un WAV.', 'error');
    }
  };
  const recordTag = async () => {
    if (!isMicOpen() && !(await enableMic())) return;
    engine.stop();
    const t = await recordMic();
    tagSession.current = { t, timer: setTimeout(() => stopTag(false), TAG_MAX * 1000) };
    setTagRec(true);
  };
  async function stopTag(cancel) {
    const s = tagSession.current;
    if (!s) return;
    tagSession.current = null;
    clearTimeout(s.timer);
    const blob = await s.t.stop();
    setTagRec(false);
    if (!cancel) await keepTag(blob);
  }
  const importTag = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 15e6) { notify('Fichier trop lourd (15 Mo max). Un tag dure quelques secondes.', 'error'); return; }
    await keepTag(file);
  };
  const previewTag = async () => {
    await Tone.start();
    const buf = await tagBuffer();
    if (!buf) return;
    const player = new Tone.Player(buf).connect(outputFor().input);
    player.volume.value = Tone.gainToDb(project.tag?.volume ?? 0.9);
    player.onstop = () => player.dispose();
    player.start();
  };
  const removeTag = async () => {
    if (!window.confirm('Supprimer ton tag ?')) return;
    await deleteTag();
    setTag(null);
    apply('setTag', { on: false });
  };

  const busy = !!rec || tagRec;
  const tagOn = !!project.tag?.on;

  return (
    <section className="cabin" aria-labelledby="cabin-title">
      <header className="cabin__head">
        <h2 id="cabin-title"><Mic size={16} aria-hidden="true" /> Cabine</h2>
        <p className="cabin__lead"><Headphones size={15} aria-hidden="true" /> Mets un casque : sans casque, le micro capte aussi l’instru.</p>
        <HelpButton title="Cabine">
          <p>La cabine sert à poser ta <b>voix</b> sur ton instru. Branche un casque, active le micro, puis lance une prise.</p>
          <p>Avant chaque prise, <b>4 clics</b> donnent le tempo. Ensuite l’instru tourne et tu chantes ou tu rappes.</p>
          <p>Ta voix devient une piste « Voix » dans la table de mixage : volume, reverb et écho comme les autres.</p>
          <p>Si ta voix arrive un peu trop tôt ou trop tard, décale-la de quelques millisecondes avec <b>− / +</b>.</p>
          <p>Le <b>tag</b>, c’est ta signature de producteur (« P4 dans le beat ! ») : il est joué au tout début de l’instru.</p>
        </HelpButton>
        <button type="button" className="icon-btn" onClick={() => set({ cabin: false })} aria-label="Fermer la cabine"><X size={16} aria-hidden="true" /></button>
      </header>

      <div className="cabin__grid">
        <div className="cabin__block">
          <h3>Micro</h3>
          {mic === 'on' ? (
            <div className="cabin__mic">
              <div className="mic-level" ref={levelRef} role="meter" aria-label="Niveau du micro"><i /></div>
              <button type="button" className={`toggle ${monitorOn ? 'is-on' : ''}`} aria-pressed={monitorOn} onClick={toggleMonitor} title="Seulement avec un casque, sinon ça siffle (larsen)">
                <Headphones size={14} aria-hidden="true" /> M’entendre
              </button>
            </div>
          ) : (
            <button type="button" className="btn btn--sm" onClick={enableMic} disabled={mic === 'asking'}>
              {mic === 'error' ? <MicOff size={14} aria-hidden="true" /> : <Mic size={14} aria-hidden="true" />}
              {mic === 'asking' ? 'Autorise le micro…' : 'Activer le micro'}
            </button>
          )}
          {micError && <p className="cabin__error" role="alert">{micError}</p>}
          {monitorOn && <p className="cabin__note">Retour activé : garde ton casque, sinon ça siffle.</p>}
        </div>

        <div className="cabin__block">
          <h3>Prise de voix</h3>
          <div className="cabin__row">
            {song ? <span className="cabin__note">Tout le morceau ({fmtTime((songSteps(project.song, loopSteps(project)) / loopSteps(project)) * loopSeconds(project))})</span> : (
              <div className="segmented segmented--sm" role="group" aria-label="Durée de la prise">
                {[1, 2, 4].map((n) => <button key={n} type="button" aria-pressed={passes === n} onClick={() => setPasses(n)} disabled={busy}>{n} boucle{n > 1 ? 's' : ''}</button>)}
              </div>
            )}
            {rec ? (
              <button type="button" className="rec-btn is-rec" onClick={() => finish(false)}><Square size={14} aria-hidden="true" /> Arrêter</button>
            ) : (
              <button type="button" className="rec-btn" onClick={recordTake} disabled={busy}><Circle size={14} aria-hidden="true" /> Enregistrer une prise</button>
            )}
          </div>
          <p className="cabin__status" aria-live="assertive">
            {rec?.phase === 'count' && <span className="count">{rec.count}</span>}
            {rec?.phase === 'rec' && <><span className="rec-dot" aria-hidden="true" /> Enregistrement… ({fmtTime(rec.length)})</>}
          </p>
          {takes.length > 0 && (
            <ol className="takes" aria-label="Tes prises">
              {takes.map((t) => (
                <li key={t.id} className={t.id === voice.takeId ? 'is-on' : ''}>
                  <label>
                    <input type="radio" name="take" checked={t.id === voice.takeId} onChange={() => apply('selectTake', t.id)} />
                    <span>{t.name}</span> <span className="takes__len">{fmtTime(t.length ?? 0)}</span>
                  </label>
                  <div className="nudge" role="group" aria-label={`Caler ${t.name}`}>
                    <button type="button" onClick={() => apply('setTakeOffset', t.id, t.offset - 10)} aria-label="Plus tôt de 10 ms">−</button>
                    <output>{t.offset > 0 ? '+' : ''}{t.offset} ms</output>
                    <button type="button" onClick={() => apply('setTakeOffset', t.id, t.offset + 10)} aria-label="Plus tard de 10 ms">+</button>
                  </div>
                  <button type="button" className="icon-btn" onClick={() => removeTake(t)} aria-label={`Supprimer ${t.name}`}><Trash2 size={14} aria-hidden="true" /></button>
                  {t.bpm && t.bpm !== project.bpm && <p className="cabin__note">Tempo changé depuis cette prise : refais-la pour qu’elle reste calée.</p>}
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="cabin__block">
          <h3>Tag producteur</h3>
          <div className="cabin__row">
            {tagRec ? (
              <button type="button" className="rec-btn is-rec" onClick={() => stopTag(false)}><Square size={14} aria-hidden="true" /> Arrêter ({TAG_MAX} s max)</button>
            ) : (
              <button type="button" className="rec-btn" onClick={recordTag} disabled={busy}><Circle size={14} aria-hidden="true" /> {tag ? 'Refaire mon tag' : 'Enregistrer mon tag'}</button>
            )}
            <label className={`btn btn--sm btn--ghost ${busy ? 'is-disabled' : ''}`}>
              <Upload size={14} aria-hidden="true" /> Importer
              <input type="file" accept="audio/*" onChange={importTag} disabled={busy} hidden />
            </label>
          </div>
          {tag ? (
            <div className="cabin__tag">
              <button type="button" className="icon-btn" onClick={previewTag} aria-label="Écouter mon tag"><Play size={14} aria-hidden="true" /></button>
              <span>{tag.name} · {tag.duration.toFixed(1)} s</span>
              <button type="button" className={`toggle ${tagOn ? 'is-on' : ''}`} aria-pressed={tagOn} onClick={() => apply('setTag', { on: !tagOn })}>Au début de l’instru</button>
              <input type="range" className="fader" min={0} max={1} step={0.01} value={project.tag?.volume ?? 0.9} aria-label="Volume du tag" onChange={(e) => applyLive('tag-vol', 'setTag', { volume: Number(e.target.value) })} />
              <button type="button" className="icon-btn" onClick={removeTag} aria-label="Supprimer mon tag"><Trash2 size={14} aria-hidden="true" /></button>
            </div>
          ) : <p className="cabin__note">Dis ton nom de producteur en 1 à 3 secondes. Le silence avant et après est coupé.</p>}
        </div>
      </div>
    </section>
  );
}
