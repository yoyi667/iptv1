import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowUp, ArrowDown, Trash2 } from 'lucide-react';
import * as db from '../store/persistence.js';
import { songDuration } from '../audio/exportWav.js';
import { getStyle } from '../music/styles.js';
import { fmtTime } from './math.js';
import { keyName, sortRows, filterRows } from './library.js';

const DECKS = ['A', 'B'];
const COLS = [['title', 'Titre'], ['style', 'Style'], ['bpm', 'BPM'], ['key', 'Tonalité'], ['duration', 'Durée']];
const hour = (at) => new Date(at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

/** Bibliothèque façon logiciel DJ : onglets Mes instrus / Historique, recherche, colonnes triables. */
export default function Library({ beats, history, onLoad, onClearHistory }) {
  const [tab, setTab] = useState('beats');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState({ col: null, dir: 1 });
  const [meta, setMeta] = useState({});

  // Tempo, tonalité et durée viennent du projet lui-même (l'index ne garde que le nom).
  useEffect(() => {
    let live = true;
    Promise.all((beats ?? []).map(async (b) => [b.id, await db.loadProject(b.id).catch(() => null)])).then((list) => {
      if (!live) return;
      setMeta(Object.fromEntries(list.filter(([, p]) => p).map(([id, p]) => [id, { bpm: p.bpm, key: keyName(p.scale), duration: songDuration(p, 4) }])));
    });
    return () => { live = false; };
  }, [beats]);

  const rows = useMemo(() => {
    const all = (beats ?? []).map((b) => ({ id: b.id, entry: b, title: b.name, style: getStyle(b.styleId)?.name ?? '', ...meta[b.id] }));
    const found = filterRows(all, query);
    return sort.col ? sortRows(found, sort.col, sort.dir) : found;
  }, [beats, meta, query, sort]);
  const past = useMemo(() => filterRows(history, query), [history, query]);
  const byId = Object.fromEntries((beats ?? []).map((b) => [b.id, b]));

  const sortBy = (col) => setSort((s) => (s.col === col ? (s.dir === 1 ? { col, dir: -1 } : { col: null, dir: 1 }) : { col, dir: 1 }));
  const ariaSort = (col) => (sort.col !== col ? 'none' : sort.dir === 1 ? 'ascending' : 'descending');
  const loadBtns = (entry, title) => DECKS.map((d) => (
    <button key={d} type="button" className="chip" onClick={() => onLoad(d, entry)} aria-label={`Charger « ${title} » sur la platine ${d}`}>→ {d}</button>
  ));

  return (
    <>
      <div className="lib__bar">
        <h2 id="lib-title" className="sr-only">Bibliothèque</h2>
        <div className="segmented lib__tabs" role="group" aria-label="Vue de la bibliothèque">
          <button type="button" aria-pressed={tab === 'beats'} onClick={() => setTab('beats')}>Mes instrus <small>{beats?.length ?? 0}</small></button>
          <button type="button" aria-pressed={tab === 'history'} onClick={() => setTab('history')}>Historique <small>{history.length}</small></button>
        </div>
        <label className="lib__search">
          <Search size={14} aria-hidden="true" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Titre, style, tonalité…" aria-label="Chercher dans la bibliothèque" />
        </label>
        {tab === 'history' && history.length > 0 && (
          <button type="button" className="btn btn--sm btn--ghost" onClick={onClearHistory}><Trash2 size={14} aria-hidden="true" /> Vider</button>
        )}
      </div>

      {tab === 'beats' && beats?.length === 0 && <p className="dj__empty">Pas encore d’instru. <Link to="/studio">Crée ton premier beat dans le studio</Link>, puis reviens la mixer.</p>}
      {tab === 'beats' && beats?.length > 0 && (
        <div className="lib__scroll">
          <table className="lib">
            <thead>
              <tr>
                {COLS.map(([col, label]) => (
                  <th key={col} scope="col" aria-sort={ariaSort(col)} className={`lib__c-${col}`}>
                    <button type="button" onClick={() => sortBy(col)}>
                      {label}
                      {sort.col === col && (sort.dir === 1 ? <ArrowUp size={12} aria-hidden="true" /> : <ArrowDown size={12} aria-hidden="true" />)}
                    </button>
                  </th>
                ))}
                <th scope="col" className="lib__c-load"><span className="sr-only">Charger sur une platine</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="lib__c-title">{r.title}</td>
                  <td className="lib__c-style">{r.style}</td>
                  <td className="lib__c-bpm">{r.bpm ? r.bpm.toFixed(1).replace('.', ',') : '—'}</td>
                  <td className="lib__c-key">{r.key || '—'}</td>
                  <td className="lib__c-duration">{r.duration ? fmtTime(r.duration) : '—'}</td>
                  <td className="lib__c-load">{loadBtns(r.entry, r.title)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <p className="dj__empty">Rien ne correspond à « {query.trim()} ».</p>}
        </div>
      )}

      {tab === 'history' && (history.length === 0
        ? <p className="dj__empty">Les morceaux que tu charges sur une platine s’affichent ici, du plus récent au plus ancien.</p>
        : (
          <div className="lib__scroll">
            <table className="lib">
              <thead>
                <tr>
                  <th scope="col" className="lib__c-time">Heure</th>
                  <th scope="col" className="lib__c-title">Titre</th>
                  <th scope="col" className="lib__c-style">Style</th>
                  <th scope="col" className="lib__c-bpm">BPM</th>
                  <th scope="col" className="lib__c-key">Tonalité</th>
                  <th scope="col" className="lib__c-deck">Platine</th>
                  <th scope="col" className="lib__c-load"><span className="sr-only">Recharger</span></th>
                </tr>
              </thead>
              <tbody>
                {past.map((h) => (
                  <tr key={`${h.at}-${h.deck}`}>
                    <td className="lib__c-time">{hour(h.at)}</td>
                    <td className="lib__c-title">{h.title}</td>
                    <td className="lib__c-style">{h.style}</td>
                    <td className="lib__c-bpm">{h.bpm ? Number(h.bpm).toFixed(1).replace('.', ',') : '—'}</td>
                    <td className="lib__c-key">{h.key || '—'}</td>
                    <td className={`lib__c-deck deck--${h.deck}`}>{h.deck}</td>
                    <td className="lib__c-load">{h.beatId && byId[h.beatId] ? loadBtns(byId[h.beatId], h.title) : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {past.length === 0 && <p className="dj__empty">Rien ne correspond à « {query.trim()} ».</p>}
          </div>
        ))}
    </>
  );
}
