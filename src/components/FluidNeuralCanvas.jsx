import { useEffect, useRef } from 'react';

/**
 * Fluid-inspired neural particle stream (inspired by R3F Fluid Simulation).
 * Runs smoothly on all browsers via high-DPI HTML5 canvas with curl-like flow fields
 * and interactive pointer attraction/dispersion.
 */
export default function FluidNeuralCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 1;
    let height = 1;
    const count = window.innerWidth < 768 ? 140 : 280;
    const particles = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: 0,
        vy: 0,
        life: Math.random() * 140 + 60,
        age: Math.random() * 140,
        size: Math.random() * 1.6 + 0.6,
        hue: Math.random() > 0.45 ? 196 : 172, // Cyan & clinical teal
      });
    }

    const pointer = { x: -9999, y: -9999, active: false };
    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
    };
    const onLeave = () => {
      pointer.active = false;
    };

    window.addEventListener('resize', resize);
    canvas.parentElement?.addEventListener('pointermove', onMove, { passive: true });
    canvas.parentElement?.addEventListener('pointerleave', onLeave, { passive: true });

    let rafId;
    let t = 0;

    const tick = () => {
      t += 0.008;
      // Soft trail persistence creates fluid ribbon motion
      ctx.fillStyle = 'rgba(7, 14, 22, 0.09)';
      ctx.fillRect(0, 0, width, height);

      for (let i = 0; i < count; i++) {
        const p = particles[i];
        // Curl-like flow field curving toward a central horizontal neural stream
        const nx = p.x / width;
        const ny = p.y / height - 0.5;
        const angle =
          Math.sin(nx * 5.2 + t * 1.1) * 1.1 +
          Math.cos(ny * 6.4 - t * 0.85) * 0.9 -
          ny * 1.15;

        p.vx += (Math.cos(angle) * 1.25 - p.vx) * 0.1;
        p.vy += (Math.sin(angle) * 1.05 - p.vy) * 0.1;

        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const dist2 = dx * dx + dy * dy;
          if (dist2 < 18000 && dist2 > 25) {
            const f = (1 - dist2 / 18000) * 0.95;
            p.vx += (-dy / Math.sqrt(dist2)) * f * 0.45 + (dx / Math.sqrt(dist2)) * f * 0.25;
            p.vy += (dx / Math.sqrt(dist2)) * f * 0.45 + (dy / Math.sqrt(dist2)) * f * 0.25;
          }
        }

        const px = p.x;
        const py = p.y;
        p.x += p.vx * (prefersReduced ? 0.25 : 1.45);
        p.y += p.vy * (prefersReduced ? 0.25 : 1.45);
        p.age += 1;

        const alpha = Math.sin((p.age / p.life) * Math.PI) * 0.52;
        ctx.beginPath();
        ctx.strokeStyle = `hsla(${p.hue}, 88%, 68%, ${Math.max(0, alpha)})`;
        ctx.lineWidth = p.size;
        ctx.moveTo(px, py);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        if (p.age >= p.life || p.x < -10 || p.x > width + 10 || p.y < -10 || p.y > height + 10) {
          p.x = Math.random() < 0.7 ? -4 : Math.random() * width;
          p.y = height * (0.2 + Math.random() * 0.6);
          p.age = 0;
          p.vx = 0.8;
          p.vy = 0;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    ctx.fillStyle = 'rgba(7, 14, 22, 1)';
    ctx.fillRect(0, 0, width, height);
    tick();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      canvas.parentElement?.removeEventListener('pointermove', onMove);
      canvas.parentElement?.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        opacity: 0.72,
        zIndex: 0,
      }}
    />
  );
}
