import { useEffect, useRef } from 'react';
import { useViewportActive } from '../hooks/useViewportActive';
import { useGpuTier } from '../hooks/useGpuTier';

/**
 * Lightweight generative wave divider between dark and cream bands.
 * Pauses off-screen / hidden and renders a single crisp static frame under
 * reduced motion or low-power mode.
 */
export default function RadiantTransition({ variant = 'to-cream' }) {
  const canvasRef = useRef(null);
  const isActive = useViewportActive(canvasRef, { rootMargin: '120px 0px' });
  const { effectiveQuality } = useGpuTier();
  const isActiveRef = useRef(isActive);
  isActiveRef.current = isActive;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = 0;
    let t = 0;
    let w = 1;
    let h = 84;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const paint = () => {
      ctx.fillStyle = variant === 'to-cream' ? '#070e16' : '#f3f0e9';
      ctx.fillRect(0, 0, w, h);

      const glow = ctx.createRadialGradient(w * 0.5, h * 0.6, 10, w * 0.5, h * 0.6, w * 0.52);
      glow.addColorStop(
        0,
        variant === 'to-cream' ? 'rgba(56, 189, 248, 0.22)' : 'rgba(45, 212, 191, 0.16)'
      );
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 6) {
        const y =
          h * 0.56 +
          Math.sin(x * 0.0045 + t) * 18 +
          Math.cos(x * 0.009 - t * 0.6) * 8;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = variant === 'to-cream' ? '#f3f0e9' : '#0a1520';
      ctx.fill();

      ctx.beginPath();
      for (let x = 0; x <= w; x += 6) {
        const y =
          h * 0.56 +
          Math.sin(x * 0.0045 + t) * 18 +
          Math.cos(x * 0.009 - t * 0.6) * 8;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle =
        variant === 'to-cream' ? 'rgba(56, 189, 248, 0.45)' : 'rgba(200, 138, 90, 0.45)';
      ctx.lineWidth = 1.25;
      ctx.stroke();
    };

    const draw = () => {
      rafId = requestAnimationFrame(draw);
      if (!isActiveRef.current) return;
      t += 0.015;
      paint();
    };

    const onResize = () => {
      resize();
      paint();
    };

    resize();
    paint();
    window.addEventListener('resize', onResize);

    if (effectiveQuality !== 'static') {
      rafId = requestAnimationFrame(draw);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [variant, effectiveQuality]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        display: 'block',
        width: '100%',
        height: '84px',
        pointerEvents: 'none',
      }}
    />
  );
}
