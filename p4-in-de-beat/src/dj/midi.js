/** Contrôleur MIDI : connexion et réglages « MIDI learn » (gardés dans le navigateur). */
import { get, set, del } from 'idb-keyval';

const KEY = 'p4:midimap';
export const loadMidiMap = async () => (await get(KEY).catch(() => null)) ?? {};
export const saveMidiMap = (map) => set(KEY, map);
export const clearMidiMap = () => del(KEY);

/** Branche tous les contrôleurs. Renvoie le nom du premier, ou null. */
export async function connectMidi(onMessage) {
  if (!navigator.requestMIDIAccess) throw new Error('unsupported');
  const access = await navigator.requestMIDIAccess();
  const bind = () => {
    const inputs = [...access.inputs.values()];
    inputs.forEach((i) => { i.onmidimessage = (e) => onMessage(e.data); });
    return inputs[0]?.name ?? null;
  };
  access.onstatechange = bind;
  return bind();
}
