import React from 'react';
import {
  AbsoluteFill, Audio, Sequence, interpolate, interpolateColors, spring, staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';

const INK = '#1a1f36';
const WHITE = '#ffffff';
const FONT = 'Inter, "Helvetica Neue", Arial, sans-serif';

// 5 scènes sur 60 s (30 fps)
const C = [0, 330, 690, 1050, 1440, 1800];
// Dégradés vivants, un par scène
const PAL = [
  ['#ff8a3d', '#ff3d7f'], ['#00c9a7', '#2f80ff'], ['#7b61ff', '#ff5fa2'], ['#2b6bff', '#00d4ff'], ['#ffb800', '#ff5e3a'],
];
const ACC = ['#ff4f6d', '#1aa8c9', '#8a5cff', '#2b6bff', '#ff7a1a'];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const sp = (frame: number, fps: number, delay: number, damping = 200, mass = 1) =>
  spring({frame: frame - delay, fps, config: {damping, mass}});

// Progression des 4 transitions (globales)
const useStages = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return C.slice(1, 5).map((c) => sp(f, fps, c - 15, 18, 1.1));
};

/* ---------- Texte mot par mot ---------- */
const Words: React.FC<{
  text: string; start?: number; stagger?: number; size?: number; weight?: number;
  color?: string; hl?: string[]; hlColor?: string; align?: 'left' | 'center';
}> = ({text, start = 0, stagger = 3, size = 48, weight = 600, color = WHITE, hl = [], hlColor = '#ffe14d', align = 'left'}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <div style={{fontSize: size, fontWeight: weight, lineHeight: 1.2, textAlign: align, color}}>
      {text.split(' ').map((w, i) => {
        const p = sp(f, fps, start + i * stagger, 12);
        const o = Math.min(1, sp(f, fps, start + i * stagger));
        const on = hl.some((h) => w.toLowerCase().includes(h));
        return (
          <span key={i} style={{
            display: 'inline-block', marginRight: '0.26em', opacity: o, color: on ? hlColor : undefined,
            transform: `translateY(${(1 - p) * 40}px) scale(${0.7 + 0.3 * p})`, filter: `blur(${(1 - o) * 8}px)`,
          }}>{w}</span>
        );
      })}
    </div>
  );
};

const Pop: React.FC<{delay: number; children: React.ReactNode; style?: React.CSSProperties}> = ({delay, children, style}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = sp(f, fps, delay, 11);
  const o = Math.min(1, sp(f, fps, delay));
  return <div style={{opacity: o, transform: `scale(${0.6 + 0.4 * p}) translateY(${(1 - o) * 30}px)`, ...style}}>{children}</div>;
};

/* ---------- Contenu des écrans ---------- */

