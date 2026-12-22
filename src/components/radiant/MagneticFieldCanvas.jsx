import { useEffect, useRef } from 'react';

/**
 * Adapted from Radiant — magnetic-field.html (MIT, Paul Bakaus).
 * WebGL analytical dipole field lines with silk glow, rethemed to cyan/mint/ice-blue.
 * Used for neural connectivity and signal propagation visuals.
 */
export default function MagneticFieldCanvas({ className = '', lineCount = 9.0, waveSpeed = 0.9 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, preserveDrawingBuffer: false });
    if (!gl) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const vertSrc = `attribute vec2 a_pos; void main(){ gl_Position = vec4(a_pos, 0.0, 1.0); }`;
    const fragSrc = `
      precision highp float;
      uniform float u_time;
      uniform vec2 u_res;
      uniform float u_waveSpeed;
      uniform float u_lineCount;
      uniform vec2 u_mouse;
      #define S smoothstep
      #define PI 3.14159265
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){
        vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), f.x), mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), f.x), f.y);
      }
      float fieldLineGlow(vec2 lp, float numLines, float t){
        float r = length(lp);
        if (r < 0.01) return 0.0;
        float theta = atan(abs(lp.y), lp.x);
        float sinT = sin(theta);
        if (sinT < 0.05) return 0.0;
        float R = r / (sinT * sinT);
        float spacing = 0.8 / numLines;
        float nearest = floor(R / spacing + 0.5) * spacing;
        float screenDist = abs(R - nearest) * sinT * sinT;
        float lw = 0.055 * S(0.05, 0.5, r);
        float l = S(lw, 0.0, screenDist - 0.003);
        float fade = S(0.95, 0.18, r) * S(0.0, 0.05, sinT);
        float pulse = pow(sin(theta * 3.0 - t * 1.45) * 0.5 + 0.5, 3.0);
        return l * fade * (0.35 + pulse * 0.72);
      }
      void main(){
        vec2 uv = (gl_FragCoord.xy - 0.5 * u_res.xy) / u_res.y;
        float t = u_time * u_waveSpeed;
        float poleAngle = 0.0;
        if (u_mouse.x > 0.0) {
          vec2 mUV = (u_mouse - 0.5 * u_res.xy) / u_res.y;
          poleAngle = atan(mUV.y, mUV.x) * 0.4;
        }
        vec2 pole1 = vec2(cos(poleAngle), sin(poleAngle)) * -0.32;
        vec2 pole2 = vec2(cos(poleAngle), sin(poleAngle)) * 0.32;
        vec2 axis = normalize(pole2 - pole1);
        vec2 lp = vec2(dot(uv, axis), dot(uv, vec2(-axis.y, axis.x)));
        float n = noise(vec2(lp.x * 3.0, t * 0.1)) * 0.012;
        lp += vec2(n, n * 0.5);
        float glow = max(fieldLineGlow(lp, u_lineCount, t), fieldLineGlow(vec2(lp.x, -lp.y), u_lineCount, t));
        float angle = abs(atan(lp.y, lp.x) / PI);
        vec3 lineCol = mix(vec3(0.22, 0.74, 0.97), vec3(0.18, 0.85, 0.74), angle);
        vec3 col = glow * lineCol * 0.85;
        float g1 = 0.006 / (length(uv - pole1) + 0.015);
        float g2 = 0.006 / (length(uv - pole2) + 0.015);
        col += vec3(0.35, 0.85, 0.98) * (g1 + g2) * 0.11;
        float vig = max(0.0, 1.0 - dot(uv, uv) * 0.48);
        col *= vig;
        gl_FragColor = vec4(col, clamp(glow * vig * 0.9 + (g1 + g2) * 0.08, 0.0, 1.0));
      }
    `;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram();
    const vs = compile(gl.VERTEX_SHADER, vertSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return undefined;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uWaveSpeed = gl.getUniformLocation(prog, 'u_waveSpeed');
    const uLineCount = gl.getUniformLocation(prog, 'u_lineCount');
    const uMouse = gl.getUniformLocation(prog, 'u_mouse');

    const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.25 : 1.75);
    let mx = -1;
    let my = -1;
    let inView = false;
    let rafId = 0;

    const resize = () => {
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
        gl.uniform2f(uRes, w, h);
      }
    };

    const onMove = (e) => {
      const r = canvas.getBoundingClientRect();
      mx = (e.clientX - r.left) * dpr;
      my = (r.height - (e.clientY - r.top)) * dpr;
    };

    const render = (now) => {
      rafId = 0;
      if (!inView || document.hidden) return;
      resize();
      gl.uniform1f(uTime, prefersReduced ? 0.0 : now * 0.001);
      gl.uniform1f(uWaveSpeed, waveSpeed);
      gl.uniform1f(uLineCount, window.innerWidth < 768 ? Math.min(6, lineCount) : lineCount);
      gl.uniform2f(uMouse, mx, my);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!prefersReduced) rafId = requestAnimationFrame(render);
    };

    const wake = () => {
      if (!rafId && inView && !document.hidden) rafId = requestAnimationFrame(render);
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
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [lineCount, waveSpeed]);

  return <canvas ref={canvasRef} className={`radiant-bg-canvas ${className}`} aria-hidden="true" />;
}
