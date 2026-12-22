import { useEffect, useRef } from 'react';

/**
 * Adapted from Radiant — navier-stokes.html (MIT, Paul Bakaus).
 * WebGL 2 driven incompressible 2D fluid jet with passive dye,
 * rethemed to NeuroPixelPeak deep-navy -> cyan -> ice-mint palette.
 * Used selectively as a single atmospheric transition band.
 */
export default function NavierStokesCanvas({ className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false });
    if (!gl || !gl.getExtension('EXT_color_buffer_float')) return undefined;

    const linear = !!gl.getExtension('OES_texture_float_linear');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const settings = { FLOW: 0.9, TURBULENCE: 16, WIDTH: 0.14 };

    let width = 0;
    let height = 0;
    let aspect = 1;
    let simW = 0;
    let simH = 0;
    let velocity;
    let dye;
    let pressure;
    let curl;
    let divergence;
    let time = 0;
    let previous = 0;
    let rafId = 0;
    let inView = false;
    let lost = false;
    let resizePending = true;
    const pointer = { x: -1, y: -1, dx: 0, dy: 0, active: false };
    const targets = [];

    const vertex = `#version 300 es
      in vec2 position; out vec2 uv;
      void main() { uv = position * 0.5 + 0.5; gl_Position = vec4(position, 0., 1.); }
    `;
    const common = `#version 300 es
      precision highp float; precision highp sampler2D;
      in vec2 uv; out vec4 color;
      uniform sampler2D source, flow, field;
      uniform vec2 texel;
      uniform float dt, t, aspect, turbulence, jetWidth;
      uniform vec4 pointer; uniform float pointerActive;
      vec4 sampleLinear(sampler2D image, vec2 p) {
        ${linear ? 'return texture(image, p);' : `
        vec2 size = vec2(textureSize(image, 0));
        vec2 q = p * size - 0.5, f = fract(q), base = (floor(q) + 0.5) / size;
        return mix(mix(texture(image, base), texture(image, base + vec2(1.,0.) / size), f.x),
          mix(texture(image, base + vec2(0.,1.) / size), texture(image, base + 1. / size), f.x), f.y);`}
      }
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
      }
      vec2 seedPosition(vec2 p) {
        for (int i=0; i<12; i++) {
          float n = float(i), x = 0.13 + n * 0.085;
          vec2 center = vec2(x * aspect, 0.5 + sin(n*2.4)*(.065 + x*.14));
          vec2 q = p-center;
          float radius = .065+x*.065;
          float angle = (mod(n,2.)*2.-1.) * 4.8 * exp(-dot(q,q)/(radius*radius));
          p = center + mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*q;
        }
        return p;
      }
    `;

    const program = (body) => {
      const p = gl.createProgram();
      for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, common + body]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, code);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader error');
        gl.attachShader(p, s);
        gl.deleteShader(s);
      }
      gl.bindAttribLocation(p, 0, 'position');
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link error');
      const uniforms = {};
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
        const name = gl.getActiveUniform(p, i).name;
        uniforms[name] = gl.getUniformLocation(p, name);
      }
      return { p, uniforms };
    };

    let shaders;
    try {
      shaders = {
        seedVelocity: program(`void main(){
          vec2 p = vec2(uv.x*aspect, uv.y), v = vec2(30.,0.);
          for (int i=0; i<12; i++) {
            float n=float(i), x=.13+n*.085;
            vec2 d=p-vec2(x*aspect,.5+sin(n*2.4)*(.065+x*.14));
            float r=.065+x*.065;
            v += vec2(-d.y,d.x) * (mod(n,2.)*2.-1.) * 800. * exp(-dot(d,d)/(r*r));
          }
          color=vec4(v,0,1);
        }`),
        seedDye: program(`void main(){
          vec2 p=seedPosition(vec2(uv.x*aspect,uv.y));
          float y=p.y-.5 + (noise(p*9.)-.5)*.085;
          float w=jetWidth*(.38+uv.x*.95);
          float band=exp(-pow(abs(y)/w, 4.));
          float thread=.65+.24*sin(p.y*230.+noise(p*22.)*5.)+.11*noise(p*95.);
          float d=band*thread*(.95-uv.x*.35);
          color=vec4(d,d*(.5+.5*sin(p.x*14.+p.y*32.)),0,1);
        }`),
        advectVelocity: program(`void main(){
          vec2 v=texture(flow,uv).xy;
          color=vec4(sampleLinear(source,uv-dt*v*texel).xy/(1.+dt*.12),0,1);
        }`),
        force: program(`void main(){
          vec2 v=texture(source,uv).xy;
          float center=.5 + sin(t*2.3)*.017 + sin(t*4.7)*.008;
          float j=exp(-pow((uv.y-center)/(jetWidth*.43),4.));
          float inlet=exp(-uv.x*uv.x/0.0025);
          v=mix(v,vec2(85.*j+10.,sin(t*6.+uv.y*20.)*8.*j),inlet*.32);
          v.y+=dt*turbulence*2.5*sin(uv.x*38.-t*5.)*exp(-pow((uv.y-.5)/(jetWidth*1.8),2.));
          if(pointerActive>0.) {
            vec2 d=(uv-pointer.xy)*vec2(aspect,1.);
            float brush=exp(-dot(d,d)/.0035);
            v+=brush*(pointer.zw*900.+vec2(-d.y,d.x)*95.)*dt*60.;
          }
          color=vec4(clamp(v,vec2(-180.),vec2(180.)),0,1);
        }`),
        curl: program(`void main(){
          float l=texture(source,uv-vec2(texel.x,0)).y;
          float r=texture(source,uv+vec2(texel.x,0)).y;
          float b=texture(source,uv-vec2(0,texel.y)).x;
          float u=texture(source,uv+vec2(0,texel.y)).x;
          color=vec4(.5*(r-l-u+b),0,0,1);
        }`),
        confine: program(`void main(){
          float l=abs(texture(field,uv-vec2(texel.x,0)).x);
          float r=abs(texture(field,uv+vec2(texel.x,0)).x);
          float b=abs(texture(field,uv-vec2(0,texel.y)).x);
          float u=abs(texture(field,uv+vec2(0,texel.y)).x);
          vec2 n=vec2(u-b,l-r); n/=length(n)+.0001;
          vec2 v=texture(source,uv).xy + n*texture(field,uv).x*turbulence*dt;
          color=vec4(clamp(v,vec2(-180.),vec2(180.)),0,1);
        }`),
        divergence: program(`void main(){
          float l=texture(source,uv-vec2(texel.x,0)).x;
          float r=texture(source,uv+vec2(texel.x,0)).x;
          float b=texture(source,uv-vec2(0,texel.y)).y;
          float u=texture(source,uv+vec2(0,texel.y)).y;
          color=vec4(.5*(r-l+u-b),0,0,1);
        }`),
        pressure: program(`void main(){
          float l=texture(source,uv-vec2(texel.x,0)).x;
          float r=texture(source,uv+vec2(texel.x,0)).x;
          float b=texture(source,uv-vec2(0,texel.y)).x;
          float u=texture(source,uv+vec2(0,texel.y)).x;
          color=vec4((l+r+b+u-texture(field,uv).x)*.25,0,0,1);
        }`),
        project: program(`void main(){
          float l=texture(field,uv-vec2(texel.x,0)).x;
          float r=texture(field,uv+vec2(texel.x,0)).x;
          float b=texture(field,uv-vec2(0,texel.y)).x;
          float u=texture(field,uv+vec2(0,texel.y)).x;
          color=vec4(texture(source,uv).xy-.5*vec2(r-l,u-b),0,1);
        }`),
        advectDye: program(`void main(){
          vec2 v=sampleLinear(flow,uv).xy;
          vec2 back=uv-dt*v*texel;
          vec2 d=sampleLinear(source,back).xy*exp(-dt*.09);
          float center=.5+sin(t*2.3)*.017+sin(t*4.7)*.008;
          float jet=exp(-pow((uv.y-center)/(jetWidth*.43),4.));
          float stripes=.72+.28*sin(uv.y*280.+t*3.+sin(uv.y*115.-t*2.));
          float inlet=(1.-smoothstep(.015,.045,uv.x))*jet;
          d=mix(d,vec2(stripes,stripes*(.5+.5*sin(t*1.7+uv.y*37.))),inlet);
          if(pointerActive>0.) {
            vec2 p=(uv-pointer.xy)*vec2(aspect,1.);
            d+=exp(-dot(p,p)/.0014)*vec2(.6,.3)*dt*3.;
          }
          d*=smoothstep(0.,.04,uv.y)*smoothstep(0.,.04,1.-uv.y);
          color=vec4(clamp(d,0.,1.4),0,1);
        }`),
        display: program(`void main(){
          vec2 d=sampleLinear(source,uv).xy;
          float density=clamp(d.x*1.45,0.,1.);
          vec3 col=vec3(0.016, 0.032, 0.058);
          col=mix(col, vec3(0.025, 0.16, 0.28), smoothstep(0.02, 0.24, density));
          col=mix(col, vec3(0.11, 0.56, 0.78), smoothstep(0.18, 0.54, density));
          col=mix(col, vec3(0.18, 0.83, 0.75), smoothstep(0.45, 0.82, density));
          col=mix(col, vec3(0.84, 0.96, 1.0), smoothstep(0.78, 1.0, density));
          col*=.78+.22*smoothstep(0.,.7,d.y);
          float edgeFade = smoothstep(0.,0.16,uv.y)*smoothstep(0.,0.16,1.-uv.y);
          color=vec4(mix(vec3(0.016, 0.032, 0.058), col, edgeFade), 1.);
        }`),
      };
    } catch {
      return undefined;
    }

    const triangle = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);

    const target = (w, h) => {
      const texture = gl.createTexture();
      const fbo = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, linear ? gl.LINEAR : gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, linear ? gl.LINEAR : gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const res = { texture, fbo, w, h };
      targets.push(res);
      return res;
    };
    const pair = (w, h) => ({
      read: target(w, h),
      write: target(w, h),
      swap() {
        [this.read, this.write] = [this.write, this.read];
      },
    });
    const draw = (shader, output, textures = {}, delta = 0) => {
      gl.useProgram(shader.p);
      const u = shader.uniforms;
      if (u.texel) gl.uniform2f(u.texel, 1 / simW, 1 / simH);
      if (u.dt) gl.uniform1f(u.dt, delta);
      if (u.t) gl.uniform1f(u.t, time);
      if (u.aspect) gl.uniform1f(u.aspect, aspect);
      if (u.turbulence) gl.uniform1f(u.turbulence, settings.TURBULENCE);
      if (u.jetWidth) gl.uniform1f(u.jetWidth, settings.WIDTH);
      if (u.pointer) gl.uniform4f(u.pointer, pointer.x, pointer.y, pointer.dx, pointer.dy);
      if (u.pointerActive) gl.uniform1f(u.pointerActive, pointer.active ? 1 : 0);
      let unit = 0;
      for (const [name, tex] of Object.entries(textures)) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, tex.texture);
        gl.uniform1i(u[name], unit++);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, output ? output.fbo : null);
      gl.viewport(0, 0, output ? output.w : width, output ? output.h : height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const resize = () => {
      resizePending = false;
      const rect = canvas.getBoundingClientRect();
      const cw = Math.max(1, rect.width);
      const ch = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const scale = Math.min(dpr, Math.sqrt(1.2e6 / (cw * ch)));
      width = canvas.width = Math.max(1, Math.round(cw * scale));
      height = canvas.height = Math.max(1, Math.round(ch * scale));
      aspect = width / height;
      const base = window.innerWidth < 768 ? 96 : Math.min(144, Math.round(360 / Math.max(aspect, 1)));
      const sw = Math.max(16, Math.round(base * aspect));
      const sh = Math.max(16, Math.round(base));
      if (sw === simW && sh === simH) return;
      simW = sw;
      simH = sh;
      for (const old of targets) {
        gl.deleteTexture(old.texture);
        gl.deleteFramebuffer(old.fbo);
      }
      targets.length = 0;
      velocity = pair(simW, simH);
      pressure = pair(simW, simH);
      curl = target(simW, simH);
      divergence = target(simW, simH);
      const dyeScale = Math.min(2.5, 768 / Math.max(simW, simH));
      dye = pair(Math.max(16, Math.round(simW * dyeScale)), Math.max(16, Math.round(simH * dyeScale)));
      draw(shaders.seedVelocity, velocity.read);
      draw(shaders.seedDye, dye.read);
    };

    const step = (delta) => {
      time += delta;
      draw(shaders.advectVelocity, velocity.write, { source: velocity.read, flow: velocity.read }, delta);
      velocity.swap();
      draw(shaders.force, velocity.write, { source: velocity.read }, delta);
      velocity.swap();
      draw(shaders.curl, curl, { source: velocity.read });
      draw(shaders.confine, velocity.write, { source: velocity.read, field: curl }, delta);
      velocity.swap();
      draw(shaders.divergence, divergence, { source: velocity.read });
      gl.bindFramebuffer(gl.FRAMEBUFFER, pressure.read.fbo);
      gl.clear(gl.COLOR_BUFFER_BIT);
      for (let i = 0; i < 12; i++) {
        draw(shaders.pressure, pressure.write, { source: pressure.read, field: divergence });
        pressure.swap();
      }
      draw(shaders.project, velocity.write, { source: velocity.read, field: pressure.read });
      velocity.swap();
      draw(shaders.advectDye, dye.write, { source: dye.read, flow: velocity.read }, delta);
      dye.swap();
      pointer.dx = 0;
      pointer.dy = 0;
    };

    const render = (now) => {
      rafId = 0;
      if (lost || !inView || document.hidden) return;
      try {
        if (resizePending) resize();
      } catch {
        return;
      }
      const delta = previous ? Math.min((now - previous) / 1000, 1 / 30) : 1 / 60;
      previous = now;
      if (!reduced) step(delta * settings.FLOW);
      draw(shaders.display, null, { source: dye.read });
      if (!reduced) rafId = requestAnimationFrame(render);
    };

    const wake = () => {
      if (!rafId && inView && !lost && !document.hidden) rafId = requestAnimationFrame(render);
    };

    const onMove = (e) => {
      const r = canvas.getBoundingClientRect();
      const nx = (e.clientX - r.left) / Math.max(1, r.width);
      const ny = 1 - (e.clientY - r.top) / Math.max(1, r.height);
      if (pointer.active) {
        pointer.dx = Math.max(-0.06, Math.min(0.06, pointer.dx + nx - pointer.x));
        pointer.dy = Math.max(-0.06, Math.min(0.06, pointer.dy + ny - pointer.y));
      }
      pointer.x = nx;
      pointer.y = ny;
      pointer.active = nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1;
      wake();
    };
    const onLeave = () => {
      pointer.active = false;
      pointer.dx = 0;
      pointer.dy = 0;
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) {
          previous = 0;
          wake();
        } else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { rootMargin: '120px 0px' }
    );
    io.observe(canvas);

    const onResize = () => {
      resizePending = true;
      wake();
    };
    window.addEventListener('resize', onResize);
    canvas.addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      lost = true;
      if (rafId) cancelAnimationFrame(rafId);
    });

    return () => {
      io.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      for (const old of targets) {
        gl.deleteTexture(old.texture);
        gl.deleteFramebuffer(old.fbo);
      }
      Object.values(shaders).forEach((s) => gl.deleteProgram(s.p));
      gl.deleteBuffer(triangle);
    };
  }, []);

  return <canvas ref={canvasRef} className={`radiant-fluid-canvas ${className}`} aria-hidden="true" />;
}
