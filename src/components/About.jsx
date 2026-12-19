import React, { useEffect, useRef, useState } from 'react';
import { Reveal, RevealTitle } from './fx';
import { prefersReducedMotion, useInView } from '../hooks';

const TOOLS = [
  { label: 'Premiere Pro', x: 3, y: 6, r: -6 },
  { label: 'After Effects', x: 37, y: 4, r: 4 },
  { label: 'Ad Strategy', x: 71, y: 8, r: 6 },
  { label: 'Lightroom', x: 6, y: 30, r: 5 },
  { label: 'Color Grading', x: 36, y: 29, r: -2 },
  { label: 'Photoshop', x: 70, y: 32, r: -3 },
  { label: 'Claude', x: 4, y: 54, r: -4 },
  { label: 'ChatGPT', x: 25, y: 56, r: 3 },
  { label: 'Gemini', x: 48, y: 53, r: -3 },
  { label: 'Antigravity', x: 69, y: 56, r: 4 },
  { label: 'Cinematography', x: 2, y: 78, r: -4 },
  { label: 'Motion Graphics', x: 38, y: 77, r: 3 },
  { label: 'Codex', x: 72, y: 75, r: -5 },
];

/* Drag the handle to flip between flat LOG footage and the graded look. */
function GradeCompare() {
  const [pos, setPos] = useState(50);
  const [ref, inView] = useInView({ threshold: 0.5 });
  const boxRef = useRef(null);
  const dragging = useRef(false);
  const touched = useRef(false);

  // One-time "wiggle" so people notice it's interactive
  useEffect(() => {
    if (!inView || prefersReducedMotion()) return;
    const frames = [50, 28, 72, 50];
    let i = 0;
    const id = setInterval(() => {
      if (touched.current) return clearInterval(id);
      i += 1;
      if (i >= frames.length) return clearInterval(id);
      setPos(frames[i]);
    }, 650);
    return () => clearInterval(id);
  }, [inView]);

  const setFromEvent = (e) => {
    const r = boxRef.current.getBoundingClientRect();
    setPos(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)));
  };

  return (
    <div
      ref={(el) => {
        boxRef.current = el;
        ref.current = el;
      }}
      className={`grade ${dragging.current ? 'is-dragging' : ''}`}
      style={{ '--pos': `${pos}%` }}
      onPointerDown={(e) => {
        touched.current = true;
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        setFromEvent(e);
      }}
      onPointerMove={(e) => dragging.current && setFromEvent(e)}
      onPointerUp={() => {
        dragging.current = false;
      }}
      data-cursor="DRAG ⟷"
      role="slider"
      aria-label="Compare ungraded and graded portrait"
      aria-valuenow={Math.round(pos)}
      aria-valuemin={0}
      aria-valuemax={100}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') setPos((p) => Math.max(0, p - 5));
        if (e.key === 'ArrowRight') setPos((p) => Math.min(100, p + 5));
      }}
    >
      <img src="/images/profile/profile.jpeg" alt="Raunak Chhabra" className="grade-img grade-log" draggable="false" />
      <img src="/images/profile/profile.jpeg" alt="" className="grade-img grade-graded graded" draggable="false" />
      <span className="grade-tag left mono">LOG</span>
      <span className="grade-tag right mono">GRADED</span>
      <span className="grade-handle">
        <span className="grade-knob">⟷</span>
      </span>
    </div>
  );
}

/* Stickers you can drag around the board. */
function ToolBoard() {
  const boardRef = useRef(null);
  const [positions, setPositions] = useState(() => TOOLS.map((t) => ({ x: t.x, y: t.y })));
  const drag = useRef(null);

  const onDown = (i) => (e) => {
    const board = boardRef.current.getBoundingClientRect();
    const el = e.currentTarget.getBoundingClientRect();
    drag.current = { i, offX: e.clientX - el.left, offY: e.clientY - el.top, board, w: el.width, h: el.height };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.classList.add('is-held');
  };
  const onMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const x = ((e.clientX - d.offX - d.board.left) / d.board.width) * 100;
    const y = ((e.clientY - d.offY - d.board.top) / d.board.height) * 100;
    const maxX = 100 - (d.w / d.board.width) * 100;
    const maxY = 100 - (d.h / d.board.height) * 100;
    setPositions((prev) =>
      prev.map((p, idx) => (idx === d.i ? { x: Math.min(maxX, Math.max(0, x)), y: Math.min(maxY, Math.max(0, y)) } : p))
    );
  };
  const onUp = (e) => {
    drag.current = null;
    e.currentTarget.classList.remove('is-held');
  };

  return (
    <div className="toolboard" ref={boardRef}>
      <span className="toolboard-hint mono">Toolkit — drag the stickers</span>
      {TOOLS.map((t, i) => (
        <span
          key={t.label}
          className="sticker"
          style={{ left: `${positions[i].x}%`, top: `${positions[i].y}%`, '--r': `${t.r}deg` }}
          onPointerDown={onDown(i)}
          onPointerMove={onMove}
          onPointerUp={onUp}
          data-cursor="GRAB"
        >
          {t.label}
        </span>
      ))}
    </div>
  );
}

export function About() {
  return (
    <section className="about section" id="about">
      <div className="container about-grid">
        <Reveal className="about-media">
          <GradeCompare />
          <p className="about-caption mono">↑ Drag to grade the shot</p>
        </Reveal>

        <div className="about-text">
          <RevealTitle className="sec-title">
            Hey, I’m <em>Raunak</em>
          </RevealTitle>
          <Reveal as="p" className="about-lead" delay={140}>
            Video editor and cinematographer from Delhi NCR, making ads, social content and short films that look
            good, feel intentional and actually make people stop scrolling.
          </Reveal>
          <Reveal as="p" className="about-body" delay={200}>
            I like being in the whole process — planning the shoot, framing it, cutting it, grading it and adding
            the motion and sound that make it land. Right now I’m editing and shooting at Ace Stayz, cutting
            performance ads for Apsyra, and finishing my B.Tech in CSE (Data Science) at AKGEC.
          </Reveal>

          <Reveal delay={320}>
            <ToolBoard />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
