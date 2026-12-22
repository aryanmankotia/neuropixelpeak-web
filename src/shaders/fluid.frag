precision highp float;

varying vec2 vUv;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uMouse;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = m * p * 2.05;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(1.0, uResolution.y);
  vec2 p = vec2(uv.x * aspect, uv.y);
  float t = uTime * 0.24;

  // Domain-warped fluid jet inspired by NavierStokesCanvas (zero FBO float extension required)
  vec2 q = vec2(
    fbm(p * 1.9 + vec2(-t * 1.35, 0.0)),
    fbm(p * 1.9 + vec2(-t * 0.9, 3.2))
  );
  vec2 r = vec2(
    fbm(p * 2.3 + 2.2 * q + vec2(-t * 0.7, 1.7)),
    fbm(p * 2.3 + 2.2 * q + vec2(-t * 0.5, 8.3))
  );

  float jetCenter = 0.5 + (r.y - 0.5) * 0.36 + sin(uv.x * 5.0 - t * 2.2) * 0.06;
  float d = abs(uv.y - jetCenter);
  float band = exp(-pow(d / (0.14 + r.x * 0.16), 2.2));
  float ribbons = 0.65 + 0.35 * sin(r.x * 16.0 + uv.y * 26.0 - t * 3.0);
  float density = clamp(band * ribbons * 1.25, 0.0, 1.0);

  vec3 bg = vec3(0.016, 0.032, 0.058);
  vec3 col = bg;
  col = mix(col, vec3(0.025, 0.16, 0.28), smoothstep(0.04, 0.28, density));
  col = mix(col, vec3(0.11, 0.56, 0.78), smoothstep(0.22, 0.58, density));
  col = mix(col, vec3(0.18, 0.83, 0.75), smoothstep(0.48, 0.84, density));
  col = mix(col, vec3(0.84, 0.96, 1.0), smoothstep(0.80, 1.0, density));

  float edgeFade = smoothstep(0.0, 0.18, uv.y) * smoothstep(0.0, 0.18, 1.0 - uv.y);
  gl_FragColor = vec4(mix(bg, col, edgeFade), 1.0);
}
