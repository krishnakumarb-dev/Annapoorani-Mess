import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import SmartImage from '../components/SmartImage.jsx';

const slides = [
  '/images/hero-slide-01.jpg',
  '/images/hero-slide-02.jpg',
  '/images/hero-slide-03.jpg',
  '/images/hero-slide-04.jpg',
  '/images/hero-slide-05.jpg',
  '/images/hero-slide-06.jpg',
  '/images/hero-slide-07.jpg',
  '/images/hero-slide-08.jpg',
];

export default function Hero() {
  const [active, setActive] = useState(0);
  const previous = useRef(0);

  useEffect(() => {
    const timer = window.setInterval(() => setActive((index) => (index + 1) % slides.length), 7000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const nextSrc = slides[(active + 1) % slides.length];
    const preload = new window.Image();
    preload.decoding = 'async';
    preload.src = nextSrc;
  }, [active]);

  useLayoutEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const next = document.querySelectorAll('.hero-slide')[active];
    const old = document.querySelectorAll('.hero-slide')[previous.current];
    if (reducedMotion) {
      previous.current = active;
      return undefined;
    }
    let transitionTween;
    if (old && old !== next) {
      gsap.set(next, { autoAlpha: 0, zIndex: 3 });
      gsap.set(old, { autoAlpha: 1, zIndex: 2 });
      const crossfade = gsap.timeline();
      crossfade.to(next, { autoAlpha: 1, duration: 1.25, ease: 'power1.inOut' }, 0);
      crossfade.to(old, { autoAlpha: 0, duration: 1.25, ease: 'power1.inOut', onComplete: () => gsap.set(old, { zIndex: 0 }) }, 0);
      transitionTween = crossfade;
    }
    const image = next?.querySelector('img');
    if (image) gsap.fromTo(image, { scale: 1.12 }, { scale: 1, duration: 8.25, ease: 'none', overwrite: true });
    previous.current = active;
    return () => {
      if (transitionTween?.isActive()) transitionTween.kill();
      // Keep the outgoing image zoom running through the crossfade.
    };
  }, [active]);

  return (
    <section id="hero">
      <div className="hero-slides" aria-label="Restaurant photos" aria-live="off">
        {slides.map((src, index) => (
          <article className={`hero-slide${active === index ? ' is-active' : ''}`} aria-hidden={active !== index} key={src}>
            <SmartImage
              src={src}
              alt=""
              loading={index === 0 ? 'eager' : 'lazy'}
              decoding="async"
              fetchPriority={index === 0 ? 'high' : undefined}
            />
          </article>
        ))}
      </div>
      <div className="hero-shade" aria-hidden="true" />
      <div className="hero-copy">
        <p className="hero-eyebrow">BREAKFAST · DINNER · BULK ORDERS</p>
        <h1><span>Annapoorani</span> <em>Mess</em></h1>
        <p className="hero-sub">Not just a meal. A warm piece of home, cooked from the heart<br />and served with care since 2007.</p>
        <div className="hero-actions">
          <a className="hero-cta" href="#menu">Explore menu</a>
          <a className="hero-link" href="#gallery">Plan a function</a>
        </div>
      </div>
    </section>
  );
}
