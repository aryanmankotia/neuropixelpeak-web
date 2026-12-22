import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  BloomEffect,
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
} from 'postprocessing';

/**
 * Persistent WebGL scene adapted from Lumen (MIT, MiddleSugar7000).
 * Upgraded to pmndrs/postprocessing (HalfFloatType HDR bloom merged into a single
 * EffectPass), balanced cleanly behind HeroHoloStage, and gated by GPU tier.
 * Stages:
 *   0: Neural signal formation — layered cortical halo shell
 *   1: Neural connectivity & processing — Fibonacci spherical connectome
 *   2: Adaptive intelligence & feedback — undulating neural manifold
 */
const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

export default function LumenNeuralScene({
  stateRef,
  effectiveQuality = 'full',
  onSlowFrames,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const isStatic = effectiveQuality === 'static';
    const isLite = effectiveQuality === 'lite';
    const isMobile = () => window.innerWidth < 768;
    const isTablet = () => window.innerWidth >= 768 && window.innerWidth < 1100;

    const ACCENT_CYAN = new THREE.Color('#38bdf8');
    const ACCENT_MINT = new THREE.Color('#2dd4bf');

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
      return undefined;
    }

    const MAX_PIXELS = isMobile() ? 0.9e6 : isTablet() ? 1.5e6 : 2.1e6;
    let quality = 1;
    const targetDpr = () => {
      if (isLite || isStatic) return 1;
      const budget = Math.sqrt(MAX_PIXELS / Math.max(1, window.innerWidth * window.innerHeight));
      return Math.max(0.5, Math.min(window.devicePixelRatio || 1, 2, budget) * quality);
    };

    renderer.setPixelRatio(targetDpr());
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, 11);

    // Studio environment softboxes recolored to cool clinical cyan / mint / ice-white
    function buildEnv() {
      const env = new THREE.Scene();
      env.background = new THREE.Color('#04080f');
      const box = (w, h, color, intensity, pos) => {
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(w, h),
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(color).multiplyScalar(intensity),
            side: THREE.DoubleSide,
          })
        );
        m.position.set(...pos);
        m.lookAt(0, 0, 0);
        env.add(m);
      };
      box(10, 3, '#e0f2fe', 3.0, [0, 8, 2]);        // ice key above
      box(2, 12, '#38bdf8', 4.2, [-9, 0, -2]);      // cyan rim left
      box(1.4, 10, '#2dd4bf', 2.8, [8, -1, -4]);    // mint kicker right
      box(6, 6, '#bae6fd', 0.35, [6, 2, 8]);        // cool fill front-right
      box(14, 1, '#f0f9ff', 1.4, [0, -7, 3]);       // floor bounce strip
      box(3, 3, '#ffffff', 1.6, [-4, 3, 8]);        // front specular sparkle
      const pmrem = new THREE.PMREMGenerator(renderer);
      const tex = pmrem.fromScene(env, 0.035).texture;
      pmrem.dispose();
      env.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
      return tex;
    }

    const envTex = buildEnv();
    scene.environment = envTex;

    const world = new THREE.Group();
    scene.add(world);
    const coreGroup = new THREE.Group();
    world.add(coreGroup);

    // Liquid chrome core with Simplex noise displacement & cyan-mint emissive seams
    const blobUniforms = {
      uTime: { value: 0 },
      uAmp: { value: 0.14 },
      uFreq: { value: 0.72 },
      uHeat: { value: 0 },
    };

    const blobMat = new THREE.MeshStandardMaterial({
      color: '#e8f4fc',
      metalness: 1,
      roughness: 0.08,
      envMapIntensity: 1.35,
    });

    blobMat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, blobUniforms);
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uTime; uniform float uAmp; uniform float uFreq;
          varying float vDisp;
          ${NOISE}
          float field(vec3 p){
            float n = snoise(p*uFreq + vec3(0., uTime*.16, uTime*.09));
            n += .28*snoise(p*uFreq*2.2 - vec3(uTime*.14));
            return n;
          }
          vec3 disp(vec3 p){ return p + normalize(p) * field(normalize(p)) * uAmp; }`
        )
        .replace(
          '#include <beginnormal_vertex>',
          `vec3 pN = normalize(position);
          vec3 tng = normalize(cross(pN, abs(pN.y) > .99 ? vec3(1.,0.,0.) : vec3(0.,1.,0.)));
          vec3 btg = normalize(cross(pN, tng));
          float e = .012;
          vec3 d0 = disp(position);
          vec3 d1 = disp(position + tng*e);
          vec3 d2 = disp(position + btg*e);
          vec3 objectNormal = normalize(cross(d1 - d0, d2 - d0));
          if (dot(objectNormal, pN) < 0.) objectNormal *= -1.;
          vDisp = field(pN);
          #ifdef USE_TANGENT
            vec3 objectTangent = vec3( tangent.xyz );
          #endif`
        )
        .replace('#include <begin_vertex>', 'vec3 transformed = d0;');

      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vDisp; uniform float uHeat;')
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          float seam = smoothstep(-.55, -1.0, vDisp);
          vec3 seamCol = mix(vec3(0.14, 0.72, 0.96), vec3(0.18, 0.85, 0.74), 0.5 + 0.5 * vDisp);
          totalEmissiveRadiance += seamCol * seam * (.24 + uHeat * .85);`
        );
    };

    const blobGeo = new THREE.SphereGeometry(1.15, isMobile() ? 72 : 128, isMobile() ? 54 : 96);
    const blob = new THREE.Mesh(blobGeo, blobMat);
    coreGroup.add(blob);

    // Fresnel glass halo ring — cyan/mint/ice-blue chromatic sheen
    const glassMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec3 vN; varying vec3 vV;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vN; varying vec3 vV;
        void main(){
          vec3 n = normalize(vN), v = normalize(vV);
          float f = 1. - abs(dot(n, v));
          float rim = pow(f, 2.2);
          vec3 irid = mix(vec3(0.22, 0.74, 0.97), vec3(0.18, 0.83, 0.75), 0.5 + 0.5 * sin(f * 5.2 + uTime * 0.4));
          vec3 col = mix(vec3(0.84, 0.95, 1.0), irid, 0.58) * rim * 0.88;
          vec3 r = reflect(-v, n);
          float key = pow(max(dot(r, normalize(vec3(.2, 1., .4))), 0.), 60.) * 2.1;
          float kicker = pow(max(dot(r, normalize(vec3(-1., .1, -.2))), 0.), 24.) * 1.45;
          col += vec3(0.9, 0.97, 1.0) * key + vec3(0.18, 0.83, 0.75) * kicker;
          col += vec3(0.015, 0.035, 0.05);
          gl_FragColor = vec4(col, 1.);
        }`,
    });

    const glassGeo = new THREE.TorusGeometry(1.95, 0.19, 28, isMobile() ? 100 : 160);
    const glassRing = new THREE.Mesh(glassGeo, glassMat);
    glassRing.rotation.set(1.15, 0.25, 0);
    coreGroup.add(glassRing);

    // Thin chrome orbits carrying emissive neural pulse satellites
    const chromeMat = new THREE.MeshStandardMaterial({
      color: '#e0f2fe',
      metalness: 1,
      roughness: 0.18,
      envMapIntensity: 1.4,
    });
    const orbitAGeo = new THREE.TorusGeometry(2.55, 0.009, 6, 220);
    const orbitBGeo = new THREE.TorusGeometry(2.9, 0.007, 6, 220);
    const orbitA = new THREE.Mesh(orbitAGeo, chromeMat);
    const orbitB = new THREE.Mesh(orbitBGeo, chromeMat);
    orbitA.rotation.set(1.35, -0.4, 0.3);
    orbitB.rotation.set(1.7, 0.55, -0.2);
    coreGroup.add(orbitA, orbitB);

    const beadGeoA = new THREE.SphereGeometry(0.048, 16, 16);
    const beadGeoB = new THREE.SphereGeometry(0.036, 16, 16);
    const beadMatA = new THREE.MeshBasicMaterial({ color: ACCENT_CYAN.clone().multiplyScalar(3.8) });
    const beadMatB = new THREE.MeshBasicMaterial({ color: ACCENT_MINT.clone().multiplyScalar(3.5) });
    const beadA = new THREE.Mesh(beadGeoA, beadMatA);
    const beadB = new THREE.Mesh(beadGeoB, beadMatB);
    orbitA.add(beadA);
    orbitB.add(beadB);

    // 3-Stage Morphing Particle Field:
    // posA = Neural signal formation (cortical accretion shell)
    // posB = Neural connectivity & processing (Fibonacci connectome sphere)
    // posC = Adaptive intelligence & feedback (rippling neural compute manifold)
    const COUNT = isMobile() ? 4500 : isTablet() ? 7500 : 11000;
    const posA = new Float32Array(COUNT * 3);
    const posB = new Float32Array(COUNT * 3);
    const posC = new Float32Array(COUNT * 3);
    const rnd = new Float32Array(COUNT * 4);

    const clusterMask = (lat, lon) => {
      const v =
        Math.sin(lat * 2.1 + 0.6) * Math.cos(lon * 1.7 - 0.3) +
        0.55 * Math.sin(lon * 3.3 + lat * 1.3) +
        0.35 * Math.cos(lat * 5.1 - lon * 2.2);
      return v > 0.36;
    };

    const GOLDEN = Math.PI * (3 - Math.sqrt(5));
    const gridN = Math.ceil(Math.sqrt(COUNT * 1.55));

    for (let i = 0; i < COUNT; i++) {
      // A: Neural signal formation halo
      const r = 2.55 + Math.pow(Math.random(), 1.55) * 3.4;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      posA.set(
        [
          r * Math.sin(ph) * Math.cos(th),
          r * Math.cos(ph) * 0.28 + (Math.random() - 0.5) * 0.55,
          r * Math.sin(ph) * Math.sin(th),
        ],
        i * 3
      );

      // B: Neural connectivity spherical connectome (Fibonacci distribution + dense cortical nodes)
      let gx = 0;
      let gy = 0;
      let gz = 0;
      let tries = 0;
      let hit = false;
      do {
        const k = Math.floor(Math.random() * 30000);
        const y = 1 - (k / 29999) * 2;
        const rad = Math.sqrt(Math.max(0, 1 - y * y));
        const t = GOLDEN * k;
        gx = Math.cos(t) * rad;
        gy = y;
        gz = Math.sin(t) * rad;
        hit = clusterMask(Math.asin(gy), Math.atan2(gz, gx));
        tries++;
      } while (!hit && tries < 3 && Math.random() < 0.85);
      const gr = hit ? 2.15 : 2.15 + (Math.random() < 0.5 ? 0 : Math.random() * 0.08);
      posB.set([gx * gr, gy * gr, gz * gr], i * 3);

      // C: Adaptive intelligence & feedback manifold grid
      const gi = i % gridN;
      const gj = Math.floor(i / gridN);
      posC.set([(gi / gridN - 0.5) * 8.4, 0, (gj / gridN - 0.5) * 6.5], i * 3);

      rnd.set([Math.random(), Math.random(), Math.random(), hit ? 1 : 0], i * 4);
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(posA, 3));
    pGeo.setAttribute('posB', new THREE.BufferAttribute(posB, 3));
    pGeo.setAttribute('posC', new THREE.BufferAttribute(posC, 3));
    pGeo.setAttribute('rnd', new THREE.BufferAttribute(rnd, 4));

    const pUniforms = {
      uTime: { value: 0 },
      uMorph: { value: 0 },
      uPx: { value: renderer.getPixelRatio() },
      uCyan: { value: ACCENT_CYAN.clone() },
      uMint: { value: ACCENT_MINT.clone() },
      uAlpha: { value: 1 },
      uSwirl: { value: 1 },
    };

    const pMat = new THREE.ShaderMaterial({
      uniforms: pUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        uniform float uTime, uMorph, uPx, uSwirl;
        attribute vec3 posB; attribute vec3 posC; attribute vec4 rnd;
        varying float vA; varying float vHot; varying float vMix;
        ${NOISE}
        mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
        void main(){
          vec3 a = position;
          a.xz *= rot(uTime * (.05 + .08 * rnd.x) * uSwirl);
          a.y += sin(uTime*.6 + rnd.y*6.28) * .07;

          vec3 b = posB;
          b.xz *= rot(uTime * .13);
          b.yz *= rot(.35);

          vec3 c = posC;
          float w = snoise(vec3(c.x*.28, c.z*.28, uTime*.26));
          c.y = w * .54 + sin(c.x*1.1 + uTime*.85) * .12;
          c.yz *= rot(-.60);
          c.xz *= rot(.34);

          float m1 = smoothstep(0., 1., clamp(uMorph * 1.6 - rnd.z * .6, 0., 1.));
          float m2 = smoothstep(0., 1., clamp((uMorph - 1.) * 1.6 - rnd.z * .6, 0., 1.));
          vec3 p = mix(a, b, m1);
          p = mix(p, c, m2);

          float flight = sin(m1 * 3.1416) + sin(m2 * 3.1416);
          if (flight > .002) {
            p += vec3(snoise(p*.6+uTime*.3), snoise(p*.6-uTime*.3), snoise(p*.6+7.)) * .38 * flight;
          }

          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;

          float hot = step(.90, rnd.x);
          float nodeBoost = mix(1., mix(.32, 1.38, rnd.w), m1 * (1. - m2));
          float sz = (1.1 + rnd.y * 1.7 + hot * 1.45) * nodeBoost;
          sz = mix(sz, 1.25 + hot * 1.65, m2);

          float pulse = pow(max(0., sin(posC.x*.9 + posC.z*.55 - uTime*2.3)), 16.);
          gl_PointSize = sz * uPx * (9.2 / max(1.0, -mv.z));
          vA = (.34 + .62 * rnd.x) * nodeBoost + m2 * (pulse * 1.65 + .14);
          vHot = hot;
          vMix = rnd.y;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uCyan; uniform vec3 uMint; uniform float uAlpha;
        varying float vA; varying float vHot; varying float vMix;
        void main(){
          vec2 uv = gl_PointCoord - .5;
          float d = length(uv);
          float a = smoothstep(.5, .0, d);
          a *= a;
          vec3 accent = mix(uCyan, uMint, vMix);
          vec3 col = mix(vec3(.88,.96,1.), accent * 1.55, vHot * 0.9 + 0.25);
          gl_FragColor = vec4(col, a * vA * uAlpha * .82);
        }`,
    });

    const points = new THREE.Points(pGeo, pMat);
    points.frustumCulled = false;
    world.add(points);

    const innerCoreGeo = new THREE.SphereGeometry(0.22, 24, 24);
    const innerCoreMat = new THREE.MeshBasicMaterial({ color: ACCENT_MINT.clone().multiplyScalar(0) });
    const innerCore = new THREE.Mesh(innerCoreGeo, innerCoreMat);
    coreGroup.add(innerCore);

    // Post-processing pipeline: pmndrs/postprocessing with HalfFloatType HDR buffer
    const composer = new EffectComposer(renderer, {
      frameBufferType: THREE.HalfFloatType,
      multisampling: 0,
    });
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    const bloomEffect = new BloomEffect({
      intensity: 0.44,
      luminanceThreshold: 0.82,
      luminanceSmoothing: 0.24,
      mipmapBlur: true,
    });
    const toneMappingEffect = new ToneMappingEffect({
      mode: ToneMappingMode.ACES_FILMIC,
    });
    const effectPass = new EffectPass(camera, bloomEffect, toneMappingEffect);
    let useBloom = !isLite && !isStatic && !isMobile();
    if (useBloom) {
      composer.addPass(effectPass);
    }

    // Dev-only stats-gl profiler (never bundled into prod unless ?debug=gpu in dev)
    let statsInstance = null;
    if (import.meta.env.DEV && window.location.search.includes('debug=gpu')) {
      import('stats-gl')
        .then(({ default: Stats }) => {
          statsInstance = new Stats({ trackGPU: true });
          statsInstance.init(renderer);
          document.body.appendChild(statsInstance.dom);
        })
        .catch(() => {});
    }

    const mouse = { x: 0, y: 0, sx: 0, sy: 0, vel: 0 };
    const onPointerMove = (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      mouse.vel = Math.min(1, mouse.vel + Math.hypot(nx - mouse.x, ny - mouse.y) * 2);
      mouse.x = nx;
      mouse.y = ny;
    };
    if (!isStatic) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    const lerp = (a, b, t) => a + (b - a) * t;
    const clamp01 = (v) => Math.min(1, Math.max(0, v));
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setPixelRatio(targetDpr());
      renderer.setSize(w, h, false);
      composer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w / h < 0.8 ? 46 : 32;
      camera.updateProjectionMatrix();
      pUniforms.uPx.value = renderer.getPixelRatio();
    };
    window.addEventListener('resize', resize);
    resize();

    const clock = new THREE.Clock();
    let t = 0;
    let rafId = 0;
    let disposed = false;
    let acc = 0;
    let frames = 0;
    let slowReported = false;
    const cur = { x: isMobile() ? 0 : 2.35, y: isMobile() ? 1.4 : 0.05, s: isMobile() ? 0.68 : 0.96, morph: 0, heat: 0 };

    const adapt = (rawDt) => {
      // Ignore post-refocus spikes
      if (rawDt > 0.25) return;
      acc += rawDt;
      frames++;
      if (frames < 60) return;
      const avgMs = (acc / frames) * 1000;
      acc = 0;
      frames = 0;
      if (avgMs > 45) {
        if (quality > 0.65) {
          quality = Math.max(0.65, quality * 0.8);
          resize();
        } else if (useBloom) {
          useBloom = false;
          if (!slowReported) {
            slowReported = true;
            onSlowFrames?.();
          }
        }
      }
    };

    const renderOnce = (dt) => {
      const S = stateRef.current;
      t += dt;
      const mob = isMobile();

      mouse.sx = lerp(mouse.sx, mouse.x, 0.05);
      mouse.sy = lerp(mouse.sy, mouse.y, 0.05);
      mouse.vel *= 0.94;

      const h = ease(clamp01(S.hero));
      const mi = ease(clamp01(S.morphIn));
      const c = ease(clamp01(S.cta));
      const intro = ease(clamp01(S.intro));

      let tx = mob ? 0 : 2.35;
      let ty = mob ? 1.4 : 0.05;
      let ts = mob ? 0.68 : 0.96;

      tx = lerp(tx, mob ? 0 : 3.1, h);
      ty = lerp(ty, mob ? 2.1 : -0.25, h);
      ts = lerp(ts, mob ? 0.5 : 0.68, h);

      tx = lerp(tx, mob ? 0 : 2.35, mi);
      ty = lerp(ty, mob ? 1.55 : 0, mi);
      ts = lerp(ts, mob ? 0.52 : 0.96, mi);

      const fab = ease(clamp01(cur.morph - 1)) * mi;
      tx += fab * (mob ? 0 : -0.55);
      ty += fab * (mob ? 0.25 : 0.12);
      ts *= 1 - fab * (mob ? 0.1 : 0.14);

      tx = lerp(tx, 0, c);
      ty = lerp(ty, mob ? -2.2 : -2.6, c);
      ts = lerp(ts, mob ? 0.9 : 1.38, c);
      ts *= lerp(0.65, 1, intro);

      const k = isStatic ? 1 : 0.06;
      cur.x = lerp(cur.x, tx, k);
      cur.y = lerp(cur.y, ty, k);
      cur.s = lerp(cur.s, ts, k);
      cur.morph = lerp(cur.morph, S.morph * (1 - c), isStatic ? 1 : 0.08);

      world.position.set(cur.x, cur.y, 0);
      world.scale.setScalar(cur.s);

      const m = cur.morph;
      const coreScale =
        m < 1
          ? lerp(0.88, 0.58, ease(clamp01(m)))
          : lerp(0.58, 0.0001, ease(clamp01(m - 1)));
      // Keep the liquid core dialed back behind HeroHoloStage so the holographic logo leads
      const heroCoreAtten = lerp(0.22, 1, mi);
      const effectiveCoreScale = coreScale * heroCoreAtten;
      coreGroup.scale.setScalar(Math.max(effectiveCoreScale, 0.0001));
      coreGroup.visible = effectiveCoreScale > 0.02;

      coreGroup.rotation.y = t * 0.18 + mouse.sx * 0.35 + h * 1.3;
      coreGroup.rotation.x = mouse.sy * 0.22 + Math.sin(t * 0.3) * 0.08;
      glassRing.rotation.z = t * 0.12;
      glassMat.uniforms.uTime.value = t;
      orbitA.rotation.z = t * 0.48;
      orbitB.rotation.z = -t * 0.34;
      beadA.position.set(2.55, 0, 0);
      beadB.position.set(2.9, 0, 0);

      points.rotation.y = mouse.sx * 0.12;
      points.rotation.x = mouse.sy * 0.06 + (m > 1 ? 0.1 : 0);

      blobUniforms.uTime.value = t;
      blobUniforms.uAmp.value = lerp(blobUniforms.uAmp.value, 0.14 + mouse.vel * 0.14 + c * 0.05, 0.06);
      cur.heat = lerp(cur.heat, c * 0.55 + mouse.vel * 0.28, 0.05);
      blobUniforms.uHeat.value = cur.heat;
      innerCore.material.color.copy(ACCENT_MINT).multiplyScalar(cur.heat * 4.8);

      pUniforms.uTime.value = t;
      pUniforms.uMorph.value = m;
      pUniforms.uSwirl.value = 1 + h * 1.8;
      // Softened behind HeroHoloStage in hero (0.46), rises smoothly to full presence in #neural-story (1.12)
      pUniforms.uAlpha.value = intro * lerp(0.46, 1.12, mi);

      camera.position.x = mouse.sx * 0.25;
      camera.position.y = -mouse.sy * 0.18;
      camera.lookAt(0, 0, 0);

      bloomEffect.intensity = lerp(0.38, 0.52, c);
      if (useBloom) {
        composer.render(dt);
      } else {
        renderer.render(scene, camera);
      }
      statsInstance?.update();
    };

    const frame = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(frame);
      const rawDt = clock.getDelta();
      const dt = Math.min(rawDt, 0.05);
      const S = stateRef.current;
      if (!S.active || document.hidden) return;
      renderOnce(dt);
      adapt(rawDt);
    };

    // Always render 1 crisp initial frame; skip rAF loop in static mode
    renderOnce(0);
    if (!isStatic) {
      frame();
    }

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      statsInstance?.dom?.remove?.();
      envTex.dispose();
      blobGeo.dispose();
      blobMat.dispose();
      glassGeo.dispose();
      glassMat.dispose();
      orbitAGeo.dispose();
      orbitBGeo.dispose();
      chromeMat.dispose();
      beadGeoA.dispose();
      beadGeoB.dispose();
      beadMatA.dispose();
      beadMatB.dispose();
      pGeo.dispose();
      pMat.dispose();
      innerCoreGeo.dispose();
      innerCoreMat.dispose();
      composer.dispose();
      renderer.dispose();
    };
  }, [stateRef, effectiveQuality, onSlowFrames]);

  return (
    <canvas
      ref={canvasRef}
      className="lumen-gl-canvas"
      aria-hidden="true"
    />
  );
}
