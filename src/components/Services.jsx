import React, { useEffect, useRef, useState } from 'react';
import { SERVICES } from '../data/services';
import { Reveal, RevealTitle } from './fx';
import { prefersReducedMotion } from '../hooks';

const titleCase = (t) => t.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
const N = SERVICES.length;
const SLOTS = N * 2; // two laps of the services close the ring, so there is always a card on each side
const STEP = 360 / SLOTS;
const HOLD = 3600; // ms each card stays at the front

/**
 * Endless card carousel: the services sit on a closed 3D ring that keeps
 * turning on its own, one card at a time, round and round. Clicking a side card or a tab turns it there.
 */
export function Services() {
  const stageRef = useRef(null);
  const ringRef = useRef(null);
  const [turn, setTurn] = useState(0); // keeps counting up, so the ring always turns the same way
  const [radius, setRadius] = useState(500);
  const visible = useRef(false);

  const front = ((turn % SLOTS) + SLOTS) % SLOTS;
  const active = front % N;

  // ring radius follows the card width
  useEffect(() => {
    const measure = () => {
      const w = ringRef.current?.offsetWidth || 420;
      setRadius(w / 2 / Math.tan(((STEP / 2) * Math.PI) / 180) + 24);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  // only turn while on screen
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => (visible.current = e.isIntersecting), { threshold: 0.3 });
    io.observe(stageRef.current);
    return () => io.disconnect();
  }, []);

  // every change of card (automatic or clicked) restarts the countdown,
  // so a card you pick gets its full time at the front
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let id = 0;
    const tick = () => {
      if (visible.current && !document.hidden) setTurn((t) => t + 1);
      else id = setTimeout(tick, 500);
    };
    id = setTimeout(tick, HOLD);
    return () => clearTimeout(id);
  }, [turn]);

  // Scrolling (or swiping sideways) over the cards turns the ring instead of the page.
  // The empty space around them still scrolls the page as normal.
  useEffect(() => {
    const ring = ringRef.current;
    const stage = stageRef.current;
    if (!ring || !stage) return;
    // Is the pointer over the card area? Hit-testing the turning 3D cards is unreliable
    // mid-spin, so measure the ring's own flat box instead.
    const overCards = (e) => {
      const st = stage.getBoundingClientRect();
      const x = st.left + ring.offsetLeft;
      const y = st.top + ring.offsetTop;
      return e.clientX >= x && e.clientX <= x + ring.offsetWidth && e.clientY >= y && e.clientY <= y + ring.offsetHeight;
    };
    let acc = 0;
    let lockUntil = 0;
    let resetId = 0;
    const onWheel = (e) => {
      if (!overCards(e)) return; // the empty space around the cards scrolls the page
      e.preventDefault();
      e.stopPropagation(); // keep Lenis from also scrolling the page
      const now = performance.now();
      // use whichever axis the gesture mostly moves on (mouse wheels: vertical, trackpads: either)
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      clearTimeout(resetId);
      resetId = setTimeout(() => (acc = 0), 220);
      if (now < lockUntil) return; // one card per flick, so a trackpad swipe doesn't spin it wildly
      acc += e.deltaMode === 1 ? delta * 33 : delta;
      if (Math.abs(acc) >= 40) {
        const dir = Math.sign(acc); // read now: the state update may run after acc is reset
        acc = 0;
        setTurn((t) => t + dir);
        lockUntil = now + 650;
      }
    };
    let sx = 0;
    let sy = 0;
    const onTouchStart = (e) => {
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
    };
    const onTouchEnd = (e) => {
      const t = e.changedTouches[0];
      const dx = t.clientX - sx;
      const dy = t.clientY - sy;
      // a sideways swipe turns the ring; an up/down swipe is left to scroll the page
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) setTurn((n) => n + (dx < 0 ? 1 : -1));
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    ring.addEventListener('touchstart', onTouchStart, { passive: true });
    ring.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      clearTimeout(resetId);
      stage.removeEventListener('wheel', onWheel);
      ring.removeEventListener('touchstart', onTouchStart);
      ring.removeEventListener('touchend', onTouchEnd);
    };
  }, []);

  // turn the shortest way round to a slot
  const goToSlot = (slot) => {
    let d = slot - front;
    if (d > SLOTS / 2) d -= SLOTS;
    if (d < -SLOTS / 2) d += SLOTS;
    setTurn((t) => t + d);
  };
  // nearest slot that shows service i
  const goToService = (i) => {
    const a = i;
    const b = i + N;
    const dist = (s) => Math.min((s - front + SLOTS) % SLOTS, (front - s + SLOTS) % SLOTS);
    goToSlot(dist(a) <= dist(b) ? a : b);
  };

  return (
    <section className="services section" id="services">
      <div className="container">
        <header className="sec-head">
          <RevealTitle className="sec-title">
            What I can <em>do</em> for you
          </RevealTitle>
          <Reveal as="p" className="sec-blurb" delay={160}>
            End-to-end — from planning the shoot to exporting the last frame.
          </Reveal>
        </header>
      </div>

      <div className="svc-stage" ref={stageRef}>
        <div
          className="svc-ring"
          ref={ringRef}
          data-lenis-prevent
          style={{ transform: `translateZ(${-radius}px) rotateY(${-turn * STEP}deg)` }}
        >
          {Array.from({ length: SLOTS }, (_, slot) => {
            const s = SERVICES[slot % N];
            const away = Math.min((slot - front + SLOTS) % SLOTS, (front - slot + SLOTS) % SLOTS);
            return (
              <article
                key={slot}
                className={`svc-card svc-c${slot % N} ${away === 0 ? 'is-front' : ''}`}
                style={{
                  transform: `rotateY(${slot * STEP}deg) translateZ(${radius}px)`,
                  opacity: away === 0 ? 1 : away === 1 ? 0.6 : 0,
                  filter: away === 0 ? 'none' : 'brightness(0.45)',
                  pointerEvents: away <= 1 ? 'auto' : 'none',
                }}
                onClick={() => away !== 0 && goToSlot(slot)}
                data-cursor={away === 0 ? undefined : 'SPIN'}
                aria-hidden={away !== 0}
              >
                <div className="svc-card-media">
                  <img src={s.previewImage} alt="" loading="lazy" className="graded" />
                </div>
                <div className="svc-card-body">
                  <span className="svc-card-tag mono">{s.tag}</span>
                  <h3 className="svc-card-title">{titleCase(s.title)}</h3>
                  <p className="svc-card-desc">{s.description}</p>
                  <div className="svc-chips">
                    {s.details.map((d) => (
                      <span key={d} className="chip">
                        {d}
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="svc-dots" role="tablist" aria-label="Services">
          {SERVICES.map((s, i) => (
            <button
              key={s.number}
              type="button"
              role="tab"
              aria-selected={i === active}
              className={`svc-dot ${i === active ? 'is-on' : ''}`}
              onClick={() => goToService(i)}
            >
              <span className="mono">{s.number}</span> {titleCase(s.title)}
              {i === active && <i className="svc-dot-bar" key={turn} />}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
