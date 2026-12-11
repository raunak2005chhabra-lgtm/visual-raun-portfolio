import React, { useEffect, useRef } from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { Magnetic, ProximityText, RotatingWord, Timecode } from './fx';
import { hasFinePointer, useAutoplayVideo } from '../hooks';

export function Hero() {
  const frameRef = useRef(null);
  const afRef = useRef(null);
  const { containerRef, videoRef, shouldLoad, onReady } = useAutoplayVideo('/videos/hero/hero.mp4', {
    preloadMargin: '0px',
    threshold: 0.05,
  });

  // Autofocus box that chases the cursor across the viewfinder
  useEffect(() => {
    const frame = frameRef.current;
    const af = afRef.current;
    if (!frame || !af || !hasFinePointer()) return;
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
          poster="/images/hero/hero.svg"
          autoPlay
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
          <span className="vf-cross" />
          <div className="af-box is-hidden" ref={afRef}>
            <span className="mono">AF-C</span>
          </div>
        </div>

        {/* Sits in the viewfinder like a camera's picture-profile readout */}
        <div className="hero-content">
          <h1 className="hero-name" data-cursor="HELLO 👋">
            <ProximityText text="RAUNAK" />
            <span className="hero-surname">CHHABRA</span>
          </h1>
          <div className="hero-bottom">
            <div className="hero-line">
              <p className="hero-line-main">
                I <RotatingWord words={['edit', 'shoot', 'grade', 'direct', 'animate']} /> stories
              </p>
              <p className="hero-line-sub">
                that make people <strong>stop scrolling.</strong>
              </p>
            </div>
            <div className="hero-ctas">
              <Magnetic>
                <a href="#work" className="btn btn-primary" data-cursor="ROLL IT">
                  Watch the work <ArrowDown size={18} />
                </a>
              </Magnetic>
              <Magnetic>
                <a href="#contact" className="btn btn-ghost" data-cursor="SAY HI">
                  Start a project <ArrowUpRight size={18} />
                </a>
              </Magnetic>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
