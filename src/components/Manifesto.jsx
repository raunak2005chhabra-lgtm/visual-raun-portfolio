import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { TapeScene } from './TapeDeck';
import { useAutoplayVideo, useScrollProgress } from '../hooks';

// The original line: the opener runs through one clip, the promise and its three beats sit under it
const PROMISE = 'I create visuals that stay with you —';
const DETAIL = 'rhythm, intention and colour in every second, from the first shot to the final export.';
const ACCENT_WORDS = new Set(['stay']);
const BEATS = [
  { word: 'Rhythm', viz: 'eq' },
  { word: 'Intention', viz: 'focus' },
  { word: 'Colour', viz: 'grade' },
];

// views generated across the content: set the real figure here (number + suffix, e.g. 2 and 'M+')
const VIEWS = { to: 500, suffix: 'K+' };

const STATS = [
  { to: VIEWS.to, suffix: VIEWS.suffix, label: 'Views generated' },
  { to: 100, suffix: '+', label: 'Content pieces delivered' },
  { to: 100, suffix: '+', label: 'Students taught in editing workshops' },
  { to: 40, suffix: '+', label: 'Member media team led' },
  { to: 2, suffix: '×', label: 'Photography wins — Zeitgeist ’24, IIT Ropar' },
];

// Giant type with one live clip playing through all of its letters
function MfType({ src, parts }) {
  const { containerRef, videoRef, shouldLoad, onReady } = useAutoplayVideo(src, { threshold: 0.1 });
  const letters = parts.map((t) => <span key={t}>{t}</span>);
  return (
    <>
      <span className="mf-type" ref={containerRef}>
        {/* the film sits in its own window a few pixels inside the box, so no edge pixel can show it */}
        <span className="mf-type-film">
          <video
            ref={videoRef}
            src={shouldLoad ? src : undefined}
            muted
            loop
            playsInline
            preload="auto"
            onLoadedData={onReady}
            className="graded"
            aria-hidden="true"
          />
        </span>
        {/* white letters on the page colour, blended so the clip only shows through the letters */}
        <span className="mf-type-ink">{letters}</span>
      </span>
    </>
  );
}

// tiny live visuals for the three beats
function BeatViz({ kind }) {
  if (kind === 'eq')
    return (
      <span className="mf-viz mf-viz--eq">
        {Array.from({ length: 14 }, (_, i) => (
          <i key={i} style={{ '--d': `${(i * 137) % 900}ms` }} />
        ))}
      </span>
    );
  if (kind === 'focus')
    return (
      <span className="mf-viz mf-viz--focus">
        <span className="mf-vf">
          <i className="mf-vf-grid" />
          <i className="mf-vf-corners" />
          <b className="mf-vf-point" />
        </span>
      </span>
    );
  return (
    <span className="mf-viz mf-viz--grade">
      <span className="mf-grade-bar">
        <i />
      </span>
    </span>
  );
}

// one word that shows the opener's own footage: the same frame, at the same scale and
// horizontal position, painted each frame from the opener's video (no second download)
function FilmWord({ word }) {
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    if (!box || !canvas) return;
    const ctx = canvas.getContext('2d');
    let raf = 0;
    let visible = false;
    const draw = () => {
      raf = 0;
      if (!visible) return;
      const ov = document.querySelector('.mf-type video');
      if (ov && ov.readyState >= 2 && ov.videoWidth) {
        const cr = canvas.getBoundingClientRect();
        const or = ov.getBoundingClientRect();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = Math.round(cr.width * dpr);
        const h = Math.round(cr.height * dpr);
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        // where the opener draws its footage (object-fit: cover)
        const scale = Math.max(or.width / ov.videoWidth, or.height / ov.videoHeight);
        const ox = or.left + (or.width - ov.videoWidth * scale) / 2;
        const sw = cr.width / scale;
        const sh = cr.height / scale;
        const sx = Math.min(Math.max(0, (cr.left - ox) / scale), ov.videoWidth - sw);
        const sy = Math.max(0, (ov.videoHeight - sh) / 2);
        ctx.drawImage(ov, sx, sy, sw, Math.min(sh, ov.videoHeight), 0, 0, w, h);
      }
      raf = requestAnimationFrame(draw);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(draw);
    });
    io.observe(box);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <span className="mf-wf" ref={boxRef}>
      <span className="mf-wf-film">
        <canvas ref={canvasRef} />
      </span>
      <span className="mf-wf-ink">{word}</span>
    </span>
  );
}

// the promise as word clips (the closing dash is left to the screen-reader copy)
const CLIPS = PROMISE.replace(/\s*—\s*$/, '').split(' ');

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const IDENTITY = CLIPS.map((_, i) => i);
const RESET_AFTER = 1500; // ms after the last drag before the words fall back into order

