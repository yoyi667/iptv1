import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Volume2, VolumeX, ChevronDown } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { createScene } from './scene.js';
import * as sound from './landingAudio.js';
import InstallButton from '../pwa/InstallButton.jsx';
import './landing.css';

gsap.registerPlugin(ScrollTrigger);

const CHAPTERS = [
  { label: 'Le studio', count: { to: 6 }, title: '6 styles prêts à jouer', text: 'Drill, RnB, rap FR, rap US, reggaeton et shatta s’ouvrent chacun avec un beat de départ que tu modifies.' },
  { label: 'Les instruments', count: { to: 15, suffix: '+' }, title: 'Joue-les avec ton clavier', text: 'Piano, guitare, violon, chorale… Tu les essaies avec le clavier de ton PC, puis tu les envoies dans le studio.' },
  { label: 'Les accords', count: { to: 1, suffix: ' clic' }, title: 'Des accords qui sonnent juste', text: 'Choisis une gamme et clique sur un accord. Les notes se placent toutes seules, sans fausse note.' },
  { label: 'Les effets', flip: ['avant', 'après'], title: 'Entends ce que chaque effet change', text: 'Allume la reverb, coupe-la, compare. Pareil pour l’écho, le compresseur et les autres.' },
  { label: 'Le DJ', count: { to: 2, suffix: ' platines' }, title: 'Enchaîne tes instrus', text: 'Charge tes beats sur deux platines et passe de l’un à l’autre comme un DJ.' },
];

export default function Landing() {
  const root = useRef(null);
  const canvas = useRef(null);
  const [soundOn, setSoundOn] = useState(false);
  const soundRef = useRef(false);
  const layerRef = useRef(0);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene = createScene(canvas.current, { reducedMotion: reduced });
    sound.onStep((s) => scene.setStep(s));

    let lenis = null;
    const tick = (time) => lenis?.raf(time * 1000);
    if (!reduced) {
      lenis = new Lenis({ lerp: 0.1 });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }

    const ctx = gsap.context(() => {
      // Toute la page pilote la 3D et le ciel (violet nuit → coucher de soleil).
      ScrollTrigger.create({ trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: (st) => scene.update(st.progress) });
      gsap.fromTo(root.current,
        { '--sky-top': '#07040f', '--sky-mid': '#120a28', '--sky-low': '#221642' },
        { '--sky-top': '#1a0b2e', '--sky-mid': '#6a1a52', '--sky-low': '#ff7a2f', ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: true } });

      // Chaque chapitre : entre, reste lisible, sort. Le beat gagne une couche.
      gsap.utils.toArray('.ls').forEach((sec, i, all) => {
        const content = sec.querySelector('.ls__content');
        const first = i === 0, last = i === all.length - 1;
        const tl = gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: reduced ? false : 0.6 } });
        if (!first) tl.fromTo(content, { autoAlpha: 0, y: 70, filter: 'blur(10px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.3, ease: 'power3.out' });
        else tl.set(content, { autoAlpha: 1 });
        tl.to(content, { duration: 0.4 });
        if (!last) tl.to(content, { autoAlpha: 0, y: -70, filter: 'blur(10px)', duration: 0.3, ease: 'power2.in' });

        ScrollTrigger.create({
          trigger: sec, start: 'top center', end: 'bottom center',
          onToggle: (st) => { if (st.isActive) { layerRef.current = Math.min(4, Number(sec.dataset.layer)); sound.setLayer(layerRef.current); } },
        });

        const num = sec.querySelector('[data-count]');
        if (num) {
          const to = Number(num.dataset.count), suffix = num.dataset.suffix ?? '';
          const obj = { v: 0 };
          ScrollTrigger.create({
            trigger: sec, start: 'top 70%', once: true,
            onEnter: () => gsap.to(obj, { v: to, duration: reduced ? 0 : 1.3, ease: 'power2.out', onUpdate: () => { num.textContent = Math.round(obj.v) + suffix; } }),
          });
        }
        const flip = sec.querySelector('[data-flip]');
        if (flip) {
          let on = false, timer = null;
          ScrollTrigger.create({
            trigger: sec, start: 'top center', end: 'bottom center',
            onToggle: (st) => {
              clearInterval(timer);
              if (!st.isActive) return;
              timer = setInterval(() => {
                on = !on;
                flip.dataset.state = on ? 'apres' : 'avant';
                if (soundRef.current) sound.setReverb(on);
              }, 1600);
            },
          });
        }
      });
    }, root);

    return () => {
      ctx.revert();
      if (lenis) { gsap.ticker.remove(tick); lenis.destroy(); }
      scene.dispose();
      sound.dispose();
    };
  }, []);

  const toggleSound = async () => {
    if (soundRef.current) { sound.disable(); soundRef.current = false; setSoundOn(false); return; }
    sound.setLayer(layerRef.current);
    await sound.enable();
    soundRef.current = true;
    setSoundOn(true);
  };

  return (
    <div className="landing" ref={root}>
      <canvas className="landing__canvas" ref={canvas} aria-hidden="true" />
      <header className="landing__top">
        <span className="landing__brand">P4 IN DE BEAT</span>
        <span className="landing__kicker">Studio de beatmaking pour débutants</span>
        <InstallButton className="sound-btn landing__install" />
        <button type="button" className={`sound-btn ${soundOn ? 'is-on' : ''}`} onClick={toggleSound} aria-pressed={soundOn}>
          {soundOn ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
          {soundOn ? 'Couper le son' : 'Activer le son'}
        </button>
      </header>

      <section className="ls ls--hero" data-layer="0">
        <div className="ls__content">
          <h1 className="hero__title">
            <span className="hero__chrome">Ton premier beat,</span>{' '}
            <span className="hero__script">ce soir.</span>
          </h1>
          <p className="hero__sub">Choisis un style, écoute le beat de départ, puis change-le. Chaque leçon se termine dans le studio.</p>
          <Link to="/studio" className="btn btn--primary btn--lg">Ouvrir mon studio</Link>
        </div>
        <ChevronDown className="hero__cue" size={28} aria-hidden="true" />
      </section>

      {CHAPTERS.map((c, i) => (
        <section key={c.label} className={`ls ls--${i % 2 ? 'right' : 'left'}`} data-layer={i + 1}>
          <div className="ls__content">
            <p className="ls__figure">
              {c.flip ? (
                <span className="ls__num ls__flip" data-flip data-state="avant" aria-label="avant-après">
                  <span>{c.flip[0]}</span><span>{c.flip[1]}</span>
                </span>
              ) : (
                <span className="ls__num" data-count={c.count.to} data-suffix={c.count.suffix ?? ''}>{c.count.to}{c.count.suffix ?? ''}</span>
              )}
              <span className="ls__label">{c.label}</span>
            </p>
            <h2>{c.title}</h2>
            <p className="ls__text">{c.text}</p>
          </div>
        </section>
      ))}

      <section className="ls ls--end" data-layer="4">
        <div className="ls__content">
          <h2 className="end__title">Ton studio est prêt.</h2>
          <Link to="/studio" className="btn btn--primary btn--lg">Ouvrir mon studio</Link>
          <p className="end__note">Gratuit, sans compte. Tes projets restent sur ton appareil.</p>
        </div>
      </section>
    </div>
  );
}
