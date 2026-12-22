import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import heroReel from '../../data/heroReel.json';
import { useViewportActive } from '../../hooks/useViewportActive';

gsap.registerPlugin(ScrollTrigger);

/**
 * Seamless holographic logo reel fused into the live LumenNeuralScene 3D field.
 * Uses mix-blend-mode: screen + soft radial mask on dark-void clips so there is
 * never a visible rectangular video edge.
 */
export default function HeroHoloStage({
  effectiveQuality = 'full',
  disableAutoplay = false,
}) {
  const stageRef = useRef(null);
  const floatRef = useRef(null);
  const videoRef = useRef(null);
  const isActive = useViewportActive(stageRef, { rootMargin: '120px 0px' });
  const isStatic = disableAutoplay;

  const [isMobileSrc, setIsMobileSrc] = useState(() =>
    typeof window === 'undefined' ? false : window.innerWidth < 768
  );
  const [videoReady, setVideoReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const [activeSegIdx, setActiveSegIdx] = useState(0);

  // Track responsive source selection
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    setIsMobileSrc(mq.matches);
    const onChange = (e) => setIsMobileSrc(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Pause / resume playback with viewport & tab visibility
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (isStatic) {
      vid.pause();
      return;
    }
    if (isActive) {
      const p = vid.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } else {
      vid.pause();
    }
  }, [isActive, isStatic, isMobileSrc]);

  // Sync progress rail & active beat segment
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || isStatic) return undefined;

    const onTimeUpdate = () => {
      const dur = vid.duration || heroReel.durationSec || 1;
      const t = vid.currentTime || 0;
      setProgress(Math.min(1, Math.max(0, t / dur)));
      const idx = heroReel.segments.findIndex(
        (seg, i) =>
          t >= seg.startSec &&
          (t < seg.endSec || i === heroReel.segments.length - 1)
      );
      if (idx >= 0) setActiveSegIdx(idx);
    };

    vid.addEventListener('timeupdate', onTimeUpdate);
    return () => vid.removeEventListener('timeupdate', onTimeUpdate);
  }, [isStatic]);

  // ScrollTrigger handoff from Hero -> #neural-story
  useEffect(() => {
    const el = stageRef.current;
    if (!el || isStatic) return undefined;

    const ctx = gsap.context(() => {
      const blurFilter = effectiveQuality === 'full' ? 'blur(6px)' : 'blur(0px)';
      gsap.fromTo(
        el,
        { scale: 1, yPercent: 0, opacity: 1, filter: 'blur(0px)' },
        {
          scale: 1.09,
          yPercent: -8,
          opacity: 0.14,
          filter: blurFilter,
          ease: 'none',
          scrollTrigger: {
            trigger: '.hero',
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    }, stageRef);

    return () => ctx.revert();
  }, [isStatic, effectiveQuality]);

  // Dampened fine-pointer parallax on desktop (full quality only)
  useEffect(() => {
    const floatEl = floatRef.current;
    if (!floatEl || effectiveQuality !== 'full') return undefined;
    if (!window.matchMedia('(pointer: fine)').matches) return undefined;

    let rafId = 0;
    const target = { x: 0, y: 0, rx: 0, ry: 0 };
    const current = { x: 0, y: 0, rx: 0, ry: 0 };

    const onMove = (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      target.x = nx * 7;
      target.y = ny * 7;
      target.ry = nx * 3.0;
      target.rx = -ny * 3.0;
    };

    const tick = () => {
      current.x += (target.x - current.x) * 0.08;
      current.y += (target.y - current.y) * 0.08;
      current.rx += (target.rx - current.rx) * 0.08;
      current.ry += (target.ry - current.ry) * 0.08;
      floatEl.style.transform = `perspective(900px) translate3d(${current.x.toFixed(2)}px, ${current.y.toFixed(2)}px, 0) rotateX(${current.rx.toFixed(2)}deg) rotateY(${current.ry.toFixed(2)}deg)`;
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    rafId = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(rafId);
    };
  }, [effectiveQuality]);

  const seekToSegment = (seg, idx) => {
    const vid = videoRef.current;
    if (!vid || isStatic) return;
    try {
      vid.currentTime = seg.startSec;
      setActiveSegIdx(idx);
      const dur = vid.duration || heroReel.durationSec || 1;
      setProgress(seg.startSec / dur);
      vid.play?.().catch(() => {});
    } catch {
      // ignore seek error before metadata ready
    }
  };

  const webmSrc = isMobileSrc
    ? '/video/npp-hero-holo-mobile.webm'
    : '/video/npp-hero-holo-desktop.webm';
  const mp4Src = isMobileSrc
    ? '/video/npp-hero-holo-mobile.mp4'
    : '/video/npp-hero-holo-desktop.mp4';

  const activeSeg = heroReel.segments[activeSegIdx] || heroReel.segments[0];

  return (
    <div
      ref={stageRef}
      className={`hero-holo-stage ${heroReel.hasDarkVoidBg ? 'has-void-blend' : ''} ${
        activeSegIdx === 1 ? 'is-pulse-act' : 'is-core-act'
      }`}
      aria-label="Holographic rotating NeuroPixelPeak neural emblem"
    >
      <div className="hero-holo-ambient" aria-hidden="true" />

      <div ref={floatRef} className="hero-holo-float">
        {/* Crisp LCP poster layer underneath video */}
        <picture className="hero-holo-poster-pic">
          <source srcSet="/images/hero-holo-poster.avif" type="image/avif" />
          <source srcSet="/images/hero-holo-poster.webp" type="image/webp" />
          <img
            src="/images/hero-holo-poster.webp"
            alt="NeuroPixelPeak holographic neural peak emblem"
            width={heroReel.width}
            height={heroReel.height}
            loading="eager"
            decoding="async"
            fetchPriority="high"
            className="hero-holo-poster"
            style={{ opacity: videoReady && !isStatic ? 0 : 1 }}
          />
        </picture>

        {!isStatic && (
          <video
            key={webmSrc}
            ref={videoRef}
            className="hero-holo-video"
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster="/images/hero-holo-poster.webp"
            onCanPlay={() => setVideoReady(true)}
            onPlaying={() => setVideoReady(true)}
            style={{ opacity: videoReady ? 1 : 0 }}
            aria-hidden="true"
          >
            <source src={webmSrc} type="video/webm" />
            <source src={mp4Src} type="video/mp4" />
          </video>
        )}
      </div>

      {/* Whisper-quiet beat progress rail tied to heroReel.json */}
      {!isStatic && heroReel.segments.length > 1 && (
        <div className="hero-holo-rail" role="tablist" aria-label="Hologram reel acts">
          {heroReel.segments.map((seg, idx) => {
            const total = heroReel.durationSec || 1;
            const segStart = seg.startSec / total;
            const segEnd = seg.endSec / total;
            const fill =
              progress <= segStart
                ? 0
                : progress >= segEnd
                  ? 1
                  : (progress - segStart) / Math.max(0.01, segEnd - segStart);
            return (
              <button
                key={seg.id}
                type="button"
                role="tab"
                aria-selected={activeSegIdx === idx}
                aria-label={`Jump to ${seg.label}`}
                className={`hero-holo-seg ${activeSegIdx === idx ? 'active' : ''}`}
                onClick={() => seekToSegment(seg, idx)}
              >
                <span className="hero-holo-seg-track">
                  <span
                    className="hero-holo-seg-fill"
                    style={{ transform: `scaleX(${fill.toFixed(3)})` }}
                  />
                </span>
              </button>
            );
          })}
          <span className="hero-holo-seg-label">{activeSeg?.label}</span>
        </div>
      )}
    </div>
  );
}
