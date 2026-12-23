import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Pause,
  Play,
  Sparkles,
  X,
} from 'lucide-react';

const CINEMA_CHAPTERS = [
  {
    id: 'waveforms',
    index: '01',
    label: 'Neural Waveforms',
    time: 0.0,
    caption: 'Continuous surface-level cortical dynamics rendered in obsidian void.',
  },
  {
    id: 'topology',
    index: '02',
    label: 'Cortical Topology',
    time: 4.9,
    caption: 'Distributed intent networks mapped across non-invasive signal fields.',
  },
  {
    id: 'core',
    index: '03',
    label: 'Synaptic Core',
    time: 8.3,
    caption: 'Adaptive closed-loop arbitration between human intent and feedback.',
  },
];

const FEATURE_STILLS = [
  {
    id: 'banner-01',
    index: 'S1',
    label: 'Neural Field Study',
    src: '/images/vision-banner-01.webp',
    alt: 'Deep-blue neural field visualization representing NeuroPixelPeak signal architecture',
    caption: 'High-contrast atmospheric study · Deep spectral neural field.',
  },
  {
    id: 'banner-02',
    index: 'S2',
    label: 'Architecture Plate',
    src: '/images/vision-banner-02.webp',
    alt: 'Clinical slate-blue wide-format plate representing AXION system architecture',
    caption: 'Wide-format concept plate · Clinical interface and spatial integration.',
  },
];

const MOTION_PLATES = [
  { id: 'plate-01', index: '01', title: 'Signal Lattice', tag: 'Dark Study' },
  { id: 'plate-02', index: '02', title: 'Clinical Field', tag: 'Environment' },
  { id: 'plate-03', index: '03', title: 'Oceanic Impulse', tag: 'Telemetry' },
  { id: 'plate-04', index: '04', title: 'Teal Horizon', tag: 'Adaptive Loop' },
  { id: 'plate-05', index: '05', title: 'Synapse Mesh', tag: 'Connectivity' },
  { id: 'plate-06', index: '06', title: 'Optical Interface', tag: 'Lab Frame' },
  { id: 'plate-07', index: '07', title: 'Studio Prototype', tag: 'Form Factor' },
  { id: 'plate-08', index: '08', title: 'Spatial Rig', tag: 'Integration' },
];

