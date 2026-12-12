import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowUp, ArrowDown, Trash2, ListPlus, Plus, X } from 'lucide-react';
import * as db from '../store/persistence.js';
import { songDuration } from '../audio/exportWav.js';
import { getStyle } from '../music/styles.js';
import { fmtTime } from './math.js';
import { keyName, sortRows, filterRows, newPlaylist, deletePlaylist, addToPlaylist, removeFromPlaylist, moveInPlaylist, parsePlaylists } from './library.js';

const DECKS = ['A', 'B'];
const COLS = [['title', 'Titre'], ['style', 'Style'], ['bpm', 'BPM'], ['key', 'Tonalité'], ['duration', 'Durée']];
const PL_KEY = 'p4.dj.playlists';
const readLists = () => { try { return parsePlaylists(localStorage.getItem(PL_KEY)); } catch { return []; } };
const hour = (at) => new Date(at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

/** Bibliothèque façon logiciel DJ : onglets Mes instrus / Historique, recherche, colonnes triables. */
export default function Library({ beats, history, onLoad, onClearHistory }) {
  const [tab, setTab] = useState('beats');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState({ col: null, dir: 1 });
  const [meta, setMeta] = useState({});
  const [lists, setLists] = useState(readLists);
  const [cur, setCur] = useState(null);
  const [plName, setPlName] = useState('');
  const save = (next) => { setLists(next); try { localStorage.setItem(PL_KEY, JSON.stringify(next)); } catch { /* stockage plein : gardé pour cette visite */ } };
  const current = lists.find((l) => l.id === cur) ?? lists[0] ?? null;
  const addTo = (beatId) => {
    if (current) { save(addToPlaylist(lists, current.id, beatId)); return; }
    const made = newPlaylist(lists, 'Ma playlist');
    save(addToPlaylist(made, made[0].id, beatId));
  };
  const create = (e) => { e.preventDefault(); const next = newPlaylist(lists, plName); save(next); setCur(next.at(-1).id); setPlName(''); };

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
  const plRows = filterRows((current?.items ?? []).map((id) => rows.find((r) => r.id === id) ?? null).filter(Boolean), query);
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
          <button type="button" aria-pressed={tab === 'lists'} onClick={() => setTab('lists')}>Playlists <small>{lists.length}</small></button>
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
                  <td className="lib__c-load">
                    <button type="button" className="chip chip--icon" onClick={() => addTo(r.id)} aria-label={`Ajouter « ${r.title} » à la playlist ${current?.name ?? 'Ma playlist'}`} title={`Ajouter à « ${current?.name ?? 'Ma playlist'} »`}><ListPlus size={13} aria-hidden="true" /></button>
                    {loadBtns(r.entry, r.title)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <p className="dj__empty">Rien ne correspond à « {query.trim()} ».</p>}
        </div>
      )}

      {tab === 'lists' && (
        <div className="pl">
          <div className="pl__bar">
            {lists.length > 0 && (
              <label className="select select--sm">
                <span className="sr-only">Playlist affichée</span>
                <select value={current?.id ?? ''} onChange={(e) => setCur(e.target.value)}>
                  {lists.map((l) => <option key={l.id} value={l.id}>{l.name} ({l.items.length})</option>)}
                </select>
              </label>
            )}
            <form className="pl__new" onSubmit={create}>
              <input type="text" value={plName} onChange={(e) => setPlName(e.target.value)} placeholder="Nom de la playlist" aria-label="Nom de la nouvelle playlist" maxLength={40} />
              <button type="submit" className="btn btn--sm"><Plus size={14} aria-hidden="true" /> Créer</button>
            </form>
            {current && <button type="button" className="btn btn--sm btn--ghost" onClick={() => { if (window.confirm(`Supprimer la playlist « ${current.name} » ? Tes instrus restent dans « Mes instrus ».`)) { save(deletePlaylist(lists, current.id)); setCur(null); } }}><Trash2 size={14} aria-hidden="true" /> Supprimer</button>}
          </div>
          {!current && <p className="dj__empty">Crée une playlist pour préparer ton set, puis ajoute des instrus avec le bouton <ListPlus size={13} aria-label="Ajouter à la playlist" /> dans « Mes instrus ».</p>}
          {current && current.items.length === 0 && <p className="dj__empty">« {current.name} » est vide : ajoute des instrus depuis « Mes instrus ».</p>}
          {current && plRows.length > 0 && (
            <div className="lib__scroll">
              <table className="lib">
                <thead>
                  <tr>
                    <th scope="col" className="lib__c-num">#</th>
                    <th scope="col" className="lib__c-title">Titre</th>
                    <th scope="col" className="lib__c-style">Style</th>
                    <th scope="col" className="lib__c-bpm">BPM</th>
                    <th scope="col" className="lib__c-key">Tonalité</th>
                    <th scope="col" className="lib__c-load"><span className="sr-only">Ranger et charger</span></th>
                  </tr>
                </thead>
                <tbody>
                  {plRows.map((r, i) => (
                    <tr key={r.id}>
                      <td className="lib__c-num">{i + 1}</td>
                      <td className="lib__c-title">{r.title}</td>
                      <td className="lib__c-style">{r.style}</td>
                      <td className="lib__c-bpm">{r.bpm ? r.bpm.toFixed(1).replace('.', ',') : '—'}</td>
                      <td className="lib__c-key">{r.key || '—'}</td>
                      <td className="lib__c-load">
                        <button type="button" className="chip chip--icon" disabled={i === 0} onClick={() => save(moveInPlaylist(lists, current.id, r.id, -1))} aria-label={`Monter « ${r.title} »`}><ArrowUp size={13} aria-hidden="true" /></button>
                        <button type="button" className="chip chip--icon" disabled={i === plRows.length - 1} onClick={() => save(moveInPlaylist(lists, current.id, r.id, 1))} aria-label={`Descendre « ${r.title} »`}><ArrowDown size={13} aria-hidden="true" /></button>
                        <button type="button" className="chip chip--icon" onClick={() => save(removeFromPlaylist(lists, current.id, r.id))} aria-label={`Retirer « ${r.title} » de la playlist`}><X size={13} aria-hidden="true" /></button>
                        {loadBtns(r.entry, r.title)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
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
                    <td className="lib__c-title">{h.title}{h.artist && <small className="lib__artist"> · {h.artist}</small>}</td>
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
