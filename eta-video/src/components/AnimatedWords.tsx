import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {blurFilter, msToFrame, springAt} from '../anim';
import {Sfx} from './Sfx';
import {C, FONT, SPRING_SMOOTH} from '../theme';
import type {Word} from '../types';

/**
 * Texte animé mot par mot. Chaque mot entre exactement au moment où il est
 * prononcé (timestamps Whisper), via un spring : opacité, montée, flou → net.
 * `offsetFrame` = frame globale de début de la séquence parente.
 */
export const AnimatedWords: React.FC<{
  words: Word[];
  offsetFrame: number;
  fontSize?: number;
  maxWidth?: number;
  align?: 'center' | 'left';
}> = ({words, offsetFrame, fontSize = 88, maxWidth = 920, align = 'center'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: align === 'center' ? 'center' : 'flex-start',
        columnGap: fontSize * 0.26,
        rowGap: fontSize * 0.08,
        maxWidth,
        fontFamily: FONT,
        fontWeight: 800,
        fontSize,
        lineHeight: 1.08,
        letterSpacing: -fontSize * 0.035,
        color: C.white,
        textAlign: align,
      }}
    >
      {words.map((w, i) => {
        // On anticipe de 3 frames : l'œil perçoit le mot au moment où il est dit
        const start = msToFrame(w.startMs, fps) - offsetFrame - 3;
        const p = springAt(frame, fps, start, SPRING_SMOOTH);
        const y = interpolate(p, [0, 1], [fontSize * 0.55, 0]);
        const blur = interpolate(p, [0, 1], [14, 0], {extrapolateRight: 'clamp'});
        const opacity = interpolate(p, [0, 0.6], [0, 1], {extrapolateRight: 'clamp'});
        const scale = interpolate(p, [0, 1], [0.92, 1]);
        // Surlignage : un halo bleu qui se dessine après l'apparition
        const hl = w.highlight ? springAt(frame, fps, start + 6, SPRING_SMOOTH) : 0;
        return (
          <span
            key={i}
            style={{
              position: 'relative',
              display: 'inline-block',
              opacity,
              transform: `translateY(${y}px) scale(${scale})`,
              filter: blurFilter(blur),
              color: w.highlight ? C.accent : C.white,
              textShadow: w.highlight ? `0 0 ${40 * hl}px rgba(143,180,255,${0.55 * hl})` : undefined,
            }}
          >
            {w.highlight ? <Sfx at={start + 4} name="shimmer" volume={0.35} /> : null}
            {w.text}
            {w.highlight ? (
              <span
                style={{
                  position: 'absolute',
                  left: 0,
                  bottom: -fontSize * 0.06,
                  height: fontSize * 0.07,
                  width: '100%',
                  borderRadius: 999,
                  background: `linear-gradient(90deg, ${C.accentStrong}, ${C.accent})`,
                  transform: `scaleX(${hl})`,
                  transformOrigin: 'left center',
                  opacity: 0.9,
                }}
              />
            ) : null}
          </span>
        );
      })}
    </div>
  );
};
