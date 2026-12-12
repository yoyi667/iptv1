/** État affiché des platines (copie de l'état du moteur, rafraîchie après chaque action). */
import { create } from 'zustand';
import { dj } from './djEngine.js';

const EMPTY = { bpm: 120, rate: 1, range: 0.08, keyLock: false, playing: false, cue: 0, hot: Array(8).fill(null), loop: null, fx: [0, 1, 2].map(() => ({ kind: null, amount: 0.5 })), slicer: false, pitch: 0, eq: { low: 0, mid: 0, high: 0 }, filter: 0, volume: 0.85, gain: 0, key: '', style: '', duration: 0, kill: { low: false, mid: false, high: false }, vinyl: true, scratching: false, pfl: false, artist: '', stemBuf: null, stemOn: [true, true, true] };
const snap = ({ st: raw }) => { const st = { ...EMPTY, ...raw }; return {
  loaded: !!st.buffer, title: st.title, source: st.source, bpm: st.bpm, rate: st.rate, range: st.range, keyLock: st.keyLock,
  playing: st.playing, cue: st.cue, hot: [...st.hot], loop: st.loop, fx: st.fx.map((f) => ({ ...f })), slicer: st.slicer, pitch: st.pitch, eq: { ...st.eq }, filter: st.filter, volume: st.volume, gain: st.gain, key: st.key, style: st.style, duration: st.duration,
  kill: { ...st.kill }, vinyl: st.vinyl, scratching: st.scratching, pfl: st.pfl,
  artist: st.artist, stemOn: [...st.stemOn], stemReal: !!st.stemBuf,
}; };

export const useDJ = create((set) => ({
  A: snap({ st: {} }), B: snap({ st: {} }), loading: {}, xfade: 0.5, phones: 'off',
  refresh: (id) => set({ [id]: snap(dj().decks[id]) }),
  setLoading: (id, text) => set((s) => ({ loading: { ...s.loading, [id]: text } })),
  set,
}));

/** Lance une action sur une platine puis met l'affichage à jour. */
export function act(id, fn) {
  fn(dj().decks[id], dj().decks[id === 'A' ? 'B' : 'A']);
  useDJ.getState().refresh(id);
}
