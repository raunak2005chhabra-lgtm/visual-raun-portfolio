import React, { useCallback, useEffect, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { Nav } from './components/Nav';
import { LUTS } from './data/luts';
import { Hero } from './components/Hero';
import { Marquee } from './components/Marquee';
import { Manifesto } from './components/Manifesto';
import { Work } from './components/Work';
import { Services } from './components/Services';
import { Experience } from './components/Experience';
import { About } from './components/About';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { Cursor, Loader, Toaster } from './components/fx';
import { toast } from './hooks';
import './styles/site.css';
import { startLenis, stopLenis } from './lenis';

// new key so a look saved before VHS became the default doesn't override it
const LUT_KEY = 'raun_lut_v2';

export function App() {
  const [lut, setLut] = useState(() => {
    try {
      const saved = localStorage.getItem(LUT_KEY);
      if (LUTS.some((l) => l.id === saved)) return saved;
    } catch {
      /* storage blocked */
    }
    return LUTS[0].id;
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-lut', lut);
    try {
      localStorage.setItem(LUT_KEY, lut);
    } catch {
      /* storage blocked */
    }
  }, [lut]);

  const cycleLut = useCallback(() => {
    const next = LUTS[(LUTS.findIndex((l) => l.id === lut) + 1) % LUTS.length];
    setLut(next.id);
    toast(`Grade applied: ${next.label}`);
  }, [lut]);

  // Smooth scrolling for the whole page
  useEffect(() => {
    startLenis();
    return stopLenis;
  }, []);

  // Keyboard shortcut: L cycles the colour grade
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target.closest && e.target.closest('input, textarea, [contenteditable]')) return;
      if (e.key === 'l' || e.key === 'L') cycleLut();
    };
    const onCycle = () => cycleLut();
    window.addEventListener('keydown', onKey);
    window.addEventListener('raun:cycle-lut', onCycle);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('raun:cycle-lut', onCycle);
    };
  }, [cycleLut]);

  return (
    <>
      <Analytics />
      <div className="ambient" aria-hidden="true">
        <span className="ambient-glow a" />
        <span className="ambient-glow b" />
      </div>
      <Loader />
      <Cursor />
      <div className="grain" aria-hidden="true" />
      <div className="vhs-lines" aria-hidden="true" />
      <Nav lut={lut} onCycleLut={cycleLut} />
      <main>
        <Hero />
        <Marquee />
        <Manifesto />
        <Work />
        <Services />
        <Experience />
        <About />
        <Contact />
      </main>
      <Footer />
      <Toaster />
    </>
  );
}

export default App;
