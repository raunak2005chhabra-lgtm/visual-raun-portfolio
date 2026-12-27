import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { TapeScene } from './TapeDeck';
import { Reveal, RevealTitle } from './fx';
import { prefersReducedMotion, useInView } from '../hooks';
import { PROJECTS } from '../data/projects';

const FILM = PROJECTS.find(project => project.id === 'bring-it-to-life');
const PREVIEW = `/videos/previews/${FILM.id}`;
const POSTER = PREVIEW + '-opening.jpg';
const FPS = 50;

const pad = n => String(n).padStart(2, '0');
const timecode = frame => `00:00:${pad(Math.floor(frame / FPS))}:${pad(frame % FPS)}`;

function Process() {
  const [section, visible] = useInView({ threshold: 0.12, once: false });
  const [windowRef, near] = useInView({ threshold: 0, rootMargin: '350px' });
  const video = useRef(null);
  const track = useRef(null);
  const counter = useRef(null);
  const slider = useRef(null);
  const [lastFrame, setLastFrame] = useState(0);
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [dragging, setDragging] = useState(false);
  const [failed, setFailed] = useState(false);

  const showFrame = useCallback(frame => {
    const index = Math.min(lastFrame, Math.max(0, frame));
    track.current.style.setProperty('--position', `${100 * index / lastFrame}%`);
    counter.current.textContent = timecode(index);
    slider.current.value = index;
    slider.current.setAttribute('aria-valuetext', timecode(index));
  }, [lastFrame]);

  useEffect(() => {
    const film = video.current;
    if (failed || !near || !visible || !playing || dragging || !lastFrame) return;
    let cancelled = false;
    let raf;
    let previous = -1;
    const tick = () => {
      const frame = Math.floor(film.currentTime * FPS);
      if (previous !== frame && !film.seeking) {
        showFrame(frame);
        previous = frame;
      }
      raf = requestAnimationFrame(tick);
    };
    film.play().catch(() => { if (!cancelled) setPlaying(false); });
    tick();
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      film.pause();
    };
  }, [near, visible, playing, dragging, failed, lastFrame, showFrame]);

  const seek = frame => {
    showFrame(frame);
    // Seek just inside the selected frame, including at an edit point.
    video.current.currentTime = (frame + 0.05) / FPS;
  };

  return (
    <section className="manifesto section" id="intro" ref={section} aria-label="How I work" data-still={failed || undefined}>
      <div className="container">
        <div className="mf-header">
          <p className="mf-kicker mono"><span aria-hidden="true" />How I work</p>
          <span className="mf-rule" />
        </div>
        <Reveal as="h2" className="mf-opener">
          <span className="sr-only">I frame. I cut.</span>
          <span className="mf-type" aria-hidden="true">
            <span className="mf-window" ref={windowRef}>
              {failed ? <img src={POSTER} alt="" /> : <video
                ref={video} src={near ? PREVIEW + '-full.mp4' : undefined} poster={POSTER}
                preload="metadata" muted loop playsInline
                onLoadedMetadata={e => setLastFrame(Math.round(e.currentTarget.duration * FPS) - 1)}
                onError={() => { setFailed(true); setPlaying(false); }}
              />}
            </span>
            <span className="mf-ink"><span><b>I frame</b><i /></span><span><b>I cut</b><i /></span></span>
          </span>
        </Reveal>
        <div className="mf-toolbar">
          <RevealTitle as="p" className="mf-line">{FILM.title}</RevealTitle>
          <span className="mf-help mono" aria-hidden="true">Drag to scrub</span>
          <span className="mf-time mono" aria-hidden="true" ref={counter}>{timecode(0)}</span>
          <button
            className="mf-toggle" disabled={failed} type="button"
            onClick={() => setPlaying(value => !value)}
            aria-label={playing ? 'Pause filmstrip' : 'Play filmstrip'}
          >
            {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
          </button>
        </div>

        <div className="mf-track" ref={track}>
          <div className="mf-ruler" aria-hidden="true" />
          <div className="mf-frames graded" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <span key={i} style={{ '--tile': `${100 * i / 11}%` }} />
            ))}
          </div>
          <span className="mf-needle" aria-hidden="true" />
          <input
            ref={slider} type="range" min={0} max={lastFrame} defaultValue={0} disabled={failed || !lastFrame}
            aria-label={`Scrub through ${FILM.title}`} data-cursor="Scrub"
            onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); setDragging(true); }}
            onLostPointerCapture={() => setDragging(false)}
            onPointerCancel={() => setDragging(false)}
            onChange={e => seek(e.target.valueAsNumber)}
            onKeyDown={e => { if (e.key.startsWith('Arrow') || ['Home', 'End'].includes(e.key)) setPlaying(false); }}
          />
        </div>
      </div>
    </section>
  );
}

export function Manifesto() {
  return (
    <>
      <Process />
      <TapeScene />
    </>
  );
}
