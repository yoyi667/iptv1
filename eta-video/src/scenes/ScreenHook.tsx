import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {blurFilter, springAt} from '../anim';
import {Sfx} from '../components/Sfx';
import {Card, Toggle} from '../components/UI';
import {C, FONT, SPRING_POP, SPRING_SMOOTH} from '../theme';
import {ScreenProps, wordFrame} from './helpers';

const ROWS = ['Emploi durable', 'Poste adapté', 'Encadrement dédié'];

export const ScreenHook: React.FC<ScreenProps> = ({words, offset}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const tTitle = wordFrame(words, 'ETA', offset, fps, 20);
  const tCards = wordFrame(words, 'entreprises', offset, fps, 50);
  const tEnd = wordFrame(words, 'adapte', offset, fps, 120);
  const step = Math.max(8, (tEnd - tCards) / ROWS.length);

  const head = springAt(frame, fps, tTitle - 6, SPRING_SMOOTH);
  return (
    <div style={{position: 'absolute', inset: 0, padding: '120px 36px 40px', fontFamily: FONT, color: C.white}}>
      <Sfx at={tTitle - 4} name="pop" variant={2} />
      <div style={{display: 'flex', alignItems: 'center', gap: 18, opacity: head, transform: `translateY(${(1 - head) * 30}px)`}}>
        <div
          style={{
            width: 72, height: 72, borderRadius: 22,
            background: `linear-gradient(135deg, ${C.accent}, ${C.accentStrong})`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 800, fontSize: 26, letterSpacing: -0.5, color: C.night,
            boxShadow: '0 12px 30px rgba(91,140,255,0.45)',
          }}
        >
          ETA
        </div>
        <div>
          <div style={{fontSize: 22, color: C.muted, fontWeight: 600}}>Entreprise de</div>
          <div style={{fontSize: 30, fontWeight: 800, letterSpacing: -0.6}}>Travail Adapté</div>
        </div>
      </div>

      <div style={{marginTop: 60, fontSize: 58, fontWeight: 800, lineHeight: 1.02, letterSpacing: -2, opacity: head, filter: blurFilter((1 - head) * 10)}}>
        Un vrai travail,
        <br />
        <span style={{color: C.accent}}>adapté à chacun.</span>
      </div>

      <div style={{marginTop: 54, display: 'flex', flexDirection: 'column', gap: 20}}>
        {ROWS.map((label, i) => {
          const tin = tCards + i * step;
          const p = springAt(frame, fps, tin, SPRING_SMOOTH);
          const on = springAt(frame, fps, tin + 12, SPRING_POP);
          return (
            <div key={label}>
            <Sfx at={tin + 2} name="pop" variant={i} />
            <Sfx at={tin + 14} name="tick" volume={0.8} />
            <Card
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                opacity: p,
                transform: `translateY(${interpolate(p, [0, 1], [60, 0])}px) scale(${interpolate(p, [0, 1], [0.94, 1])})`,
                filter: blurFilter((1 - p) * 12),
              }}
            >
              <span style={{fontSize: 30, fontWeight: 700, letterSpacing: -0.5}}>{label}</span>
              <Toggle on={on} />
            </Card>
            </div>
          );
        })}
      </div>
    </div>
  );
};
