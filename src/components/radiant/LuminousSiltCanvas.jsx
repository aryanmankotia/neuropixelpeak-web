import { useEffect, useRef } from 'react';

/**
 * Adapted from Radiant — luminous-silt.html (MIT, Paul Bakaus).
 * Rethemed to NeuroPixelPeak cyan, ice-blue, and mint.
 * Includes viewport pausing (IntersectionObserver), reduced-motion fallback,
 * and adaptive particle counts for desktop (18K), tablet (10K), and mobile (5.5K).
 */
export default function LuminousSiltCanvas({ className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const DRIFT_SPEED = 0.55;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    let W = 1;
    let H = 1;
    let particleCount = 0;
    let posX;
    let posY;
    let velScale;
    let brightnessIdx;
    let isSparkle;

    // Perlin-style hash-based 2D value noise (exact Radiant algorithm)
    const PERM = new Uint8Array(512);
    const GRAD = [
      [1, 1], [-1, 1], [1, -1], [-1, -1],
      [1, 0], [-1, 0], [0, 1], [0, -1],
    ];
    const initNoise = (seedInit) => {
      let seed = seedInit;
      const p = new Uint8Array(256);
      for (let i = 0; i < 256; i++) p[i] = i;
      for (let i = 255; i > 0; i--) {
        seed = (seed * 16807) % 2147483647;
        const j = seed % (i + 1);
        const tmp = p[i];
        p[i] = p[j];
        p[j] = tmp;
      }
      for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
    };
    const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
    const noise2D = (x, y) => {
      let xi = Math.floor(x);
      let yi = Math.floor(y);
      const xf = x - xi;
      const yf = y - yi;
      xi &= 255;
      yi &= 255;
      const u = fade(xf);
      const v = fade(yf);
      const g00 = GRAD[PERM[PERM[xi] + yi] & 7];
      const g10 = GRAD[PERM[PERM[xi + 1] + yi] & 7];
      const g01 = GRAD[PERM[PERM[xi] + yi + 1] & 7];
      const g11 = GRAD[PERM[PERM[xi + 1] + yi + 1] & 7];
      const n00 = g00[0] * xf + g00[1] * yf;
      const n10 = g10[0] * (xf - 1) + g10[1] * yf;
      const n01 = g01[0] * xf + g01[1] * (yf - 1);
      const n11 = g11[0] * (xf - 1) + g11[1] * (yf - 1);
      return (n00 + u * (n10 - n00)) + v * ((n01 + u * (n11 - n01)) - (n00 + u * (n10 - n00)));
    };
    initNoise(42);

    // NeuroPixelPeak cyan / ice-blue / mint corner gradient
    const CORNER_TL = [16, 98, 168];   // deep clinical blue
    const CORNER_TR = [56, 189, 248];  // cyan
    const CORNER_BL = [18, 148, 140];  // deep teal
    const CORNER_BR = [45, 212, 191];  // mint
    const CENTER_C = [186, 230, 253];  // ice-blue

    const ALPHA_LEVELS = [0.032, 0.048, 0.068, 0.1, 0.2, 0.3];
    const NUM_ALPHAS = ALPHA_LEVELS.length;
    const NUM_NORMAL_ALPHAS = 4;
    const COLOR_GRID_SIZE = 12;
    const NUM_COLORS = COLOR_GRID_SIZE * COLOR_GRID_SIZE;
    const NUM_BUCKETS = NUM_COLORS * NUM_ALPHAS;
    const COLOR_STRINGS = new Array(NUM_BUCKETS);

    const gradientColor = (nx, ny, rotAngle) => {
      const cosR = Math.cos(rotAngle);
      const sinR = Math.sin(rotAngle);
      const cx = nx - 0.5;
      const cy = ny - 0.5;
      let rx = cx * cosR - cy * sinR + 0.5;
      let ry = cx * sinR + cy * cosR + 0.5;
      rx = rx < 0 ? 0 : rx > 1 ? 1 : rx;
      ry = ry < 0 ? 0 : ry > 1 ? 1 : ry;
      let r = CORNER_TL[0] * (1 - rx) * (1 - ry) + CORNER_TR[0] * rx * (1 - ry) + CORNER_BL[0] * (1 - rx) * ry + CORNER_BR[0] * rx * ry;
      let g = CORNER_TL[1] * (1 - rx) * (1 - ry) + CORNER_TR[1] * rx * (1 - ry) + CORNER_BL[1] * (1 - rx) * ry + CORNER_BR[1] * rx * ry;
      let b = CORNER_TL[2] * (1 - rx) * (1 - ry) + CORNER_TR[2] * rx * (1 - ry) + CORNER_BL[2] * (1 - rx) * ry + CORNER_BR[2] * rx * ry;
      const dist = Math.sqrt(cx * cx + cy * cy) * 2;
      let w = 1 - Math.min(dist, 1);
      w *= w;
      r += (CENTER_C[0] - r) * w;
      g += (CENTER_C[1] - g) * w;
      b += (CENTER_C[2] - b) * w;
      return [(r + 0.5) | 0, (g + 0.5) | 0, (b + 0.5) | 0];
    };

    const rebuildColorStrings = (rotAngle) => {
      for (let gy = 0; gy < COLOR_GRID_SIZE; gy++) {
        for (let gx = 0; gx < COLOR_GRID_SIZE; gx++) {
          const c = gradientColor((gx + 0.5) / COLOR_GRID_SIZE, (gy + 0.5) / COLOR_GRID_SIZE, rotAngle);
          const ci = gy * COLOR_GRID_SIZE + gx;
          for (let ai = 0; ai < NUM_ALPHAS; ai++) {
            COLOR_STRINGS[ci * NUM_ALPHAS + ai] = `rgba(${c[0]},${c[1]},${c[2]},${ALPHA_LEVELS[ai]})`;
          }
        }
      }
    };
    rebuildColorStrings(0);

    let bucketData;
    let bucketLen;
    let MAX_PER_BUCKET = 64;

    const getBaseCount = () => {
      if (window.innerWidth < 768) return 5500;
      if (window.innerWidth < 1100) return 10000;
      return 18000;
    };

    const initParticles = () => {
      particleCount = prefersReduced ? Math.min(4500, getBaseCount()) : getBaseCount();
      posX = new Float32Array(particleCount);
      posY = new Float32Array(particleCount);
      velScale = new Float32Array(particleCount);
      brightnessIdx = new Uint8Array(particleCount);
      isSparkle = new Uint8Array(particleCount);
      for (let i = 0; i < particleCount; i++) {
        posX[i] = Math.random() * W;
        posY[i] = Math.random() * H;
        velScale[i] = 0.3 + Math.random() * 0.7;
        brightnessIdx[i] = (Math.random() * NUM_NORMAL_ALPHAS) | 0;
        isSparkle[i] = Math.random() < 0.05 ? 1 : 0;
      }
      MAX_PER_BUCKET = Math.ceil((particleCount / NUM_BUCKETS) * 8) + 32;
      bucketData = new Uint32Array(NUM_BUCKETS * MAX_PER_BUCKET);
      bucketLen = new Uint32Array(NUM_BUCKETS);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      W = Math.max(1, Math.round(rect.width));
      H = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#04080f';
      ctx.fillRect(0, 0, W, H);
      initParticles();
    };

    let mouseX = 0;
    let mouseY = 0;
    let mouseActive = false;
    const onMove = (e) => {
      const r = canvas.getBoundingClientRect();
      mouseX = e.clientX - r.left;
      mouseY = e.clientY - r.top;
      mouseActive = mouseX >= 0 && mouseY >= 0 && mouseX <= W && mouseY <= H;
    };

    let inView = false;
    let rafId = 0;
    let time = 0;
    let frameCount = 0;

    const draw = () => {
      rafId = 0;
      if (!inView || document.hidden) return;

      time += prefersReduced ? 0 : 0.0006 * DRIFT_SPEED;
      frameCount++;
      if (frameCount % 8 === 0) rebuildColorStrings(time * 0.12);

      ctx.fillStyle = 'rgba(4, 8, 15, 0.042)';
      ctx.fillRect(0, 0, W, H);

      for (let b = 0; b < NUM_BUCKETS; b++) bucketLen[b] = 0;

      const noiseScale = 0.003;
      const speed = 1.2 * DRIFT_SPEED;
      const PI2 = Math.PI * 2;
      const invW = 1 / W;
      const invH = 1 / H;

      for (let i = 0; i < particleCount; i++) {
        let px = posX[i];
        let py = posY[i];
        if (!prefersReduced) {
          const angle = noise2D(px * noiseScale, py * noiseScale + time * 10) * PI2;
          const v = velScale[i] * speed;
          px += Math.cos(angle) * v;
          py += Math.sin(angle) * v;
          if (mouseActive) {
            const mdx = px - mouseX;
            const mdy = py - mouseY;
            const md = Math.sqrt(mdx * mdx + mdy * mdy);
            if (md > 1 && md < 140) {
              let f = 1 - md / 140;
              f *= f;
              px += (mdx / md) * 3.6 * f;
              py += (mdy / md) * 3.6 * f;
            }
          }
          if (px < 0) px += W;
          else if (px >= W) px -= W;
          if (py < 0) py += H;
          else if (py >= H) py -= H;
          posX[i] = px;
          posY[i] = py;
        }

        let gx = (px * invW * COLOR_GRID_SIZE) | 0;
        let gy = (py * invH * COLOR_GRID_SIZE) | 0;
        if (gx >= COLOR_GRID_SIZE) gx = COLOR_GRID_SIZE - 1;
        if (gy >= COLOR_GRID_SIZE) gy = COLOR_GRID_SIZE - 1;
        const ci = gy * COLOR_GRID_SIZE + gx;
        const bi = isSparkle[i] ? NUM_NORMAL_ALPHAS + (brightnessIdx[i] & 1) : brightnessIdx[i];
        const bucketId = ci * NUM_ALPHAS + bi;
        const bLen = bucketLen[bucketId];
        if (bLen < MAX_PER_BUCKET) {
          bucketData[bucketId * MAX_PER_BUCKET + bLen] = i;
          bucketLen[bucketId] = bLen + 1;
        }
      }

      for (let bid = 0; bid < NUM_BUCKETS; bid++) {
        const count = bucketLen[bid];
        if (count === 0) continue;
        ctx.fillStyle = COLOR_STRINGS[bid];
        const base = bid * MAX_PER_BUCKET;
        for (let k = 0; k < count; k++) {
          const idx = bucketData[base + k];
          ctx.fillRect(posX[idx], posY[idx], 2, 2);
        }
      }

      if (!prefersReduced) rafId = requestAnimationFrame(draw);
    };

    const wake = () => {
      if (!rafId && inView && !document.hidden) rafId = requestAnimationFrame(draw);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) wake();
        else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { rootMargin: '120px 0px' }
    );
    io.observe(canvas);

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else {
        wake();
      }
    });

    return () => {
      io.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return <canvas ref={canvasRef} className={`radiant-bg-canvas ${className}`} aria-hidden="true" />;
}
