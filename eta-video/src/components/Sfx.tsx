import {Html5Audio, Sequence, staticFile} from 'remotion';
import timeline from '../data/timeline.json';

export type SfxName = 'pop' | 'tick' | 'tap' | 'whoosh' | 'shimmer';

// Volume global des bruitages (un peu plus bas quand la voix off est présente)
export const SFX_VOLUME = timeline.assets.voice ? 0.45 : 0.6;

/**
 * Joue un bruitage à la frame `at` (relative à la Sequence parente).
 * `variant` fait tourner entre 3 hauteurs de « pop » pour éviter la répétition.
 */
export const Sfx: React.FC<{at: number; name: SfxName; volume?: number; variant?: number}> = ({
  at,
  name,
  volume = 1,
  variant = 0,
}) => {
  const file = name === 'pop' ? `pop${(Math.abs(variant) % 3) + 1}` : name;
  return (
    <Sequence from={Math.max(0, Math.round(at))} durationInFrames={30} layout="none" name={`SFX · ${file}`}>
      <Html5Audio src={staticFile(`sfx/${file}.wav`)} volume={SFX_VOLUME * volume} />
    </Sequence>
  );
};
