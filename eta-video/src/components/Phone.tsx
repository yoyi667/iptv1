import {C} from '../theme';

export const PHONE_W = 540;
export const PHONE_H = 1100;

/** Mockup de téléphone stylisé : verre, bord fin, Dynamic Island, ombres douces. */
export const Phone: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <div
    style={{
      position: 'absolute',
      width: PHONE_W,
      height: PHONE_H,
      borderRadius: 86,
      padding: 14,
      background: 'linear-gradient(160deg, #2A3A66 0%, #0E1838 40%, #1B2A55 100%)',
      boxShadow: [
        '0 80px 160px rgba(0,0,0,0.55)',
        '0 30px 60px rgba(4,10,35,0.6)',
        'inset 0 0 0 2px rgba(255,255,255,0.18)',
        'inset 0 2px 0 rgba(255,255,255,0.25)',
      ].join(','),
      ...style,
    }}
  >
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        borderRadius: 72,
        overflow: 'hidden',
        background: `linear-gradient(180deg, #0F1F4A 0%, ${C.night} 100%)`,
      }}
    >
      {children}
      {/* Barre de statut */}
      <div style={{position: 'absolute', top: 30, left: 44, right: 44, display: 'flex', justifyContent: 'space-between', fontFamily: 'Inter', fontWeight: 600, fontSize: 22, color: C.white}}>
        <span>9:41</span>
        <span style={{display: 'flex', gap: 8, alignItems: 'center'}}>
          <span style={{width: 26, height: 14, borderRadius: 4, border: '2px solid rgba(255,255,255,0.8)', position: 'relative'}}>
            <span style={{position: 'absolute', inset: 2, right: 6, background: C.white, borderRadius: 2}} />
          </span>
        </span>
      </div>
      {/* Dynamic Island */}
      <div style={{position: 'absolute', top: 22, left: '50%', width: 150, height: 42, marginLeft: -75, borderRadius: 30, background: '#000'}} />
      {/* Reflet du verre */}
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(115deg, rgba(255,255,255,0.10) 0%, transparent 32%, transparent 70%, rgba(255,255,255,0.04) 100%)', pointerEvents: 'none'}} />
    </div>
  </div>
);
