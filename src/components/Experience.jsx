import React, { useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { CONTACT_INFO, EXPERIENCE_ENTRIES } from '../data/experience';
import { Magnetic, Reveal, RevealTitle } from './fx';

const RANGE_START = new Date(2023, 0, 1);
const lastYear = Math.max(2026, new Date().getFullYear());
const RANGE_END = new Date(lastYear + 1, 0, 1);
const YEARS = Array.from({ length: lastYear - RANGE_START.getFullYear() + 1 }, (_, i) => RANGE_START.getFullYear() + i);

const toDate = (ym) => {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1);
};
const pct = (d) => ((d - RANGE_START) / (RANGE_END - RANGE_START)) * 100;
const fromPct = (p) => new Date(RANGE_START.getTime() + (p / 100) * (RANGE_END - RANGE_START));
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const stamp = (d) => `${MONTHS[d.getMonth()]} ’${String(d.getFullYear()).slice(2)}`;
const MONTH_PCT = 100 / (YEARS.length * 12);

const highlight = (text, phrases = []) => {
  if (!phrases.length) return text;
  const pattern = new RegExp(`(${phrases.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  return text.split(pattern).map((part, i) =>
    phrases.some((p) => p.toLowerCase() === part.toLowerCase()) ? (
      <mark key={i}>{part}</mark>
    ) : (
      part
    )
  );
};

export function Experience() {
  const [selected, setSelected] = useState(0);
  const now = useMemo(() => {
    const d = new Date();
    return d > RANGE_END ? RANGE_END : d;
  }, []);

  const clips = EXPERIENCE_ENTRIES.map((e) => {
    const start = toDate(e.start);
    const end = e.end ? toDate(e.end) : now;
    const left = pct(start);
    return { ...e, left, width: Math.max(3, pct(end) - left) };
  });
  const item = clips[selected];

  // The playhead: drag it (or click the ruler) to scrub through time; the role
  // running at that moment loads into the viewer below.
  const nowPct = pct(now);
  const [head, setHead] = useState(nowPct);
  const laneRef = useRef(null);
  const atNow = Math.abs(head - nowPct) < MONTH_PCT / 2;

  const moveHead = (p) => {
    const v = Math.min(100, Math.max(0, p));
    setHead(v);
    // Prefer the newest role, keeping the selected layer for identical dates.
    const hit = clips.findIndex((c) => v >= c.left && v <= c.left + c.width);
    if (hit === -1) return;
    if (clips[hit].start !== item.start || clips[hit].end !== item.end) setSelected(hit);
  };
  const pctFromEvent = (e) => {
    const r = laneRef.current.getBoundingClientRect();
    return ((e.clientX - r.left) / r.width) * 100;
  };
  const onHeadDown = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    e.currentTarget.classList.add('is-dragging');
    moveHead(pctFromEvent(e));
  };
  const onHeadMove = (e) => {
    if (e.currentTarget.classList.contains('is-dragging')) moveHead(pctFromEvent(e));
  };
  const onHeadUp = (e) => e.currentTarget.classList.remove('is-dragging');
  const onHeadKey = (e) => {
    const step = { ArrowLeft: -MONTH_PCT, ArrowRight: MONTH_PCT, ArrowDown: -MONTH_PCT, ArrowUp: MONTH_PCT }[e.key];
    if (step) {
      e.preventDefault();
      moveHead(head + step);
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      moveHead(e.key === 'Home' ? 0 : nowPct);
    }
  };

  return (
    <section className="experience section" id="experience">
      <div className="container">
        <header className="sec-head">
          <RevealTitle className="sec-title">
            Where I’ve <em>worked</em>
          </RevealTitle>
          <Reveal as="p" className="sec-blurb" delay={160}>
            Drag the playhead or select a role.
          </Reveal>
        </header>

        <Reveal className="xp-timeline">
          <div className="xp-ruler">
            <span className="xp-label-col" />
            <div className="xp-years" onPointerDown={(e) => moveHead(pctFromEvent(e))} data-cursor="SCRUB">
              {YEARS.map((y) => (
                <span key={y} className="mono" style={{ left: `${pct(new Date(y, 0, 1))}%` }}>
                  {y}
                </span>
              ))}
            </div>
          </div>

          {clips.map((c, i) => (
            <button
              key={c.id}
              className={`xp-track ${selected === i ? 'is-selected' : ''}`}
              aria-pressed={selected === i}
              onClick={() => {
                setSelected(i);
                setHead(c.left + c.width / 2);
              }}
              onMouseEnter={() => setSelected(i)}
              data-cursor="LOAD CLIP"
            >
              <span className="xp-label-col">
                <span className="mono xp-v">V{clips.length - i}</span>
                <span className="xp-company">{c.shortName || c.company}</span>
              </span>
              <span className="xp-lane">
                <span className="xp-clip" style={{ left: `${c.left}%`, width: `${c.width}%` }}>
                  <span className="xp-clip-wave" />
                </span>
              </span>
            </button>
          ))}

          <div className="xp-now" ref={laneRef} style={{ '--now': `${head}%` }}>
            <div
              className="xp-head"
              role="slider"
              tabIndex={0}
              aria-label="Timeline playhead"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(head)}
              aria-valuetext={atNow ? 'Now' : stamp(fromPct(head))}
              onPointerDown={onHeadDown}
              onPointerMove={onHeadMove}
              onPointerUp={onHeadUp}
              onPointerCancel={onHeadUp}
              onDoubleClick={() => moveHead(nowPct)}
              onKeyDown={onHeadKey}
              data-cursor="DRAG"
            >
              <span className="xp-head-label mono">{atNow ? 'NOW' : stamp(fromPct(head))}</span>
            </div>
            {!atNow && (
              <button type="button" className="xp-head-reset mono" onClick={() => moveHead(nowPct)}>
                ↺ Back to now
              </button>
            )}
          </div>
        </Reveal>

        <div className="xp-viewer" key={item.id}>
          <div className="xp-viewer-top mono">
            <span>
              <span className="rec-dot" /> {item.period}
            </span>
          </div>
          <h3 className="xp-company-big">{item.company}</h3>
          <p className="xp-role">{item.role}</p>
          <p className="xp-desc">{highlight(item.description, item.accentPhrases)}</p>
          <div className="xp-tags">
            {item.highlights.map((h) => (
              <span key={h} className="chip">
                {h}
              </span>
            ))}
          </div>
        </div>

        <Reveal className="resume-strip">
          <div>
            <p className="resume-strip-title">Raunak Chhabra · Résumé</p>
          </div>
          <Magnetic>
            <a
              className="btn btn-primary"
              href={`/resume/${CONTACT_INFO.resumeFile}`}
              download="Raunak_Chhabra_Resume.pdf"
              data-cursor="GET PDF"
            >
              Download résumé <Download size={18} />
            </a>
          </Magnetic>
        </Reveal>
      </div>
    </section>
  );
}
