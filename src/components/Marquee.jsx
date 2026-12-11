import React, { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../hooks';

const ROW_A = ['Video Editing', 'Cinematography', 'Color Grading', 'Motion Graphics', 'Sound Design', 'Photography'];
const ROW_B = ['Meta Ads', 'Reels & Shorts', 'Brand Films', 'Short Films', 'AI Video', 'Product Shoots'];

/* Ticker whose speed reacts to how fast you scroll. */
function Track({ items, direction = 1, className = '' }) {
  const trackRef = useRef(null);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || prefersReducedMotion()) return;
    let x = 0;
    let lastY = window.scrollY;
    let boost = 0;
    let raf;

    const loop = () => {
      const y = window.scrollY;
      const delta = y - lastY;
      lastY = y;
      boost += (Math.min(40, Math.abs(delta)) - boost) * 0.1;
      const speed = (0.6 + boost * 0.35) * direction * (delta < 0 ? -1 : 1);
      const half = track.scrollWidth / 2;
      x -= speed;
      if (x <= -half) x += half;
      if (x > 0) x -= half;
      track.style.transform = `translate3d(${x}px, 0, 0)`;
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [direction]);

  const content = [...items, ...items];
  return (
    <div className={`marquee-band ${className}`}>
      <div className="marquee-track" ref={trackRef}>
        {[0, 1].map((dup) => (
          <div className="marquee-group" key={dup} aria-hidden={dup === 1}>
            {content.map((item, i) => (
              <span className="marquee-item" key={`${dup}-${i}`}>
                {item}
                <span className="marquee-star">✦</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Marquee() {
  return (
    <section className="marquee" aria-label="Skills">
      <Track items={ROW_A} direction={1} className="band-a" />
      <Track items={ROW_B} direction={-1} className="band-b" />
    </section>
  );
}
