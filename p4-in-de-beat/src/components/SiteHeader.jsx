import { Link, NavLink } from 'react-router-dom';
import { AudioLines, Piano, GraduationCap } from 'lucide-react';
import './site.css';

/** En-tête des pages Instruments / Apprendre / Lexique. */
export default function SiteHeader() {
  return (
    <header className="site-head">
      <Link to="/" className="site-head__logo" aria-label="P4 IN DE BEAT, retour à l’accueil">P4</Link>
      <nav className="site-head__nav" aria-label="Sections">
        <NavLink to="/studio"><AudioLines size={16} aria-hidden="true" /> Studio</NavLink>
        <NavLink to="/instruments"><Piano size={16} aria-hidden="true" /> Instruments</NavLink>
        <NavLink to="/apprendre"><GraduationCap size={16} aria-hidden="true" /> Apprendre</NavLink>
      </nav>
    </header>
  );
}
