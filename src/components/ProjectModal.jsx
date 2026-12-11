import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';

/* Full-length player with sound. Prefers /videos/full-projects/, falls back to the preview loop. */
export function ProjectModal({ list, index, onClose, onNavigate }) {
  const project = list[index];
  const previewSrc = project?.localVideo || project?.videoUrl || '';
  const fullSrc = previewSrc.replace('/videos/projects/', '/videos/full-projects/');
  const [src, setSrc] = useState(fullSrc);
  const [prevFull, setPrevFull] = useState(fullSrc);

  if (prevFull !== fullSrc) {
    setPrevFull(fullSrc);
    setSrc(fullSrc);
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onNavigate(1);
      if (e.key === 'ArrowLeft') onNavigate(-1);
    };
    document.documentElement.classList.add('modal-open');
    window.addEventListener('keydown', onKey);
    return () => {
      document.documentElement.classList.remove('modal-open');
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose, onNavigate]);

  if (!project) return null;
  const poster = project.localThumbnail || project.thumbnail;
  const many = list.length > 1;

  return (
    <div className="modal" onClick={onClose} role="dialog" aria-modal="true" aria-label={project.title || 'Project'}>
      <div className="modal-inner" onClick={(e) => e.stopPropagation()}>
        <div className="modal-bar mono">
          <span>
            <span className="rec-dot" /> {project.category}
          </span>
          <button className="modal-close" onClick={onClose} aria-label="Close" data-cursor="CLOSE">
            <X size={20} />
          </button>
        </div>

        <div className="modal-stage">
          {many && (
            <button className="modal-nav prev" onClick={() => onNavigate(-1)} aria-label="Previous" data-cursor="PREV">
              <ArrowLeft size={22} />
            </button>
          )}
          {src ? (
            <video
              key={project.id}
              className="modal-video"
              src={src}
              poster={poster}
              controls
              autoPlay
              playsInline
              onError={() => {
                if (previewSrc && src !== previewSrc) setSrc(previewSrc);
              }}
            />
          ) : (
            <img className="modal-video" src={poster} alt={project.title} />
          )}
          {many && (
            <button className="modal-nav next" onClick={() => onNavigate(1)} aria-label="Next" data-cursor="NEXT">
              <ArrowRight size={22} />
            </button>
          )}
        </div>

        <div className="modal-info">
          <div>
            <h3 className="modal-title">{project.title || project.role}</h3>
            {project.title && project.role && <p className="modal-role mono">{project.role}</p>}
          </div>
          <p className="modal-desc">{project.description}</p>
          {project.tags && (
            <div className="modal-tags">
              {project.tags.map((t) => (
                <span key={t} className="chip">
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