// Scène 1 : conversation sur le téléphone
const Bubble: React.FC<{text: string; me?: boolean; delay: number; strong?: boolean}> = ({text, me, delay, strong}) => (
  <Pop delay={delay} style={{alignSelf: me ? 'flex-end' : 'flex-start', transformOrigin: me ? 'right' : 'left'}}>
    <div style={{
      maxWidth: 330, padding: '16px 22px', borderRadius: 26, fontSize: 27, lineHeight: 1.3, fontWeight: strong ? 700 : 500,
      background: me ? `linear-gradient(135deg, ${PAL[0][0]}, ${PAL[0][1]})` : '#eef0f6', color: me ? WHITE : INK,
      borderBottomRightRadius: me ? 6 : 26, borderBottomLeftRadius: me ? 26 : 6,
    }}>{text}</div>
  </Pop>
);
const PhoneScreen = () => (
  <div style={{width: 430, height: 860, background: WHITE, display: 'flex', flexDirection: 'column'}}>
    <div style={{padding: '60px 24px 18px', display: 'flex', alignItems: 'center', gap: 14, borderBottom: '2px solid #eef0f6'}}>
      <div style={{width: 52, height: 52, borderRadius: 26, background: `linear-gradient(135deg, ${PAL[0][0]}, ${PAL[0][1]})`, color: WHITE, fontWeight: 800, fontSize: 20, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>ETA</div>
      <div style={{color: INK, fontSize: 26, fontWeight: 700}}>Travail adapté<div style={{fontSize: 18, color: '#1db954', fontWeight: 500}}>en ligne</div></div>
    </div>
    <div style={{flex: 1, padding: 22, display: 'flex', flexDirection: 'column', gap: 16}}>
      <Bubble delay={50} text="C'est quoi, une ETA ?" />
      <Bubble delay={80} me text="Une Entreprise de Travail Adapté" strong />
      <Bubble delay={120} text="Avant, on disait « atelier protégé »" />
      <Bubble delay={165} me text="Des personnes en situation de handicap y travaillent…" />
      <Bubble delay={210} me text="avec une vraie rémunération !" strong />
    </div>
  </div>
);

// Scène 2 : les bienfaits sur l'ordinateur portable
const Icon: React.FC<{k: number}> = ({k}) => {
  const s = {fill: 'none', stroke: WHITE, strokeWidth: 6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  const icons = [
    <path key={0} {...s} d="M40 12l8 17 19 2-14 13 4 19-17-10-17 10 4-19-14-13 19-2z" />,
    <g key={1} {...s}><path d="M12 22l28-10 28 10-28 10z" /><path d="M24 27v16c10 8 22 8 32 0V27" /></g>,
    <g key={2} {...s}><circle cx={40} cy={40} r={12} /><path d="M40 12v8M40 60v8M12 40h8M60 40h8M20 20l6 6M54 54l6 6M60 20l-6 6M26 54l-6 6" /></g>,
    <g key={3} {...s}><path d="M56 22a22 22 0 1 0 0 36" /><path d="M14 36h32M14 46h32" /></g>,
    <g key={4} {...s}><circle cx={27} cy={28} r={9} /><circle cx={53} cy={28} r={9} /><path d="M10 62c2-12 10-18 17-18s15 6 17 18M36 62c2-12 10-18 17-18s15 6 17 18" /></g>,
  ];
  return <svg width={80} height={80} viewBox="0 0 80 80">{icons[k]}</svg>;
};
const BEN = ['Compétences valorisées', 'Formation continue', 'Postes adaptés', 'Un vrai revenu', 'Du lien social'];
const TILE = ['#ff5e7e', '#ffb020', '#1aa8c9', '#22c55e', '#8a5cff'];
const LaptopScreen = () => (
  <div style={{width: 1240, height: 700, background: WHITE, color: INK}}>
    <div style={{height: 52, background: '#f1f3f8', display: 'flex', alignItems: 'center', gap: 10, padding: '0 22px'}}>
      {['#ff5f57', '#febc2e', '#28c840'].map((c) => <div key={c} style={{width: 16, height: 16, borderRadius: 8, background: c}} />)}
      <div style={{marginLeft: 20, background: WHITE, borderRadius: 10, padding: '6px 20px', fontSize: 18, color: '#7a8099'}}>les-bienfaits-des-eta</div>
    </div>
    <div style={{padding: '50px 70px'}}>
      <Words text="Les bienfaits pour les travailleurs" size={58} weight={800} color={INK} start={30} hl={['bienfaits']} hlColor={ACC[1]} />
      <div style={{display: 'flex', gap: 22, marginTop: 60}}>
        {BEN.map((b, i) => (
          <Pop key={b} delay={70 + i * 32}>
            <div style={{width: 196, height: 300, borderRadius: 28, background: TILE[i], color: WHITE, padding: 24, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', boxShadow: '0 20px 40px rgba(0,0,0,0.15)'}}>
              <Icon k={i} />
              <div style={{fontSize: 25, fontWeight: 700, lineHeight: 1.15}}>{b}</div>
            </div>
          </Pop>
        ))}
      </div>
    </div>
  </div>
);

// Scène 3 : Bruxelles sur l'écran de bureau
const Count: React.FC<{to: number; delay: number; pre?: string; label: string; color: string}> = ({to, delay, pre = '', label, color}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const n = Math.round(to * Math.min(1, sp(f, fps, delay, 40))).toLocaleString('fr-BE').replace(/\s/g, ' ');
  return (
    <Pop delay={delay}>
      <div style={{background: color, borderRadius: 30, padding: '28px 40px', color: WHITE, width: 520}}>
        <div style={{fontSize: 120, fontWeight: 900, lineHeight: 1}}>{pre}{n}</div>
        <div style={{fontSize: 32, fontWeight: 600, opacity: 0.95, marginTop: 6}}>{label}</div>
      </div>
    </Pop>
  );
};
const Building: React.FC<{c: string}> = ({c}) => (
  <svg width={130} height={110} viewBox="0 0 120 100">
    <rect x={10} y={30} width={100} height={65} rx={10} fill={c} />
    <path d="M10 34 L35 12 L60 34 L85 12 L110 34" fill="none" stroke={c} strokeWidth={6} strokeLinejoin="round" />
    {[0, 1, 2].map((i) => <rect key={i} x={22 + i * 30} y={46} width={18} height={18} rx={4} fill={WHITE} />)}
    <rect x={50} y={72} width={20} height={23} rx={4} fill={INK} />
  </svg>
);
const DesktopScreen = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <div style={{width: 1400, height: 740, background: WHITE, color: INK, padding: '50px 70px'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
        <svg width={56} height={70} viewBox="0 0 40 50"><path d="M20 48C8 32 3 24 3 17a17 17 0 0 1 34 0c0 7-5 15-17 31z" fill={ACC[2]} /><circle cx={20} cy={17} r={7} fill={WHITE} /></svg>
        <Words text="Les ETA à Bruxelles" size={62} weight={800} color={INK} start={25} hl={['bruxelles']} hlColor={ACC[2]} />
      </div>
      <div style={{display: 'flex', gap: 40, marginTop: 40}}>
        <Count to={11} delay={55} label="ETA agréées" color="#8a5cff" />
        <Count to={1450} delay={85} pre="≈ " label="travailleurs" color="#ff5fa2" />
      </div>
      <div style={{display: 'flex', gap: 12, marginTop: 30}}>
        {Array.from({length: 11}).map((_, i) => {
          const p = sp(f, fps, 60 + i * 5, 10);
          return <div key={i} style={{width: 40, height: 40, borderRadius: 20, background: '#8a5cff', transform: `scale(${p})`}} />;
        })}
      </div>
      <div style={{display: 'flex', gap: 30, marginTop: 36}}>
        {[['APAM', '#ffb020'], ['Manufast', '#1aa8c9']].map(([n, c], i) => (
          <Pop key={n} delay={170 + i * 30}>
            <div style={{display: 'flex', alignItems: 'center', gap: 22, background: '#f4f5fb', borderRadius: 26, padding: '14px 34px 14px 20px', width: 520}}>
              <Building c={c} />
              <div><div style={{fontSize: 46, fontWeight: 800}}>{n}</div><div style={{fontSize: 22, color: '#7a8099'}}>Exemple d'ETA bruxelloise</div></div>
            </div>
          </Pop>
        ))}
      </div>
    </div>
  );
};

/* ---------- L'appareil qui se transforme : téléphone → portable → écran → avion ---------- */
const GEO = [
  {cx: 1300, cy: 540, w: 430, h: 860, r: 56, b: 18},
  {cx: 960, cy: 490, w: 1240, h: 700, r: 20, b: 18},
  {cx: 960, cy: 460, w: 1400, h: 740, r: 16, b: 20},
  {cx: 960, cy: 540, w: 460, h: 84, r: 42, b: 0},
];
const Device = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const [p0, p1, p2] = useStages();
  if (f >= C[4] - 10) return null;
  const pick = (k: 'cx' | 'cy' | 'w' | 'h' | 'r' | 'b') => lerp(lerp(lerp(GEO[0][k], GEO[1][k], p0), GEO[2][k], p1), GEO[3][k], p2);
  const g = {cx: pick('cx'), cy: pick('cy'), w: pick('w'), h: pick('h'), r: pick('r'), b: pick('b')};
  const enter = sp(f, fps, 0, 14);
  // Avion : ailes qui poussent puis décollage
  const wings = sp(f, fps, C[3] + 10, 12);
  const fly = sp(f, fps, C[3] + 75, 40, 1.4);
  const flyX = interpolate(fly, [0, 1], [0, 1500]);
  const flyY = interpolate(fly, [0, 1], [0, -700]);
  const bob = p2 > 0.5 ? Math.sin(f / 8) * 6 * (1 - fly) : 0;
  const frame = interpolateColors(p2, [0, 1], ['#1b1d2e', '#ffffff']);
  const contents = [
    {el: <PhoneScreen />, o: 1 - p0, from: 0, w: 430, h: 860},
    {el: <LaptopScreen />, o: p0 * (1 - p1), from: C[1], w: 1240, h: 700},
    {el: <DesktopScreen />, o: p1 * (1 - p2), from: C[2], w: 1400, h: 740},
  ];
  return (
    <div style={{position: 'absolute', left: 0, top: 0, transform: `translate(${g.cx + flyX}px, ${g.cy + flyY + bob}px) rotate(${-25 * fly}deg) scale(${enter * (1 - 0.5 * fly)})`}}>
      {/* ombre */}
      <div style={{position: 'absolute', left: -g.w / 2, top: g.h / 2 + 30, width: g.w, height: 40, borderRadius: '50%', background: 'rgba(0,0,0,0.18)', filter: 'blur(20px)', opacity: 1 - p2}} />
      {/* pied (écran de bureau) */}
      <div style={{position: 'absolute', left: -60, top: g.h / 2 + g.b, width: 120, height: 90 * p1 * (1 - p2), background: '#2a2d42', opacity: p1 * (1 - p2)}} />
      <div style={{position: 'absolute', left: -170, top: g.h / 2 + g.b + 85, width: 340, height: 22, borderRadius: 11, background: '#2a2d42', opacity: p1 * (1 - p2), transform: `scaleX(${p1})`}} />
      {/* clavier (ordinateur portable) */}
      <div style={{position: 'absolute', left: -g.w / 2 - 90, top: g.h / 2 + g.b, width: g.w + 180, height: 34, borderRadius: '4px 4px 24px 24px', background: '#d9dce6', opacity: p0 * (1 - p1), transform: `scaleX(${p0})`}} />
      {/* ailes de l'avion */}
      <svg width={700} height={700} viewBox="-350 -350 700 700" style={{position: 'absolute', left: -350, top: -350, opacity: Math.min(1, wings * 2) * (p2 > 0.3 ? 1 : 0)}}>
        <g fill={WHITE} transform={`scale(${wings})`}>
          <path d="M-10 -30 L-80 -260 L-30 -260 L90 -30 Z" />
          <path d="M-10 30 L-80 260 L-30 260 L90 30 Z" />
          <path d="M-190 -20 L-240 -110 L-205 -110 L-150 -20 Z" />
          <path d="M-190 20 L-240 110 L-205 110 L-150 20 Z" />
        </g>
      </svg>
      {/* coque / fuselage */}
      <div style={{
        position: 'absolute', left: -g.w / 2 - g.b, top: -g.h / 2 - g.b, width: g.w + 2 * g.b, height: g.h + 2 * g.b,
        borderRadius: g.r + g.b, background: frame, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', padding: g.b, boxSizing: 'border-box',
      }}>
        <div style={{width: '100%', height: '100%', borderRadius: g.r, overflow: 'hidden', background: WHITE, position: 'relative'}}>
          {contents.map((c, i) => (
            <div key={i} style={{position: 'absolute', left: '50%', top: '50%', width: c.w, height: c.h, marginLeft: -c.w / 2, marginTop: -c.h / 2, opacity: c.o}}>
              {c.o > 0.001 && <Sequence from={c.from} layout="none">{c.el}</Sequence>}
            </div>
          ))}
          {/* hublots */}
          <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22, opacity: wings}}>
            {Array.from({length: 7}).map((_, i) => <div key={i} style={{width: 22, height: 22, borderRadius: 11, background: '#2b6bff'}} />)}
          </div>
        </div>
      </div>
      {/* encoche du téléphone */}
      <div style={{position: 'absolute', left: -70, top: -g.h / 2 + 12, width: 140, height: 30, borderRadius: 15, background: '#1b1d2e', opacity: 1 - p0}} />
    </div>
  );
};

/* ---------- Chaise roulante volante (scène 5) ---------- */
const FlyingChair = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const arrive = sp(f, fps, 5, 16, 1.3);
  const land = sp(f, fps, 70, 200);
  const x = lerp(-400, 960, arrive);
  const y = lerp(150, 300, arrive) + Math.sin(f / 7) * 14 * (1 - land);
  const flap = Math.sin(f / 2.5) * 30 * (1 - land);
  const wing = 1 - land * 0.85;
  const s = {fill: 'none', stroke: WHITE, strokeWidth: 9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  return (
    <div style={{position: 'absolute', left: x - 170, top: y - 170, width: 340, height: 340, transform: `rotate(${(1 - arrive) * 15}deg)`}}>
      <div style={{position: 'absolute', inset: 20, borderRadius: '50%', background: 'rgba(255,255,255,0.22)'}} />
      <svg viewBox="0 0 200 200" width={340} height={340} style={{position: 'absolute'}}>
        <g transform={`translate(78 92) rotate(${-flap}) scale(${wing})`} opacity={wing}>
          <path d="M0 0 C-30 -40 -70 -40 -78 -20 C-60 -22 -45 -10 -40 0 C-55 0 -60 10 -55 20 C-35 8 -15 8 0 0Z" fill={WHITE} />
        </g>
        <circle cx={100} cy={40} r={13} fill={WHITE} />
        <g {...s}><path d="M94 60v46h44l18 38" /><path d="M94 82h34" /><circle cx={92} cy={140} r={36} /></g>
      </svg>
    </div>
  );
};

const S5 = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const msgOut = sp(f, fps, 175);
  return (
    <AbsoluteFill>
      <FlyingChair />
      <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', paddingTop: 360, opacity: 1 - msgOut, transform: `translateY(${-msgOut * 40}px)`}}>
        <Words align="center" size={64} weight={800} start={80} stagger={5} text="Accompagner, c'est faire avec, pas à la place." hl={['avec']} hlColor={INK} />
      </AbsoluteFill>
      <Sequence from={190} layout="none">
        <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', paddingTop: 330}}>
          <Words align="center" size={170} weight={900} stagger={6} text="Merci !" />
          <Pop delay={40} style={{marginTop: 30}}>
            <div style={{background: WHITE, color: INK, borderRadius: 40, padding: '14px 36px', fontSize: 34, fontWeight: 800}}>
              HE2B <span style={{color: ACC[4]}}>Defré</span>
            </div>
          </Pop>
        </AbsoluteFill>
      </Sequence>
    </AbsoluteFill>
  );
};

/* ---------- Fond vivant ---------- */
const Background = () => {
  const f = useCurrentFrame();
  const st = useStages();
  const col = (k: 0 | 1) => {
    let c = PAL[0][k];
    st.forEach((p, i) => { c = interpolateColors(p, [0, 1], [c, PAL[i + 1][k]]); });
    return c;
  };
  const shapes = [
    {x: 150, y: 140, s: 90, t: 'ring'}, {x: 1700, y: 120, s: 60, t: 'dot'}, {x: 1780, y: 900, s: 120, t: 'ring'},
    {x: 120, y: 880, s: 50, t: 'dot'}, {x: 900, y: 60, s: 36, t: 'dot'}, {x: 640, y: 980, s: 70, t: 'ring'}, {x: 1500, y: 980, s: 30, t: 'dot'},
  ];
  return (
    <AbsoluteFill style={{background: `linear-gradient(${130 + Math.sin(f / 60) * 15}deg, ${col(0)}, ${col(1)})`}}>
      <div style={{position: 'absolute', width: 900, height: 900, borderRadius: '50%', left: 500 + Math.sin(f / 50) * 200, top: -300 + Math.cos(f / 70) * 100, background: 'radial-gradient(circle, rgba(255,255,255,0.25), rgba(255,255,255,0) 65%)'}} />
      {shapes.map((s, i) => (
        <div key={i} style={{
          position: 'absolute', left: s.x + Math.sin(f / 40 + i) * 30, top: s.y + Math.cos(f / 50 + i * 2) * 30, width: s.s, height: s.s, borderRadius: '50%',
          border: s.t === 'ring' ? '10px solid rgba(255,255,255,0.35)' : undefined, background: s.t === 'dot' ? 'rgba(255,255,255,0.4)' : undefined,
          transform: `scale(${0.85 + 0.15 * Math.sin(f / 20 + i)})`,
        }} />
      ))}
    </AbsoluteFill>
  );
};

/* ---------- Textes hors écran ---------- */
const Fade: React.FC<{dur: number; children: React.ReactNode}> = ({dur, children}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const out = sp(f, fps, dur - 25);
  return <AbsoluteFill style={{opacity: 1 - out, transform: `translateX(${-out * 80}px)`}}>{children}</AbsoluteFill>;
};

const S1Title = () => (
  <AbsoluteFill style={{justifyContent: 'center', paddingLeft: 150, width: 950}}>
    <Words text="Les ETA," size={115} weight={900} start={10} stagger={6} />
    <Words text="c'est quoi ?" size={115} weight={900} start={25} stagger={6} hl={['quoi']} />
    <div style={{height: 30}} />
    <Words text="Entreprises de Travail Adapté" size={44} weight={600} start={60} />
  </AbsoluteFill>
);

const S4Question = () => (
  <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', padding: '0 170px'}}>
    <Pop delay={95}><div style={{background: WHITE, color: ACC[3], borderRadius: 40, padding: '10px 32px', fontSize: 30, fontWeight: 800, letterSpacing: 4, marginBottom: 40}}>PROBLÉMATIQUE</div></Pop>
    <Words align="center" size={68} weight={800} stagger={4} start={110} hl={['éducateur', 'autodétermination', 'autonomie', 'inclusion']}
      text="Comment l'éducateur spécialisé accompagne l'autodétermination des travailleurs en situation de handicap au sein d'une ETA afin de soutenir leur autonomie et leur inclusion sociale ?" />
  </AbsoluteFill>
);

const CLICKS = [80, 120, 165, 210, C[1] + 70, C[1] + 102, C[1] + 134, C[1] + 166, C[1] + 198, C[2] + 55, C[2] + 85, C[2] + 170, C[2] + 200, C[3] + 95, C[4] + 230];

export const Video = () => (
  <AbsoluteFill style={{fontFamily: FONT, color: WHITE}}>
    <Background />
    <Sequence durationInFrames={C[1]}><Fade dur={C[1]}><S1Title /></Fade></Sequence>
    <Sequence from={C[3]} durationInFrames={C[4] - C[3]}><Fade dur={C[4] - C[3]}><S4Question /></Fade></Sequence>
    <Sequence from={C[4]}><S5 /></Sequence>
    <Device />
    <Audio src={staticFile('musique.mp3')} volume={(f) => interpolate(f, [0, 45, 1740, 1800], [0, 0.55, 0.55, 0], {extrapolateRight: 'clamp'})} />
    {[...C.slice(1, 5).map((c) => c - 14), C[3] + 72, C[4]].map((c) => (
      <Sequence key={c} from={c} durationInFrames={30}><Audio src={staticFile('whoosh.mp3')} volume={0.6} /></Sequence>
    ))}
    {CLICKS.map((c) => (
      <Sequence key={c} from={c} durationInFrames={6}><Audio src={staticFile('clic.mp3')} volume={0.4} /></Sequence>
    ))}
  </AbsoluteFill>
);