export function Manifesto() {
  const sectionRef = useRef(null);
  const laneRef = useRef(null);
  const trackRef = useRef(null);
  const litRef = useRef(0);
  const total = CLIPS.length;

  // ---- title track: which clips are lit and where the playhead sits (by on-screen order)
  const paintTrack = useCallback(() => {
    const lane = laneRef.current;
    if (!lane) return;
    const lit = litRef.current;
    const clips = lane.querySelectorAll('.mf-clip');
    clips.forEach((w, i) => w.classList.toggle('is-lit', i < lit));
    const last = clips[lit - 1];
    const next = clips[lit];
    let ph = clips[0] ? clips[0].offsetLeft / 2 : 0;
    if (last) {
      const end = last.offsetLeft + last.offsetWidth;
      ph = next ? (end + next.offsetLeft) / 2 : end + (lane.clientWidth - end) / 2;
    }
    lane.style.setProperty('--ph', `${ph}px`);
  }, []);

  // ---- the first shot → final export timeline: scroll drives it until you grab it
  const run = useRef({ manual: false, dragging: false, anchorY: 0, raf: 0, value: 0 });
  const setRun = useCallback((v) => {
    run.current.value = v;
    sectionRef.current?.style.setProperty('--run', v.toFixed(3));
    trackRef.current?.setAttribute('aria-valuenow', String(Math.round(v * 100)));
  }, []);

  useScrollProgress(sectionRef, (p) => {
    const sec = sectionRef.current;
    const lane = laneRef.current;
    if (!sec || !lane) return;
    sec.style.setProperty('--open', clamp01((p - 0.05) / 0.3).toFixed(3));
    // a hand-set timeline stays put until the page has been scrolled on a bit
    const r = run.current;
    if (r.manual && !r.dragging && Math.abs(window.scrollY - r.anchorY) > 80) r.manual = false;
    if (!r.manual) setRun(clamp01((p - 0.3) / 0.35));
    // the title track runs as it travels from the bottom of the screen to just above the middle
    const vh = window.innerHeight;
    const top = lane.getBoundingClientRect().top;
    litRef.current = Math.round(clamp01((vh * 0.92 - top) / (vh * 0.5)) * total);
    paintTrack();
    sec.querySelectorAll('.mf-beat').forEach((b, i) => b.classList.toggle('is-on', p > 0.3 + i * 0.05));
  });

  // scrubbing moves the playhead and the film inside "I frame. I cut." with it (it keeps playing)
  const scrubTo = (v) => {
    const r = run.current;
    r.manual = true;
    setRun(clamp01(v));
    if (r.raf) return;
    r.raf = requestAnimationFrame(() => {
      r.raf = 0;
      const vid = sectionRef.current?.querySelector('.mf-type video');
      if (vid && Number.isFinite(vid.duration) && vid.duration > 0) vid.currentTime = r.value * vid.duration * 0.999;
    });
  };
  const xToRun = (clientX) => {
    const b = trackRef.current.getBoundingClientRect();
    return (clientX - b.left) / b.width;
  };
  const onTrackDown = (e) => {
    if (e.button !== 0) return;
    run.current.dragging = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.classList.add('is-scrubbing');
    scrubTo(xToRun(e.clientX));
  };
  const onTrackMove = (e) => {
    if (run.current.dragging) scrubTo(xToRun(e.clientX));
  };
  const onTrackUp = (e) => {
    run.current.dragging = false;
    run.current.anchorY = window.scrollY;
    e.currentTarget.classList.remove('is-scrubbing');
  };
  const onTrackKey = (e) => {
    const step = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05 }[e.key];
    if (step === undefined && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    run.current.anchorY = window.scrollY;
    scrubTo(e.key === 'Home' ? 0 : e.key === 'End' ? 1 : run.current.value + step);
  };

  // ---- the word clips can be dragged into any order; they slide back once you stop
  const [order, setOrder] = useState(IDENTITY);
  const orderRef = useRef(order);
  orderRef.current = order;
  const drag = useRef(null);
  const before = useRef(null);
  const resetTimer = useRef(0);

  const clipEls = () => [...(laneRef.current?.querySelectorAll('.mf-clip') || [])];
  const remember = () => {
    before.current = new Map(clipEls().map((el) => [el.dataset.i, el.getBoundingClientRect().left]));
  };
  const reorder = (next) => {
    remember();
    setOrder(next);
  };

  // after a reorder, every clip glides from where it was to its new slot
  useLayoutEffect(() => {
    const prev = before.current;
    before.current = null;
    const d = drag.current;
    clipEls().forEach((el) => {
      if (d && el === d.el) {
        el.style.transform = `translateX(${d.left - el.offsetLeft}px) scale(1.06)`;
        return;
      }
      if (!prev || !prev.has(el.dataset.i)) return;
      el.getAnimations().forEach((a) => a.cancel());
      const dx = prev.get(el.dataset.i) - el.getBoundingClientRect().left;
      if (Math.abs(dx) > 0.5) {
        el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], {
          duration: 320,
          easing: 'cubic-bezier(.2,.8,.2,1)',
        });
      }
    });
    paintTrack();
  }, [order, paintTrack]);

  useLayoutEffect(() => () => clearTimeout(resetTimer.current), []);

  const onClipDown = (e) => {
    const el = e.target.closest('.mf-clip');
    if (!el || e.button !== 0) return;
    clearTimeout(resetTimer.current);
    el.getAnimations().forEach((a) => a.cancel());
    el.setPointerCapture(e.pointerId);
    el.classList.add('is-dragging');
    drag.current = { el, id: e.pointerId, startX: e.clientX, startLeft: el.offsetLeft, left: el.offsetLeft };
    el.style.transform = 'scale(1.06)';
  };
  const onClipMove = (e) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const laneW = laneRef.current.clientWidth;
    d.left = Math.min(laneW - d.el.offsetWidth * 0.6, Math.max(-d.el.offsetWidth * 0.4, d.startLeft + e.clientX - d.startX));
    d.el.style.transform = `translateX(${d.left - d.el.offsetLeft}px) scale(1.06)`;
    // the slot the clip is over: how many of the other clips sit left of its centre
    const centre = d.left + d.el.offsetWidth / 2;
    const others = clipEls().filter((el) => el !== d.el);
    const slot = others.filter((el) => el.offsetLeft + el.offsetWidth / 2 < centre).length;
    const me = Number(d.el.dataset.i);
    const cur = orderRef.current;
    if (cur.indexOf(me) !== slot) {
      const next = cur.filter((i) => i !== me);
      next.splice(slot, 0, me);
      reorder(next);
    }
  };
  const onClipUp = (e) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    drag.current = null;
    const el = d.el;
    el.classList.remove('is-dragging');
    const dx = d.left - el.offsetLeft;
    el.style.transform = '';
    el.animate([{ transform: `translateX(${dx}px) scale(1.06)` }, { transform: 'none' }], {
      duration: 260,
      easing: 'cubic-bezier(.2,.8,.2,1)',
    });
    clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => {
      if (!drag.current && orderRef.current.some((v, i) => v !== i)) reorder(IDENTITY);
    }, RESET_AFTER);
  };

  return (
    <>
    <section className="manifesto section" id="intro" ref={sectionRef}>
      <div className="container">
        <span className="mf-kicker mono">How I work</span>
        <h2 className="mf-opener">
          <MfType
            src="/videos/projects/cinematics/cinematic_02.mp4"
            parts={['I frame.', 'I cut.']}
          />
        </h2>

        <div className="mf-text">
          <p className="sr-only">
            {PROMISE} {DETAIL}
          </p>
          <div className="mf-promise" aria-hidden="true">
            <div className="mf-track-lane" ref={laneRef}>
              <div
                className="mf-clips"
                onPointerDown={onClipDown}
                onPointerMove={onClipMove}
                onPointerUp={onClipUp}
                onPointerCancel={onClipUp}
              >
                {order.map((i) => (
                  <React.Fragment key={CLIPS[i]}>
                    <span data-i={i} className={`mf-clip ${ACCENT_WORDS.has(CLIPS[i]) ? 'is-accent' : ''}`}>
                      {ACCENT_WORDS.has(CLIPS[i]) ? <FilmWord word={CLIPS[i]} /> : CLIPS[i]}
                    </span>
                  </React.Fragment>
                ))}
              </div>
              <span className="mf-track-ph" />
            </div>
          </div>

          <ol className="mf-beats" aria-hidden="true">
            {BEATS.map((b, i) => (
              <li key={b.word} className="mf-beat" style={{ '--i': i }}>
                <span className="mf-beat-num mono">0{i + 1}</span>
                <BeatViz kind={b.viz} />
                <span className="mf-beat-word">{b.word}</span>
              </li>
            ))}
          </ol>

          <div className="mf-run">
            <span className="mono" aria-hidden="true">
              Raw footage
            </span>
            <span
              className="mf-run-track"
              ref={trackRef}
              role="slider"
              tabIndex={0}
              aria-label="Timeline, raw footage to ready to post"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={0}
              onPointerDown={onTrackDown}
              onPointerMove={onTrackMove}
              onPointerUp={onTrackUp}
              onPointerCancel={onTrackUp}
              onKeyDown={onTrackKey}
            >
              <span className="mf-run-fill" />
              <span className="mf-run-head" />
            </span>
            <span className="mono" aria-hidden="true">
              Ready to post
            </span>
          </div>
        </div>
      </div>
    </section>
    <TapeScene stats={STATS} />
    </>
  );
}
