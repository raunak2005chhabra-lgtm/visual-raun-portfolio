import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { PROJECTS } from '../data/projects';
import { VideoCard } from './VideoCard';
import { ProjectModal } from './ProjectModal';
import { Reveal, RevealTitle } from './fx';
import { scrollToY } from '../lenis';
import { prefersReducedMotion, useScrollProgress } from '../hooks';

const GROUPS = [
  {
    id: 'CINEMATICS',
    code: 'V1',
    label: 'Cinematics',
    blurb: 'Short films and narrative pieces — shot, cut and graded. Hover to pause, drag to scrub.',
  },
  {
    id: 'INSTAGRAM ADS / SHORT-FORM CONTENT',
    code: 'V2',
    label: 'Short-form & Ads',
    blurb: 'Reels and performance ads built around hooks, pacing and retention. Hover to pause, drag to scrub.',
  },
  {
    id: 'SAAS VIDEOS',
    code: 'V3',
    label: 'SaaS Videos',
    blurb: 'AI-driven launch films and product showcases.',
  },
];

/**
 * Endless auto-moving carousel. direction -1 = right to left, 1 = left to right.
 * Instead of duplicating every clip (which doubles the video downloads), the
 * card that leaves one edge is moved to the other end. Each clip loads once and
 * keeps the same autoplay rules: it plays whenever it is on screen.
 * Hovering eases it to a stop so a card can be clicked; it can also be dragged.
 */
