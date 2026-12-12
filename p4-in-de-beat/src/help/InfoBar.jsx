import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Info, GraduationCap } from 'lucide-react';
import { resolveInfo } from './info.js';
import './infobar.css';

const IDLE = 'Passe la souris sur un bouton : son rôle s’affiche ici.';

// Panneau Info : explique l'élément survolé (ou focalisé au clavier), avec la leçon liée.
export default function InfoBar({ sticky = false }) {
  const [info, setInfo] = useState(null);
  const last = useRef(null);
  useEffect(() => {
    const onOver = (e) => {
      const t = e.target;
      if (!(t instanceof Element) || t === last.current || t.closest('.infobar')) return;
      last.current = t;
      const next = resolveInfo(t);
      if (next) setInfo((cur) => (cur && cur.title === next.title && cur.text === next.text ? cur : next));
    };
    document.addEventListener('pointerover', onOver);
    document.addEventListener('focusin', onOver);
    return () => {
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('focusin', onOver);
    };
  }, []);
  return (
    <aside className={`infobar${sticky ? ' infobar--sticky' : ''}`} aria-label="Aide : rôle de l’élément survolé">
      <Info size={15} className="infobar__icon" aria-hidden="true" />
      <p className="infobar__text">
        {info ? <><strong>{info.title}</strong>{info.text && <span> — {info.text}</span>}</> : <span>{IDLE}</span>}
      </p>
      {info?.lesson && (
        <Link className="infobar__lesson" to={`/apprendre/${info.lesson.id}`}>
          <GraduationCap size={15} aria-hidden="true" /> Leçon : {info.lesson.title}
        </Link>
      )}
    </aside>
  );
}
