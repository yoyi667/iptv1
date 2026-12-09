import { X } from 'lucide-react';
import { STYLES } from '../music/styles.js';

const COLORS = ['var(--accent)', 'var(--accent-4)', 'var(--accent-3)', 'var(--accent-2)', 'var(--accent)', 'var(--accent-3)'];

/** Écran de départ : les 6 styles en grandes cartes. */
export default function StylePicker({ onPick, onClose }) {
  return (
    <section className="picker" aria-labelledby="picker-title">
      <div className="picker__sun" aria-hidden="true" />
      {onClose && (
        <button type="button" className="icon-btn picker__close" onClick={onClose} aria-label="Revenir à mon beat"><X size={20} aria-hidden="true" /></button>
      )}
      <h1 id="picker-title" className="picker__title">Choisis un style pour commencer</h1>
      <div className="picker__grid">
        {STYLES.map((s, i) => (
          <button key={s.id} type="button" className="style-card" style={{ '--card': COLORS[i] }} onClick={() => onPick(s.id)} data-style={s.id}>
            <span className="style-card__name">{s.name}</span>
            <span className="style-card__bpm">{s.bpm} BPM</span>
            <span className="style-card__tag">{s.tagline}</span>
            <span className="style-card__rhythm" aria-hidden="true">
              {s.drums.kick.map((k, j) => (
                <i key={j} className={k ? 'is-kick' : s.drums.snare[j] || s.drums.clap[j] ? 'is-snare' : ''} />
              ))}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
