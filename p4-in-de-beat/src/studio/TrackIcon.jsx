import { Piano, AudioWaveform, Guitar, Speaker, AudioLines, Wind, Drum, Mic } from 'lucide-react';
import { getInstrument } from '../music/catalog.js';

const BY_FAMILY = { Clavier: Piano, Électronique: AudioWaveform, Cordes: Guitar, 'Cordes pincées': Guitar, Basse: Speaker, 'Cordes frottées': AudioLines, Vents: Wind, Percussions: Drum, Voix: Mic };

/** Icône d'une piste selon la famille de son instrument (batterie, voix, clavier…). */
export default function TrackIcon({ track, drum = false, size = 14 }) {
  const Icon = drum ? Drum : track?.id === 'voice' ? Mic : BY_FAMILY[getInstrument(track?.instrument).family] ?? Piano;
  return <Icon className="track-icon" size={size} aria-hidden="true" />;
}
