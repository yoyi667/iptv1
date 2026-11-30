import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {blurFilter, springAt} from '../anim';
import {IconMic} from '../components/Icons';
import {Sfx} from '../components/Sfx';
import {Card, Check, Waveform} from '../components/UI';
import {VoiceWave} from '../components/VoiceWave';
import timeline from '../data/timeline.json';
import {C, FONT, SPRING_POP, SPRING_SMOOTH} from '../theme';
import {ScreenProps, wordFrame} from './helpers';

const STEPS = [
  {label: 'Accompagnement', match: 'accompagnement', sub: 'Un référent à vos côtés'},
  {label: 'Formation', match: 'formation', sub: 'Apprendre à son rythme'},
  {label: 'Vrai contrat', match: 'contrat', sub: 'Salaire et stabilité'},
];

export const ScreenSupport: React.FC<ScreenProps> = ({words, offset}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const head = springAt(frame, fps, 2, SPRING_SMOOTH);
  const tPlace = wordFrame(words, 'place', offset, fps, 150);
  const wave = interpolate(springAt(frame, fps, 0, SPRING_SMOOTH), [0, 1], [0, 1]);
  const stepFrames = STEPS.map((s, i) => wordFrame(words, s.match, offset, fps, 20 + 30 * i));
  // Barre de progression continue entre les étapes
  const progress = interpolate(
    frame,
    [stepFrames[0], stepFrames[1], stepFrames[2], stepFrames[2] + 20],
    [0.05, 0.4, 0.75, 1],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );
  const place = springAt(frame, fps, tPlace - 4, SPRING_POP);

  return (
    <div style={{position: 'absolute', inset: 0, padding: '120px 36px 40px', fontFamily: FONT, color: C.white}}>
      <Card style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, opacity: head, transform: `translateY(${(1 - head) * 40}px)`, filter: blurFilter((1 - head) * 10)}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 14, alignSelf: 'flex-start'}}>
          <div style={{width: 56, height: 56, borderRadius: '50%', background: C.accentStrong, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 30px rgba(91,140,255,0.6)'}}>
            <IconMic size={30} />
          </div>
          <div>
            <div style={{fontSize: 26, fontWeight: 700}}>Votre référent</div>
            <div style={{fontSize: 20, color: C.muted, fontWeight: 500}}>À l’écoute, chaque jour</div>
          </div>
        </div>
        {timeline.assets.voice ? <VoiceWave offset={offset} amp={wave} height={110} /> : <Waveform amp={wave} height={110} />}
      </Card>

      <div style={{position: 'relative', marginTop: 30, paddingLeft: 34}}>
        <div style={{position: 'absolute', left: 25, top: 30, bottom: 30, width: 4, borderRadius: 4, background: C.faint}} />
        <div style={{position: 'absolute', left: 25, top: 30, height: `calc((100% - 60px) * ${progress})`, width: 4, borderRadius: 4, background: `linear-gradient(180deg, ${C.accent}, ${C.accentStrong})`}} />
        {STEPS.map((s, i) => {
          const p = springAt(frame, fps, stepFrames[i] - 4, SPRING_SMOOTH);
          const ok = springAt(frame, fps, stepFrames[i] + 6, SPRING_POP);
          return (
            <div key={s.label} style={{position: 'relative', display: 'flex', alignItems: 'center', gap: 24, height: 112, opacity: interpolate(p, [0, 1], [0.25, 1]), filter: blurFilter((1 - p) * 6)}}>
              <div
                style={{
                  position: 'relative', left: -26, width: 40, height: 40, borderRadius: '50%',
                  background: ok > 0.05 ? C.accentStrong : C.navyLight,
                  border: `2px solid ${C.glassBorder}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transform: `scale(${interpolate(ok, [0, 1], [0.8, 1])})`,
                }}
              >
                <Check p={ok} size={24} />
              </div>
              <Sfx at={stepFrames[i] + 7} name="tick" />
              <div style={{marginLeft: -26, transform: `translateX(${(1 - p) * 40}px)`}}>
                <div style={{fontSize: 32, fontWeight: 800, letterSpacing: -0.8}}>{s.label}</div>
                <div style={{fontSize: 21, color: C.muted, fontWeight: 500, marginTop: 2}}>{s.sub}</div>
              </div>
            </div>
          );
        })}
      </div>

      <Sfx at={tPlace - 2} name="pop" variant={1} />
      <Card
        style={{
          marginTop: 22, display: 'flex', alignItems: 'center', gap: 20,
          background: `linear-gradient(135deg, rgba(91,140,255,0.35), rgba(143,180,255,0.12))`,
          opacity: Math.min(1, place),
          transform: `translateY(${(1 - place) * 80}px) scale(${interpolate(place, [0, 1], [0.9, 1])})`,
        }}
      >
        <div style={{display: 'flex'}}>
          {['#8FB4FF', '#C9D8FF', '#5B8CFF'].map((c, i) => (
            <div key={c} style={{width: 54, height: 54, borderRadius: '50%', background: c, border: `3px solid ${C.navy}`, marginLeft: i ? -16 : 0}} />
          ))}
        </div>
        <div>
          <div style={{fontSize: 28, fontWeight: 800}}>Chacun a sa place</div>
          <div style={{fontSize: 20, color: C.muted, fontWeight: 500}}>Une équipe, un métier</div>
        </div>
      </Card>
    </div>
  );
};
