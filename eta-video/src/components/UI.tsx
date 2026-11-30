import {interpolate, interpolateColors, useCurrentFrame} from 'remotion';
import {C, FONT} from '../theme';

/** Carte arrondie en verre dépoli. */
export const Card: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <div
    style={{
      borderRadius: 34,
      padding: '26px 28px',
      background: C.glass,
      border: `1.5px solid ${C.glassBorder}`,
      boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
      fontFamily: FONT,
      color: C.white,
      ...style,
    }}
  >
    {children}
  </div>
);

/** Toggle iOS-like, `on` ∈ [0,1] (piloté par un spring). */
export const Toggle: React.FC<{on: number; scale?: number}> = ({on, scale = 1}) => {
  const w = 84 * scale;
  const h = 50 * scale;
  const k = h - 8 * scale;
  return (
    <div
      style={{
        position: 'relative',
        width: w,
        height: h,
        borderRadius: h,
        flexShrink: 0,
        background: interpolateColors(on, [0, 1], ['rgba(255,255,255,0.16)', C.accentStrong]),
        boxShadow: `0 0 ${24 * on}px rgba(91,140,255,${0.6 * on})`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 4 * scale,
          left: 4 * scale + (w - k - 8 * scale) * on,
          width: k,
          height: k,
          borderRadius: '50%',
          background: C.white,
          boxShadow: '0 4px 10px rgba(0,0,0,0.3)',
        }}
      />
    </div>
  );
};

/** Pastille arrondie. */
export const Pill: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <div
    style={{
      padding: '14px 24px',
      borderRadius: 999,
      background: 'rgba(143,180,255,0.14)',
      border: '1.5px solid rgba(143,180,255,0.35)',
      fontFamily: FONT,
      fontWeight: 600,
      fontSize: 24,
      color: C.white,
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    {children}
  </div>
);

/** Coche dessinée (stroke animé). */
export const Check: React.FC<{p: number; size?: number; color?: string}> = ({p, size = 40, color = C.white}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path
      d="M5 12.5l4.5 4.5L19 7.5"
      stroke={color}
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={24}
      strokeDashoffset={24 * (1 - p)}
    />
  </svg>
);

/**
 * Ondes sonores. Si `levels` est fourni (analyse réelle de la voix), les barres
 * suivent la voix ; sinon une onde organique douce est générée.
 */
export const Waveform: React.FC<{bars?: number; height?: number; amp: number; levels?: number[]}> = ({
  bars = 28,
  height = 120,
  amp,
  levels,
}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 7, height}}>
      {new Array(bars).fill(0).map((_, i) => {
        const synthetic =
          0.35 +
          0.3 * Math.sin(frame * 0.18 + i * 0.7) +
          0.25 * Math.sin(frame * 0.11 + i * 1.9 + 1);
        const env = Math.sin((Math.PI * (i + 0.5)) / bars); // enveloppe en cloche
        const raw = levels ? levels[i % levels.length] : synthetic;
        const v = interpolate(Math.max(0, Math.min(1, raw)) * env * amp, [0, 1], [0.08, 1]);
        return (
          <div
            key={i}
            style={{
              width: 9,
              height: height * v,
              borderRadius: 9,
              background: `linear-gradient(180deg, ${C.accent}, ${C.accentStrong})`,
              opacity: 0.55 + 0.45 * v,
            }}
          />
        );
      })}
    </div>
  );
};

/** Grand bouton CTA arrondi. */
export const Button: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 14,
      height: 104,
      borderRadius: 999,
      background: `linear-gradient(180deg, #FFFFFF 0%, #E6EDFF 100%)`,
      color: C.night,
      fontFamily: FONT,
      fontWeight: 800,
      fontSize: 32,
      letterSpacing: -0.6,
      boxShadow: '0 24px 50px rgba(91,140,255,0.35), inset 0 -3px 0 rgba(11,26,63,0.12)',
      ...style,
    }}
  >
    {children}
  </div>
);
