import React, { useEffect, useRef } from 'react';
import { drawFilm } from './filmStrip';
import { useInView } from '../hooks';

const SEGMENTS = 12;
const HUB_TEETH = [0, 60, 120, 180, 240, 300];
const SPOOL_L = { cx: 140, cy: 132 };
const SPOOL_R = { cx: 260, cy: 132 };
const R_MIN = 19;
const R_MAX = 50;
const REACH = [
  { to: 500, unit: 'K', suffix: '+', label: 'Video views' },
  { to: 100, suffix: '+', label: 'Pieces delivered' },
];
const MILESTONES = [
  { to: 100, suffix: '+', label: 'Students taught', detail: 'Video editing workshops' },
  { to: 40, suffix: '+', label: 'Team members led', detail: 'Media Club' },
];
// Reuse the card posters and individual cells in the How I work strip.
const STILLS = [
  ['three-guys'], ['weight-of-silence'], ['cooking-montage'], ['the-weight-we-carry'],
  ['process-strip', 11], ['process-strip', 3], ['aditya'], ['chilli-collection'],
  ['process-strip', 8], ['process-strip', 2], ['where-memories-linger'],
];

const clamp01 = v => Math.min(1, Math.max(0, v));

function TapeDeck() {
  const [deckRef, near] = useInView({ threshold: 0, rootMargin: '400px' });
  const strip = useRef(null);
  const tapeLRef = useRef(null);
  const tapeRRef = useRef(null);
  const hubLRef = useRef(null);
  const hubRRef = useRef(null);
  const counterRef = useRef(null);
  const vuLRef = useRef(null);
  const vuRRef = useRef(null);

  useEffect(() => {
    if (!near) return;
    const deck = deckRef.current;
    const canvas = strip.current;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    let last = 0;
    let decay;
    let active = false;
    const meter = (el, level) => {
      const lit = Math.round(level * SEGMENTS);
      Array.from(el.children).forEach((seg, i) => seg.classList.toggle('is-on', i < lit));
    };
    const refresh = () => {
      frame = 0;
      const box = deck.getBoundingClientRect();
      const p = reduced.matches ? 0.55 : clamp01((innerHeight - box.top) / (innerHeight + box.height));
      drawFilm(canvas, stills, p);
      // Wind the same area of tape off one reel and onto the other.
      const radius = fraction => Math.sqrt(R_MIN ** 2 + fraction * (R_MAX ** 2 - R_MIN ** 2));
      const left = radius(1 - p);
      const right = radius(p);
      tapeLRef.current.setAttribute('r', left);
      tapeRRef.current.setAttribute('r', right);
      hubLRef.current.setAttribute('transform', `rotate(${(left - R_MAX) * 50} ${SPOOL_L.cx} ${SPOOL_L.cy})`);
      hubRRef.current.setAttribute('transform', `rotate(${(R_MIN - right) * 50} ${SPOOL_R.cx} ${SPOOL_R.cy})`);
      counterRef.current.textContent = String(Math.round(999 * p)).padStart(3, '0');
      const energy = reduced.matches ? 0 : Math.min(1, Math.abs(p - last) * 145);
      last = p;
      if (energy) {
        meter(vuLRef.current, 0.25 + energy * 0.7);
        meter(vuRRef.current, 0.16 + energy * 0.63);
        clearTimeout(decay);
        decay = setTimeout(() => {
          meter(vuLRef.current, 0);
          meter(vuRRef.current, 0);
        }, 165);
      }
    };
    const schedule = () => {
      if (!frame && active) frame = requestAnimationFrame(refresh);
    };
    const images = new Map();
    const stills = STILLS.map(([id, tile]) => {
      if (!images.has(id)) {
        const img = new Image();
        img.onload = schedule;
        img.src = '/videos/previews/' + id + '.jpg';
        images.set(id, img);
      }
      return { image: images.get(id), column: tile ?? 0, columns: tile === undefined ? 1 : 12 };
    });
    const resize = new ResizeObserver(() => {
      const density = Math.min(devicePixelRatio, 2);
      const width = Math.round(canvas.clientWidth * density);
      const height = Math.round(canvas.clientHeight * density);
      if (canvas.width === width && canvas.height === height) return;
      canvas.width = width;
      canvas.height = height;
      // Changing the backing size clears the strip. Repaint before the next frame.
      if (active) {
        cancelAnimationFrame(frame);
        refresh();
      }
    });
    const visible = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      schedule();
    });
    visible.observe(deck);
    resize.observe(canvas);
    const onScroll = () => { if (!reduced.matches) schedule(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    reduced.addEventListener('change', schedule);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(decay);
      visible.disconnect();
      resize.disconnect();
      window.removeEventListener('scroll', onScroll);
      reduced.removeEventListener('change', schedule);
      images.forEach(img => { img.onload = null; });
    };
  }, [near, deckRef]);

  const hub = (ref, { cx, cy }) => (
    <g ref={ref}>
      <circle cx={cx} cy={cy} r="15" className="cs-hub" />
      <circle cx={cx} cy={cy} r="7" className="cs-hub-hole" />
      {HUB_TEETH.map((a) => (
        <rect key={a} x={cx - 2} y={cy - 13} width="4" height="5" rx="1" className="cs-hub-hole" transform={`rotate(${a} ${cx} ${cy})`} />
      ))}
    </g>
  );

  return (
    <div className="tape-rig" aria-hidden="true">
      <canvas className="tape-strip graded" ref={strip} />
      <div className="deck" ref={deckRef}>
        <div className="deck-top mono">
          <span>RAUN–26<span className="deck-model"> · Stereo cassette deck</span></span>
          <span className="deck-led is-on" />
        </div>
        <div className="deck-bay">
          <svg viewBox="0 0 400 256" className="cassette">
            <defs>
              <linearGradient id="csShell" x1="0" y1="0" x2="0.85" y2="1">
                <stop stopColor="#424247" />
                <stop offset=".44" stopColor="#242429" />
                <stop offset="1" stopColor="#151518" />
              </linearGradient>
              <linearGradient id="csGlass" x1="0" y1="0" x2="0.24" y2="1">
                <stop stopColor="#fff" stopOpacity=".16" />
                <stop offset=".48" stopColor="#fff" stopOpacity=".02" />
                <stop offset=".49" stopColor="#fff" stopOpacity="0" />
                <stop offset="1" stopColor="#fff" stopOpacity=".04" />
              </linearGradient>
              <pattern id="csRibs" width="5" height="5" patternUnits="userSpaceOnUse">
                <rect width="5" height="1.5" fill="#fff" opacity=".10" />
              </pattern>
              <clipPath id="csWindow">
                <rect x="72" y="94" width="256" height="76" rx="38" />
              </clipPath>
            </defs>
            <rect x="8" y="8" width="384" height="240" rx="18" className="cs-body" />
            {[[26, 26], [374, 26], [26, 230], [374, 230]].map(([x, y]) => (
              <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${x+y})`}>
                <circle r="5" className="cs-screw" />
                <path d="M-3 0h6M0 -3v6" stroke="#101013" strokeWidth="1.8" />
              </g>
            ))}
            <rect x="28" y="197" width="344" height="44" fill="url(#csRibs)" />
            <rect x="34" y="24" width="332" height="164" rx="10" className="cs-label" />
            <rect x="34" y="24" width="332" height="30" rx="10" className="cs-label-strip" />
            <rect x="34" y="44" width="332" height="10" className="cs-label-strip" />
            <text x="50" y="44" className="cs-small">SIDE A</text>
            <text x="350" y="44" className="cs-small" textAnchor="end">C-60</text>
            <text x="200" y="82" className="cs-title" textAnchor="middle">RAUN · SHOWREEL ’26</text>
            <rect x="72" y="94" width="256" height="76" rx="38" className="cs-window" />
            <g clipPath="url(#csWindow)">
              <circle ref={tapeLRef} cx={SPOOL_L.cx} cy={SPOOL_L.cy} r={R_MAX} className="cs-tape" />
              <circle ref={tapeRRef} cx={SPOOL_R.cx} cy={SPOOL_R.cy} r={R_MIN} className="cs-tape" />
            </g>
            {hub(hubLRef, SPOOL_L)}
            {hub(hubRRef, SPOOL_R)}
            <path d="M108 248 L128 206 L272 206 L292 248 Z" className="cs-bottom" />
            <circle cx="160" cy="228" r="6" className="cs-hub-hole" />
            <circle cx="240" cy="228" r="6" className="cs-hub-hole" />
            <rect x="8" y="8" width="384" height="240" rx="18" fill="url(#csGlass)" />
          </svg>
        </div>
        <div className="deck-row">
          <div className="deck-counter">
            <span className="mono">Counter</span>
            <strong ref={counterRef}>000</strong>
          </div>
          <div className="deck-vu">
            {[['L', vuLRef], ['R', vuRRef]].map(([ch, ref]) => (
              <div className="vu-row" key={ch}>
                <span className="mono">{ch}</span>
                <div className="vu-meter" ref={ref}>
                  {Array.from({ length: SEGMENTS }, (_, i) => (
                    <span key={i} className={i >= SEGMENTS - 3 ? 'is-peak' : ''} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// Counts settle once on entry. The final values stay available to assistive
// technology and never count backwards when someone scrolls back up.
function Metrics({ items, className }) {
  const [ref, visible] = useInView({ threshold: 0.1 });
  useEffect(() => {
    if (!visible || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const values = ref.current.querySelectorAll('.stat-count');
    const start = performance.now();
    let raf;
    const count = now => {
      const t = clamp01((now - start) / 760);
      values.forEach((el, i) => {
        el.textContent = Math.round(items[i].to * (1 - (1 - t) ** 4));
      });
      if (t < 1) raf = requestAnimationFrame(count);
    };
    count(start);
    return () => cancelAnimationFrame(raf);
  }, [ref, items, visible]);

  return (
    <ul className={className} ref={ref}>
      {items.map(({ to, unit = '', suffix, label, detail }) => (
        <li key={label}>
          <span className="sr-only">{to}{unit}{suffix} </span>
          <span className="stat-value" aria-hidden="true">
            <span className="stat-digits" data-total={to}><span className="stat-count">{to}</span></span>{unit}<span className="stat-suffix">{suffix}</span>
          </span>
          <span className="stat-label">
            {label}
            {detail && <span className="stat-detail">{detail}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function TapeScene() {
  return (
    <section className="tape-scene" id="numbers" aria-labelledby="numbers-heading">
      <div className="container">
        <div className="tape-layout">
          <div className="mf-header">
            <h2 id="numbers-heading" className="mf-kicker mono"><span aria-hidden="true" />By the numbers</h2>
            <span className="mf-rule" />
          </div>
          <div className="tape-stage">
            <Metrics className="stat-lead" items={REACH} />
            <TapeDeck />
          </div>
          <Metrics className="stat-more" items={MILESTONES} />
        </div>
      </div>
    </section>
  );
}
