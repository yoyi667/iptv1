import { useId } from 'react';
import { Link } from 'react-router-dom';
import { TERMS } from './glossary.js';

/** Un mot du lexique : clic → sa définition, sans quitter la page. */
export function Term({ id, children }) {
  const pop = useId().replace(/:/g, '');
  const t = TERMS[id];
  if (!t) return children;
  return (
    <>
      <button type="button" className="term" popoverTarget={`term-${pop}`}>{children}</button>
      <span id={`term-${pop}`} popover="auto" className="term-pop" role="tooltip">
        <b>{t.term}</b> {t.def} <Link to={`/lexique#${id}`}>Lexique</Link>
      </span>
    </>
  );
}

/** Texte de leçon : [[id|mot]] → mot du lexique, **gras**. */
export default function RichText({ text }) {
  const parts = text.split(/(\[\[[^\]]+\]\]|\*\*[^*]+\*\*)/g).filter(Boolean);
  return parts.map((part, i) => {
    const term = part.match(/^\[\[([^|\]]+)\|?([^\]]*)\]\]$/);
    if (term) return <Term key={i} id={term[1]}>{term[2] || TERMS[term[1]]?.term}</Term>;
    if (part.startsWith('**')) return <b key={i}>{part.slice(2, -2)}</b>;
    return part;
  });
}
