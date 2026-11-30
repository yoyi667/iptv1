import React from 'react';
import {
  AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';

const NAVY = '#0a1733';
const WHITE = '#ffffff';
const SOFT = '#9db8ff';
const FONT = 'Inter, "Helvetica Neue", Arial, sans-serif';

// Découpage (30 fps) : 5 scènes sur 60 s
const CUTS = [0, 330, 690, 1050, 1440, 1800];

const useSpring = (delay = 0, damping = 200) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: frame - delay, fps, config: {damping}});
};

// Texte animé mot par mot
const Words: React.FC<{
  text: string; start?: number; stagger?: number; size?: number; weight?: number;
  color?: string; highlight?: string[]; align?: 'left' | 'center';
}> = ({text, start = 0, stagger = 3, size = 48, weight = 500, color = WHITE, highlight = [], align = 'left'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <div style={{fontSize: size, fontWeight: weight, lineHeight: 1.25, textAlign: align, color}}>
      {text.split(' ').map((w, i) => {
        const p = spring({frame: frame - start - i * stagger, fps, config: {damping: 200}});
        const hl = highlight.some((h) => w.toLowerCase().includes(h));
        return (
          <span key={i} style={{
            display: 'inline-block', marginRight: '0.28em', opacity: p,
            transform: `translateY(${(1 - p) * 28}px)`, filter: `blur(${(1 - p) * 8}px)`,
            color: hl ? SOFT : undefined,
          }}>{w}</span>
        );
      })}
    </div>
  );
};

// Conteneur de scène : entrée et sortie en douceur
const Scene: React.FC<{dur: number; children: React.ReactNode}> = ({dur, children}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const out = spring({frame: frame - (dur - 18), fps, config: {damping: 200}});
  return (
    <AbsoluteFill style={{opacity: 1 - out, transform: `translateY(${-out * 40}px)`, filter: `blur(${out * 6}px)`}}>
      {children}
    </AbsoluteFill>
  );
};

const Pop: React.FC<{delay: number; children: React.ReactNode; style?: React.CSSProperties}> = ({delay, children, style}) => {
  const p = useSpring(delay, 14);
  const o = useSpring(delay);
  return <div style={{opacity: o, transform: `scale(${0.85 + 0.15 * p}) translateY(${(1 - o) * 30}px)`, ...style}}>{children}</div>;
};

const Card: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <div style={{
    background: 'rgba(255,255,255,0.07)', border: '1.5px solid rgba(255,255,255,0.18)', borderRadius: 24,
    padding: '22px 30px', color: WHITE, ...style,
  }}>{children}</div>
);

const Check = () => (
  <svg width={38} height={38} viewBox="0 0 40 40" style={{flexShrink: 0}}>
    <circle cx={20} cy={20} r={19} fill={SOFT} />
    <path d="M11 21l6 6 12-13" stroke={NAVY} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Label: React.FC<{text: string; delay?: number}> = ({text, delay = 0}) => {
  const p = useSpring(delay);
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 16, opacity: p, marginBottom: 24}}>
      <div style={{width: 60 * p, height: 4, background: SOFT, borderRadius: 2}} />
      <span style={{color: SOFT, fontSize: 26, letterSpacing: 6, textTransform: 'uppercase', fontWeight: 600}}>{text}</span>
    </div>
  );
};

/* ---------- Scènes ---------- */

const S1 = () => (
  <AbsoluteFill style={{padding: '0 160px', justifyContent: 'center', width: 1250}}>
    <Label text="Définition" />
    <Words text="Les ETA, c'est quoi ?" size={96} weight={800} stagger={4} start={5} />
    <div style={{height: 36}} />
    <Words text="Des entreprises de travail adapté" size={52} weight={600} start={40} highlight={['adapté']} />
    <Words text="(anciennement « ateliers protégés »)" size={34} weight={400} start={70} color="rgba(255,255,255,0.7)" />
    <div style={{height: 28}} />
    <Words text="où des personnes en situation de handicap travaillent avec une vraie rémunération." size={44} start={110} highlight={['vraie', 'rémunération']} />
  </AbsoluteFill>
);

const BENEFITS = ['Compétences valorisées', 'Formation continue', 'Postes adaptés', 'Un revenu', 'Du lien social'];
const S2 = () => (
  <AbsoluteFill style={{padding: '0 160px', justifyContent: 'center', width: 1250}}>
    <Label text="Les bienfaits" />
    <Words text="Un travail qui fait du bien" size={84} weight={800} stagger={4} start={5} />
    <div style={{height: 40}} />
    <div style={{display: 'flex', flexDirection: 'column', gap: 18}}>
      {BENEFITS.map((b, i) => (
        <Pop key={b} delay={45 + i * 30}>
          <Card style={{display: 'flex', alignItems: 'center', gap: 22, fontSize: 40, fontWeight: 500, width: 720}}>
            <Check />{b}
          </Card>
        </Pop>
      ))}
    </div>
  </AbsoluteFill>
);

