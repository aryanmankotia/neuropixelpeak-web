import { useEffect, useRef, useState } from 'react';
import { Mesh, Program, Renderer, Triangle } from 'ogl';
import quadVert from '../../shaders/quad.vert';
import siltFrag from '../../shaders/silt.frag';
import phaseFrag from '../../shaders/phase.frag';
import fluidFrag from '../../shaders/fluid.frag';
import magneticFrag from '../../shaders/magnetic.frag';
import { useViewportActive } from '../../hooks/useViewportActive';
import { useGpuTier } from '../../hooks/useGpuTier';

const FRAG_MAP = {
  silt: siltFrag,
  phase: phaseFrag,
  fluid: fluidFrag,
  magnetic: magneticFrag,
};

const STATIC_BG_MAP = {
  silt: 'radial-gradient(circle at 25% 35%, rgba(56,189,248,0.14), rgba(4,8,15,0) 60%), #04080f',
  phase: 'linear-gradient(90deg, rgba(56,189,248,0.08) 0%, rgba(45,212,191,0.08) 100%), #060d18',
  fluid: 'radial-gradient(ellipse at 50% 50%, rgba(45,212,191,0.22), rgba(4,8,15,0) 70%), #04080f',
  magnetic: 'radial-gradient(circle at 50% 50%, rgba(56,189,248,0.14), rgba(4,8,15,0) 65%), #04080f',
};

/**
 * Unified ogl fullscreen-triangle shader backdrop replacing the 4 legacy
 * Radiant canvases. Strictly gated by viewport visibility, tab visibility,
 * prefers-reduced-motion, and GPU tier. Contexts are only created when a
 * section approaches the viewport and DPR updates in place without teardown.
 */
export default function ShaderBackdrop({ variant = 'silt', className = '' }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const rendererRef = useRef(null);
  const programRef = useRef(null);
  const isActive = useViewportActive(containerRef, { rootMargin: '250px 0px' });
  const { effectiveQuality, tier } = useGpuTier();
  const isActiveRef = useRef(isActive);
  const tierRef = useRef(tier);
  isActiveRef.current = isActive;
  tierRef.current = tier;

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (isActive && !mounted && effectiveQuality !== 'static') {
      setMounted(true);
    }
  }, [isActive, mounted, effectiveQuality]);

  // Create WebGL context once per mounted backdrop; do not rebuild when tier resolves
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!mounted || !canvas || !container || effectiveQuality === 'static') return undefined;

    const fragment = FRAG_MAP[variant] || siltFrag;
    const dpr = tierRef.current >= 3 ? Math.min(window.devicePixelRatio || 1, 1.5) : 1;

    let renderer;
    let gl;
    let rafId = 0;
    let disposed = false;
    let lost = false;

    try {
      renderer = new Renderer({
        canvas,
        alpha: variant === 'magnetic',
        antialias: false,
        depth: false,
        stencil: false,
        dpr,
      });
      gl = renderer.gl;
    } catch {
      return undefined;
    }

    const geometry = new Triangle(gl);
    const program = new Program(gl, {
      vertex: quadVert,
      fragment,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: [1, 1] },
        uMouse: { value: [0, 0] },
      },
      transparent: variant === 'magnetic',
      depthTest: false,
      depthWrite: false,
    });
    const mesh = new Mesh(gl, { geometry, program });

    rendererRef.current = renderer;
    programRef.current = program;

    const resize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      renderer.setSize(w, h);
      program.uniforms.uResolution.value = [gl.canvas.width, gl.canvas.height];
    };
    resize();

    const onPointerMove = (e) => {
      if (!isActiveRef.current) return;
      const r = container.getBoundingClientRect();
      const nx = (e.clientX - r.left) / Math.max(1, r.width);
      const ny = 1 - (e.clientY - r.top) / Math.max(1, r.height);
      if (nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1) {
        program.uniforms.uMouse.value = [nx, ny];
      }
    };

    const onContextLost = (e) => {
      e.preventDefault();
      lost = true;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    };

    const onContextRestored = () => {
      lost = false;
      start = performance.now();
      tick(start);
    };

    let start = performance.now();
    const tick = (now) => {
      if (disposed || lost) return;
      rafId = requestAnimationFrame(tick);
      if (!isActiveRef.current) return;
      program.uniforms.uTime.value = (now - start) * 0.001;
      renderer.render({ scene: mesh });
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    // Paint initial frame immediately so section never flashes blank
    renderer.render({ scene: mesh });
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      rendererRef.current = null;
      programRef.current = null;
      try {
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      } catch {
        // ignore cleanup error
      }
    };
  }, [mounted, variant, effectiveQuality]);

  // Update DPR in place when @pmndrs/detect-gpu resolves without tearing down WebGL context
  useEffect(() => {
    const renderer = rendererRef.current;
    const program = programRef.current;
    const container = containerRef.current;
    if (!renderer || !program || !container) return;
    const nextDpr = tier >= 3 ? Math.min(window.devicePixelRatio || 1, 1.5) : 1;
    if (renderer.dpr !== nextDpr) {
      renderer.dpr = nextDpr;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      renderer.setSize(w, h);
      program.uniforms.uResolution.value = [renderer.gl.canvas.width, renderer.gl.canvas.height];
    }
  }, [tier]);

  const baseClass = variant === 'fluid' ? 'radiant-fluid-canvas' : 'radiant-bg-canvas';
  const showCanvas = mounted && effectiveQuality !== 'static';

  return (
    <div
      ref={containerRef}
      className={`${baseClass} ${className}`}
      style={{ background: STATIC_BG_MAP[variant] || STATIC_BG_MAP.silt }}
      aria-hidden="true"
    >
      {showCanvas && (
        <canvas
          ref={canvasRef}
          style={{ width: '100%', height: '100%', display: 'block' }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
