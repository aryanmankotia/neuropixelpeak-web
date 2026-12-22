import { useRef, useState } from 'react';
import { Columns2, Compass, Eye } from 'lucide-react';
import { withViewTransition } from '../utils/viewTransition';

/**
 * Interactive Blueprint-to-Reality viewer using ONLY the supplied AXION drawings
 * and rendered vision photographs. Preserves authentic proportions & components.
 */
export default function AxionShowcase() {
  const [view, setView] = useState('split'); // 'split' | 'blueprint' | 'render'
  const [split, setSplit] = useState(52);
  const frameRef = useRef(null);
  const draggingRef = useRef(false);

  const changeView = (next) => {
    if (next === view) return;
    withViewTransition(() => setView(next));
  };

  const updateFromClientX = (clientX) => {
    const el = frameRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
    setSplit(Math.max(4, Math.min(96, pct)));
  };

  const onPointerDown = (e) => {
    if (view !== 'split') return;
    draggingRef.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const onPointerMove = (e) => {
    if (!draggingRef.current || view !== 'split') return;
    updateFromClientX(e.clientX);
  };

  const onPointerUp = () => {
    draggingRef.current = false;
  };

  return (
    <div className="axion-showcase">
      <div className="axion-showcase-bar">
        <div className="axion-view-tabs" role="tablist" aria-label="AXION hardware view">
          <button
            type="button"
            role="tab"
            aria-selected={view === 'split'}
            className={view === 'split' ? 'active' : ''}
            onClick={() => changeView('split')}
          >
            <Columns2 size={14} /> Blueprint vs. Render
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'blueprint'}
            className={view === 'blueprint' ? 'active' : ''}
            onClick={() => changeView('blueprint')}
          >
            <Compass size={14} /> Engineering Drawing
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'render'}
            className={view === 'render' ? 'active' : ''}
            onClick={() => changeView('render')}
          >
            <Eye size={14} /> Rendered Vision
          </button>
        </div>

        <span className="axion-stage-tag">
          AXION Concept · Pre-Clinical R&amp;D
        </span>
      </div>

      <div
        ref={frameRef}
        className={`axion-compare-frame ${view === 'split' ? 'is-split' : ''}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {/* Base Layer: Finished Clinical Render */}
        <picture>
          <source srcSet="/images/axion-render.avif" type="image/avif" />
          <source srcSet="/images/axion-render.webp" type="image/webp" />
          <img
            src="/images/axion-render.webp"
            alt="AXION Neurostimulation Therapy System rendered vision in a clinical neuro lab"
            width={1024}
            height={573}
            loading="lazy"
            decoding="async"
            className="axion-compare-img"
            draggable={false}
            style={{ opacity: view === 'blueprint' ? 0 : 1 }}
          />
        </picture>

        {/* Overlay Layer: Annotated Blueprint Drawing */}
        <div
          className="axion-blueprint-layer"
          style={{
            clipPath:
              view === 'split'
                ? `inset(0 ${100 - split}% 0 0)`
                : view === 'blueprint'
                  ? 'inset(0 0 0 0)'
                  : 'inset(0 100% 0 0)',
          }}
        >
          <picture>
            <source srcSet="/images/axion-blueprint.avif" type="image/avif" />
            <source srcSet="/images/axion-blueprint.webp" type="image/webp" />
            <img
              src="/images/axion-blueprint.webp"
              alt="AXION Neurostimulation Therapy System annotated engineering drawing showing chamber, headset interface, linear base, and monitoring console"
              width={1024}
              height={574}
              loading="lazy"
              decoding="async"
              className="axion-compare-img"
              draggable={false}
            />
          </picture>
        </div>

        {/* Interactive Divider Handle */}
        {view === 'split' && (
          <>
            <div className="axion-divider" style={{ left: `${split}%` }} aria-hidden="true">
              <span className="axion-handle">
                <span className="axion-handle-arrows">‹ ›</span>
              </span>
            </div>
            <input
              type="range"
              min={4}
              max={96}
              value={Math.round(split)}
              aria-label="Drag to compare AXION engineering drawing and rendered vision"
              className="axion-range-a11y"
              onChange={(e) => setSplit(Number(e.target.value))}
            />
          </>
        )}

        {/* Corner labels */}
        <div className="axion-corner-label left" style={{ opacity: view === 'render' ? 0 : 1 }}>
          01 · Engineering Blueprint
        </div>
        <div className="axion-corner-label right" style={{ opacity: view === 'blueprint' ? 0 : 1 }}>
          02 · Clinical Vision Render
        </div>
      </div>

      <div className="axion-spec-strip">
        <span><strong>Enclosure:</strong> Inner Head Interface &amp; External Shell</span>
        <span><strong>Interface:</strong> AI Headset Arm &amp; Control Panels</span>
        <span><strong>Actuation:</strong> Motion-Powered Linear Base &amp; Bed</span>
        <span><strong>Telemetry:</strong> Real-Time Brain Monitoring Console</span>
      </div>
    </div>
  );
}