const Counter: React.FC<{to: number; delay: number; label: string; prefix?: string}> = ({to, delay, label, prefix = ''}) => {
  const p = useSpring(delay, 30);
  const n = Math.round(to * Math.min(1, p)).toLocaleString('fr-BE').replace(/\s/g, ' ');
  return (
    <Pop delay={delay}>
      <div style={{color: WHITE}}>
        <div style={{fontSize: 130, fontWeight: 800, lineHeight: 1}}>{prefix}{n}</div>
        <div style={{fontSize: 34, opacity: 0.8, marginTop: 8}}>{label}</div>
      </div>
    </Pop>
  );
};

const Building: React.FC<{hue: string}> = ({hue}) => (
  <svg width={120} height={100} viewBox="0 0 120 100">
    <rect x={10} y={30} width={100} height={65} rx={8} fill={hue} opacity={0.9} />
    <path d="M10 34 L35 12 L60 34 L85 12 L110 34" fill="none" stroke={WHITE} strokeWidth={5} strokeLinejoin="round" />
    {[0, 1, 2].map((i) => <rect key={i} x={22 + i * 30} y={48} width={18} height={18} rx={3} fill={WHITE} opacity={0.85} />)}
    <rect x={50} y={72} width={20} height={23} rx={3} fill={NAVY} />
  </svg>
);

const S3 = () => (
  <AbsoluteFill style={{padding: '0 160px', justifyContent: 'center', width: 1300}}>
    <Label text="À Bruxelles" />
    <div style={{display: 'flex', gap: 120}}>
      <Counter to={11} delay={20} label="ETA agréées" />
      <Counter to={1450} delay={45} prefix="≈ " label="travailleurs et travailleuses" />
    </div>
    <div style={{height: 60}} />
    <Words text="Par exemple :" size={36} start={120} color="rgba(255,255,255,0.75)" />
    <div style={{display: 'flex', gap: 30, marginTop: 20}}>
      {[['APAM', '#5b7fe0'], ['Manufast', '#7a9cf0']].map(([n, c], i) => (
        <Pop key={n} delay={145 + i * 25}>
          <Card style={{display: 'flex', alignItems: 'center', gap: 24, width: 440}}>
            <Building hue={c} />
            <div>
              <div style={{fontSize: 44, fontWeight: 700}}>{n}</div>
              <div style={{fontSize: 24, opacity: 0.7}}>ETA bruxelloise</div>
            </div>
          </Card>
        </Pop>
      ))}
    </div>
  </AbsoluteFill>
);

const S4 = () => (
  <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', padding: '0 180px'}}>
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      <Label text="Problématique" />
      <Words
        align="center" size={64} weight={700} stagger={4} start={20}
        highlight={['éducateur', 'autodétermination', 'autonomie', 'inclusion']}
        text="Comment l'éducateur spécialisé accompagne l'autodétermination des travailleurs en situation de handicap au sein d'une ETA afin de soutenir leur autonomie et leur inclusion sociale ?"
      />
    </div>
  </AbsoluteFill>
);

