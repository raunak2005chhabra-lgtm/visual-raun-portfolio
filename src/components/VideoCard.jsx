import React, { useEffect, useRef, useState } from 'react';
import { hasFinePointer, prefersReducedMotion, useAutoplayVideo } from '../hooks';

export function VideoCard({ project, onOpen, paused, clone }) {
  const cardRef = useRef(null);
  const tiltRef = useRef(null);
  const progressRef = useRef(null);
  const entryX = useRef(0);
  const framesRef = useRef(null);
  const seekTimer = useRef(null);
  const [ready, setReady] = useState(false);
  const [scrubbing, setScrubbing] = useState(false);
  const reduced = prefersReducedMotion();
  const { containerRef, videoRef, shouldLoad, onReady } = useAutoplayVideo(project.preview, {
    preloadMargin: '240px',
    threshold: 0.1,
    paused: paused || reduced || scrubbing,
  });

  useEffect(() => () => clearTimeout(seekTimer.current), []);

  // Show the matching tile immediately. Only seek the decoder once the pointer settles.
  const scrub = x => {
    const video = videoRef.current;
    if (!ready || paused || reduced || !Number.isFinite(video.duration)) return;
    const rect = cardRef.current.getBoundingClientRect();
    const fraction = Math.min(1, Math.max(0, (x - rect.left) / rect.width));
    if (!scrubbing) setScrubbing(true);
    progressRef.current.style.setProperty('--played', fraction);
    const frame = Math.min(47, Math.floor(fraction * 48));
    framesRef.current.style.backgroundPosition = `${(frame % 8) * 100 / 7}% ${Math.floor(frame / 8) * 20}%`;
    clearTimeout(seekTimer.current);
    seekTimer.current = setTimeout(() => {
      video.currentTime = fraction * Math.max(0, video.duration - 1 / 24);
    }, 100);
  };
  const leave = () => {
    tiltRef.current.style.transform = '';
    clearTimeout(seekTimer.current);
    setScrubbing(false);
  };
  const onMove = e => {
    if (e.pointerType !== 'mouse' || !hasFinePointer() || reduced) return;
    if (progressRef.current.hasPointerCapture(e.pointerId)) {
      scrub(e.clientX);
      return;
    }
    if (e.buttons) return;
    // A stationary pointer can watch the loop. Moving sideways skims the clip.
    if (scrubbing || Math.abs(e.clientX - entryX.current) > 6) scrub(e.clientX);
    const el = tiltRef.current;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(1000px) rotateY(${px * 7}deg) rotateX(${-py * 7}deg) scale(1.015)`;
    el.style.setProperty('--gx', `${(px + 0.5) * 100}%`);
    el.style.setProperty('--gy', `${(py + 0.5) * 100}%`);
  };

  const onTimeUpdate = e => {
    const v = e.currentTarget;
    if (!scrubbing && progressRef.current && v.duration) {
      progressRef.current.style.setProperty('--played', v.currentTime / v.duration);
    }
  };

  return (
    <button
      ref={cardRef}
      type="button"
      className={project.portrait ? 'vcard vcard--portrait' : 'vcard'}
      onClick={onOpen}
      tabIndex={clone ? -1 : 0}
      onMouseDown={clone ? e => e.preventDefault() : undefined}
      aria-haspopup="dialog"
      aria-label={`Play ${project.title} with sound — ${project.subtitle}`}
      data-cursor="PLAY ▶"
    >
      <span
        className={`vcard-tilt${scrubbing ? ' is-scrubbing' : ''}`}
        ref={tiltRef}
        onPointerEnter={e => { entryX.current = e.clientX; }}
        onPointerMove={onMove}
        onPointerLeave={leave}
        onPointerCancel={leave}
      >
        {/* A visible caption alone shouldn't keep an offscreen video playing. */}
        <span ref={containerRef} className="vcard-media" aria-hidden="true">
          <img className="vcard-poster graded" src={project.poster} alt="" loading="lazy" draggable="false" />
          <video
            ref={videoRef}
            className={`vcard-video graded ${ready ? 'is-loaded' : ''}`}
            src={shouldLoad ? project.preview : undefined}
            muted loop playsInline draggable="false"
            onLoadedData={() => { setReady(true); onReady(); }}
            onTimeUpdate={onTimeUpdate}
            onError={() => setReady(false)}
          />
          <span
            ref={framesRef}
            className="vcard-frames graded"
            style={{ backgroundImage: scrubbing ? `url(/images/skim/${project.id}.webp)` : undefined }}
          />
          <span className="vcard-glare" />
          <span
            ref={progressRef}
            className="vcard-progress"
            onPointerDown={e => {
              if (e.pointerType !== 'mouse' || e.button !== 0 || !ready || paused || reduced) return;
              e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              scrub(e.clientX);
            }}
            onClick={e => { if (scrubbing) e.stopPropagation(); }}
          ><span /></span>
        </span>
      </span>
      <span className="vcard-meta">
        <span className="vcard-title">{project.title}</span>
        {!project.portrait && (
          <span className="mono">{project.subtitle}{project.year && ` · ${project.year}`}</span>
        )}
      </span>
    </button>
  );
}
