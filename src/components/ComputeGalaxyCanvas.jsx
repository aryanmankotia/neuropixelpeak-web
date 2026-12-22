import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * WebGPU-Galaxy-inspired computational particle visualization for TSC-1n.
 * Uses standard WebGL Three.js BufferGeometry + additive glow so it runs reliably
 * on 100% of browsers (including devices without WebGPU).
 */
export default function ComputeGalaxyCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 768;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        alpha: true,
        powerPreference: 'high-performance',
        stencil: false,
      });
    } catch {
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
    camera.position.set(0, 6.2, 12.5);
    camera.lookAt(0, 0, 0);

    const count = isMobile ? 2200 : 5200;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const cInner = new THREE.Color('#38bdf8');
    const cMid = new THREE.Color('#2dd4bf');
    const cEdge = new THREE.Color('#c88a5a');

    const branches = 4;
    for (let i = 0; i < count; i++) {
      const r = Math.pow(Math.random(), 1.35) * 9.5;
      const branch = ((i % branches) / branches) * Math.PI * 2;
      const spin = r * 0.58;
      const scatter = (Math.random() - 0.5) * (0.35 + r * 0.12);
      const scatterY = (Math.random() - 0.5) * (0.28 + (1 - r / 10) * 0.45);
      const scatterZ = (Math.random() - 0.5) * (0.35 + r * 0.12);

      positions[i * 3] = Math.cos(branch + spin) * r + scatter;
      positions[i * 3 + 1] = scatterY;
      positions[i * 3 + 2] = Math.sin(branch + spin) * r + scatterZ;

      const t = r / 9.5;
      const col = t < 0.45 ? cInner.clone().lerp(cMid, t / 0.45) : cMid.clone().lerp(cEdge, (t - 0.45) / 0.55);
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: isMobile ? 0.085 : 0.072,
      vertexColors: true,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });

    const galaxy = new THREE.Points(geo, mat);
    galaxy.position.set(isMobile ? 0 : 1.5, -0.4, 0);
    scene.add(galaxy);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, rect.width);
      const h = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId;
    const clock = new THREE.Clock();
    const animate = () => {
      const t = clock.getElapsedTime();
      if (!prefersReduced) {
        galaxy.rotation.y = t * 0.055;
        galaxy.rotation.z = Math.sin(t * 0.14) * 0.06;
      }
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      geo.dispose();
      mat.dispose();
      renderer.dispose();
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
        opacity: 0.58,
        zIndex: 0,
      }}
    />
  );
}
