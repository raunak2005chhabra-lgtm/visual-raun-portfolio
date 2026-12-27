import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { prefersReducedMotion, useInView } from '../hooks';
import { VideoCard } from './VideoCard';

const wrap = (x, length) => ((x % length) + length) % length;
const startPosition = -0.15;

// Move cards across the seam without remounting their videos or changing tab order.
// Positions are in card widths including the gap, so resize preserves the current clip.
function paint(track, progress, motion, count) {
  const { position, step } = motion;
  const slots = track.children;
  const offset = wrap(position, slots.length);
  const first = Math.floor(offset);
  if (motion.first !== first) {
    for (let i = 0; i < slots.length; i++) {
      slots[i].style.transform = i < first ? `translateX(${slots.length * step}px)` : '';
    }
    motion.first = first;
  }
  track.style.transform = `translate3d(${-offset * step}px, 0, 0)`;
  const fraction = wrap(position - startPosition, count) / count;
  progress.style.transform = `translateX(${fraction * 400}%)`;
}

export function LoopCarousel({ items, label, speed, paused, onOpen }) {
  const [viewport, visible] = useInView({ threshold: 0, once: false });
  const track = useRef(null);
  const progress = useRef(null);
  const motion = useRef({
    position: startPosition, step: 1, first: null, factor: 0,
    hover: false, keyboard: false, dragged: false, drag: null, tween: null,
  });
  const [copies, setCopies] = useState(1);
  const [stopped, setStopped] = useState(false);
  const reduced = prefersReducedMotion();
  const portrait = items[0].portrait;
  const count = items.length;

  useLayoutEffect(() => {
    const row = track.current;
    const view = viewport.current;
    const measure = () => {
      const m = motion.current;
      m.step = row.firstElementChild.getBoundingClientRect().width + parseFloat(getComputedStyle(row).columnGap);
      // An extra slot must be available while a card straddles the left edge.
      setCopies(Math.ceil((view.clientWidth / m.step + 1) / count));
      m.first = null;
      paint(row, progress.current, m, count);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(view);
    observer.observe(row.firstElementChild);
    return () => observer.disconnect();
  }, [copies, count, viewport]);

  useEffect(() => {
    if (!visible || paused) return;
    let frame;
    let last = performance.now();
    const animate = now => {
      const dt = Math.min(64, now - last);
      last = now;
      const m = motion.current;
      // Hold still under the pointer, then ease back into the original speed.
      const hold = stopped || reduced || m.hover || m.keyboard || m.drag;
      m.factor = hold ? 0 : m.factor + (1 - m.factor) * 0.08;
      if (m.tween) {
        const t = Math.min(1, Math.max(0, (now - m.tween.start) / 500));
        m.position = m.tween.from + m.tween.step * (1 - (1 - t) ** 3);
        if (t === 1) m.tween = null;
      } else if (!m.drag && m.factor > 0.001) {
        m.position += (speed * dt * m.factor) / (1000 * m.step);
      }
      if (m.previous !== m.position) {
        paint(track.current, progress.current, m, count);
        m.previous = m.position;
      }
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [visible, paused, stopped, reduced, speed, count]);

  useEffect(() => {
    const view = viewport.current;
    const roll = e => {
      const m = motion.current;
      if (paused || m.drag || e.ctrlKey || e.metaKey) return;
      // Leave vertical scrolling and pinch zoom to the page.
      const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (!horizontal && !e.shiftKey) return;
      e.preventDefault();
      e.stopPropagation();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? view.clientWidth : 1;
      m.tween = null;
      m.position += (horizontal ? e.deltaX : e.deltaY) * unit / m.step;
    };
    view.addEventListener('wheel', roll, { passive: false });
    return () => view.removeEventListener('wheel', roll);
  }, [paused, viewport]);

  const startDrag = e => {
    if (!e.isPrimary || e.button !== 0) return;
    const m = motion.current;
    if (m.drag) return;
    // Capture on the button so a quick drag can cross the row's edge and a tap still clicks.
    const handle = e.target.closest('.vcard') || e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    m.drag = { id: e.pointerId, x: e.clientX, position: m.position };
    m.keyboard = false;
    m.dragged = false;
    m.tween = null;
  };
  const moveDrag = e => {
    const m = motion.current;
    if (m.drag?.id !== e.pointerId) return;
    const dx = e.clientX - m.drag.x;
    if (!m.dragged && Math.abs(dx) > 6) {
      m.dragged = true;
      e.currentTarget.classList.add('is-dragging');
    }
    if (m.dragged) m.position = m.drag.position - dx / m.step;
  };
  const endDrag = e => {
    if (motion.current.drag?.id !== e.pointerId) return;
    motion.current.drag = null;
    e.currentTarget.classList.remove('is-dragging');
  };
  const nudge = step => {
    const m = motion.current;
    if (reduced) m.position += step;
    else m.tween = { from: m.position, step, start: performance.now() };
  };
  const focusCard = (e, i) => {
    if (!e.target.matches(':focus-visible')) return;
    const m = motion.current;
    m.keyboard = true;
    m.factor = 0;
    m.tween = null;
    const rect = e.target.getBoundingClientRect();
    if (rect.left < 12 || rect.right > viewport.current.clientWidth - 12) {
      m.position = i + startPosition;
      paint(track.current, progress.current, m, count);
    }
  };

  return (
    <div className={`loop loop--${portrait ? 'vertical' : 'landscape'}`} role="group" aria-label={label}>
      <div
        ref={viewport}
        className="loop-viewport"
        onPointerEnter={e => { motion.current.hover = e.pointerType === 'mouse'; }}
        onPointerLeave={() => { motion.current.hover = false; }}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onBlur={() => { motion.current.keyboard = false; }}
        data-cursor="DRAG ⟷"
      >
        <div className="loop-track" ref={track}>
          {Array.from({ length: count * copies }, (_, i) => {
            const project = items[i % count];
            const clone = i >= count;
            return (
              <div key={i} className="loop-item" aria-hidden={clone || undefined} onFocus={e => focusCard(e, i)}>
                <VideoCard
                  project={project}
                  clone={clone}
                  paused={paused || stopped}
                  onOpen={e => { if (!motion.current.dragged || e.detail === 0) onOpen(project); }}
                />
              </div>
            );
          })}
        </div>
      </div>
      <div className="container loop-controls">
        {!reduced && (
          <button
            className="loop-dir mono"
            onClick={() => setStopped(value => !value)}
            aria-label={`${stopped ? 'Resume' : 'Pause'} ${label} previews`}
          >
            {stopped ? <Play size={14} /> : <Pause size={14} />}
            {stopped ? 'Paused' : 'Rolling'}
          </button>
        )}
        <div className="reel-scrub" aria-hidden="true"><span ref={progress} /></div>
        <button className="round-btn" onClick={() => nudge(-1)} aria-label="Previous clip"><ArrowLeft size={18} /></button>
        <button className="round-btn" onClick={() => nudge(1)} aria-label="Next clip"><ArrowRight size={18} /></button>
      </div>
    </div>
  );
}
