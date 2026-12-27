import React, { useCallback, useEffect, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { Nav } from './components/Nav';
import { LUTS } from './data/luts';
import { Hero } from './components/Hero';
import { Marquee } from './components/Marquee';
import { Manifesto } from './components/Manifesto';
import { Work } from './components/Work';
import { ProjectModal } from './components/ProjectModal';
import { PROJECTS, SHOWREEL } from './data/projects';
import { Services } from './components/Services';
import { Experience } from './components/Experience';
import { About } from './components/About';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { Cursor, Loader, Toaster } from './components/fx';
import { toast } from './hooks';
import './styles/site.css';
import { startLenis, stopLenis } from './lenis';

const LUT_KEY = 'raun_lut_v3';

export function App() {
  const [player, setPlayer] = useState(() => {
    const id = new URLSearchParams(location.search).get('film');
    if (id === SHOWREEL.id) return { list: [SHOWREEL], index: 0 };
    const index = PROJECTS.findIndex(p => p.id === id);
    return index < 0 ? null : { list: PROJECTS, index };
  });
  const openProject = (project, list = PROJECTS) => setPlayer({ list, index: list.indexOf(project) });
  const closeProject = () => {
    const url = new URL(location.href);
    if (url.searchParams.has('film')) {
      url.searchParams.delete('film');
      history.replaceState(history.state, '', url);
    }
    setPlayer(null);
  };
  const navigate = direction => setPlayer(({ list, index }) => ({
    list, index: (index + direction + list.length) % list.length,
  }));
  const [lut, setLut] = useState(() => {
    try {
      let saved = localStorage.getItem(LUT_KEY);
      if (saved === null) {
        // v2 auto-saved VHS on first visit. Keep other explicit choices.
        const previous = localStorage.getItem('raun_lut_v2');
        if (previous !== 'vhs') saved = previous;
      }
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
      {!['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) && <Analytics />}
      <div className="ambient" aria-hidden="true">
        <span className="ambient-glow a" />
        <span className="ambient-glow b" />
      </div>
      <Loader skipIntro={!!player} />
      <Cursor />
      <div className="grain" aria-hidden="true" />
      <Nav lut={lut} onCycleLut={cycleLut} />
      <main>
        <Hero onOpen={openProject} paused={!!player} />
        <Marquee />
        <Work onOpen={openProject} paused={!!player} />
        <Manifesto />
        <Services paused={!!player} />
        <Experience />
        <About />
        <Contact />
      </main>
      <Footer />
      <Toaster />
      {player && <ProjectModal {...player} onClose={closeProject} onNavigate={navigate} />}
    </>
  );
}

export default App;
