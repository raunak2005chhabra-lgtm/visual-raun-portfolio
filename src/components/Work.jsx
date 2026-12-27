import React, { useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { PROJECTS, TRACKS } from '../data/projects';
import { LoopCarousel } from './LoopCarousel';
import { Reveal, RevealTitle } from './fx';
import { useScrollProgress } from '../hooks';

const FILTERS = [{ label: 'All', items: PROJECTS }, ...TRACKS];

export function Work({ onOpen, paused }) {
  const [filter, setFilter] = useState(FILTERS[0]);
  const sectionRef = useRef(null);
  const rulerRef = useRef(null);
  const tcRef = useRef(null);
  const trackRef = useRef(null);
  const groups = filter.code ? [filter] : TRACKS;
  const visible = filter.items;

  useScrollProgress(sectionRef, (_, rect) => {
    const fraction = Math.max(0, Math.min(1, (80 - rect.top) / Math.max(1, rect.height - window.innerHeight)));
    rulerRef.current.style.setProperty('--p', fraction.toFixed(4));
    const frames = Math.floor(204 * 24 * fraction);
    tcRef.current.textContent = [0, Math.floor(frames / 1440), Math.floor(frames / 24) % 60, frames % 24]
      .map(value => String(value).padStart(2, '0')).join(':');
    const rows = sectionRef.current.querySelectorAll('.track-group');
    const active = Array.from(rows).findLast(row => row.getBoundingClientRect().top < window.innerHeight * 0.45);
    trackRef.current.textContent = (active || rows[0]).dataset.code;
  });

  return (
    <section className="work section" id="work" ref={sectionRef} aria-label="Selected Work">
      <div className="container">
        <header className="sec-head">
          <RevealTitle className="sec-title">Selected <em>Work</em></RevealTitle>
          <Reveal as="p" className="sec-blurb" delay={160}>
            Drag to browse. Select a film to watch with sound.
          </Reveal>
        </header>

        <div className="work-filters" role="group" aria-label="Filter work">
          {FILTERS.map(option => (
            <button key={option.label} aria-pressed={option === filter} className="filter-btn" onClick={() => setFilter(option)}>
              {option.code && <span className="mono">{option.code}</span>}
              {option.label}
              <span className="mono">{option.items.length}</span>
            </button>
          ))}
        </div>
        <label className="work-select">
          <select aria-label="Filter work" value={filter.label} onChange={e => setFilter(FILTERS[e.target.selectedIndex])}>
            {FILTERS.map(({ label, items }) => (
              <option key={label} value={label}>{label === 'All' ? 'All projects' : label} ({items.length})</option>
            ))}
          </select>
          <ChevronDown size={18} aria-hidden="true" />
        </label>
      </div>

      <div className="work-ruler" ref={rulerRef} aria-hidden="true">
        <div className="container work-ruler-inner">
          <span className="ruler-track mono" key={filter.label} ref={trackRef}>{groups[0].code}</span>
          <div className="ruler-scale">
            <span className="ruler-ticks" />
            <span className="ruler-head" />
          </div>
          <span className="ruler-tc mono" ref={tcRef}>00:00:00:00</span>
        </div>
      </div>

      {groups.map(group => (
        <div className="track-group" id={group.id} data-code={group.code} key={group.code}>
          <div className="container" id={group.legacyId}>
            <div className="track-head">
              <span className="track-code mono">{group.code}</span>
              <h3 className="track-title">{group.label}</h3>
              <p className="track-blurb">{group.blurb}</p>
            </div>
          </div>
          <LoopCarousel
            label={group.label}
            items={group.items}
            speed={group.speed}
            paused={paused}
            onOpen={project => onOpen(project, visible)}
          />
        </div>
      ))}
    </section>
  );
}
