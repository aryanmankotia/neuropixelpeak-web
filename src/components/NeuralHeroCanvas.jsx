import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Pixel-budgeted Three.js neural-network hero scene.
 * Reuses the MIT-licensed dynamic DPR pixel-budget and telephoto framing pattern
 * from lumen-saas-landing-page-template, re-engineered as a custom NeuroPixelPeak
 * synaptic manifold with traveling action-potential pulses.
 */
export default function NeuralHeroCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = () => window.innerWidth < 900;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        stencil: false,
      });
    } catch {
      return;
    }

    const MAX_PIXELS = isMobile() ? 1.0e6 : 2.1e6;
    const getDpr = () => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      const budget = Math.sqrt(MAX_PIXELS / (w * h));
      return Math.max(0.75, Math.min(window.devicePixelRatio || 1, isMobile() ? 1.5 : 1.75, budget));
    };

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x070e16, 0.048);

    const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0.4, 15.5);

    const group = new THREE.Group();
    group.position.set(isMobile() ? 0 : 2.1, 0.35, 0);
    scene.add(group);

    // Build deterministic neural manifold (two soft cortical lobes + outer relay ring)
    const nodeCount = isMobile() ? 115 : 190;
    const nodes = [];
    const positions = new Float32Array(nodeCount * 3);
    const colors = new Float32Array(nodeCount * 3);

    const cCyan = new THREE.Color('#38bdf8');
    const cTeal = new THREE.Color('#2dd4bf');
    const cSlate = new THREE.Color('#64748b');

    // Simple seeded PRNG for consistent beauty across reloads
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < nodeCount; i++) {
      const u = rand();
      const v = rand();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const lobe = i % 2 === 0 ? -1 : 1;

      const rBase = 2.1 + Math.pow(rand(), 0.7) * 2.55;
      const x = rBase * Math.sin(phi) * Math.cos(theta) * 1.15 + lobe * 1.18;
      const y = rBase * Math.sin(phi) * Math.sin(theta) * 0.78 + Math.sin(x * 0.7) * 0.35;
      const z = rBase * Math.cos(phi) * 0.92;

      nodes.push(new THREE.Vector3(x, y, z));
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      const mix = rand();
      const col = mix > 0.7 ? cTeal : mix > 0.25 ? cCyan : cSlate;
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    const nodeGeo = new THREE.BufferGeometry();
    nodeGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    nodeGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Soft circular glow sprite for crisp nodes
    const spriteCanvas = document.createElement('canvas');
    spriteCanvas.width = 64;
    spriteCanvas.height = 64;
    const sctx = spriteCanvas.getContext('2d');
    const grad = sctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.28, 'rgba(255,255,255,0.75)');
    grad.addColorStop(0.65, 'rgba(56,189,248,0.18)');
    grad.addColorStop(1, 'rgba(56,189,248,0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 64, 64);
    const spriteTex = new THREE.CanvasTexture(spriteCanvas);

    const nodeMat = new THREE.PointsMaterial({
      size: isMobile() ? 0.32 : 0.36,
      map: spriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const nodePoints = new THREE.Points(nodeGeo, nodeMat);
    group.add(nodePoints);

    // Connect nearby nodes into synaptic edges
    const edgeCoords = [];
    const edgeColors = [];
    const activeEdges = [];
    const maxDist = isMobile() ? 2.05 : 2.15;

    for (let i = 0; i < nodeCount; i++) {
      let connections = 0;
      for (let j = i + 1; j < nodeCount; j++) {
        if (connections >= 4) break;
        const d = nodes[i].distanceTo(nodes[j]);
        if (d < maxDist) {
          edgeCoords.push(
            nodes[i].x, nodes[i].y, nodes[i].z,
            nodes[j].x, nodes[j].y, nodes[j].z
          );
          const alpha = 1 - d / maxDist;
          edgeColors.push(
            0.14 * alpha + 0.08, 0.56 * alpha + 0.14, 0.78 * alpha + 0.2,
            0.12 * alpha + 0.06, 0.48 * alpha + 0.12, 0.70 * alpha + 0.18
          );
          if (rand() > 0.72) {
            activeEdges.push([nodes[i], nodes[j], rand(), 0.28 + rand() * 0.45]);
          }
          connections++;
        }
      }
    }

    const edgeGeo = new THREE.BufferGeometry();
    edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgeCoords, 3));
    edgeGeo.setAttribute('color', new THREE.Float32BufferAttribute(edgeColors, 3));
    const edgeMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    group.add(new THREE.LineSegments(edgeGeo, edgeMat));

    // Traveling neural action-potential pulses along synaptic edges
    const pulseCount = Math.min(activeEdges.length, 75);
    const pulsePos = new Float32Array(pulseCount * 3);
    const pulseGeo = new THREE.BufferGeometry();
    pulseGeo.setAttribute('position', new THREE.BufferAttribute(pulsePos, 3));
    const pulseMat = new THREE.PointsMaterial({
      size: 0.28,
      map: spriteTex,
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const pulses = new THREE.Points(pulseGeo, pulseMat);
    group.add(pulses);

    // Subtle geometric halo rings around manifold
    const ringGeo = new THREE.TorusGeometry(4.95, 0.014, 8, 120);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.16,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI * 0.42;
    ring.rotation.y = Math.PI * 0.12;
    group.add(ring);

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setPixelRatio(getDpr());
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      group.position.x = isMobile() ? 0 : 2.1;
    };
    resize();
    window.addEventListener('resize', resize);

    let targetRotX = 0;
    let targetRotY = 0;
    const onPointerMove = (e) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      targetRotY = nx * 0.45;
      targetRotX = ny * 0.24;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let scrollRatio = 0;
    const onScroll = () => {
      scrollRatio = Math.min(1, window.scrollY / Math.max(1, window.innerHeight));
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    let rafId;
    const clock = new THREE.Clock();

    const animate = () => {
      const t = clock.getElapsedTime();

      if (!prefersReduced) {
        group.rotation.y += (t * 0.075 + targetRotY - group.rotation.y) * 0.035;
        group.rotation.x += (targetRotX + scrollRatio * 0.25 - group.rotation.x) * 0.04;
        group.position.y = 0.35 - scrollRatio * 1.4;
        ring.rotation.z = t * 0.06;

        const attr = pulseGeo.getAttribute('position');
        for (let i = 0; i < pulseCount; i++) {
          const [a, b, offset, speed] = activeEdges[i];
          const p = (t * speed + offset) % 1;
          attr.array[i * 3] = a.x + (b.x - a.x) * p;
          attr.array[i * 3 + 1] = a.y + (b.y - a.y) * p;
          attr.array[i * 3 + 2] = a.z + (b.z - a.z) * p;
        }
        attr.needsUpdate = true;
      }

      camera.position.z = 15.5 + scrollRatio * 3.0;
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      nodeGeo.dispose();
      nodeMat.dispose();
      edgeGeo.dispose();
      edgeMat.dispose();
      pulseGeo.dispose();
      pulseMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      spriteTex.dispose();
      renderer.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} className="hero-canvas" aria-hidden="true" />;
}
