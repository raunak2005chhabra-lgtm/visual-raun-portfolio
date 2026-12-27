import { useEffect, useRef, useState } from 'react';

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const hasFinePointer = () =>
  typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches;

/** Flags when an element scrolls into view (once by default). */
export function useInView({ threshold = 0.2, rootMargin = '0px', once = true } = {}) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          if (once) observer.disconnect();
        } else if (!once) {
          setInView(false);
        }
      },
      { threshold, rootMargin }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, rootMargin, once]);

  return [ref, inView];
}

/** Preload nearby clips, play only when visible and pause behind the dialog. */
export function useAutoplayVideo(src, { preloadMargin = '1000px', threshold = 0.35, paused = false } = {}) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const inViewRef = useRef(false);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (paused) {
      inViewRef.current = false;
      videoRef.current?.pause();
      return;
    }
    if (!el || !src) return;

    const preloadObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoad(true);
          preloadObserver.disconnect();
        }
      },
      { rootMargin: preloadMargin }
    );

    let activeVideo = null;
    const playbackObserver = new IntersectionObserver(
      ([entry]) => {
        const video = videoRef.current;
        inViewRef.current = entry.isIntersecting && entry.intersectionRatio >= threshold;
        if (inViewRef.current) {
          setShouldLoad(true);
          if (video) {
            activeVideo = video;
            if (video.paused && video.getAttribute('src')) {
              video.play().catch(() => {});
            }
          }
        } else if (video && !video.paused) {
          video.pause();
        }
      },
      { threshold }
    );

    preloadObserver.observe(el);
    playbackObserver.observe(el);

    return () => {
      preloadObserver.disconnect();
      playbackObserver.disconnect();
      if (activeVideo && !activeVideo.paused) activeVideo.pause();
    };
  }, [src, preloadMargin, threshold, paused]);

  // Once data arrives, start playing if the card is on screen
  const onReady = () => {
    const video = videoRef.current;
    if (video && inViewRef.current && video.paused) {
      video.play().catch(() => {});
    }
  };

  return { containerRef, videoRef, shouldLoad, onReady };
}

/** Progress (0 → 1) of the page scroll through an element. */
export function useScrollProgress(ref, onProgress) {
  const cbRef = useRef(onProgress);
  cbRef.current = onProgress;

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = rect.height + vh;
      const p = Math.min(1, Math.max(0, (vh - rect.top) / total));
      cbRef.current(p, rect);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ref]);
}

export const toast = (message) => {
  window.dispatchEvent(new CustomEvent('raun:toast', { detail: message }));
};
