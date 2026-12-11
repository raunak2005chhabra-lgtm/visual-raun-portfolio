import React, { useRef, useState } from 'react';
import { Rewind } from 'lucide-react';
import { CONTACT_INFO } from '../data/experience';
import { prefersReducedMotion } from '../hooks';
import { getLenis } from '../lenis';
import { startRewindSound } from '../rewindSound';

export function Footer() {
  const [rewinding, setRewinding] = useState(false);
  const busy = useRef(false);

  // Rewind: our own eased scroll back to the top, with a tape-rewind sound.
  // - It drives the scroll itself on a timer (animation frames can be paused by the
  //   browser, which once left it hanging) and tells Lenis each position, so the
  //   two never fight.
  // - While it runs, wheel / touch / keyboard scrolling is blocked: before, the tail
  //   of a trackpad flick hijacked it and dragged the page back down.
  // - It always ends exactly at the top and always clears the overlay.
  const rewind = () => {
    if (busy.current) return;
    const startY = window.scrollY;
    if (startY <= 1) return;
    const lenis = getLenis();
    const root = document.documentElement;
    const jump = (y) => {
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
      else {
        root.style.scrollBehavior = 'auto';
        window.scrollTo(0, y);
      }
    };
    if (prefersReducedMotion()) {
      jump(0);
      return;
    }

    busy.current = true;
    setRewinding(true);
    jump(startY); // cancels any glide still running from the user's last scroll

    const block = (e) => {
      if (e.cancelable) e.preventDefault();
      e.stopImmediatePropagation();
    };
    const SCROLL_KEYS = new Set([' ', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End']);
    const blockKeys = (e) => {
      if (SCROLL_KEYS.has(e.key)) block(e);
    };
    window.addEventListener('wheel', block, { capture: true, passive: false });
    window.addEventListener('touchmove', block, { capture: true, passive: false });
    window.addEventListener('keydown', blockKeys, { capture: true });

    const sound = startRewindSound();
    const duration = Math.min(2400, 1100 + startY * 0.09);
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // winds up, slows into the top
    const speedAt = (t) => (t < 0.5 ? 12 * t * t : 3 * Math.pow(-2 * t + 2, 2)) / 3; // ease's slope, 0..1
    const t0 = performance.now();
    let timer = 0;
    let safety = 0;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      clearInterval(timer);
      clearTimeout(safety);
      jump(0);
      sound.stop();
      window.removeEventListener('wheel', block, { capture: true });
      window.removeEventListener('touchmove', block, { capture: true });
      window.removeEventListener('keydown', blockKeys, { capture: true });
      // land exactly at the top even if a late layout shift nudged the page
      setTimeout(() => {
        if (window.scrollY > 0) jump(0);
        root.style.scrollBehavior = '';
      }, 80);
      busy.current = false;
      setRewinding(false);
    };
    timer = setInterval(() => {
      const t = Math.min(1, (performance.now() - t0) / duration);
      jump(Math.round(startY * (1 - ease(t))));
      sound.setSpeed(speedAt(t) * Math.min(1, startY / 6000 + 0.35));
      if (t >= 1) finish();
    }, 16);
    safety = setTimeout(finish, duration + 1000); // whatever happens to the timer
  };

  return (
    <footer className="footer">
      <div className="container">
        {/* outline that follows only the outer edge of each letter (a text stroke also traces the
            font's overlapping inner shapes, which showed up as crossing lines) */}
        <svg width="0" height="0" className="sr-only" aria-hidden="true" focusable="false">
          <filter id="letterOutline" x="-10%" y="-10%" width="120%" height="120%">
            <feMorphology in="SourceAlpha" operator="dilate" radius="1.5" result="grown" />
            <feComposite in="grown" in2="SourceAlpha" operator="out" result="ring" />
            <feFlood floodColor="rgb(243, 240, 232)" floodOpacity="0.32" />
            <feComposite in2="ring" operator="in" />
          </filter>
        </svg>
        <div className="footer-giant" aria-label="RAUN">
          {'RAUN'.split('').map((ch, i) => (
            <span key={i} className="footer-letter" aria-hidden="true">
              {ch}
            </span>
          ))}
        </div>

        <div className="footer-row">
          <span className="mono">© {new Date().getFullYear()} Raunak Chhabra</span>
          <span className="mono footer-hint">
            Tip: press <kbd>L</kbd> to change the grade
          </span>
          <div className="footer-links mono">
            <a href={CONTACT_INFO.instagramUrl} target="_blank" rel="noopener noreferrer">
              Instagram
            </a>
            <a href={CONTACT_INFO.linkedinUrl} target="_blank" rel="noopener noreferrer">
              LinkedIn
            </a>
          </div>
          <button type="button" className="rewind-btn mono" onClick={rewind} data-cursor="◀◀ REWIND">
            <Rewind size={16} /> Rewind to start
          </button>
        </div>
      </div>

      <div className={`rewind-overlay ${rewinding ? 'is-on' : ''}`} aria-hidden="true">
        <span className="mono">◀◀ REWIND</span>
      </div>
    </footer>
  );
}
