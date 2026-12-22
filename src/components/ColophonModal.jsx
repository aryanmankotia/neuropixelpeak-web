import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

/**
 * Compact, accessible modal for third-party MIT visual technology attributions.
 * Supports Escape close and restores focus to the trigger button on unmount.
 */
export default function ColophonModal({ open, onClose }) {
  const closeBtnRef = useRef(null);
  const prevFocusRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    prevFocusRef.current = document.activeElement;
    closeBtnRef.current?.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      prevFocusRef.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="colophon-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="colophon-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="colophon-dialog">
        <div className="colophon-header">
          <h2 id="colophon-title" className="heading-md">
            Colophon &amp; Credits
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            className="colophon-close"
            aria-label="Close colophon dialog"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        <p className="colophon-intro">
          Visual engineering references and open-source foundations acknowledged under their
          respective MIT licenses.
        </p>
        <ul className="colophon-list">
          <li>
            <strong>Lumen</strong> — 3D persistent particle choreography inspiration (MIT License).
          </li>
          <li>
            <strong>Radiant</strong> — Procedural GLSL backdrop shaders adapted to WebGL2 (MIT
            License).
          </li>
          <li>
            <strong>OpenHero</strong> — Opening hero composition reference (MIT License).
          </li>
          <li>
            <strong>Typography</strong> — Space Grotesk, Inter, JetBrains Mono, and Fraunces.
          </li>
        </ul>
      </div>
    </div>
  );
}
