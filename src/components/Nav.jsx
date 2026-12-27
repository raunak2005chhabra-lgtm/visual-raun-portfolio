import React, { useEffect, useRef, useState } from 'react';
import { Timecode } from './fx';
import { LUTS } from '../data/luts';
import { hasFinePointer } from '../hooks';


const LINKS = [
  { id: 'work', label: 'Work' },
  { id: 'services', label: 'Services' },
  { id: 'experience', label: 'Experience' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
];

export function Nav({ lut, onCycleLut }) {
  const [active, setActive] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const barRef = useRef(null);

  // Highlight the section currently in the middle of the screen
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    ['top', 'intro', ...LINKS.map((l) => l.id)].forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  // Scroll progress "playhead" + compact nav state
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      if (barRef.current) barRef.current.style.setProperty('--p', p.toFixed(4));
      setScrolled(window.scrollY > 40);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('menu-open', menuOpen);
    if (!menuOpen) return;
    const close = e => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        document.querySelector('.burger')?.focus();
      }
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [menuOpen]);

  const currentLut = LUTS.find((l) => l.id === lut) || LUTS[0];

  return (
    <>
      <div className="scroll-playhead" ref={barRef} aria-hidden="true">
        <span className="scroll-playhead-fill" />
        <span className="scroll-playhead-head" />
      </div>

      <header className={`nav ${scrolled ? 'is-scrolled' : ''}`}>
        <a href="#top" className="nav-logo" data-cursor="TOP ↑" onClick={() => setMenuOpen(false)}>
          <span className="rec-dot" />
          <span>
            VISUAL<span className="nav-logo-dim">RAUN</span>
          </span>
        </a>

        <nav className="nav-links" aria-label="Primary">
          {LINKS.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              className={`nav-link ${active === link.id ? 'is-active' : ''}`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="nav-tools">
          <span className="nav-tc mono" aria-hidden="true">
            <span className="rec-label">REC</span>
            <Timecode />
          </span>
          <div className="lut-wrap">
            <button
              type="button"
              className="lut-btn mono"
              onClick={onCycleLut}
              data-cursor="CHANGE LOOK"
              aria-label={`Change the look (shortcut: L). Current: ${currentLut.label}`}
            >
              <span className="lut-swatch" />
              <span className="lut-name">{currentLut.label}</span>
              <kbd className="lut-key">L</kbd>
            </button>
            <span className="lut-tip mono" aria-hidden="true">
              {hasFinePointer() ? (
                <>
                  Press <kbd>L</kbd> to change the look
                </>
              ) : (
                'Tap to change the look'
              )}
            </span>
          </div>
          <button
            type="button"
            className={`burger ${menuOpen ? 'is-open' : ''}`}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span />
            <span />
          </button>
        </div>
      </header>

      <div id="mobile-menu" className={`mobile-menu ${menuOpen ? 'is-open' : ''}`} aria-hidden={!menuOpen}>
        {LINKS.map((link, i) => (
          <a
            key={link.id}
            href={`#${link.id}`}
            className="mobile-link"
            style={{ transitionDelay: menuOpen ? `${80 + i * 60}ms` : '0ms' }}
            onClick={() => setMenuOpen(false)}
            tabIndex={menuOpen ? 0 : -1}
          >
            <span className="mono">0{i + 1}</span>
            {link.label}
          </a>
        ))}
      </div>
    </>
  );
}
