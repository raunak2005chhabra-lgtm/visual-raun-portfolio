import React, { useState, useEffect, useRef } from 'react';

export const ProjectCard = React.memo(({ project, onClick, onCursorHover, onCursorLeave }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [parallaxY, setParallaxY] = useState(0);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const [detectedAspect, setDetectedAspect] = useState(null);
  const cardRef = useRef(null);
  const videoRef = useRef(null);
  const hasRequestedVideoRef = useRef(false);

  const videoSrc = project.localVideo || project.videoUrl;

  const prevVideoSrcRef = useRef(videoSrc);
  if (prevVideoSrcRef.current !== videoSrc) {
    prevVideoSrcRef.current = videoSrc;
    hasRequestedVideoRef.current = false;
    setVideoLoaded(false);
    setDetectedAspect(null);
  }

  // Controlled IntersectionObservers for true lazy video loading (1000px margin) and playback (0.35 threshold)
  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    if (process.env.NODE_ENV !== 'production') {
      console.log(`OBSERVER CREATED: ${project.id}`);
    }

    // 1. Preload Observer: triggers ~1000px before entering viewport to assign MP4 src ONCE
    const preloadObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!hasRequestedVideoRef.current) {
            hasRequestedVideoRef.current = true;
            setVideoLoaded(true);
          }
        }
      },
      {
        rootMargin: '1000px 0px',
        threshold: 0
      }
    );

    // Track the most recent video element this effect played, so cleanup can pause it
    let activeVideo = null;

    // 2. Playback Observer: controls play/pause based on actual viewport visibility
    const playbackObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          // Fallback check to ensure src is assigned if preload missed it
          if (!hasRequestedVideoRef.current) {
            hasRequestedVideoRef.current = true;
            setVideoLoaded(true);
          }
          const video = videoRef.current;
          if (video) activeVideo = video;
          if (video && video.paused) {
            const playPromise = video.play();
            if (playPromise !== undefined) {
              playPromise.catch(() => {});
            }
          }
        } else {
          setIsVisible(false);
          const video = videoRef.current;
          if (video && !video.paused) {
            video.pause();
          }
        }
      },
      {
        rootMargin: '0px',
        threshold: 0.35
      }
    );

    preloadObserver.observe(el);
    playbackObserver.observe(el);

    return () => {
      preloadObserver.disconnect();
      playbackObserver.disconnect();
      if (activeVideo && !activeVideo.paused) {
        activeVideo.pause();
      }
    };
  }, [videoSrc, project.id]);

  // Subtle scroll parallax for media INSIDE fixed 16:9 or 9:16 frame (3-8px)
  useEffect(() => {
    let animationFrameId;

    const handleScroll = () => {
      if (!cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;

      // Calculate relative position within viewport (-1 to 1)
      const elementCenter = rect.top + rect.height / 2;
      const viewportCenter = windowHeight / 2;
      const relativeOffset = (elementCenter - viewportCenter) / windowHeight;

      // Restrained parallax shift (max ~6px)
      const shift = Math.max(-6, Math.min(6, relativeOffset * 12));
      setParallaxY(shift);
    };

    const onScroll = () => {
      animationFrameId = requestAnimationFrame(handleScroll);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    handleScroll(); // Initial position

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, []);

  // Hover ONLY provides subtle visual feedback; video continues playing uninterrupted
  const handleMouseEnter = () => {
    setIsHovered(true);
    onCursorHover(videoSrc ? 'WATCH' : 'VIEW');
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    onCursorLeave();
    // Do NOT pause video on mouse leave - video continues playing while visible in viewport!
  };

  const posterSrc = project.localThumbnail || project.thumbnail;
  const isInstagramCategory = project.category === "INSTAGRAM ADS / SHORT-FORM CONTENT" || (project.category && project.category.includes("INSTAGRAM ADS"));
  const isInstagramLandscape = isInstagramCategory && (project.isLandscape || project.aspectRatio === "16/9");
  const isAdaptiveAspect = project.category === "AI VIDEOS" || project.aspectRatio === "auto";
  const isAdaptiveLandscape = isAdaptiveAspect && (!detectedAspect || detectedAspect.width > detectedAspect.height);
  const isAdaptiveVertical = isAdaptiveAspect && detectedAspect && detectedAspect.height > detectedAspect.width;
  const isVertical = (isInstagramCategory && !isInstagramLandscape) || isAdaptiveVertical;

  const frameClass = isAdaptiveAspect
    ? 'frame-aspect-auto'
    : (isVertical ? 'frame-aspect-vertical' : 'frame-aspect-landscape');

  const adaptiveFrameStyle = isAdaptiveAspect && detectedAspect
    ? { aspectRatio: `${detectedAspect.width} / ${detectedAspect.height}` }
    : undefined;

  return (
    <article
      ref={cardRef}
      className={`uniform-project-card ${isVertical ? 'is-vertical-reel' : ''} ${isInstagramLandscape ? 'is-instagram-landscape-card' : ''} ${isAdaptiveLandscape ? 'is-ai-landscape-card' : ''} ${isVisible ? 'card-in-view' : ''} ${isHovered ? 'hovered' : ''}`}
      onClick={() => onClick(project)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className={`uniform-media-frame ${frameClass}`} style={adaptiveFrameStyle}>
        {/* Poster Backdrop Image */}
        <img
          src={posterSrc}
          alt={project.title}
          onLoad={(e) => {
            if (isAdaptiveAspect && !detectedAspect && !e.currentTarget.src.startsWith('data:') && e.currentTarget.naturalWidth && e.currentTarget.naturalHeight) {
              setDetectedAspect({ width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight });
            }
          }}
          onError={(e) => {
            if (e.target.src !== project.thumbnail) {
              e.target.src = project.thumbnail;
            }
          }}
          className={`uniform-poster-img ${isHovered ? 'img-scaled' : ''}`}
          style={{
            transform: `translate3d(0, ${parallaxY}px, 0) ${isHovered ? 'scale(1.05)' : 'scale(1.02)'}`,
            transition: 'transform 0.3s ease-out'
          }}
          loading="lazy"
        />

        {/* Autoplaying Muted Loop Video - Controlled via IntersectionObserver */}
        {videoSrc && (
          <video
            ref={videoRef}
            src={videoLoaded ? videoSrc : undefined}
            poster={posterSrc}
            muted
            loop
            playsInline
            onLoadedMetadata={(e) => {
              if (isAdaptiveAspect && e.currentTarget.videoWidth && e.currentTarget.videoHeight) {
                setDetectedAspect({ width: e.currentTarget.videoWidth, height: e.currentTarget.videoHeight });
              }
            }}
            className={`uniform-video-preview ${isHovered ? 'video-active' : ''}`}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: videoLoaded ? 1 : 0,
              pointerEvents: 'none',
              transform: `translate3d(0, ${parallaxY}px, 0) ${isHovered ? 'scale(1.05)' : 'scale(1.02)'}`,
              transition: 'transform 0.3s ease-out, opacity 0.3s ease-in'
            }}
            onError={(e) => {
              e.target.style.display = 'none';
            }}
          />
        )}

        {/* Hover Media Overlay */}
        <div className="uniform-hover-overlay" />

        {/* Category Pill Tag */}
        <div className="uniform-category-tag">
          <span>{project.category}</span>
        </div>
      </div>

      {/* Minimal Editorial Metadata */}
      <div className="uniform-meta">
        <div className="uniform-title-row">
          <h3 className="uniform-title">
            {project.title}
          </h3>
          <span className="uniform-arrow">→</span>
        </div>
        {project.subtitle && <p className="uniform-subtitle">{project.subtitle}</p>}
      </div>
    </article>
  );
});
