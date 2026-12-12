/** Son d'une page instrument : créé au premier geste (exigence des navigateurs), détruit en quittant la page. */
import { useEffect, useRef } from 'react';
import * as Tone from 'tone';
import { createPlayer } from '../audio/instruments.js';

export function usePlayer(kind) {
  const ref = useRef(null);
  useEffect(() => () => { ref.current?.dispose(); ref.current = null; }, [kind]);
  const get = async () => {
    await Tone.start();
    ref.current ??= createPlayer(kind);
    return ref.current;
  };
  return {
    get,
    on: async (p, v) => (await get()).on?.(p, v),
    off: (p) => ref.current?.off?.(p),
    hit: async (id, t, v) => (await get()).hit?.(id, t, v),
  };
}