function LoopCarousel({ items, onOpen, variant, direction = -1, speed = 45, label }) {
  const [near, setNear] = useState(false);
  const [reps, setReps] = useState(1);
  const entries = useMemo(
    () =>
      Array.from({ length: reps }, (_, rep) =>
        items.map((p, i) => ({ key: `${p.id}-${rep}`, project: p, index: i, isClone: rep > 0 }))
      ).flat(),
    [items, reps]
  );
  const [order, setOrder] = useState(() => entries.map((_, i) => i));
  const [prevEntries, setPrevEntries] = useState(entries);
  if (prevEntries !== entries) {
    setPrevEntries(entries);
    setOrder(entries.map((_, i) => i));
  }

  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const progressRef = useRef(null);
  const state = useRef({
    x: 0,
    abs: 0,
    factor: 1,
    hover: false,
    drag: null,
    moved: false,
    tween: null,
    visible: false,
    pending: null,
  });

  const isDragging = useCallback(() => state.current.moved, []);

  // Load every clip once the carousel is ~1000px away; only animate near the screen
  useEffect(() => {
    const el = viewportRef.current;
    const nearObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          nearObserver.disconnect();
        }
      },
      { rootMargin: '1000px 0px' }
    );
    const visObserver = new IntersectionObserver(
      ([entry]) => {
        state.current.visible = entry.isIntersecting;
      },
      { rootMargin: '200px 0px' }
    );
    nearObserver.observe(el);
    visObserver.observe(el);
    return () => {
      nearObserver.disconnect();
      visObserver.disconnect();
    };
  }, []);

  // Very wide screens: repeat the set so the loop never shows a gap
  useLayoutEffect(() => {
    const check = () => {
      const track = trackRef.current;
      if (!track || reps > 1) return;
      if (track.scrollWidth < window.innerWidth + 760) setReps(2);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, [reps]);

  // After a card has been moved to the other end, shift the track by its width
  useLayoutEffect(() => {
    const s = state.current;
    if (!s.pending) return;
    const shift = s.pending;
    s.pending = null;
    s.x += shift;
    if (s.drag) s.drag.startPos += shift;
    if (s.tween) {
      s.tween.from += shift;
      s.tween.to += shift;
    }
    if (trackRef.current) trackRef.current.style.transform = `translate3d(${s.x}px, 0, 0)`;
  }, [order]);

  useEffect(() => {
    const reduced = prefersReducedMotion();
    let raf;
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(64, now - last);
      last = now;
      const s = state.current;
      const track = trackRef.current;
      if (track && track.children.length) {
        const before = s.x;
        const target = s.hover || s.drag || reduced ? 0 : 1;
        s.factor += (target - s.factor) * 0.08;
        if (s.tween) {
          const t = Math.min(1, (now - s.tween.start) / 500);
          const eased = 1 - Math.pow(1 - t, 3);
          s.x = s.tween.from + (s.tween.to - s.tween.from) * eased;
          if (t >= 1) s.tween = null;
        } else if (!s.drag && s.visible) {
          s.x += direction * speed * s.factor * (dt / 1000);
        }
        s.abs += s.x - before;

        if (!s.pending) {
          const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
          const first = track.firstElementChild;
          const lastEl = track.lastElementChild;
          const firstW = first.getBoundingClientRect().width + gap;
          if (s.x < -firstW) {
            s.pending = firstW;
            setOrder((o) => [...o.slice(1), o[0]]);
          } else if (s.x > 0) {
            s.pending = -(lastEl.getBoundingClientRect().width + gap);
            setOrder((o) => [o[o.length - 1], ...o.slice(0, -1)]);
          }
        }

        track.style.transform = `translate3d(${s.x}px, 0, 0)`;
        if (progressRef.current) {
          const total = track.scrollWidth;
          const p = ((((-s.abs) % total) + total) % total) / total;
          progressRef.current.style.left = `${p * 80}%`;
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [direction, speed]);

  const onPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    state.current.drag = { startX: e.clientX, startPos: state.current.x, id: e.pointerId };
    state.current.tween = null;
  };
  const onPointerMove = (e) => {
    const s = state.current;
    if (!s.drag) return;
    const dx = e.clientX - s.drag.startX;
    if (!s.moved && Math.abs(dx) > 6) {
      s.moved = true;
      viewportRef.current.classList.add('is-dragging');
      try {
        viewportRef.current.setPointerCapture(s.drag.id);
      } catch {
        /* pointer already gone */
      }
    }
    if (s.moved) s.x = s.drag.startPos + dx;
  };
  const endDrag = () => {
    const s = state.current;
    s.drag = null;
    viewportRef.current?.classList.remove('is-dragging');
    setTimeout(() => {
      s.moved = false;
    }, 0);
  };

  const nudge = (dir) => {
    const first = trackRef.current?.firstElementChild;
    if (!first) return;
    const gap = parseFloat(getComputedStyle(trackRef.current).columnGap) || 0;
    const step = first.getBoundingClientRect().width + gap;
    const s = state.current;
    s.tween = { from: s.x, to: s.x - dir * step, start: performance.now() };
  };

  return (
    <div className={`loop loop--${variant}`}>
      <div
        className="loop-viewport"
        ref={viewportRef}
        onMouseEnter={() => {
          state.current.hover = true;
        }}
        onMouseLeave={() => {
          state.current.hover = false;
          endDrag();
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        data-cursor="DRAG ⟷"
        aria-label={label}
      >
        <div className="loop-track" ref={trackRef}>
          {order.map((idx) => {
            const e = entries[idx];
            if (!e) return null;
            return (
              <div className="loop-item" key={e.key} aria-hidden={e.isClone || undefined}>
                <VideoCard
                  project={e.project}
                  index={e.index}
                  variant={variant}
                  onOpen={onOpen}
                  isDragging={isDragging}
                  preload={near && !e.isClone}
                  isClone={e.isClone}
                />
              </div>
            );
          })}
        </div>
      </div>
      <div className="container loop-controls">
        <span className="loop-dir mono">{direction < 0 ? '◀ Rolling' : 'Rolling ▶'}</span>
        <div className="reel-scrub">
          <span ref={progressRef} />
        </div>
        <button className="round-btn" onClick={() => nudge(-1)} aria-label="Previous clip">
          <ArrowLeft size={18} />
        </button>
        <button className="round-btn" onClick={() => nudge(1)} aria-label="Next clip">
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}

export function Work() {
  const [filter, setFilter] = useState('ALL');
  const [modal, setModal] = useState(null); // { list, index }
  const [currentGroup, setCurrentGroup] = useState(GROUPS[0].code);
  const sectionRef = useRef(null);
  const rulerRef = useRef(null);
  const tcRef = useRef(null);

  const grouped = useMemo(() => {
    const map = {};
    GROUPS.forEach((g) => {
      map[g.id] = PROJECTS.filter((p) => p.category === g.id);
    });
    return map;
  }, []);

  const visibleGroups = GROUPS.filter((g) => grouped[g.id].length && (filter === 'ALL' || filter === g.id));

  // Sticky ruler playhead follows scroll through the section
  useScrollProgress(sectionRef, (p) => {
    if (rulerRef.current) rulerRef.current.style.setProperty('--p', p.toFixed(4));
    if (tcRef.current) {
      const total = 204 * p; // a "3:24" edit
      const m = Math.floor(total / 60);
      const s = Math.floor(total % 60);
      const f = Math.floor((total % 1) * 24);
      tcRef.current.textContent = `00:0${m}:${String(s).padStart(2, '0')}:${String(f).padStart(2, '0')}`;
    }
  });

  // Which track is on screen
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setCurrentGroup(e.target.dataset.code);
        });
      },
      { rootMargin: '-40% 0px -55% 0px' }
    );
    document.querySelectorAll('.track-group').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [filter]);

  const open = useCallback((list) => (project) => {
    setModal({ list, index: list.findIndex((p) => p.id === project.id) });
  }, []);

  const navigate = useCallback((dir) => {
    setModal((m) => (m ? { ...m, index: (m.index + dir + m.list.length) % m.list.length } : m));
  }, []);
  const close = useCallback(() => setModal(null), []);

  const pickFilter = (id) => {
    setFilter(id);
    const top = sectionRef.current.getBoundingClientRect().top + window.scrollY - 70;
    if (window.scrollY > top) scrollToY(top);
  };

  return (
    <section className="work section" id="work" ref={sectionRef}>
      <div className="container">
        <header className="sec-head">
          <RevealTitle className="sec-title">
            Selected <em>work</em>
          </RevealTitle>
          <Reveal as="p" className="sec-blurb" delay={160}>
            Every clip below is live. Hover to feel it, click to watch the full cut with sound.
          </Reveal>
        </header>

        <div className="work-filters" role="tablist" aria-label="Filter work">
          <button
            role="tab"
            aria-selected={filter === 'ALL'}
            className={`filter-btn ${filter === 'ALL' ? 'is-active' : ''}`}
            onClick={() => pickFilter('ALL')}
          >
            All <span className="mono">{PROJECTS.length}</span>
          </button>
          {GROUPS.filter((g) => grouped[g.id].length).map((g) => (
            <button
              key={g.id}
              role="tab"
              aria-selected={filter === g.id}
              className={`filter-btn ${filter === g.id ? 'is-active' : ''}`}
              onClick={() => pickFilter(g.id)}
            >
              <span className="mono filter-code">{g.code}</span> {g.label}{' '}
              <span className="mono">{grouped[g.id].length}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Sticky NLE-style ruler */}
      <div className="work-ruler" ref={rulerRef} aria-hidden="true">
        <div className="container work-ruler-inner">
          <span className="ruler-track mono">{currentGroup}</span>
          <div className="ruler-scale">
            <span className="ruler-ticks" />
            <span className="ruler-head" />
          </div>
          <span className="ruler-tc mono" ref={tcRef}>
            00:00:00:00
          </span>
        </div>
      </div>

      <div className="container">
        {visibleGroups.map((g) => {
          const items = grouped[g.id];
          const isShort = g.id === 'INSTAGRAM ADS / SHORT-FORM CONTENT';
          const reels = isShort ? items.filter((p) => !p.isLandscape && p.aspectRatio !== '16/9') : [];
          const wide = isShort ? items.filter((p) => p.isLandscape || p.aspectRatio === '16/9') : [];
          const openGroup = open(isShort ? [...reels, ...wide] : items);

          return (
            <div className="track-group" key={g.id} data-code={g.code}>
              <div className="track-head">
                <span className="track-code mono">{g.code}</span>
                <h3 className="track-title">{g.label}</h3>
                <p className="track-blurb">{g.blurb}</p>
              </div>

              {isShort ? (
                <>
                  <LoopCarousel
                    items={reels}
                    onOpen={openGroup}
                    variant="vertical"
                    direction={1}
                    speed={50}
                    label="Short-form reels, moving left to right"
                  />
                  {wide.length > 0 && (
                    <div className="grid-2 wide-cuts">
                      {wide.map((p, i) => (
                        <VideoCard key={p.id} project={p} index={reels.length + i} variant="landscape" onOpen={openGroup} />
                      ))}
                    </div>
                  )}
                </>
              ) : g.id === 'CINEMATICS' ? (
                <LoopCarousel
                  items={items}
                  onOpen={openGroup}
                  variant="landscape"
                  direction={-1}
                  speed={55}
                  label="Cinematic films, moving right to left"
                />
              ) : (
                <div className={`grid-2 ${g.id === 'SAAS VIDEOS' ? 'grid-auto' : ''}`}>
                  {items.map((p, i) => (
                    <VideoCard
                      key={p.id}
                      project={p}
                      index={i}
                      variant={g.id === 'SAAS VIDEOS' || p.aspectRatio === 'auto' ? 'auto' : 'landscape'}
                      onOpen={openGroup}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {modal && <ProjectModal list={modal.list} index={modal.index} onClose={close} onNavigate={navigate} />}
    </section>
  );
}
