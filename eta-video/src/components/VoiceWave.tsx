import {useAudioData, visualizeAudio} from '@remotion/media-utils';
import {staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Waveform} from './UI';

/** Ondes pilotées par le volume réel de la voix off (public/voix.mp3). */
export const VoiceWave: React.FC<{offset: number; amp: number; height?: number}> = ({offset, amp, height}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const audioData = useAudioData(staticFile('voix.mp3'));
  if (!audioData) return <Waveform amp={amp} height={height} />;
  const spectrum = visualizeAudio({fps, frame: frame + offset, audioData, numberOfSamples: 32, smoothing: true});
  // Basses fréquences = voix : on les répartit en miroir pour une onde symétrique
  const low = spectrum.slice(0, 14).map((v) => Math.min(1, v * 6));
  const levels = [...low.slice().reverse(), ...low];
  return <Waveform amp={amp} height={height} levels={levels} />;
};
