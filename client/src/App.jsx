import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Hero from './sections/Hero.jsx';
import SmartImage from './components/SmartImage.jsx';
import useSiteAnimations from './hooks/useSiteAnimations.js';

const occasions = [
  ['Weddings', 'Breakfast and dinner for the whole family and guests.', 'weddings.webp', 70],
  ['Family functions', 'Birthdays, baby showers and ear piercing ceremonies.', 'family-functions.webp', 76],
  ['Festivals', 'Pongal, Deepavali and temple events cooked in bulk.', 'festivals.jpg', 64],
  ['Housewarming', 'Fresh, hot food delivered to your doorstep in Madurai.', 'house-warming.webp', 72],
  ['Corporate events', 'Fresh meals prepared in bulk for meetings, teams and workplace events.', 'corporate-events.webp', 70],
  ['Temples & community events', 'Traditional meals for temple gatherings and community celebrations.', 'temples-community-events.webp', 74],
  ['Schools & college events', 'Crowd-friendly meals prepared for school and college functions.', 'schools-college-events.webp', 66],
  ['Any occasion', 'Tell us the date and the number of guests. We handle the rest.', 'any-occasion.webp', 70],
];

const isUnknownPath = () => {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  return pathname !== '/';
};

export default function App() {
  const rootRef = useRef(null);
  const [showNotFound, setShowNotFound] = useState(isUnknownPath);
  const [headerHidden, setHeaderHidden] = useState(() => !isUnknownPath());
  const [pastHero, setPastHero] = useState(false);
  const [loading, setLoading] = useState(() => !isUnknownPath());
  const [activeNav, setActiveNav] = useState('hero');
  const [navIndicator, setNavIndicator] = useState({ left: 0, width: 0 });
  const navRef = useRef(null);
  const [form, setForm] = useState({ name: '', phone: '', details: '', website: '' });
  const [status, setStatus] = useState({ type: '', text: '' });
  const [toast, setToast] = useState('');
  const [toastClosing, setToastClosing] = useState(false);
  const [sending, setSending] = useState(false);
  useSiteAnimations(rootRef, !showNotFound);

  useEffect(() => {
    if (showNotFound) {
      setHeaderHidden(false);
      setPastHero(false);
      return undefined;
    }
    let lastY = window.scrollY;
    const onScroll = () => {
      const currentY = window.scrollY;
      const hero = document.getElementById('hero');
      const heroLimit = hero ? Math.max(200, hero.offsetHeight - 80) : 400;
      const isPastHero = currentY > heroLimit;
      setPastHero(isPastHero);
      if (!isPastHero) {
        setHeaderHidden(true);
        lastY = currentY;
        return;
      }
      if (currentY - lastY >= 4) {
        setHeaderHidden(true);
        lastY = currentY;
      } else if (lastY - currentY >= 4) {
        setHeaderHidden(false);
        lastY = currentY;
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [showNotFound]);

  useEffect(() => {
    const onPopState = () => setShowNotFound(isUnknownPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const goHome = (hash = '') => {
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', `/${hash}`);
    } else if (hash) {
      window.history.replaceState({}, '', `/${hash}`);
    }
    setShowNotFound(false);
    if (hash) {
      requestAnimationFrame(() => {
        const target = document.querySelector(hash);
        if (target) {
          const top = target.getBoundingClientRect().top + window.scrollY;
          window.scrollTo({ top });
        }
      });
    } else {
      window.scrollTo({ top: 0 });
    }
  };

  useEffect(() => {
    if (!toast) return undefined;
    setToastClosing(false);
    const closeTimer = window.setTimeout(() => setToastClosing(true), 3900);
    const removeTimer = window.setTimeout(() => setToast(''), 4350);
    return () => {
      window.clearTimeout(closeTimer);
      window.clearTimeout(removeTimer);
    };
  }, [toast]);

  useEffect(() => {
    const sections = ['hero', 'story', 'hands', 'menu', 'gallery']
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActiveNav(visible.target.id);
    }, { threshold: 0, rootMargin: '-30% 0px -55% 0px' });
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const nav = navRef.current;
    const activeLink = nav?.querySelector(`[data-nav-target="${activeNav}"]`);
    if (!nav || !activeLink) return;
    setNavIndicator({ left: activeLink.offsetLeft, width: activeLink.offsetWidth });
  }, [activeNav]);

  useEffect(() => {
    if (!loading) return undefined;
    const counter = { value: 0 };
    const animation = gsap.to(counter, {
      value: 100,
      duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.15 : 1.2,
      ease: 'power2.inOut',
      onUpdate: () => {
        const label = document.querySelector('#pct');
        if (label) label.textContent = `${String(Math.round(counter.value)).padStart(3, '0')}%`;
      },
      onComplete: () => gsap.to('#loader', {
        yPercent: -100, duration: 0.6, ease: 'power3.inOut', onComplete: () => {
          setLoading(false);
          ScrollTrigger.refresh();
        }
      }),
    });
    return () => animation.kill();
  }, [loading]);

  const updateField = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const submitEnquiry = async (event) => {
    event.preventDefault();
    setSending(true);
    setStatus({ type: '', text: '' });
    try {
      const response = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const responseText = await response.text();
      let result = {};
      if (responseText.trim()) {
        try {
          result = JSON.parse(responseText);
        } catch {
          if (response.ok) throw new Error('The enquiry service returned an unexpected response. Please try again.');
        }
      }
      if (!response.ok) {
        throw new Error(result.message || `We could not send your enquiry (error ${response.status}). Please try again.`);
      }
      setStatus({ type: '', text: '' });
      setToast(result.message || 'Your enquiry has been sent.');
      setForm({ name: '', phone: '', details: '', website: '' });
    } catch (error) {
      setStatus({ type: 'error', text: error.message || 'Email service is unavailable. Please try again later.' });
    } finally {
      setSending(false);
    }
  };

  return (
    <div ref={rootRef}>
      {loading && (
        <div id="loader" aria-hidden="true">
          <div className="loader-inner">
            <span id="pct">000%</span>
            <small>Serving hot, please wait</small>
          </div>
        </div>
      )}
      {toast && <div className={`success-toast${toastClosing ? ' is-closing' : ''}`} role="status" aria-live="polite"><span className="success-toast-check" aria-hidden="true">✓</span>{toast}</div>}
      <header className={headerHidden ? 'is-hidden' : ''}>
        <div className="header-inner">
          <a className="brand-lockup" href="#hero" onClick={(event) => { if (showNotFound) { event.preventDefault(); goHome(); } }}>
            <span className="brand-seal" aria-hidden="true">அ</span>
            <span className="brand-copy">
              <b>Annapoorani Mess</b>
            </span>
          </a>
          <nav ref={navRef} aria-label="Main navigation">
            {!showNotFound && (
              <span className="nav-indicator" aria-hidden="true" style={{ transform: `translateX(${navIndicator.left}px)`, width: navIndicator.width }} />
            )}
            <a data-nav-target="hero" onClick={(event) => { setActiveNav('hero'); if (showNotFound) { event.preventDefault(); goHome(); } }} aria-current={!showNotFound && activeNav === 'hero' ? 'location' : undefined} className={!showNotFound && activeNav === 'hero' ? 'is-current' : ''} href="#hero">Home</a>
            <a data-nav-target="story" onClick={(event) => { setActiveNav('story'); if (showNotFound) { event.preventDefault(); goHome('#story'); } }} aria-current={!showNotFound && activeNav === 'story' ? 'location' : undefined} className={!showNotFound && activeNav === 'story' ? 'is-current' : ''} href="#story">About</a>
            <a data-nav-target="hands" onClick={(event) => { setActiveNav('hands'); if (showNotFound) { event.preventDefault(); goHome('#hands'); } }} aria-current={!showNotFound && activeNav === 'hands' ? 'location' : undefined} className={!showNotFound && activeNav === 'hands' ? 'is-current' : ''} href="#hands">Our cooks</a>
            <a data-nav-target="menu" onClick={(event) => { setActiveNav('menu'); if (showNotFound) { event.preventDefault(); goHome('#menu'); } }} aria-current={!showNotFound && activeNav === 'menu' ? 'location' : undefined} className={!showNotFound && activeNav === 'menu' ? 'is-current' : ''} href="#menu">Menu</a>
            <a data-nav-target="gallery" onClick={(event) => { setActiveNav('gallery'); if (showNotFound) { event.preventDefault(); goHome('#gallery'); } }} aria-current={!showNotFound && activeNav === 'gallery' ? 'location' : undefined} className={!showNotFound && activeNav === 'gallery' ? 'is-current' : ''} href="#gallery">Functions</a>
          </nav>
          <div className="header-actions">
            <a className="nav-order" href="#order" onClick={(event) => { if (showNotFound) { event.preventDefault(); goHome('#order'); } }}>Order</a>
          </div>
        </div>
      </header>
      {showNotFound ? (
        <main className="not-found-page">
          <div className="wrap not-found-inner">
            <p className="section-kicker"><span aria-hidden="true" /> ERROR 404 · PAGE NOT FOUND</p>
            <p className="not-found-code" aria-hidden="true">404</p>
            <h1>This plate isn’t <em>on the table.</em></h1>
            <p className="not-found-copy">The page you’re looking for may have moved or doesn’t exist. Head back to our kitchen for today’s menu, timings, or function catering enquiries.</p>
            <div className="not-found-actions">
              <button type="button" className="hero-cta" onClick={() => goHome()}>Back to home</button>
              <a className="hero-link" href="#menu" onClick={(event) => { event.preventDefault(); goHome('#menu'); }}>Explore menu</a>
            </div>
          </div>
        </main>
      ) : (
        <main>
          <Hero />
          <section id="story">
            <div className="wrap">
              <div className="story-copy">
                <p className="big" data-split>Food cooked the way it is at home, every morning and every night.</p>
                <p className="small">Annapoorani Mess is a small Chettinad-style hotel in Madurai. We open for breakfast and dinner, and we cook only what a family would sit down to eat: soft idlies, crisp dosas, hot poori, pongal and chapathi. Our well-trained chefs also cook in bulk for weddings, functions and every kind of occasion.</p>
              </div>
              <div className="owner-frame">
                <figure className="owner-photo">
                  <div className="photo-crop">
                    <SmartImage src="/images/mess-owner.png" alt="Placeholder for a portrait of the owner of Annapoorani Mess" loading="lazy" decoding="async" />
                    <span className="owner-name">Ramakrishnan</span>
                  </div>
                  <figcaption>THE OWNER · ANNAPOORANI MESS</figcaption>
                </figure>
              </div>
            </div>
          </section>
          <section id="hands" aria-labelledby="hands-title">
            <div className="hands-inner">
              <div className="hands-copy">
                <p className="section-kicker">MADE WITH CARE, EVERY DAY</p>
                <h2 id="hands-title">
                  <span className="hands-title-line"><span>The Hands Behind</span></span>
                  <span className="hands-title-line"><span><em>the Taste</em></span></span>
                </h2>
                <p className="hands-lead">At the heart of Annapoorani Mess are two women who bring the warmth of home to every meal.</p>
                <p className="hands-body">Together, they prepare authentic Chettinad-style food with the care and comfort of a home kitchen. From breakfast favourites to homely dinners, each dish is made fresh and served with the flavours Madurai knows and loves.</p>
                <div className="hands-signoff"><span>அன்புடன்</span><i aria-hidden="true" /><small>With love, from our kitchen</small></div>
              </div>
              <div className="hands-photo-grid" aria-label="The two cooks at Annapoorani Mess">
                <figure className="hands-photo">
                  <div className="photo-crop">
                    <SmartImage src="/images/cook-01.jpg" alt="Placeholder for the first cook's portrait" loading="lazy" decoding="async" />
                    <span className="cook-name">Kala</span>
                  </div>
                </figure>
                <figure className="hands-photo">
                  <div className="photo-crop">
                    <SmartImage src="/images/cook-02.jpg" alt="Placeholder for the second cook's portrait" loading="lazy" decoding="async" />
                    <span className="cook-name">Jaya</span>
                  </div>
                </figure>
              </div>
            </div>
          </section>
          <section id="menu">
            <div className="wrap">
              <h2 className="menu-heading">
                <span className="menu-title-mask"><span className="menu-title-first">Two meals a day.</span></span>
                <span className="menu-title-mask menu-title-second"><em><span className="menu-title-word">fresh</span>{' '}<span className="menu-title-word">each</span>{' '}<span className="menu-title-word">time.</span></em></span>
              </h2>
              <div className="meals">
                <Meal title="Breakfast" hours="7:45 AM – 10:30 AM" image="breakfast.png"
                  items={[["Idly", "Steamed rice-lentil cakes with hot sambar & chutneys."], ["Dosa", "Crisp golden crepe roasted fresh off the griddle."], ["Poori", "Puffed whole-wheat bread with spiced potato masala."], ["Pongal", "Ghee rice & moong dal tempered with whole pepper."]]} />
                <Meal title="Dinner" hours="7:45 PM – 10:30 PM" image="dinner.png"
                  items={[["Idly", "Soft evening batch steamed to order with sambar."], ["Dosa", "Crisp tiffin dosa with coconut & tomato chutneys."], ["Chapathi", "Hand-rolled whole-wheat flatbread served warm with homestyle vegetable kurma."]]} />
              </div>
            </div>
          </section>
          <section id="years">
            <div className="wrap">
              <div className="year-story">
                <p className="year-eyebrow">19 years of consistent taste</p>
                <div className="odo" id="odo" aria-label="Year counter" />
                <p className="year-since">Serving since 2007</p>
                <div id="cap" className="year-caption-window" aria-live="polite">
                  <div className="year-caption-strip">
                    <p className="year-caption-item">2007. Annapoorani Mess opens its doors in Madurai.</p>
                    <p className="year-caption-item">Morning and night, idly, dosa and homely Chettinad food, made fresh every day.</p>
                    <p className="year-caption-item">Our trained chefs cook for weddings, functions and every occasion.</p>
                    <p className="year-caption-item">19 years on, still home-style food, still served with care.</p>
                  </div>
                </div>
                <div className="year-timeline" aria-label="Annapoorani Mess timeline, 2007 to 2027">
                  <div className="timeline-run">
                    <div className="timeline-rail" />
                    <div className="timeline-progress" id="timeline-progress" />
                    <div
                      className="timeline-marker"
                      id="timeline-marker"
                      role="slider"
                      tabIndex={0}
                      aria-label="Timeline year"
                      aria-valuemin={2007}
                      aria-valuemax={2027}
                      aria-valuenow={2007}
                    >
                      <svg viewBox="0 0 24 24" focusable="false"><path d="M12 22s7-7.02 7-13a7 7 0 1 0-14 0c0 5.98 7 13 7 13Z" /><circle cx="12" cy="9" r="2.5" /></svg>
                    </div>
                    {[
                      ['2007', '2007'],
                      ['2014', '2014'],
                      ['2020', '2020'],
                      ['2027', '2027'],
                    ].map(([year, label], index) => <div
                      className={`timeline-point${index === 0 ? ' timeline-point-start' : ''}${index === 3 ? ' timeline-point-end' : ''}`}
                      key={year}
                      style={{ '--milestone-position': `${(index / 3) * 100}%` }}
                    >
                      <span className="timeline-dot" />
                      <span className={`timeline-label${year === '2027' ? ' timeline-label-end' : ''}`}>
                        {label}
                        {year === '2027' && <span className="timeline-continuing">— Continuing</span>}
                      </span>
                    </div>)}
                  </div>
                </div>
              </div>
              <div className="year-image-frame" aria-hidden="true">
                <div className="year-image-stage">
                  {Array.from({ length: 19 }, (_, index) => 2007 + index).map((year, index) => (
                    <div className="year-image-layer" data-year={year} key={year}>
                      <div className="year-image-placeholder">YEAR-{year}.JPG</div>
                      <SmartImage
                        src={`/images/years/year-${year}.jpg`}
                        alt=""
                        loading={index === 0 ? 'eager' : 'lazy'}
                        decoding="async"
                        onError={(event) => { event.currentTarget.style.visibility = 'hidden'; }}
                      />
                    </div>
                  ))}
                </div>
                <p className="year-image-title">The journey</p>
              </div>
            </div>
          </section>
          <section id="gallery">
            <div className="gallery-stage">
              <div className="gallery-head">
                <h2>Bulk orders for<br /><em>every occasion.</em></h2>
                <p className="lead">We prepare and deliver food in large quantities, cooked by our own chefs.</p>
              </div>
              <div className="track" id="track">
                {occasions.map(([title, description, image, parallax, hasImage = true]) => (
                  <article className="occ" key={title} data-parallax={parallax}>
                    {hasImage ? (
                      <div className="occ-media">
                        <SmartImage src={`/images/functions/${image}`} alt="" loading="lazy" decoding="async" />
                      </div>
                    ) : (
                      <div className="occ-media occ-placeholder" aria-label={`Image placeholder for ${title}`}>
                        <span>{image}.jpg</span>
                      </div>
                    )}
                    <div className="occ-copy"><b>{title}</b><span>{description}</span></div>
                  </article>
                ))}
              </div>
            </div>
          </section>
          <footer id="order">
            <div className="order-band">
              <div className="wrap order-grid">
                <div className="order-copy">
                  <h2 className="order-title">
                    <span className="order-title-mask"><span>Planning a</span></span>
                    <span className="order-title-mask"><em><span>function?</span></em></span>
                  </h2>
                  <p className="lead">Send us the date, the number of guests and the dishes you want. We will confirm the order with you.</p>
                </div>
                <div className="order-form-wrap">
                  <form className="row" onSubmit={submitEnquiry}>
                    <div className="form-surface-reveal" aria-hidden="true" />
                    <svg className="form-frame-svg" aria-hidden="true" focusable="false" preserveAspectRatio="none">
                      <rect className="form-frame-path" x="0.5" y="0.5" width="calc(100% - 1px)" height="calc(100% - 1px)" rx="16" />
                    </svg>
                    <label className="order-field">
                      <input name="name" type="text" placeholder="Your name" aria-label="Your name" autoComplete="name" required maxLength="100" value={form.name} onChange={updateField} />
                      <span className="input-border-draw" aria-hidden="true" />
                    </label>
                    <label className="order-field">
                      <input name="phone" type="tel" placeholder="Phone number" aria-label="Phone number" autoComplete="tel" required maxLength="30" value={form.phone} onChange={updateField} />
                      <span className="input-border-draw" aria-hidden="true" />
                    </label>
                    <label className="order-field order-field-textarea">
                      <textarea name="details" placeholder="Date, number of guests, dishes" aria-label="Order details" maxLength="3000" value={form.details} onChange={updateField} />
                      <svg className="textarea-frame-svg" aria-hidden="true" focusable="false" preserveAspectRatio="none">
                        <rect className="textarea-frame-path" x="0.5" y="0.5" width="calc(100% - 1px)" height="calc(100% - 1px)" rx="12" />
                      </svg>
                    </label>
                    <label className="honeypot" aria-hidden="true">Website<input name="website" tabIndex="-1" autoComplete="off" value={form.website} onChange={updateField} /></label>
                    <div className="form-footer">
                      <button type="submit" disabled={sending}>{sending ? 'Sending…' : 'Send enquiry'}</button>
                      <div id="msg" className={status.type} role="status" aria-live="polite">{status.text}</div>
                    </div>
                  </form>
                </div>
              </div>
            </div>
            <div className="wrap footer-wrap">
              <div className="footer-card">
                <div className="footer-card-top">
                  <div className="footer-brand">
                    <a href="#hero" className="footer-brand-lockup">
                      <span className="brand-seal footer-seal" aria-hidden="true">அ</span>
                      <span className="footer-brand-text">
                        <b>Annapoorani Mess</b>
                        <small>CHETTINAD DINING &amp; CATERING · MADURAI</small>
                      </span>
                    </a>
                    <p className="footer-tagline">Homely Chettinad breakfast, comforting evening dinner, and trusted family function catering in Vilangudi, Madurai.</p>
                  </div>
                  <div className="footer-actions">
                    <div className="footer-contact">
                      <PhoneIcon />
                      <span>Contact: <a className="footer-phone" href="tel:+919442039938">94420 39938</a></span>
                    </div>
                    <a
                      className="footer-direction-btn"
                      href="https://maps.app.goo.gl/YGHp1s1JAdcjUet59"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <PinIcon />
                      <span>Get direction</span>
                    </a>
                  </div>
                </div>
                <div className="footer-bottom">
                  <small>© 2027 Annapoorani Mess. Serving Madurai since 2007.</small>
                  <span className="footer-credit">
                    Designed &amp; Developed by{' '}
                    <a
                      className="footer-credit-btn"
                      href="https://krishnakumarb-dev.vercel.app/"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Krishna Kumar
                    </a>
                  </span>
                </div>
              </div>
            </div>
          </footer>
        </main>
      )}
      {!showNotFound && (
        <a
          href="#hero"
          className={`back-to-top${pastHero ? ' is-visible' : ''}`}
          aria-label="Back to top"
          tabIndex={pastHero ? 0 : -1}
        >
          <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
            <path d="M8 13V3.5M4 7.25 8 3.25l4 4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      )}
    </div>
  );
}

function PhoneIcon() {
  return (
    <svg className="footer-icon" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M3.2 2.5h2.2l1 2.8-1.3 1a9.2 9.2 0 0 0 4.6 4.6l1-1.3 2.8 1v2.2a1.2 1.2 0 0 1-1.3 1.2A10.7 10.7 0 0 1 2 3.8a1.2 1.2 0 0 1 1.2-1.3Z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M8 14s4.5-4.4 4.5-8a4.5 4.5 0 1 0-9 0c0 3.6 4.5 8 4.5 8Z" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="8" cy="6" r="1.5" />
    </svg>
  );
}

function Meal({ title, hours, image, items }) {
  return (
    <article className="meal">
      <div className="meal-photo-placeholder" aria-label={`${title} image placeholder`}>
        <SmartImage className="meal-photo" src={`/images/menu/${image}`} alt="" loading="lazy" decoding="async" onLoad={(event) => { event.currentTarget.nextElementSibling.hidden = true; }} onError={(event) => { event.currentTarget.hidden = true; }} />
        <span className="meal-photo-filename">{image}</span>
        <div className="meal-head">
          <div className="meal-title-mask"><h3>{title}</h3></div>
          <span className="meal-hours">
            <strong>{hours}</strong>
          </span>
        </div>
      </div>
      <ul>{items.map(([name, description]) => <li key={name}><span className="dish-name">{name}</span><span className="dish-description">{description}</span></li>)}</ul>
    </article>
  );
}
