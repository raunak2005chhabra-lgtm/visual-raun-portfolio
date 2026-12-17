import React, { useEffect, useRef } from 'react';

const SEGMENTS = 12;
const HUB_TEETH = [0, 60, 120, 180, 240, 300];
const SPOOL_L = { cx: 140, cy: 132 };
const SPOOL_R = { cx: 260, cy: 132 };
const R_MIN = 19;
const R_MAX = 50;
const N = 320;
const HOLE_STEP = 0.26; // film units (1 unit = local strip width)
const FRAME_STEP = 0.78;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const lerp = (a, b, t) => a + (b - a) * t;

/**
 * Scroll-pinned cassette. While the section is pinned, scrolling feeds a film
 * strip out of the cassette on the left. It starts thin and far away, then
 * curves gently towards the viewer, widening as it travels right and off the
 * screen. Each stat appears as the film passes it. Once the strip is fully
 * run out, the page carries on scrolling.
 */
export function TapeScene({ stats }) {
  const sceneRef = useRef(null);
  const stageRef = useRef(null);
  const deckRef = useRef(null);
  const svgRef = useRef(null);
  const shadowRef = useRef(null);
  const baseRef = useRef(null);
  const framesRef = useRef(null);
  const holesRef = useRef(null);
  const fogRef = useRef(null);
  const gradRefs = useRef([]);
  const headRef = useRef(null);
  const hintRef = useRef(null);
  const statRefs = useRef([]);
  const numRefs = useRef([]);
  const tapeLRef = useRef(null);
  const hubLRef = useRef(null);
  const hubRRef = useRef(null);
  const counterRef = useRef(null);
  const vuLRef = useRef(null);
  const vuRRef = useRef(null);

  useEffect(() => {
    const s = { p: 0, target: 0, prev: 0, angL: 0, angR: 0, vuT: 0, lvlL: 0, lvlR: 0, active: false, lastLen: -1 };
    let geo = null;
    let raf;
    let last = performance.now();

    // Lay out the strip's centre line, its width (wide near the viewer, thin
    // in the distance), arc length S and "film length" F (arc length measured
    // in strip widths, so holes and frames shrink with perspective).
    const build = () => {
      const stage = stageRef.current;
      const deck = deckRef.current;
      if (!stage || !deck) return;
      const sr = stage.getBoundingClientRect();
      const dr = deck.getBoundingClientRect();
      const W = sr.width;
      const H = sr.height;
      const narrow = W < 900;
      // p0: the cassette's tape slot (far away); p1: off screen, close to the viewer
      const p0 = narrow
        ? { x: dr.left - sr.left + dr.width / 2, y: dr.bottom - sr.top - 40 }
        : { x: dr.right - sr.left - 50, y: dr.top - sr.top + dr.height * 0.45 };
      const p1 = narrow ? { x: W * 0.3, y: H + 90 } : { x: W + 140, y: H * 0.66 };
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const L = Math.hypot(dx, dy);
      const t = { x: dx / L, y: dy / L };
      const nrm = { x: -t.y, y: t.x };
      const wNear = narrow ? 92 : 150;
      const wFar = narrow ? 14 : 16;
      const amp = narrow ? W * 0.13 : H * 0.17;

      const P = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        // perspective: parts nearer the viewer cover more of the screen per step
        const along = Math.pow(u, 1.6) * L;
        const wave = amp * Math.pow(u, 0.9) * Math.sin((1 - u) * Math.PI * 2.2 + 0.3) * Math.min(1, (1 - u) * 8 + 0.4);
        P.push({ x: p0.x + t.x * along + nrm.x * wave, y: p0.y + t.y * along + nrm.y * wave, w: lerp(wFar, wNear, Math.pow(u, 1.35)) });
      }
      const S = [0];
      const F = [0];
      for (let i = 0; i <= N; i++) {
        const a = P[Math.max(0, i - 1)];
        const b = P[Math.min(N, i + 1)];
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        P[i].nx = -(b.y - a.y) / len;
        P[i].ny = (b.x - a.x) / len;
        if (i > 0) {
          const ds = Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y);
          S.push(S[i - 1] + ds);
          F.push(F[i - 1] + ds / ((P[i].w + P[i - 1].w) / 2));
        }
      }
      svgRef.current.setAttribute('viewBox', `0 0 ${W} ${H}`);
      gradRefs.current.forEach((g) => {
        if (!g) return;
        g.setAttribute('x1', p1.x);
        g.setAttribute('y1', p1.y);
        g.setAttribute('x2', p0.x);
        g.setAttribute('y2', p0.y);
      });

      // spread the stats evenly along the run of tape, however many there are
      const [u0, u1] = narrow ? [0.26, 0.8] : [0.28, 0.84];
      const anchors = stats.map((_, k) => {
        const u = stats.length > 1 ? u0 + ((u1 - u0) * k) / (stats.length - 1) : u0;
        const i = Math.round(u * N);
        return { i, s: S[i] };
      });
      let maxRight = 0;
      if (narrow) P.forEach((p) => (maxRight = Math.max(maxRight, p.x + p.w / 2)));
      anchors.forEach((an, k) => {
        const el = statRefs.current[k];
        if (!el) return;
        const p = P[an.i];
        const depth = an.i / N;
        if (narrow) {
          const x = Math.min(W - 150, maxRight + 14);
          el.style.left = `${x}px`;
          // even spacing between the deck and the bottom of the screen
          const top = dr.bottom - sr.top + 60;
          const bottom = H - 70;
          const y = lerp(top, bottom, stats.length > 1 ? k / (stats.length - 1) : 0);
          el.style.top = `${y}px`;
          el.style.maxWidth = `${W - x - 12}px`;
          el.style.width = `${W - x - 12}px`; // every box the same width in the column
          el.dataset.side = 'r';
        } else {
          el.style.left = `${Math.max(dr.right - sr.left + 140, Math.min(W - 150, p.x))}px`;
          el.style.top = `${p.y}px`;
          el.style.maxWidth = '';
          el.style.width = '';
          // alternate above/below, unless there is no room on that side
          const gap = p.w * 0.6 + 26;
          const roomAbove = p.y - gap - 130 > 80;
          const roomBelow = p.y + gap + 130 < H - 10;
          const want = k % 2 === 0 ? 'a' : 'b';
          el.dataset.side = want === 'a' ? (roomAbove ? 'a' : 'b') : roomBelow ? 'b' : 'a';
        }
        el.style.setProperty('--off', `${p.w * 0.6 + 26}px`);
        el.style.setProperty('--sc', (0.78 + 0.32 * depth).toFixed(3));
      });
      geo = { P, S, F, total: S[N], anchors };
      s.lastLen = -1;
    };

    // Point on the strip at arc length / film length v (interpolated)
    const sample = (arr, v) => {
      let lo = 0;
      let hi = N;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (arr[mid] <= v) lo = mid;
        else hi = mid;
      }
      const span = arr[hi] - arr[lo] || 1;
      const f = clamp01((v - arr[lo]) / span);
      const a = geo.P[lo];
      const b = geo.P[hi];
      return { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f), w: lerp(a.w, b.w, f), nx: lerp(a.nx, b.nx, f), ny: lerp(a.ny, b.ny, f) };
    };
    const off = (p, c) => `${(p.x + p.nx * p.w * c).toFixed(1)} ${(p.y + p.ny * p.w * c).toFixed(1)}`;
    // a quad across the strip between film positions f0..f1 and lateral c0..c1
    const quad = (f0, f1, c0, c1) => {
      const a = sample(geo.F, f0);
      const b = sample(geo.F, f1);
      return `M${off(a, c0)}L${off(b, c0)}L${off(b, c1)}L${off(a, c1)}Z`;
    };

    const drawStrip = (len) => {
      const { P, S, F } = geo;
      const tip = sample(S, len);
      const left = [];
      const right = [];
      const shadow = [];
      for (let i = 0; i <= N && S[i] < len; i++) {
        left.push(off(P[i], 0.5));
        right.push(off(P[i], -0.5));
        shadow.push(`${P[i].x.toFixed(1)} ${(P[i].y + P[i].w * 0.42).toFixed(1)}`);
      }
      if (len > 0) {
        left.push(off(tip, 0.5));
        right.push(off(tip, -0.5));
      }
      const ribbon = left.length ? `M${left.join('L')}L${right.reverse().join('L')}Z` : '';
      baseRef.current.setAttribute('d', ribbon);
      fogRef.current.setAttribute('d', ribbon);
      shadowRef.current.setAttribute('d', shadow.length > 1 ? `M${shadow.join('L')}` : '');

      // film is moving into the cassette, so holes and frames travel with the tip
      let fTip = 0;
      if (len > 0) {
        let lo = 0;
        while (lo < N - 1 && S[lo + 1] <= len) lo++;
        const fr = clamp01((len - S[lo]) / (S[lo + 1] - S[lo] || 1));
        fTip = lerp(F[lo], F[lo + 1], fr);
      }
      let holes = '';
      for (let f = fTip - 0.08; f > 0.05; f -= HOLE_STEP) {
        holes += quad(f - 0.05, f + 0.05, 0.34, 0.44) + quad(f - 0.05, f + 0.05, -0.44, -0.34);
      }
      let frames = '';
      for (let f = fTip - 0.1; f > 0; f -= FRAME_STEP) {
        frames += quad(Math.max(0, f - 0.7), f, -0.27, 0.27);
      }
      holesRef.current.setAttribute('d', holes);
      framesRef.current.setAttribute('d', frames);
      return tip;
    };

    const readTarget = () => {
      const el = sceneRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      // the stage may be shorter than the screen and pinned part-way down it
      const stage = stageRef.current;
      const stageH = stage ? stage.offsetHeight : window.innerHeight;
      const pinTop = stage ? parseFloat(getComputedStyle(stage).top) || 0 : 0;
      const range = rect.height - stageH;
      // start rolling while the deck is still coming up the screen, not only once pinned
      const lead = stageH * 0.55;
      s.target = range > 0 ? clamp01((pinTop + lead - rect.top) / (range + lead)) : 0;
    };

    const setMeter = (el, level) => {
      if (!el) return;
      const lit = Math.round(level * SEGMENTS);
      Array.from(el.children).forEach((seg, i) => seg.classList.toggle('is-on', i < lit));
    };

    const render = () => {
      if (!geo) return 0;
      // film winds in between 4% and 90% of the pinned scroll
      const reveal = clamp01((s.p - 0.02) / 0.88);
      const len = reveal * geo.total;
      if (Math.abs(len - s.lastLen) > 0.2) {
        s.lastLen = len;
        const tip = drawStrip(len);
        if (headRef.current) {
          headRef.current.setAttribute('transform', `translate(${tip.x.toFixed(1)} ${tip.y.toFixed(1)}) scale(${Math.max(0.35, tip.w / 130).toFixed(2)})`);
          headRef.current.style.opacity = reveal > 0.002 && reveal < 0.985 ? '1' : '0';
        }
      }
      if (hintRef.current) hintRef.current.style.opacity = String(1 - clamp01(reveal * 3));

      stats.forEach((stat, i) => {
        const an = geo.anchors[i];
        const local = clamp01((len - an.s + 40) / 220);
        statRefs.current[i]?.classList.toggle('is-on', local > 0);
        const num = numRefs.current[i];
        if (num) num.textContent = `${Math.round(stat.to * easeOut(local))}${stat.suffix}`;
      });

      // supply spool empties as the film runs out; hubs spin with the motion
      const moved = s.p - s.prev;
      s.prev = s.p;
      const rL = R_MAX - (R_MAX - R_MIN) * reveal;
      s.angL -= ((moved * 4200) / rL) * 57.3;
      s.angR -= ((moved * 4200) / 32) * 57.3;
      tapeLRef.current?.setAttribute('r', rL.toFixed(2));
      hubLRef.current?.setAttribute('transform', `rotate(${s.angL.toFixed(1)} ${SPOOL_L.cx} ${SPOOL_L.cy})`);
      hubRRef.current?.setAttribute('transform', `rotate(${s.angR.toFixed(1)} ${SPOOL_R.cx} ${SPOOL_R.cy})`);
      if (counterRef.current) counterRef.current.textContent = String(Math.floor(reveal * 999)).padStart(3, '0');
      return moved;
    };

    const near = new IntersectionObserver(
      ([e]) => {
        s.active = e.isIntersecting;
      },
      { rootMargin: '200px 0px' }
    );
    near.observe(sceneRef.current);
    const ro = new ResizeObserver(() => {
      build();
      render();
    });
    ro.observe(stageRef.current);

    const loop = (now) => {
      const dt = Math.min(64, now - last) / 1000;
      last = now;
      if (s.active) {
        readTarget();
        s.p += (s.target - s.p) * 0.14;
        if (Math.abs(s.target - s.p) < 0.0002) s.p = s.target;
        const moved = render();
        s.vuT += dt;
        if (s.vuT > 0.07) {
          s.vuT = 0;
          const energy = Math.min(1, Math.abs(moved) * 160);
          s.lvlL += (energy * (0.5 + Math.random() * 0.5) - s.lvlL) * 0.6;
          s.lvlR += (energy * (0.5 + Math.random() * 0.5) - s.lvlR) * 0.6;
          setMeter(vuLRef.current, s.lvlL);
          setMeter(vuRRef.current, s.lvlR);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    build();
    readTarget();
    s.p = s.target;
    s.prev = s.p;
    render();
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      near.disconnect();
      ro.disconnect();
    };
  }, [stats]);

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
    <section className="tape-scene" ref={sceneRef} aria-label="Stats">
      <div className="tape-stage" ref={stageRef}>
        <svg className="film" ref={svgRef} aria-hidden="true">
          <defs>
            <linearGradient id="filmBase" gradientUnits="userSpaceOnUse" ref={(el) => (gradRefs.current[0] = el)}>
              <stop offset="0" stopColor="#4a372c" />
              <stop offset="0.55" stopColor="#2c2019" />
              <stop offset="1" stopColor="#1a1310" />
            </linearGradient>
            <linearGradient id="filmFog" gradientUnits="userSpaceOnUse" ref={(el) => (gradRefs.current[1] = el)}>
              <stop offset="0" stopColor="#0c0c0e" stopOpacity="0" />
              <stop offset="0.6" stopColor="#0c0c0e" stopOpacity="0.15" />
              <stop offset="1" stopColor="#0c0c0e" stopOpacity="0.6" />
            </linearGradient>
            <filter id="filmBlur" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="9" />
            </filter>
          </defs>
          <path ref={shadowRef} className="film-shadow" filter="url(#filmBlur)" />
          <path ref={baseRef} className="film-base" />
          <path ref={framesRef} className="film-frames" />
          <path ref={holesRef} className="film-holes" />
          <path ref={fogRef} className="film-fog" />
          <g ref={headRef} className="film-tip">
            <circle r="26" />
            <circle r="8" />
          </g>
        </svg>

        <div className="film-stats">
          {stats.map((stat, i) => (
            <div className="film-stat" key={stat.label} ref={(el) => (statRefs.current[i] = el)}>
              <span className="film-stat-num" ref={(el) => (numRefs.current[i] = el)}>
                0{stat.suffix}
              </span>
              <span className="film-stat-label">{stat.label}</span>
            </div>
          ))}
        </div>

        <div className="tape-rig">
          <div className="deck" ref={deckRef}>
            <div className="deck-top mono">
              <span>RAUN–26 · Stereo cassette deck</span>
              <span className="deck-led is-on" />
            </div>
            <div className="deck-bay">
              <svg viewBox="0 0 400 256" className="cassette" role="img" aria-label="Cassette tape">
                <defs>
                  <clipPath id="csWindow">
                    <rect x="72" y="94" width="256" height="76" rx="38" />
                  </clipPath>
                </defs>
                <rect x="8" y="8" width="384" height="240" rx="18" className="cs-body" />
                {[[26, 26], [374, 26], [26, 230], [374, 230]].map(([x, y]) => (
                  <circle key={`${x}-${y}`} cx={x} cy={y} r="5" className="cs-screw" />
                ))}
                <rect x="34" y="24" width="332" height="164" rx="10" className="cs-label" />
                <rect x="34" y="24" width="332" height="30" rx="10" className="cs-label-strip" />
                <rect x="34" y="44" width="332" height="10" className="cs-label-strip" />
                <text x="50" y="44" className="cs-small">SIDE A</text>
                <text x="350" y="44" className="cs-small" textAnchor="end">C-60</text>
                <text x="200" y="82" className="cs-title" textAnchor="middle">RAUN · SHOWREEL ’26</text>
                <rect x="72" y="94" width="256" height="76" rx="38" className="cs-window" />
                <g clipPath="url(#csWindow)">
                  <circle ref={tapeLRef} cx={SPOOL_L.cx} cy={SPOOL_L.cy} r={R_MAX} className="cs-tape" />
                  <circle cx={SPOOL_R.cx} cy={SPOOL_R.cy} r="26" className="cs-tape" />
                </g>
                {hub(hubLRef, SPOOL_L)}
                {hub(hubRRef, SPOOL_R)}
                <path d="M108 248 L128 206 L272 206 L292 248 Z" className="cs-bottom" />
                <circle cx="160" cy="228" r="6" className="cs-hub-hole" />
                <circle cx="240" cy="228" r="6" className="cs-hub-hole" />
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
        <p className="tape-hint mono" ref={hintRef}>
          Keep scrolling — the film’s rolling out ▶
        </p>
      </div>
    </section>
  );
}
