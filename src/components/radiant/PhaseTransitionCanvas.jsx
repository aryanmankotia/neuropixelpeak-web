import { useEffect, useRef } from 'react';

/**
 * Adapted from Radiant — phase-transition.html (MIT, Paul Bakaus).
 * Order-to-chaos wavefront across a particle lattice, rethemed to cyan/ice-blue/mint.
 * Used for the adaptive intelligence story.
 */
export default function PhaseTransitionCanvas({ className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const WAVE_SPEED = 0.45;
    let width = 1;
    let height = 1;
    let dpr = 1;
    let cx = 0;
    let cy = 0;

    // 2D Simplex-style noise (exact Radiant algorithm)
    const perm = new Uint8Array(512);
    const grad2 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
    (() => {
      const p = new Uint8Array(256);
      for (let i = 0; i < 256; i++) p[i] = i;
      for (let i = 255; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        const tmp = p[i];
        p[i] = p[j];
        p[j] = tmp;
      }
      for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
    })();

    const noise2d = (x, y) => {
      const ix = Math.floor(x) & 255;
      const iy = Math.floor(y) & 255;
      const fx = x - Math.floor(x);
      const fy = y - Math.floor(y);
      const ux = fx * fx * (3 - 2 * fx);
      const uy = fy * fy * (3 - 2 * fy);
      const g00 = grad2[perm[ix + perm[iy]] & 7];
      const g10 = grad2[perm[ix + 1 + perm[iy]] & 7];
      const g01 = grad2[perm[ix + perm[iy + 1]] & 7];
      const g11 = grad2[perm[ix + 1 + perm[iy + 1]] & 7];
      const d00 = g00[0] * fx + g00[1] * fy;
      const d10 = g10[0] * (fx - 1) + g10[1] * fy;
      const d01 = g01[0] * fx + g01[1] * (fy - 1);
      const d11 = g11[0] * (fx - 1) + g11[1] * (fy - 1);
      return (d00 + ux * (d10 - d00)) + uy * ((d01 + ux * (d11 - d01)) - (d00 + ux * (d10 - d00)));
    };
    const fbm = (x, y, oct) => {
      let val = 0;
      let amp = 0.5;
      let freq = 1;
      for (let i = 0; i < oct; i++) {
        val += amp * noise2d(x * freq, y * freq);
        amp *= 0.5;
        freq *= 2;
      }
      return val;
    };
    const smoothstep = (e0, e1, x) => {
      const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
      return t * t * (3 - 2 * t);
    };

    let COUNT = 0;
    let posX;
    let posY;
    let velX;
    let velY;
    let homeX;
    let homeY;
    let latticeCol;
    let latticeRow;
    let cols = 1;
    let rows = 1;
    let spacingX = 1;
    let spacingY = 1;

    const trailCanvas = document.createElement('canvas');
    const trailCtx = trailCanvas.getContext('2d');

    const initParticles = () => {
      const area = width * height;
      const baseCount = window.innerWidth < 768 ? 650 : window.innerWidth < 1100 ? 1100 : 1800;
      COUNT = Math.max(300, Math.min(2600, Math.round(baseCount * Math.sqrt(area / (1280 * 720)))));
      const aspect = width / Math.max(1, height);
      rows = Math.max(6, Math.round(Math.sqrt(COUNT / aspect)));
      cols = Math.max(6, Math.round(rows * aspect));
      COUNT = rows * cols;
      spacingX = width / (cols + 1);
      spacingY = height / (rows + 1);

      posX = new Float32Array(COUNT);
      posY = new Float32Array(COUNT);
      velX = new Float32Array(COUNT);
      velY = new Float32Array(COUNT);
      homeX = new Float32Array(COUNT);
      homeY = new Float32Array(COUNT);
      latticeCol = new Int32Array(COUNT);
      latticeRow = new Int32Array(COUNT);

      let idx = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const hx = (c + 1) * spacingX;
          const hy = (r + 1) * spacingY;
          homeX[idx] = hx;
          homeY[idx] = hy;
          posX[idx] = hx + (Math.random() - 0.5) * spacingX * 0.25;
          posY[idx] = hy + (Math.random() - 0.5) * spacingY * 0.25;
          latticeCol[idx] = c;
          latticeRow[idx] = r;
          idx++;
        }
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cx = width / 2;
      cy = height / 2;
      trailCanvas.width = canvas.width;
      trailCanvas.height = canvas.height;
      trailCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      trailCtx.fillStyle = '#060d18';
      trailCtx.fillRect(0, 0, width, height);
      initParticles();
    };

    const makeGlow = (r, g, b) => {
      const c = document.createElement('canvas');
      c.width = 96;
      c.height = 96;
      const gc = c.getContext('2d');
      const grad = gc.createRadialGradient(48, 48, 0, 48, 48, 48);
      grad.addColorStop(0, `rgba(${r},${g},${b},0.6)`);
      grad.addColorStop(0.35, `rgba(${r},${g},${b},0.18)`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      gc.fillStyle = grad;
      gc.fillRect(0, 0, 96, 96);
      return c;
    };
    // Ordered = cool ice-blue, Chaotic = vibrant mint-cyan, Wavefront = pure ice-white
    const glowOrdered = makeGlow(56, 189, 248);
    const glowChaotic = makeGlow(45, 212, 191);
    const glowWave = makeGlow(224, 242, 254);

    let wavePos = 0.5;
    let waveDir = 1;
    let wavePhase = 0;
    let waveCycleTime = 0;
    let mouseActive = false;
    let mouseWavePos = 0.5;
    let inView = false;
    let rafId = 0;
    let lastTime = 0;

    const onMove = (e) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      if (x >= 0 && x <= r.width && e.clientY >= r.top && e.clientY <= r.bottom) {
        mouseActive = true;
        mouseWavePos = x / Math.max(1, r.width);
      } else {
        mouseActive = false;
      }
    };

    const render = (timestamp) => {
      rafId = 0;
      if (!inView || document.hidden) return;
      if (!lastTime) lastTime = timestamp;
      let dt = Math.min((timestamp - lastTime) / 1000, 0.033);
      lastTime = timestamp;
      if (prefersReduced) dt *= 0.12;
      const time = timestamp / 1000;

      const cycleDuration = (width * 1.45) / (WAVE_SPEED * 180);
      waveCycleTime += dt;
      const raw = waveCycleTime / Math.max(1, cycleDuration);
      const ci = Math.floor(raw);
      const wc = raw - ci;
      const eased = wc * wc * (3 - 2 * wc);
      if (ci % 2 === 0) {
        wavePos = eased;
        waveDir = 1;
      } else {
        wavePos = 1 - eased;
        waveDir = -1;
      }
      wavePhase = ci % 4 < 2 ? 0 : 1;
      if (mouseActive) wavePos = mouseWavePos;

      const wavePx = wavePos * width;
      const transWidth = width * 0.13;
      const noiseT = time * 0.38;

      for (let i = 0; i < COUNT; i++) {
        let px = posX[i];
        let py = posY[i];
        const distToWave = (px - wavePx) * waveDir;
        const phase = wavePhase === 0 ? 1 - smoothstep(-transWidth, transWidth, distToWave) : smoothstep(-transWidth, transWidth, distToWave);
        let te = Math.max(0, 1 - Math.abs(distToWave) / transWidth);
        te *= te;

        const ordFx = (homeX[i] - px) * 4.2 - velX[i] * 3.6;
        const ordFy = (homeY[i] - py) * 4.2 - velY[i] * 3.6;
        const angle = fbm(px * 0.003 + noiseT, py * 0.003 + noiseT * 0.7, 2) * Math.PI * 4;
        const swA = Math.atan2(py - cy, px - cx) + Math.PI * 0.5;
        const swS = 26 * Math.min(1, Math.hypot(px - cx, py - cy) / (width * 0.3));
        const chFx = Math.cos(angle) * 110 + Math.cos(swA) * swS - velX[i] * 1.25;
        const chFy = Math.sin(angle) * 110 + Math.sin(swA) * swS - velY[i] * 1.25;

        let kFx = 0;
        let kFy = 0;
        if (te > 0.01) {
          const ka = fbm(px * 0.006 + noiseT, py * 0.006 + 50, 2) * Math.PI * 2;
          kFx = Math.cos(ka) * te * 185;
          kFy = Math.sin(ka) * te * 185;
        }

        velX[i] += (ordFx * (1 - phase) + chFx * phase + kFx) * dt;
        velY[i] += (ordFy * (1 - phase) + chFy * phase + kFy) * dt;
        const sp = Math.hypot(velX[i], velY[i]);
        if (sp > 280) {
          velX[i] = (velX[i] / sp) * 280;
          velY[i] = (velY[i] / sp) * 280;
        }
        px += velX[i] * dt;
        py += velY[i] * dt;
        if (px < -15) { px = -15; velX[i] = Math.abs(velX[i]) * 0.5; }
        if (px > width + 15) { px = width + 15; velX[i] = -Math.abs(velX[i]) * 0.5; }
        if (py < -15) { py = -15; velY[i] = Math.abs(velY[i]) * 0.5; }
        if (py > height + 15) { py = height + 15; velY[i] = -Math.abs(velY[i]) * 0.5; }
        posX[i] = px;
        posY[i] = py;
      }

      trailCtx.fillStyle = 'rgba(6, 13, 24, 0.16)';
      trailCtx.fillRect(0, 0, width, height);

      // Lattice links in ordered region
      trailCtx.lineWidth = 0.55;
      for (let i = 0; i < COUNT; i++) {
        const distToWave = (posX[i] - wavePx) * waveDir;
        const phase = wavePhase === 0 ? 1 - smoothstep(-transWidth, transWidth, distToWave) : smoothstep(-transWidth, transWidth, distToWave);
        if (phase > 0.5) continue;
        const lineAlpha = (1 - phase * 2) * 0.14;
        if (lineAlpha < 0.008) continue;
        const c = latticeCol[i];
        const r = latticeRow[i];
        if (c < cols - 1) {
          const j = i + 1;
          const dist = Math.hypot(posX[j] - posX[i], posY[j] - posY[i]);
          if (dist < spacingX * 2) {
            trailCtx.strokeStyle = `rgba(56,189,248,${(lineAlpha * (1 - dist / (spacingX * 2))).toFixed(3)})`;
            trailCtx.beginPath();
            trailCtx.moveTo(posX[i], posY[i]);
            trailCtx.lineTo(posX[j], posY[j]);
            trailCtx.stroke();
          }
        }
        if (r < rows - 1) {
          const j = i + cols;
          const dist = Math.hypot(posX[j] - posX[i], posY[j] - posY[i]);
          if (dist < spacingY * 2) {
            trailCtx.strokeStyle = `rgba(56,189,248,${(lineAlpha * (1 - dist / (spacingY * 2))).toFixed(3)})`;
            trailCtx.beginPath();
            trailCtx.moveTo(posX[i], posY[i]);
            trailCtx.lineTo(posX[j], posY[j]);
            trailCtx.stroke();
          }
        }
      }

      // Wavefront glow band
      const wg = transWidth * 2.1;
      const grad = trailCtx.createLinearGradient(wavePx - wg, 0, wavePx + wg, 0);
      grad.addColorStop(0, 'rgba(186,230,253,0)');
      grad.addColorStop(0.5, 'rgba(186,230,253,0.08)');
      grad.addColorStop(1, 'rgba(186,230,253,0)');
      trailCtx.fillStyle = grad;
      trailCtx.fillRect(wavePx - wg, 0, wg * 2, height);

      ctx.drawImage(trailCanvas, 0, 0, trailCanvas.width, trailCanvas.height, 0, 0, width, height);

      for (let i = 0; i < COUNT; i++) {
        const px = posX[i];
        const py = posY[i];
        const distToWave = (px - wavePx) * waveDir;
        const phase = wavePhase === 0 ? 1 - smoothstep(-transWidth, transWidth, distToWave) : smoothstep(-transWidth, transWidth, distToWave);
        let te = Math.max(0, 1 - Math.abs(distToWave) / transWidth);
        te *= te;
        const sp = Math.hypot(velX[i], velY[i]);
        const eb = Math.min(1, sp / 150);
        const size = 1.2 + phase * 0.75 + te * 2.2;

        let r;
        let g;
        let b;
        if (te > 0.12) {
          r = 210 + 45 * te;
          g = 238 + 17 * te;
          b = 255;
        } else if (phase < 0.5) {
          r = 56 + 130 * (1 - phase * 2) * 0.5;
          g = 189 + 41 * (1 - phase * 2) * 0.5;
          b = 248;
        } else {
          r = 45 + 65 * eb;
          g = 212 + 30 * eb;
          b = 191 + 40 * eb;
        }
        const alpha = Math.min(1, 0.55 + te * 0.4 + eb * 0.15);
        if (te > 0.08 || (phase > 0.55 && sp > 55)) {
          const gs = size * 3;
          ctx.globalAlpha = Math.min(0.65, (te * 0.3 + eb * 0.08) * alpha);
          ctx.drawImage(te > 0.1 ? glowWave : phase < 0.5 ? glowOrdered : glowChaotic, px - gs, py - gs, gs * 2, gs * 2);
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) rafId = requestAnimationFrame(render);
    };

    const wake = () => {
      if (!rafId && inView && !document.hidden) rafId = requestAnimationFrame(render);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) {
          lastTime = 0;
          wake();
        } else if (rafId) {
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

    return () => {
      io.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return <canvas ref={canvasRef} className={`radiant-bg-canvas ${className}`} aria-hidden="true" />;
}
