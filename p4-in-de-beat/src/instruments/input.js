/** Entrées de jeu partagées : touches du PC (AZERTY/QWERTY) et clavier MIDI branché. */
import { useEffect, useRef, useState } from 'react';
import { isTyping } from '../studio/hooks.js';

// Touches physiques (même position en AZERTY et QWERTY).
export const WHITE = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon'];
export const WHITE_OFFSETS = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16];
export const BLACK = { KeyW: 1, KeyE: 3, KeyT: 6, KeyY: 8, KeyU: 10, KeyO: 13, KeyP: 15 };
export const LABELS = {
  azerty: { KeyA: 'Q', KeyS: 'S', KeyD: 'D', KeyF: 'F', KeyG: 'G', KeyH: 'H', KeyJ: 'J', KeyK: 'K', KeyL: 'L', Semicolon: 'M', KeyW: 'Z', KeyE: 'E', KeyT: 'T', KeyY: 'Y', KeyU: 'U', KeyO: 'O', KeyP: 'P' },
  qwerty: { KeyA: 'A', KeyS: 'S', KeyD: 'D', KeyF: 'F', KeyG: 'G', KeyH: 'H', KeyJ: 'J', KeyK: 'K', KeyL: 'L', Semicolon: ';', KeyW: 'W', KeyE: 'E', KeyT: 'T', KeyY: 'Y', KeyU: 'U', KeyO: 'O', KeyP: 'P' },
};
export const offsetOf = (code) => (WHITE.includes(code) ? WHITE_OFFSETS[WHITE.indexOf(code)] : BLACK[code]);

/** Touches du PC → notes, à partir de la note `base`. Renvoie les touches enfoncées. */
export function useComputerKeys(base, onOn, onOff) {
  const [down, setDown] = useState(() => new Set());
  const cb = useRef({ onOn, onOff });
  cb.current = { onOn, onOff };
  useEffect(() => {
    if (base == null) return undefined; // désactivé (ex. batterie : les pads gèrent leurs touches)
    const kd = (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTyping(e)) return;
      const off = offsetOf(e.code);
      if (off == null) return;
      e.preventDefault();
      cb.current.onOn(base + off, 0.8);
      setDown((s) => new Set(s).add(e.code));
    };
    const ku = (e) => {
      const off = offsetOf(e.code);
      if (off == null) return;
      cb.current.onOff(base + off);
      setDown((s) => { const n = new Set(s); n.delete(e.code); return n; });
    };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }, [base]);
  return down;
}

/**
 * Clavier MIDI (Web MIDI). On ne demande l'accès qu'au clic sur « Brancher » (le navigateur pose la question).
 * status : 'idle' | 'none' (aucun clavier) | 'unsupported' | 'denied' | nom du clavier.
 */
export function useMidi(onOn, onOff) {
  const [status, setStatus] = useState('idle');
  const cb = useRef({ onOn, onOff });
  cb.current = { onOn, onOff };
  const access = useRef(null);
  const handler = (e) => {
    const [st, note, vel] = e.data;
    const cmd = st & 0xf0;
    if (cmd === 0x90 && vel > 0) cb.current.onOn(note, vel / 127);
    else if (cmd === 0x80 || cmd === 0x90) cb.current.onOff(note);
  };
  const bind = () => {
    const inputs = [...access.current.inputs.values()];
    inputs.forEach((i) => { i.onmidimessage = handler; });
    setStatus(inputs.length ? inputs[0].name || 'Clavier MIDI' : 'none');
  };
  const connect = async () => {
    if (!navigator.requestMIDIAccess) { setStatus('unsupported'); return; }
    try {
      access.current = await navigator.requestMIDIAccess();
      access.current.onstatechange = bind;
      bind();
    } catch { setStatus('denied'); }
  };
  useEffect(() => () => {
    if (!access.current) return;
    access.current.onstatechange = null;
    access.current.inputs.forEach((i) => { i.onmidimessage = null; });
  }, []);
  return { status, connect };
}

export const MIDI_TEXT = {
  idle: 'Brancher un clavier MIDI',
  none: 'Aucun clavier MIDI trouvé : branche-le puis réessaie.',
  unsupported: 'Ton navigateur ne gère pas le MIDI (essaie Chrome ou Edge).',
  denied: 'Accès MIDI refusé par le navigateur.',
};
