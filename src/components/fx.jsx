import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { hasFinePointer, prefersReducedMotion, useInView } from '../hooks';

/* ------------------------------------------------------------------ */
/* Custom cursor: dot + lagging ring. Any element with data-cursor="X" */
/* turns the ring into a labelled badge.                               */
/* ------------------------------------------------------------------ */
export function Cursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);

  useEffect(() => {
    if (!hasFinePointer()) return;
    const root = document.documentElement;
    root.classList.add('has-cursor');

    const dot = dotRef.current;
    const ring = ringRef.current;
    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx;
    let ry = my;
    let raf;
    let press = 1;

    // only trust real mouse/trackpad pointer events: synthetic or re-dispatched events
    // (clicks, focus changes, re-renders) can carry a stale spot and made the circle jump
    const real = (e) => e.isTrusted && (!e.pointerType || e.pointerType === 'mouse');
    const onMove = (e) => {
      if (!real(e)) return;
      mx = e.clientX;
      my = e.clientY;
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0) translate(-50%, -50%)`;
      ring.classList.remove('is-hidden');
      dot.classList.remove('is-hidden');
    };

    const onOver = (e) => {
      const target = e.target.closest ? e.target.closest('[data-cursor]') : null;
      const text = target ? target.getAttribute('data-cursor') : '';
      const interactive = e.target.closest ? e.target.closest('a, button, [role="button"]') : null;
      // no special hover badge: anything clickable or labelled just gets the bigger inverting circle
      ring.classList.toggle('is-link', Boolean(text) || Boolean(interactive));
    };

    // taps and clicks carry the true pointer spot: snap there, so a double-tap after
    // switching tabs (no mousemove in between) can't leave the circle somewhere stale
    const snap = (e) => {
      if (!real(e) || typeof e.clientX !== 'number') return;
      onMove(e);
      rx = mx;
      ry = my;
    };
    const onDown = (e) => {
      snap(e);
      ring.classList.add('is-press');
    };
    const onUp = (e) => {
      snap(e);
      ring.classList.remove('is-press');
    };
    // coming back to the tab: hide until the pointer reports where it really is
    const onBlur = () => onLeave();
    const onLeave = () => {
      ring.classList.add('is-hidden');
      dot.classList.add('is-hidden');
    };

    const loop = () => {
      rx += (mx - rx) * 0.32;
      ry += (my - ry) * 0.32;
      // the press shrink goes after the move, so it scales the circle's size only, never its position
      const k = ring.classList.contains('is-press') ? 0.75 : 1;
      press += (k - press) * 0.35;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%) scale(${press.toFixed(3)})`;
      raf = requestAnimationFrame(loop);
    };
    loop();

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseover', onOver);
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('blur', onBlur);
    document.documentElement.addEventListener('mouseleave', onLeave);

    return () => {
      cancelAnimationFrame(raf);
      root.classList.remove('has-cursor');
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseover', onOver);
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('pointerup', onUp, true);
      window.removeEventListener('blur', onBlur);
      document.documentElement.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return (
    <>
      <div className="cursor-dot is-hidden" ref={dotRef} aria-hidden="true" />
      <div className="cursor-ring is-hidden" ref={ringRef} aria-hidden="true" />
    </>
  );
}

/* Running SMPTE-style timecode (24fps) written straight to the DOM. */
export function Timecode({ className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    let raf;
    const start = performance.now();
    const pad = (n) => String(n).padStart(2, '0');
    const tick = () => {
      const t = (performance.now() - start) / 1000;
      const h = Math.floor(t / 3600);
      const m = Math.floor(t / 60) % 60;
      const s = Math.floor(t) % 60;
      const f = Math.floor((t % 1) * 24);
      if (ref.current) ref.current.textContent = `${pad(h)}:${pad(m)}:${pad(s)}:${pad(f)}`;
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, []);
  return <span ref={ref} className={`timecode ${className}`}>00:00:00:00</span>;
}

/* Pulls its child toward the cursor while hovered. */
export function Magnetic({ children, strength = 0.35, className = '' }) {
  const ref = useRef(null);
  const onMove = (e) => {
    const el = ref.current;
    if (!el || !hasFinePointer()) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - (r.left + r.width / 2)) * strength;
    const y = (e.clientY - (r.top + r.height / 2)) * strength;
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  };
  const onLeave = () => {
    if (ref.current) ref.current.style.transform = '';
  };
  return (
    <span ref={ref} className={`magnetic ${className}`} onMouseMove={onMove} onMouseLeave={onLeave}>
      {children}
    </span>
  );
}

/* Fades/slides its children in when scrolled into view. */
export function Reveal({ as: Tag = 'div', delay = 0, className = '', children, ...rest }) {
  const [ref, inView] = useInView({ threshold: 0.15 });
  return (
    <Tag
      ref={ref}
      className={`reveal ${inView ? 'is-in' : ''} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/**
 * Section title that comes in word by word: each word rises out from behind
 * a mask with a slight tilt, one after another, once the title is well on screen.
 */
export function RevealTitle({ as: Tag = 'h2', className = '', children }) {
  const [ref, inView] = useInView({ threshold: 0.2, rootMargin: '0px 0px -12% 0px' });
  let n = 0;
  const word = (content, key) => (
    <span className="tw" key={key}>
      <span className="tw-i" style={{ '--w': n++ }}>
        {content}
      </span>
    </span>
  );
  const parts = [];
  React.Children.toArray(children).forEach((child, ci) => {
    if (typeof child === 'string') {
      child.split(/(\s+)/).forEach((piece, pi) => {
        if (!piece) return;
        parts.push(/^\s+$/.test(piece) ? ' ' : word(piece, `${ci}-${pi}`));
      });
    } else {
      parts.push(word(child, `${ci}-el`));
    }
  });
  return (
    <Tag ref={ref} className={`title-in ${inView ? 'is-in' : ''} ${className}`}>
      {parts}
    </Tag>
  );
}

/* Letters swell in weight/width as the cursor gets near them. */
export function ProximityText({ text, className = '' }) {
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!hasFinePointer() || prefersReducedMotion()) return;
    const letters = Array.from(wrapRef.current.querySelectorAll('.px-letter'));
    let mx = -9999;
    let my = -9999;
    let raf = 0;

    const render = () => {
      raf = 0;
      letters.forEach((el) => {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const d = Math.hypot(mx - cx, my - cy);
        const k = Math.max(0, 1 - d / 420);
        const wght = 420 + 380 * k;
        const wdth = 78 + 22 * k;
        el.style.fontVariationSettings = `'wght' ${wght.toFixed(0)}, 'wdth' ${wdth.toFixed(1)}`;
        // colour blends from paper to the accent by distance, so the letters
        // around the cursor form a gradient: full accent at the centre, tints either side
        // measured in letter widths: full colour within half a letter, gone by ~2.5 letters
        const dn = d / Math.max(1, r.width);
        const c = Math.min(1, Math.max(0, (2.6 - dn) / 2.1));
        const pct = Math.round(c * c * (3 - 2 * c) * 100);
        el.style.color = pct > 0 ? `color-mix(in oklab, var(--accent) ${pct}%, var(--paper))` : '';
      });
    };

    const onMove = (e) => {
      mx = e.clientX;
      my = e.clientY;
      if (!raf) raf = requestAnimationFrame(render);
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <span ref={wrapRef} className={`px-text ${className}`} aria-label={text}>
      {text.split('').map((ch, i) => (
        <span key={i} className="px-letter" aria-hidden="true" style={{ '--i': i }}>
          {ch}
        </span>
      ))}
    </span>
  );
}

/* Cycles through words with a slot-machine slide. */
export function RotatingWord({ words, interval = 2000 }) {
  const [index, setIndex] = useState(0);
  const boxRef = useRef(null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % words.length), interval);
    return () => clearInterval(id);
  }, [words.length, interval]);
  // The box eases to the width of the current word, so there is never a gap
  // after short words and the sentence closes up smoothly.
  useLayoutEffect(() => {
    const box = boxRef.current;
    const item = box?.querySelectorAll('.rot-word-item')[index];
    if (!item) return;
    const size = () => { box.style.width = `${item.offsetWidth}px`; };
    size();
    const observer = new ResizeObserver(size);
    observer.observe(item);
    return () => observer.disconnect();
  }, [index]);
  return (
    <span className="rot-word" ref={boxRef}>
      {words.map((w, i) => (
        <span
          key={w}
          className={`rot-word-item ${i === index ? 'is-current' : ''} ${
            i === (index - 1 + words.length) % words.length ? 'is-prev' : ''
          }`}
          aria-hidden={i !== index}
        >
          {w}
        </span>
      ))}
    </span>
  );
}

/* Hover: letters hop in a wave and take the accent colour (CSS only, no layout change). */
export function ScrambleText({ text, className = '' }) {
  let i = 0;
  return (
    <span className={`scramble ${className}`} aria-label={text}>
      {text.split(' ').map((word, wi) => (
        <React.Fragment key={wi}>
          {wi > 0 && ' '}
          <span className="scr-word" aria-hidden="true">
            {word.split('').map((ch, ci) => (
              <span className="scr-ch" key={ci} style={{ '--i': i++ }}>
                {ch}
              </span>
            ))}
          </span>
        </React.Fragment>
      ))}
    </span>
  );
}

/* Count-up number once visible. */
export function Counter({ to, suffix = '', duration = 1600 }) {
  const [ref, inView] = useInView({ threshold: 0.4 });
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (prefersReducedMotion()) {
      setValue(to);
      return;
    }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      setValue(Math.round(to * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to, duration]);
  return (
    <span ref={ref}>
      {value}
      {suffix}
    </span>
  );
}

/* Global toast, triggered via toast() from hooks.js */
export function Toaster() {
  const [message, setMessage] = useState('');
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let timer;
    const onToast = (e) => {
      setMessage(e.detail);
      setVisible(true);
      clearTimeout(timer);
      timer = setTimeout(() => setVisible(false), 2200);
    };
    window.addEventListener('raun:toast', onToast);
    return () => {
      window.removeEventListener('raun:toast', onToast);
      clearTimeout(timer);
    };
  }, []);
  return (
    <div className={`toast ${visible ? 'is-visible' : ''}`} role="status" aria-live="polite">
      <span className="toast-dot" />
      {message}
    </div>
  );
}

/* Film-leader countdown shown once per browser session. */
export function Loader({ skipIntro }) {
  const [stage, setStage] = useState(() => {
    if (skipIntro || location.hash || prefersReducedMotion()) return 'done';
    try {
      if (sessionStorage.getItem('raun_intro_seen')) return 'done';
    } catch {
      /* storage blocked */
    }
    return 3;
  });

  useEffect(() => {
    if (stage === 'done') {
      document.documentElement.classList.remove('is-loading');
      // A shared link can arrive before React mounts its target or the intro unlocks scrolling.
      const target = document.getElementById(location.hash.slice(1));
      if (!target) return;
      const frame = requestAnimationFrame(() => {
        if (!window.scrollY) target.scrollIntoView({ behavior: 'instant', block: 'start' });
      });
      return () => cancelAnimationFrame(frame);
    }
    document.documentElement.classList.add('is-loading');
    const next = { 3: 2, 2: 1, 1: 'slate', slate: 'exit', exit: 'done' };
    const wait = { 3: 170, 2: 170, 1: 170, slate: 300, exit: 380 };
    const t = setTimeout(() => {
      if (next[stage] === 'done') {
        try {
          sessionStorage.setItem('raun_intro_seen', '1');
        } catch {
          /* storage blocked */
        }
      }
      setStage(next[stage]);
    }, wait[stage]);
    const dismiss = e => {
      if (['Escape', 'Enter', 'Tab', ' '].includes(e.key)) setStage('done');
    };
    window.addEventListener('keydown', dismiss);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', dismiss);
    };
  }, [stage]);

  if (stage === 'done') return null;

  const skip = () => {
    try {
      sessionStorage.setItem('raun_intro_seen', '1');
    } catch {
      /* storage blocked */
    }
    setStage('done');
  };

  return (
    <div className={`loader ${stage === 'exit' ? 'is-exit' : ''}`} onClick={skip} role="presentation">
      <div className="loader-crosshair" />
      {typeof stage === 'number' ? (
        <div className="loader-leader">
          <div className="loader-sweep" key={stage} />
          <span className="loader-num">{stage}</span>
        </div>
      ) : (
        <div className="loader-slate">
          <div className="slate-clapper" />
          <div className="slate-body">
            <div className="slate-row">
              <span>PROD.</span>
              <strong>RAUNAK CHHABRA</strong>
            </div>
            <div className="slate-row">
              <span>SCENE</span>
              <strong>PORTFOLIO</strong>
              <span>TAKE</span>
              <strong>26</strong>
            </div>
          </div>
        </div>
      )}
      <span className="loader-skip mono">CLICK TO SKIP</span>
    </div>
  );
}
