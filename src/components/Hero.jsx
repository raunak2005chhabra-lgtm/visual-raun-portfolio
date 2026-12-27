import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, Play } from 'lucide-react';
import { Magnetic, ProximityText, RotatingWord, Timecode } from './fx';
import { hasFinePointer, prefersReducedMotion, useAutoplayVideo } from '../hooks';
import { SHOWREEL } from '../data/projects';

const reelCover = '/images/hero/reel-cover.webp';

export function Hero({ onOpen, paused }) {
  const frameRef = useRef(null);
  const afRef = useRef(null);
  const [previewReel, setPreviewReel] = useState(false);
  const { containerRef, videoRef, shouldLoad, onReady } = useAutoplayVideo('/videos/hero/hero.mp4', {
    preloadMargin: '0px',
    threshold: 0.05,
    paused: paused || prefersReducedMotion(),
  });

  // Autofocus box that chases the cursor across the viewfinder
  useEffect(() => {
    const frame = frameRef.current;
    const af = afRef.current;
    if (!frame || !af || !hasFinePointer() || prefersReducedMotion()) return;
    let tx = 0.62;
    let ty = 0.38;
    let x = tx;
    let y = ty;
    let raf;
    let lockTimer;

    // Only show the box while the cursor is over the video
    const onEnter = () => af.classList.remove('is-hidden');
    const onLeave = () => {
      af.classList.add('is-hidden');
      clearTimeout(lockTimer);
    };
    const onMove = (e) => {
      if (e.target.closest('a,button')) return onLeave();
      af.classList.remove('is-hidden');
      const r = frame.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width;
      ty = (e.clientY - r.top) / r.height;
      af.classList.remove('is-locked');
      clearTimeout(lockTimer);
      lockTimer = setTimeout(() => af.classList.add('is-locked'), 380);
    };
    const loop = () => {
      x += (tx - x) * 0.09;
      y += (ty - y) * 0.09;
      af.style.left = `${x * 100}%`;
      af.style.top = `${y * 100}%`;
      raf = requestAnimationFrame(loop);
    };
    loop();
    frame.addEventListener('mousemove', onMove);
    frame.addEventListener('mouseenter', onEnter);
    frame.addEventListener('mouseleave', onLeave);
    return () => {
      frame.removeEventListener('mouseenter', onEnter);
      frame.removeEventListener('mouseleave', onLeave);
      cancelAnimationFrame(raf);
      clearTimeout(lockTimer);
      frame.removeEventListener('mousemove', onMove);
    };
  }, []);

  return (
    <section className="hero" id="top" ref={containerRef}>
      <div className="hero-frame" ref={frameRef}>
        <video
          ref={videoRef}
          className="hero-video graded"
          src={shouldLoad ? '/videos/hero/hero.mp4' : undefined}
          poster="/images/hero/studio.webp"
          muted
          loop
          playsInline
          onLoadedData={onReady}
        />
        <div className="hero-shade" />

        {/* Camera viewfinder HUD */}
        <div className="vf" aria-hidden="true">
          <span className="vf-corner tl" />
          <span className="vf-corner tr" />
          <span className="vf-corner bl" />
          <span className="vf-corner br" />
          <div className="vf-top-left mono">
            <span className="vf-rec">
              <span className="rec-dot" /> REC
            </span>
            <Timecode />
          </div>
          <div className="vf-specialty mono">
            <RotatingWord words={['Product films', 'Commercial edits', 'Motion graphics', 'Short films']} />
          </div>
          <span className="vf-cross" />
          <div className="af-box is-hidden" ref={afRef}>
            <span className="mono">AF-C</span>
          </div>
        </div>

        {/* Sits in the viewfinder like a camera's picture-profile readout */}
        <div className="hero-content">
          <p className="hero-role mono">Video editor &amp; motion designer</p>
          <h1 className="hero-name" aria-label="Raunak Chhabra, video editor and motion designer">
            <ProximityText text="RAUNAK" />
            <span className="hero-surname">CHHABRA</span>
          </h1>
          <div className="hero-bottom">
            <div className="hero-line">
              <p className="hero-line-main">
                I <RotatingWord words={['edit', 'shoot', 'grade', 'direct', 'animate']} /> stories
              </p>
              <p className="hero-line-sub">
                for software teams, brands and creators.
              </p>
            </div>
            <div className="hero-ctas">
              <Magnetic>
                <a href="#work" className="btn btn-primary" data-cursor="ROLL IT">
                  View work <ArrowDown size={18} />
                </a>
              </Magnetic>
              <Magnetic>
                <a href="#contact" className="btn btn-ghost" data-cursor="SAY HI">
                  Start a project <ArrowUpRight size={18} />
                </a>
              </Magnetic>
            </div>
          </div>
          <button
            className="hero-feature"
            type="button"
            aria-label="Play 2026 showreel, 30 seconds, 4 chapters"
            aria-haspopup="dialog"
            onPointerEnter={e => {
              if (e.pointerType === 'mouse' && !prefersReducedMotion() && !navigator.connection?.saveData) {
                setPreviewReel(true);
              }
            }}
            onPointerLeave={() => setPreviewReel(false)}
            onClick={() => {
              setPreviewReel(false);
              onOpen(SHOWREEL, [SHOWREEL]);
            }}
          >
            <span className="hero-cover">
              <img src={reelCover} alt="" width="960" height="540" />
              {previewReel && !paused && (
                <video src={`${SHOWREEL.preview}?v=${SHOWREEL.revision}`} poster={reelCover} muted playsInline autoPlay loop
                  aria-hidden="true" onError={() => setPreviewReel(false)} />
              )}
              <span className="feature-play"><Play size={17} fill="currentColor" /></span>
            </span>
            <span className="feature-details">
              <span className="mono">2026 / 13 projects</span>
              <strong>Play showreel</strong>
            </span>
            <span className="feature-time mono">00:30</span>
          </button>
        </div>
      </div>
    </section>
  );
}