export default function VisionShowcase({ isReducedMotion = false }) {
  const videoRef = useRef(null);
  const gridRef = useRef(null);
  const plateRefs = useRef([]);
  const [stageMode, setStageMode] = useState('reel'); // 'reel' | 'banner-01' | 'banner-02'
  const [isPlaying, setIsPlaying] = useState(!isReducedMotion);
  const [progress, setProgress] = useState(0);
  const [activeChapter, setActiveChapter] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState(null);

  // Sync reel time & active chapter
  useEffect(() => {
    if (stageMode !== 'reel') return undefined;
    const vid = videoRef.current;
    if (!vid) return undefined;

    if (isReducedMotion) {
      vid.pause();
      setIsPlaying(false);
    } else if (isPlaying) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }

    const onTime = () => {
      if (!vid.duration) return;
      const t = vid.currentTime;
      setProgress(Math.min(100, (t / vid.duration) * 100));
      let nextIdx = 0;
      for (let i = CINEMA_CHAPTERS.length - 1; i >= 0; i -= 1) {
        if (t >= CINEMA_CHAPTERS[i].time - 0.15) {
          nextIdx = i;
          break;
        }
      }
      setActiveChapter(nextIdx);
    };

    vid.addEventListener('timeupdate', onTime);
    return () => vid.removeEventListener('timeupdate', onTime);
  }, [stageMode, isPlaying, isReducedMotion]);

  // Lazy play/pause vertical motion plates when scrolled into view
  useEffect(() => {
    if (isReducedMotion || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const el = entry.target;
          if (entry.isIntersecting) {
            el.play?.().catch(() => {});
          } else {
            el.pause?.();
          }
        });
      },
      { threshold: 0.25 }
    );
    plateRefs.current.forEach((el) => {
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [isReducedMotion]);

  // Keyboard controls for lightbox
  useEffect(() => {
    if (lightboxIdx === null) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') {
        setLightboxIdx((prev) => (prev + 1) % MOTION_PLATES.length);
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIdx((prev) => (prev - 1 + MOTION_PLATES.length) % MOTION_PLATES.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx]);

  const jumpToChapter = (idx) => {
    setStageMode('reel');
    setActiveChapter(idx);
    requestAnimationFrame(() => {
      const vid = videoRef.current;
      if (!vid) return;
      vid.currentTime = CINEMA_CHAPTERS[idx].time;
      if (!isReducedMotion) {
        setIsPlaying(true);
        vid.play().catch(() => {});
      }
    });
  };

  const togglePlay = () => {
    if (stageMode !== 'reel') {
      setStageMode('reel');
      setIsPlaying(true);
      return;
    }
    setIsPlaying((p) => !p);
  };

  const handleScrub = (e) => {
    const vid = videoRef.current;
    if (!vid || !vid.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    vid.currentTime = ratio * vid.duration;
    setProgress(ratio * 100);
  };

  const handleScrubKeyDown = (e) => {
    const vid = videoRef.current;
    if (!vid || !vid.duration) return;
    const step = 0.05;
    let ratio = vid.currentTime / vid.duration;
    if (e.key === 'ArrowRight') ratio = Math.min(1, ratio + step);
    else if (e.key === 'ArrowLeft') ratio = Math.max(0, ratio - step);
    else if (e.key === 'Home') ratio = 0;
    else if (e.key === 'End') ratio = 1;
    else return;
    e.preventDefault();
    vid.currentTime = ratio * vid.duration;
    setProgress(ratio * 100);
  };

  const activeStill = FEATURE_STILLS.find((s) => s.id === stageMode);
  const currentCaption = activeStill
    ? activeStill.caption
    : CINEMA_CHAPTERS[activeChapter].caption;

  return (
    <div className="vision-showcase">
      {/* Main Widescreen Neon Cinema Stage */}
      <div className="neon-cinema-shell">
        <div className="neon-beam-border" aria-hidden="true" />

        <div className="neon-cinema-bar">
          <div className="neon-stage-tabs" role="tablist" aria-label="Cinema view switcher">
            <button
              type="button"
              role="tab"
              aria-selected={stageMode === 'reel'}
              className={stageMode === 'reel' ? 'active' : ''}
              onClick={() => setStageMode('reel')}
            >
              <Sparkles size={13} />
              <span>Cinema Reel</span>
            </button>
            {FEATURE_STILLS.map((still) => (
              <button
                key={still.id}
                type="button"
                role="tab"
                aria-selected={stageMode === still.id}
                className={stageMode === still.id ? 'active' : ''}
                onClick={() => setStageMode(still.id)}
              >
                <span>{still.index}</span>
                <span>{still.label}</span>
              </button>
            ))}
          </div>

          <div className="neon-telemetry">
            <span className="neon-pulse-dot" aria-hidden="true" />
            <span>{stageMode === 'reel' ? 'REEL · 16:9 · 24FPS' : 'STILL · 16:9 · HDR GRADE'}</span>
          </div>
        </div>

        <div className="neon-cinema-viewport">
          {/* Corner Precision Lock Brackets */}
          <span className="hud-corner tl" aria-hidden="true" />
          <span className="hud-corner tr" aria-hidden="true" />
          <span className="hud-corner bl" aria-hidden="true" />
          <span className="hud-corner br" aria-hidden="true" />

          {stageMode === 'reel' ? (
            <video
              ref={videoRef}
              className="neon-cinema-media"
              autoPlay={!isReducedMotion}
              loop
              muted
              playsInline
              preload="metadata"
              poster="/images/vision-reel-poster.webp"
              aria-label="NeuroPixelPeak cinematic neural intelligence showcase reel"
            >
              <source src="/video/npp-vision-reel.webm" type="video/webm" />
              <source src="/video/npp-vision-reel.mp4" type="video/mp4" />
            </video>
          ) : (
            <img
              src={activeStill.src}
              alt={activeStill.alt}
              className="neon-cinema-media"
              decoding="async"
            />
          )}

          <div className="neon-cinema-vignette" aria-hidden="true" />

          {/* Bottom Overlay Controls */}
          <div className="neon-cinema-hud">
            <div className="neon-hud-caption">
              <span className="neon-hud-index">
                {activeStill ? activeStill.index : CINEMA_CHAPTERS[activeChapter].index}
              </span>
              <p>{currentCaption}</p>
            </div>

            {stageMode === 'reel' && (
              <div className="neon-controls-row">
                <button
                  type="button"
                  className="neon-icon-btn"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Pause showcase reel' : 'Play showcase reel'}
                >
                  {isPlaying ? <Pause size={15} /> : <Play size={15} />}
                </button>

                <div
                  className="neon-scrub-track"
                  role="slider"
                  tabIndex={0}
                  aria-label="Video progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(progress)}
                  onClick={handleScrub}
                  onKeyDown={handleScrubKeyDown}
                >
                  <div
                    className="neon-scrub-fill"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Chapter Jump Strip */}
        <div className="neon-chapter-strip">
          {CINEMA_CHAPTERS.map((ch, idx) => (
            <button
              key={ch.id}
              type="button"
              className={`neon-chapter-btn ${
                stageMode === 'reel' && activeChapter === idx ? 'active' : ''
              }`}
              onClick={() => jumpToChapter(idx)}
            >
              <span className="neon-ch-num">{ch.index}</span>
              <span className="neon-ch-label">{ch.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 8-Plate Curated Vertical Motion Gallery */}
      <div className="motion-gallery-head">
        <div>
          <span className="motion-gallery-eyebrow">Motion Studies · 08 Curated Plates</span>
          <h3 className="heading-md">Visual Language &amp; Spatial Frames</h3>
        </div>
        <span className="motion-gallery-hint">Click any frame to inspect</span>
      </div>

      <div className="motion-plates-grid" ref={gridRef}>
        {MOTION_PLATES.map((plate, idx) => (
          <button
            key={plate.id}
            type="button"
            className="motion-plate-card"
            onClick={() => setLightboxIdx(idx)}
            aria-label={`Open ${plate.title} motion study`}
          >
            <div className="motion-plate-media-wrap">
              <video
                ref={(el) => {
                  plateRefs.current[idx] = el;
                }}
                src={`/video/plates/${plate.id}.mp4`}
                poster={`/video/plates/${plate.id}.webp`}
                muted
                loop
                playsInline
                preload="none"
                className="motion-plate-video"
              />
              <div className="motion-plate-sheen" aria-hidden="true" />
              <div className="motion-plate-expand" aria-hidden="true">
                <Maximize2 size={14} />
              </div>
            </div>

            <div className="motion-plate-meta">
              <span className="motion-plate-idx">{plate.index}</span>
              <div className="motion-plate-titles">
                <strong>{plate.title}</strong>
                <span>{plate.tag}</span>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Full-Screen Lightbox */}
      {lightboxIdx !== null && (
        <div
          className="neon-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={MOTION_PLATES[lightboxIdx].title}
          onClick={() => setLightboxIdx(null)}
        >
          <div className="neon-lightbox-frame" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="neon-lightbox-close"
              onClick={() => setLightboxIdx(null)}
              aria-label="Close lightbox"
            >
              <X size={18} />
            </button>

            <button
              type="button"
              className="neon-lightbox-nav prev"
              onClick={() =>
                setLightboxIdx((lightboxIdx - 1 + MOTION_PLATES.length) % MOTION_PLATES.length)
              }
              aria-label="Previous study"
            >
              <ChevronLeft size={22} />
            </button>

            <video
              key={MOTION_PLATES[lightboxIdx].id}
              src={`/video/plates/${MOTION_PLATES[lightboxIdx].id}.mp4`}
              poster={`/video/plates/${MOTION_PLATES[lightboxIdx].id}.webp`}
              autoPlay={!isReducedMotion}
              loop
              muted
              playsInline
              className="neon-lightbox-video"
            />

            <button
              type="button"
              className="neon-lightbox-nav next"
              onClick={() => setLightboxIdx((lightboxIdx + 1) % MOTION_PLATES.length)}
              aria-label="Next study"
            >
              <ChevronRight size={22} />
            </button>

            <div className="neon-lightbox-caption">
              <span className="neon-hud-index">{MOTION_PLATES[lightboxIdx].index} / 08</span>
              <strong>{MOTION_PLATES[lightboxIdx].title}</strong>
              <span className="motion-lightbox-tag">{MOTION_PLATES[lightboxIdx].tag}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
