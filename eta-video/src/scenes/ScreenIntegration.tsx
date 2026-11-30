import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {blurFilter, springAt} from '../anim';
import {IconHeart, IconMind, IconMotor} from '../components/Icons';
import {Sfx} from '../components/Sfx';
import {Card, Check, Pill} from '../components/UI';
import {C, FONT, SPRING_POP, SPRING_SMOOTH} from '../theme';
import {ScreenProps, wordFrame} from './helpers';

const PROFILES = [
  {label: 'Handicap mental', match: 'mental', Icon: IconMind},
  {label: 'Handicap moteur', match: 'moteur', Icon: IconMotor},
  {label: 'Handicap psychique', match: 'psychose', Icon: IconHeart},
];
const SECTORS = ['Industrie', 'Logistique', 'Espaces verts', 'Services', 'Restauration', 'Bureau'];

export const ScreenIntegration: React.FC<ScreenProps> = ({words, offset}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const head = springAt(frame, fps, 4, SPRING_SMOOTH);
  const tEverywhere = wordFrame(words, 'partout', offset, fps, 160);
  const tIntegrated = wordFrame(words, 'integres', offset, fps, 150);
  const count = Math.round(interpolate(springAt(frame, fps, tIntegrated, SPRING_SMOOTH, 30), [0, 1], [0, 100]));

  return (
    <div style={{position: 'absolute', inset: 0, padding: '120px 36px 40px', fontFamily: FONT, color: C.white}}>
      <div style={{opacity: head, transform: `translateY(${(1 - head) * 24}px)`, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end'}}>
        <div>
          <div style={{fontSize: 22, color: C.muted, fontWeight: 600}}>Notre équipe</div>
          <div style={{fontSize: 44, fontWeight: 800, letterSpacing: -1.4}}>Tous les profils</div>
        </div>
        <div style={{fontSize: 40, fontWeight: 800, color: C.accent, letterSpacing: -1}}>{count}%</div>
      </div>

      <div style={{marginTop: 40, display: 'flex', flexDirection: 'column', gap: 18}}>
        {PROFILES.map(({label, match, Icon}, i) => {
          const tin = wordFrame(words, match, offset, fps, 20 + i * 30) - 4;
          const p = springAt(frame, fps, tin, SPRING_SMOOTH);
          const ok = springAt(frame, fps, Math.max(tin + 14, tIntegrated + i * 4), SPRING_POP);
          return (
            <div key={label}>
            <Sfx at={tin + 2} name="pop" variant={i} />
            <Sfx at={Math.max(tin + 14, tIntegrated + i * 4) + 2} name="tick" volume={0.8} />
            <Card
              style={{
                display: 'flex', alignItems: 'center', gap: 22, padding: '22px 24px',
                opacity: p,
                transform: `translateX(${interpolate(p, [0, 1], [120, 0])}px)`,
                filter: blurFilter((1 - p) * 12),
              }}
            >
              <div style={{width: 72, height: 72, borderRadius: 24, background: 'rgba(143,180,255,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <Icon size={38} />
              </div>
              <div style={{flex: 1}}>
                <div style={{fontSize: 28, fontWeight: 700, letterSpacing: -0.5}}>{label}</div>
                <div style={{fontSize: 21, color: C.muted, fontWeight: 500, marginTop: 4}}>
                  {ok > 0.5 ? 'Intégré à l’équipe' : 'En cours…'}
                </div>
              </div>
              <div
                style={{
                  width: 52, height: 52, borderRadius: '50%',
                  background: C.accentStrong,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transform: `scale(${ok})`,
                  boxShadow: `0 0 ${30 * ok}px rgba(91,140,255,0.6)`,
                }}
              >
                <Check p={ok} size={30} />
              </div>
            </Card>
            </div>
          );
        })}
      </div>

      <div style={{marginTop: 34, display: 'flex', flexWrap: 'wrap', gap: 12}}>
        {SECTORS.map((s, i) => {
          const p = springAt(frame, fps, tEverywhere - 6 + i * 4, SPRING_POP);
          return (
            <div key={s}>
            <Sfx at={tEverywhere - 4 + i * 4} name="pop" variant={i} volume={0.45} />
            <Pill style={{opacity: Math.min(1, p), transform: `translateY(${(1 - p) * 40}px) scale(${interpolate(p, [0, 1], [0.7, 1])})`}}>
              {s}
            </Pill>
            </div>
          );
        })}
      </div>
    </div>
  );
};
