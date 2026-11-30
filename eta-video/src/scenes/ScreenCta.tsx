import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {blurFilter, ease, springAt} from '../anim';
import {IconArrow} from '../components/Icons';
import {Sfx} from '../components/Sfx';
import {Button, Check} from '../components/UI';
import {C, FONT, SPRING_POP, SPRING_SMOOTH} from '../theme';
import {ScreenProps, wordFrame} from './helpers';

export const ScreenCta: React.FC<ScreenProps> = ({words, offset}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const ring = springAt(frame, fps, 4, SPRING_SMOOTH);
  const check = springAt(frame, fps, 14, SPRING_POP);
  const title = springAt(frame, fps, wordFrame(words, 'inclusion', offset, fps, 50) - 4, SPRING_SMOOTH);
  const tBtn = wordFrame(words, 'travaillez', offset, fps, 10) + 6;
  const btn = springAt(frame, fps, tBtn, SPRING_SMOOTH);
  // « Tap » sur le bouton au mot « ensemble »
  const tTap = wordFrame(words, 'ensemble', offset, fps, 100);
  const press = ease(frame, [tTap, tTap + 5], [0, 1]) - ease(frame, [tTap + 5, tTap + 16], [0, 1]);
  const ripple = ease(frame, [tTap + 2, tTap + 30], [0, 1]);
  const pulse = 1 + 0.03 * Math.sin(frame / 12);

  return (
    <div style={{position: 'absolute', inset: 0, padding: '140px 40px 60px', fontFamily: FONT, color: C.white, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      <Sfx at={15} name="pop" variant={2} />
      <Sfx at={tBtn + 2} name="pop" variant={0} volume={0.8} />
      <Sfx at={tTap} name="tap" />
      <Sfx at={tTap + 3} name="shimmer" volume={0.7} />
      <div style={{position: 'relative', marginTop: 70, width: 260, height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        {[1, 0.72].map((s, i) => (
          <div key={i} style={{position: 'absolute', width: 260 * s, height: 260 * s, borderRadius: '50%', border: `2px solid rgba(143,180,255,${0.25 + i * 0.2})`, transform: `scale(${ring * pulse ** (i + 1)})`, opacity: ring}} />
        ))}
        <div style={{width: 140, height: 140, borderRadius: '50%', background: `linear-gradient(135deg, ${C.accent}, ${C.accentStrong})`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${check})`, boxShadow: `0 0 ${80 * check}px rgba(91,140,255,0.7)`}}>
          <Check p={check} size={80} />
        </div>
      </div>

      <div style={{marginTop: 60, textAlign: 'center', opacity: title, transform: `translateY(${(1 - title) * 30}px)`, filter: blurFilter((1 - title) * 10)}}>
        <div style={{fontSize: 54, fontWeight: 800, letterSpacing: -2, lineHeight: 1.05}}>
          L’inclusion,
          <br />
          <span style={{color: C.accent}}>ça se construit.</span>
        </div>
        <div style={{fontSize: 24, color: C.muted, fontWeight: 500, marginTop: 18}}>Choisissez une ETA comme partenaire</div>
      </div>

      <div style={{flex: 1}} />
      <div style={{position: 'relative', width: '100%', opacity: btn, transform: `translateY(${(1 - btn) * 80}px) scale(${1 - 0.05 * press})`}}>
        <div style={{position: 'absolute', inset: 0, borderRadius: 999, border: `3px solid ${C.accent}`, transform: `scale(${1 + ripple * 0.25})`, opacity: (1 - ripple) * (ripple > 0 ? 1 : 0)}} />
        <Button>
          Travailler avec une ETA <IconArrow />
        </Button>
      </div>
      <div style={{height: 20}} />
      <div style={{opacity: interpolate(btn, [0, 1], [0, 0.7]), fontSize: 20, fontWeight: 500}}>Entreprises de Travail Adapté</div>
    </div>
  );
};
