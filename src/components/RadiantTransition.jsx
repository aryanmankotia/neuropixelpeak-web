import { useEffect, useRef } from 'react';

/**
 * Radiant-inspired lightweight generative shader wave divider between dark and cream bands.
 */
export default function RadiantTransition({ variant = 'to-cream' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let rafId;
    let t = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      const w = canvas.getBoundingClientRect().width;
      const h = canvas.getBoundingClientRect().height;
      t += 0.015;

      ctx.fillStyle = variant === 'to-cream' ? '#070e16' : '#f3f0e9';
      ctx.fillRect(0, 0, w, h);

      // Luminous aurora horizon glow
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.6, 10, w * 0.5, h * 0.6, w * 0.52);
      glow.addColorStop(0, variant === 'to-cream' ? 'rgba(56, 189, 248, 0.22)' : 'rgba(45, 212, 191, 0.16)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Flowing shader wave fill into next section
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

      // Razor-thin cyan/copper crest line
      ctx.beginPath();
      for (let x = 0; x <= w; x += 6) {
        const y =
          h * 0.56 +
          Math.sin(x * 0.0045 + t) * 18 +
          Math.cos(x * 0.009 - t * 0.6) * 8;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = variant === 'to-cream' ? 'rgba(56, 189, 248, 0.45)' : 'rgba(200, 138, 90, 0.45)';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      rafId = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [variant]);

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
