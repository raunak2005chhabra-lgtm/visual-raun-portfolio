import React, { useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Link2, Mail, X } from 'lucide-react';
import { briefLinks } from '../data/experience';

function FilmActions({ project }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  useLayoutEffect(() => () => clearTimeout(timer.current), []);
  const copyLink = async () => {
    const url = new URL(location.pathname, location.origin);
    url.searchParams.set('film', project.id);
    try {
      await navigator.clipboard.writeText(url.href);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this film link', url.href);
    }
  };
  return (
    <>
      <button className="modal-nav" onClick={copyLink} aria-label={copied ? 'Link copied' : 'Copy film link'} title="Copy film link">
        {copied ? <Check size={18} color="var(--accent-2)" /> : <Link2 size={18} />}
      </button>
      <a className="modal-nav" href={briefLinks({ film: project.title }).email} aria-label="Enquire about a similar project" title="Enquire about a similar project">
        <Mail size={17} />
      </a>
    </>
  );
}

function Film({ project }) {
  const [failed, setFailed] = useState(false);
  // Choose once per opening so rotation or resizing never restarts playback.
  const [source] = useState(() => {
    const file = project.mobile && window.matchMedia('(max-width: 900px)').matches
      ? project.mobile
      : project.full;
    return project.revision ? `${file}?v=${project.revision}` : file;
  });
  const videoRef = useRef(null);
  const { chapters } = project;
  const initialChapter = chapters?.[0]?.start === 0 ? 0 : -1;
  const [activeChapter, setActiveChapter] = useState(initialChapter);
  useLayoutEffect(() => {
    const video = videoRef.current;
    if (!chapters || !video) return;

    // Follow the displayed frame. The timeupdate event can trail a cut by several frames.
    let last = initialChapter;
    let frameId;
    const sync = time => {
      const index = chapters.findLastIndex(chapter => chapter.start <= time);
      if (index === last) return;
      last = index;
      setActiveChapter(index);
    };
    const syncTime = () => sync(video.currentTime);
    const onFrame = (_, { mediaTime }) => {
      sync(mediaTime);
      frameId = video.requestVideoFrameCallback(onFrame);
    };
    if (video.requestVideoFrameCallback) frameId = video.requestVideoFrameCallback(onFrame);
    else video.addEventListener('timeupdate', syncTime);
    video.addEventListener('seeked', syncTime);
    return () => {
      if (frameId !== undefined) video.cancelVideoFrameCallback(frameId);
      video.removeEventListener('timeupdate', syncTime);
      video.removeEventListener('seeked', syncTime);
    };
  }, [chapters, failed, initialChapter]);
  const playChapter = start => {
    const video = videoRef.current;
    video.currentTime = start;
    video.play().catch(() => {}); // Native controls remain available if autoplay is blocked.
  };
  if (failed) {
    return (
      <div className="modal-error" role="alert">
        <p>This film couldn’t load.</p>
        <button onClick={() => { setActiveChapter(initialChapter); setFailed(false); }}>Try again</button>
        <a href={project.full}>Open video file</a>
      </div>
    );
  }
  return (
    <>
      <video
        ref={videoRef}
        className="modal-video"
        src={source}
        poster={project.poster}
        controls autoPlay playsInline
        onError={() => setFailed(true)}
      >
        {project.captions && <track kind="subtitles" src={project.captions} srcLang="en" label="English" default />}
      </video>
      {chapters && (
        <div className="reel-chapters" role="group" aria-label="Showreel chapters">
          {chapters.map(({ start, label }, i) => (
            <button
              key={start}
              type="button"
              aria-label={`Play ${label} at ${start} ${start === 1 ? 'second' : 'seconds'}`}
              aria-current={i === activeChapter ? 'time' : undefined}
              onClick={() => playChapter(start)}
            >
              <span className="mono">{String(i + 1).padStart(2, '0')}</span>
              {label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

export function ProjectModal({ list, index, onClose, onNavigate }) {
  const dialogRef = useRef(null);
  const project = list[index];
  const many = list.length > 1;

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    document.documentElement.classList.add('modal-open');
    return () => {
      dialog.close();
      document.documentElement.classList.remove('modal-open');
    };
  }, []);

  useLayoutEffect(() => {
    dialogRef.current.scrollTop = 0;
    const url = new URL(location.href);
    if (url.searchParams.has('film')) {
      url.searchParams.set('film', project.id);
      history.replaceState(history.state, '', url);
    }
  }, [project]);

  const onKey = e => {
    // Leave seeking and volume control to the native video player.
    if (!many || e.target.tagName === 'VIDEO' || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      onNavigate(e.key === 'ArrowRight' ? 1 : -1);
    }
  };

  return (
    <dialog
      className={`modal ${project.portrait ? 'modal--portrait' : ''}`}
      ref={dialogRef}
      aria-label={project.title}
      onCancel={onClose}
      onKeyDown={onKey}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      data-lenis-prevent=""
    >
      <div className="modal-inner">
        <div className="modal-bar mono">
          <span><span className="rec-dot" /> {project.number}<span className="modal-category">/ {project.category}</span></span>
          <FilmActions key={project.id} project={project} />
          {many && (
            <>
              <button className="modal-nav" onClick={() => onNavigate(-1)} aria-label="Previous project"><ArrowLeft size={20} /></button>
              <button className="modal-nav" onClick={() => onNavigate(1)} aria-label="Next project"><ArrowRight size={20} /></button>
            </>
          )}
          <button className="modal-close" onClick={onClose} aria-label="Close video" autoFocus><X size={20} /></button>
        </div>

        <Film key={project.id} project={project} />
      </div>
    </dialog>
  );
}
