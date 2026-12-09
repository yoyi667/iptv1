import { useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { GraduationCap } from 'lucide-react';

const NEON = ['#ff2e88', '#3ff0e3', '#ffa24a', '#a66bff', '#ffd34e'];

/** Liste terminée : célébration néon + proposition de la première leçon. */
export default function Celebration({ onClose, onLesson }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.showModal();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const shot = (x) => confetti({ particleCount: 70, spread: 70, startVelocity: 42, origin: { x, y: 0.75 }, colors: NEON, scalar: 0.9, ticks: 220, zIndex: 2000 });
    shot(0.25); setTimeout(() => shot(0.75), 220); setTimeout(() => shot(0.5), 480);
  }, []);
  return (
    <dialog ref={ref} className="celebrate" aria-labelledby="celebrate-title" onClose={onClose}>
      <p className="celebrate__bravo script" aria-hidden="true">Bravo !</p>
      <h2 id="celebrate-title">Ton premier beat est prêt.</h2>
      <p className="celebrate__text">Tu l’as lancé, modifié, enrichi d’accords et exporté. Prochaine étape :</p>
      <article className="lesson">
        <GraduationCap size={22} aria-hidden="true" />
        <div>
          <h3>Leçon 1 · Le BPM, la vitesse de ton beat</h3>
          <p>3 min · Le BPM, c’est le nombre de temps par minute. Baisse-le de 10, écoute ce qui change, puis remonte-le.</p>
        </div>
      </article>
      <div className="celebrate__actions">
        <button type="button" className="btn btn--primary" onClick={onLesson}>Commencer la leçon</button>
        <button type="button" className="btn btn--ghost" onClick={() => ref.current?.close()}>Plus tard</button>
      </div>
    </dialog>
  );
}