const S5 = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', paddingTop: 300}}>
      {frame < 190 ? (
        <Scene dur={190}>
          <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', paddingTop: 300}}>
            <Words align="center" size={60} weight={600} start={30} stagger={5}
              text="Accompagner, c'est faire avec, pas à la place." highlight={['avec']} />
          </AbsoluteFill>
        </Scene>
      ) : (
        <Sequence from={190} layout="none">
          <Words align="center" size={150} weight={800} start={0} stagger={6} text="Merci !" />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};

/* ---------- Objet qui se transforme ---------- */

const st = {fill: 'none', stroke: WHITE, strokeWidth: 7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
const SHAPES: React.ReactNode[] = [
  // téléphone
  <g key="p" {...st}><rect x={62} y={28} width={76} height={144} rx={16} /><path d="M88 42h24" /><path d="M80 80h40M80 100h28M80 120h36" strokeWidth={5} opacity={0.8} /><circle cx={100} cy={155} r={5} fill={WHITE} /></g>,
  // ordinateur
  <g key="c" {...st}><rect x={22} y={40} width={156} height={100} rx={10} /><path d="M80 140l-8 26h56l-8-26M60 166h80" /><path d="M45 70h60M45 92h90M45 114h45" strokeWidth={5} opacity={0.8} /></g>,
  // chaise roulante
  <g key="w" {...st}><circle cx={98} cy={34} r={13} fill={WHITE} /><path d="M92 58v50h46l18 40" /><path d="M92 80h36" /><circle cx={90} cy={140} r={36} /><path d="M54 140" /></g>,
  // avion
  <g key="a" {...st}><path d="M100 22c8 0 12 10 12 22v36l58 34v16l-58-16v34l18 14v12l-30-8-30 8v-12l18-14v-34l-58 16v-16l58-34V44c0-12 4-22 12-22z" fill={WHITE} fillOpacity={0.12} /></g>,
  // logo HE2B Defré (version simplifiée)
  <g key="l"><circle cx={100} cy={100} r={88} fill="none" stroke={WHITE} strokeWidth={6} /><circle cx={100} cy={100} r={76} fill={WHITE} fillOpacity={0.08} />
    <text x={100} y={108} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={50} fill={WHITE}>HE2B</text>
    <text x={100} y={142} textAnchor="middle" fontFamily={FONT} fontWeight={500} fontSize={24} fill={SOFT}>Defré</text></g>,
];
const POS = [
  {x: 1480, y: 540, s: 440}, {x: 1480, y: 540, s: 440}, {x: 1560, y: 540, s: 400},
  {x: 1720, y: 160, s: 190}, {x: 960, y: 330, s: 320},
];

const Morph = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({frame: frame - 10, fps, config: {damping: 14}});
  const prog = CUTS.slice(1, 5).map((c) => spring({frame: frame - c + 12, fps, config: {damping: 18, mass: 1.2}}));
  let {x, y, s} = POS[0];
  prog.forEach((p, i) => {
    x += (POS[i + 1].x - POS[i].x) * p; y += (POS[i + 1].y - POS[i].y) * p; s += (POS[i + 1].s - POS[i].s) * p;
  });
  const float = Math.sin(frame / 25) * 8;
  return (
    <div style={{position: 'absolute', left: x - s / 2, top: y - s / 2 + float, width: s, height: s, transform: `scale(${enter})`}}>
      <div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: 'radial-gradient(circle, rgba(157,184,255,0.22), rgba(157,184,255,0) 70%)'}} />
      <svg viewBox="0 0 200 200" width={s} height={s} style={{position: 'absolute'}}>
        {SHAPES.map((shape, i) => {
          const pin = i === 0 ? 1 : prog[i - 1];
          const pout = i < 4 ? prog[i] : 0;
          const v = Math.max(0, Math.min(pin, 1 - pout));
          const sc = 0.55 + 0.45 * v;
          const rot = (1 - pin) * -40 + pout * 40;
          return (
            <g key={i} opacity={v} transform={`translate(100 100) rotate(${rot}) scale(${sc}) translate(-100 -100)`}>{shape}</g>
          );
        })}
      </svg>
    </div>
  );
};

/* ---------- Composition ---------- */

const Background = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: `radial-gradient(circle at 30% 20%, #16295a, ${NAVY} 55%, #050c1f)`}}>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{
          position: 'absolute', width: 700, height: 700, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(120,150,255,0.10), rgba(120,150,255,0) 70%)',
          left: 300 + i * 500 + Math.sin(frame / 90 + i * 2) * 120, top: 100 + i * 150 + Math.cos(frame / 110 + i) * 100,
        }} />
      ))}
    </AbsoluteFill>
  );
};

const CLICKS = [CUTS[1] + 45, CUTS[1] + 75, CUTS[1] + 105, CUTS[1] + 135, CUTS[1] + 165, CUTS[2] + 20, CUTS[2] + 45, CUTS[2] + 145, CUTS[2] + 170];

export const Video = () => {
  const scenes = [S1, S2, S3, S4, S5];
  return (
    <AbsoluteFill style={{fontFamily: FONT, color: WHITE}}>
      <Background />
      {scenes.map((S, i) => (
        <Sequence key={i} from={CUTS[i]} durationInFrames={CUTS[i + 1] - CUTS[i]}>
          {i < 4 ? <Scene dur={CUTS[i + 1] - CUTS[i]}><S /></Scene> : <S />}
        </Sequence>
      ))}
      <Morph />
      <Audio src={staticFile('musique.mp3')} volume={(f) => interpolate(f, [0, 60, 1740, 1800], [0, 0.6, 0.6, 0], {extrapolateRight: 'clamp'})} />
      {CUTS.slice(1, 5).map((c) => (
        <Sequence key={c} from={c - 14} durationInFrames={30}><Audio src={staticFile('whoosh.mp3')} volume={0.5} /></Sequence>
      ))}
      {CLICKS.map((c) => (
        <Sequence key={c} from={c} durationInFrames={6}><Audio src={staticFile('clic.mp3')} volume={0.35} /></Sequence>
      ))}
    </AbsoluteFill>
  );
};
