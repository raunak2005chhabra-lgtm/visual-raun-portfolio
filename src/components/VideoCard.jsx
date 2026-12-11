import React, { useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { hasFinePointer, useAutoplayVideo } from '../hooks';

/**
 * A project tile with an always-playing muted preview loop.
 * variant: 'landscape' | 'vertical' | 'auto' (aspect read from the video itself)
 */
export const VideoCard = React.memo(function VideoCard({ project, variant, onOpen, isDragging, preload = false, isClone = false }) {
  const src = project.localVideo || project.videoUrl;
  const poster = project.localThumbnail || project.thumbnail;
  const { containerRef, videoRef, shouldLoad, inView, onReady } = useAutoplayVideo(src, { forceLoad: preload });
  const [aspect, setAspect] = useState(null);
  const tiltRef = useRef(null);
  const progressRef = useRef(null);

  const isAuto = variant === 'auto';
  const isVertical = variant === 'vertical' || (isAuto && aspect && aspect.h > aspect.w);
  const mediaStyle = isAuto && aspect ? { aspectRatio: `${aspect.w} / ${aspect.h}` } : undefined;

  const detectAspect = (w, h) => {
    if (isAuto && w && h && !aspect) setAspect({ w, h });
  };

  const onMove = (e) => {
    const el = tiltRef.current;
    if (!el || !hasFinePointer()) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(1000px) rotateY(${px * 7}deg) rotateX(${-py * 7}deg) scale(1.015)`;
    el.style.setProperty('--gx', `${(px + 0.5) * 100}%`);
    el.style.setProperty('--gy', `${(py + 0.5) * 100}%`);
  };
  const onLeave = () => {
    if (tiltRef.current) tiltRef.current.style.transform = '';
  };

  const onTimeUpdate = (e) => {
    const v = e.currentTarget;
    if (progressRef.current && v.duration) {
      progressRef.current.style.transform = `scaleX(${v.currentTime / v.duration})`;
    }
  };

  const handleClick = () => {
    if (isDragging && isDragging()) return;
    onOpen(project);
  };


  return (
    <article
      ref={containerRef}
      className={`vcard vcard--${isVertical ? 'vertical' : isAuto ? 'auto' : 'landscape'} ${inView ? 'is-live' : ''}`}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(project);
        }
      }}
      role="button"
      tabIndex={isClone ? -1 : 0}
      aria-label={`Play ${project.title || project.role || 'project'} with sound`}
      data-cursor="PLAY ▶"
    >
      <div className="vcard-tilt" ref={tiltRef} onMouseMove={onMove} onMouseLeave={onLeave}>
        <div className="vcard-media" style={mediaStyle}>
          <img
            className="vcard-poster graded"
            src={poster}
            alt=""
            loading="lazy"
            draggable="false"
            onLoad={(e) => {
              if (!e.currentTarget.src.startsWith('data:')) {
                detectAspect(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight);
              }
            }}
            onError={(e) => {
              if (e.currentTarget.src !== project.thumbnail) e.currentTarget.src = project.thumbnail;
            }}
          />
          {src && (
            <video
              ref={videoRef}
              className={`vcard-video graded ${shouldLoad ? 'is-loaded' : ''}`}
              src={shouldLoad ? src : undefined}
              poster={poster}
              muted
              loop
              playsInline
              onLoadedData={onReady}
              onLoadedMetadata={(e) => detectAspect(e.currentTarget.videoWidth, e.currentTarget.videoHeight)}
              onTimeUpdate={onTimeUpdate}
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          )}
          <div className="vcard-glare" />
          <div className="vcard-hud mono">
            <span className="vcard-live">
              <span className="rec-dot" /> {inView ? 'PLAYING' : 'CUED'}
            </span>
          </div>
          <div className="vcard-hover">
            <span className="vcard-play">
              <Play size={16} fill="currentColor" />
            </span>
            <span className="vcard-hover-text">
              <strong>{project.title || project.role}</strong>
              <span className="mono">Watch with sound</span>
            </span>
          </div>
          <div className="vcard-progress">
            <span ref={progressRef} />
          </div>
        </div>
      </div>
      {project.title && (
        <div className="vcard-meta">
          <h3>{project.title}</h3>
          <span className="mono">
            {project.subtitle} · {project.year}
          </span>
        </div>
      )}
    </article>
  );
});
