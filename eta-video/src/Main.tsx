import './fonts';
import {AbsoluteFill, Html5Audio, Img, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {blurFilter, ease, EASE_IN_OUT, msToFrame, springAt} from './anim';
import {AnimatedWords} from './components/AnimatedWords';
import {Sfx} from './components/Sfx';
import {Background} from './components/Background';
import {Phone, PHONE_W} from './components/Phone';
import timeline from './data/timeline.json';
import {ScreenCta} from './scenes/ScreenCta';
import {ScreenHook} from './scenes/ScreenHook';
import {ScreenIntegration} from './scenes/ScreenIntegration';
import {ScreenSupport} from './scenes/ScreenSupport';
import type {ScreenProps} from './scenes/helpers';
import {SPRING_SMOOTH, SPRING_SOFT, WIDTH} from './theme';
import type {SceneData} from './types';

const SCREENS: Record<string, React.FC<ScreenProps>> = {
  hook: ScreenHook,
  integration: ScreenIntegration,
  support: ScreenSupport,
  cta: ScreenCta,
};

// Position / inclinaison du téléphone pour chaque scène (transition par spring)
const POSES = [
  {x: 0, y: 0, rot: -4, scale: 1},
  {x: 24, y: -10, rot: 3, scale: 1},
  {x: -24, y: 0, rot: -2.5, scale: 1},
  {x: 0, y: 30, rot: 0, scale: 0.96},
];

const LEAD = 14; // la scène commence 14 frames avant son premier mot
const OVERLAP = 18; // durée du fondu enchaîné entre deux scènes
const PHONE_TOP = 770;

const scenes = timeline.scenes as SceneData[];

const useSceneStarts = () => {
  const {fps, durationInFrames} = useVideoConfig();
  const starts = scenes.map((s, i) => (i === 0 ? 0 : Math.max(0, msToFrame(s.words[0].startMs, fps) - LEAD)));
  return scenes.map((s, i) => ({
    scene: s,
    from: starts[i],
    duration: (i < scenes.length - 1 ? starts[i + 1] : durationInFrames) - starts[i],
    isLast: i === scenes.length - 1,
  }));
};

/** Enveloppe d'entrée/sortie d'une scène : spring + flou, jamais de coupe sèche. */
const SceneFade: React.FC<{
  duration: number;
  isLast: boolean;
  enterDelay?: number;
  distance?: number;
  children: React.ReactNode;
}> = ({duration, isLast, enterDelay = 0, distance = 50, children}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = springAt(frame, fps, enterDelay, SPRING_SMOOTH);
  const exit = isLast ? 0 : ease(frame, [duration - 2, duration + OVERLAP - 2], [0, 1], EASE_IN_OUT);
  const opacity = Math.min(interpolate(enter, [0, 0.7], [0, 1], {extrapolateRight: 'clamp'}), 1 - exit);
  const y = (1 - enter) * distance - exit * distance;
  const blur = (1 - enter) * 16 + exit * 18;
  const scale = interpolate(enter, [0, 1], [0.97, 1]) - exit * 0.03;
  return (
    <AbsoluteFill style={{opacity, transform: `translateY(${y}px) scale(${scale})`, filter: blurFilter(blur)}}>
      {children}
    </AbsoluteFill>
  );
};

const PhoneRig: React.FC<{children: React.ReactNode}> = ({children}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const starts = useSceneStarts();
  // Entrée du téléphone depuis le bas
  const intro = springAt(frame, fps, 6, SPRING_SOFT);
  let pose = {...POSES[0]};
  starts.forEach((s, i) => {
    if (i === 0) return;
    const p = springAt(frame, fps, s.from, SPRING_SOFT);
    const a = POSES[i - 1] ?? POSES[0];
    const b = POSES[i] ?? a;
    pose = {
      x: pose.x + (b.x - a.x) * p,
      y: pose.y + (b.y - a.y) * p,
      rot: pose.rot + (b.rot - a.rot) * p,
      scale: pose.scale + (b.scale - a.scale) * p,
    };
  });
  const float = Math.sin(frame / 38) * 10;
  const y = pose.y + float + (1 - intro) * 1100;
  const rot = pose.rot + (1 - intro) * 12;
  return (
    <>
      {/* Ombre portée douce sous le téléphone */}
      <div
        style={{
          position: 'absolute',
          left: WIDTH / 2 - 260 + pose.x,
          top: PHONE_TOP + 1060 + pose.y * 0.3,
          width: 520,
          height: 80,
          borderRadius: '50%',
          background: 'rgba(0,0,0,0.55)',
          filter: 'blur(40px)',
          opacity: intro * (0.8 - float / 60),
        }}
      />
      <Phone
        style={{
          left: (WIDTH - PHONE_W) / 2,
          top: PHONE_TOP,
          transform: `translate(${pose.x}px, ${y}px) rotate(${rot}deg) scale(${pose.scale})`,
          filter: blurFilter((1 - intro) * 20),
        }}
      >
        {children}
      </Phone>
    </>
  );
};

export const Main: React.FC = () => {
  const {durationInFrames, fps} = useVideoConfig();
  const starts = useSceneStarts();

  return (
    <AbsoluteFill>
      <Background />

      {timeline.assets.logo ? <Logo /> : null}

      {/* Texte synchronisé à la voix, scène par scène */}
      {starts.map(({scene, from, duration, isLast}) => (
        <Sequence key={`t-${scene.id}`} from={from} durationInFrames={duration + (isLast ? 0 : OVERLAP)} name={`Texte · ${scene.id}`}>
          <SceneFade duration={duration} isLast={isLast} distance={30}>
            <AbsoluteFill style={{top: 190, height: 520, bottom: 'auto', alignItems: 'center', justifyContent: 'center', padding: '0 70px'}}>
              <AnimatedWords words={scene.words} offsetFrame={from} fontSize={scene.words.length > 9 ? 76 : 90} />
            </AbsoluteFill>
          </SceneFade>
        </Sequence>
      ))}

      {/* Téléphone persistant ; seul son écran change d'une scène à l'autre */}
      <PhoneRig>
        {starts.map(({scene, from, duration, isLast}, i) => {
          const Screen = SCREENS[scene.id];
          return (
            <Sequence key={`s-${scene.id}`} from={from} durationInFrames={duration + (isLast ? 0 : OVERLAP)} name={`Écran · ${scene.id}`}>
              <SceneFade duration={duration} isLast={isLast} enterDelay={i === 0 ? 14 : 4}>
                <Screen words={scene.words} offset={from} />
              </SceneFade>
            </Sequence>
          );
        })}
      </PhoneRig>

      {/* Bruitages de transition */}
      <Sfx at={4} name="whoosh" volume={0.7} />
      {starts.slice(1).map(({scene, from}) => (
        <Sfx key={`w-${scene.id}`} at={from - 4} name="whoosh" volume={0.55} />
      ))}

      {timeline.assets.voice ? <Html5Audio src={staticFile('voix.mp3')} /> : null}
      {timeline.assets.music ? (
        <Html5Audio
          src={staticFile('musique.mp3')}
          loop
          volume={(f) => {
            const base = timeline.assets.voice ? 0.09 : 0.4; // faible volume sous la voix, plus présente seule
            const fadeIn = interpolate(f, [0, fps * 1.5], [0, 1], {extrapolateRight: 'clamp'});
            const fadeOut = interpolate(f, [durationInFrames - fps * 2, durationInFrames], [1, 0], {extrapolateLeft: 'clamp'});
            return base * fadeIn * fadeOut;
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};

const Logo: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = springAt(frame, fps, 10, SPRING_SMOOTH);
  return (
    <AbsoluteFill style={{top: 90, height: 90, bottom: 'auto', alignItems: 'center', justifyContent: 'center', opacity: p, filter: blurFilter((1 - p) * 10)}}>
      <Img src={staticFile('logo.png')} style={{height: 80, objectFit: 'contain'}} />
    </AbsoluteFill>
  );
};
