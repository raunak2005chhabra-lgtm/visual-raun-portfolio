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

/**
 * Same playback model as the live site:
 * - the src is assigned once, ~1000px before the card comes near the viewport
 * - muted looping video plays while visible, pauses only when scrolled away
 * - hovering never pauses it
 */
export function useAutoplayVideo(src, { preloadMargin = '1000px', threshold = 0.35, forceLoad = false } = {}) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const inViewRef = useRef(false);
  const [loadRequested, setShouldLoad] = useState(false);
  const [inView, setInView] = useState(false);
  // A parent (e.g. a horizontal strip) can ask for the src early
  const shouldLoad = loadRequested || forceLoad;

  useEffect(() => {
    const el = containerRef.current;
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
        inViewRef.current = entry.isIntersecting;
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) {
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
  }, [src, preloadMargin, threshold]);

  // Once data arrives, start playing if the card is on screen
  const onReady = () => {
    const video = videoRef.current;
    if (video && inViewRef.current && video.paused) {
      video.play().catch(() => {});
    }
  };

  return { containerRef, videoRef, shouldLoad, inView, onReady };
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

export const openEmail = (composeUrl, mailtoUrl) => {
  const win = window.open(composeUrl, '_blank');
  if (!win) window.location.href = mailtoUrl;
};
