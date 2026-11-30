import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ease} from '../anim';
import {C} from '../theme';

const Orb: React.FC<{
  x: number; y: number; size: number; color: string; speed: number; phase: number; amp: number;
}> = ({x, y, size, color, speed, phase, amp}) => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const dx = Math.sin(t * speed + phase) * amp;
  const dy = Math.cos(t * speed * 0.8 + phase) * amp;
  return (
    <div
      style={{
        position: 'absolute',
        left: x - size / 2 + dx,
        top: y - size / 2 + dy,
        width: size,
        height: size,
        borderRadius: '50%',
        background: color,
        filter: 'blur(120px)',
      }}
    />
  );
};

export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  // Fondu depuis le noir au début et vers le noir à la fin : rien n'apparaît d'un coup
  const fade = Math.min(ease(frame, [0, 24], [0, 1]), ease(frame, [durationInFrames - 20, durationInFrames], [1, 0]));
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <AbsoluteFill style={{opacity: fade}}>
        <AbsoluteFill
          style={{background: `radial-gradient(120% 80% at 50% 0%, ${C.navyLight} 0%, ${C.navy} 45%, ${C.night} 100%)`}}
        />
        <Orb x={180} y={420} size={620} color="rgba(91,140,255,0.35)" speed={0.35} phase={0} amp={70} />
        <Orb x={940} y={1180} size={720} color="rgba(143,180,255,0.22)" speed={0.28} phase={2} amp={90} />
        <Orb x={520} y={1820} size={680} color="rgba(40,70,170,0.45)" speed={0.22} phase={4} amp={60} />
        {/* Vignette */}
        <AbsoluteFill
          style={{background: 'radial-gradient(90% 70% at 50% 45%, transparent 55%, rgba(3,7,20,0.75) 100%)'}}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
