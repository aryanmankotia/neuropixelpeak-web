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
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.02;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(1.0, uResolution.y);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
  float t = uTime * 0.14;

  // Gentle pointer repulsion
  vec2 mp = vec2((uMouse.x - 0.5) * aspect, uMouse.y - 0.5);
  vec2 md = p - mp;
  float mDist = length(md);
  p += normalize(md + 0.0001) * smoothstep(0.32, 0.0, mDist) * 0.045;

  // Layered luminous silt drift field
  vec2 q = vec2(fbm(p * 2.4 + vec2(t, -t * 0.6)), fbm(p * 2.4 + vec2(-t * 0.5, t * 0.8) + 4.1));
  float silt = fbm(p * 3.8 + q * 1.45 + vec2(0.0, -t * 0.4));
  float grain = hash(floor(uv * uResolution * 0.5) + floor(uTime * 12.0)) * 0.06;

  // NeuroPixelPeak clinical blue -> cyan -> mint palette
  vec3 bg = vec3(0.016, 0.031, 0.059);
  vec3 cBlue = vec3(0.063, 0.384, 0.659);
  vec3 cCyan = vec3(0.220, 0.741, 0.973);
  vec3 cMint = vec3(0.176, 0.831, 0.749);
  vec3 cIce = vec3(0.729, 0.902, 0.992);

  vec3 col = mix(bg, cBlue, smoothstep(0.28, 0.62, silt));
  col = mix(col, cCyan, smoothstep(0.48, 0.78, silt + q.x * 0.25) * 0.65);
  col = mix(col, cMint, smoothstep(0.55, 0.88, q.y) * smoothstep(0.35, 0.75, silt) * 0.55);

  float sparkle = smoothstep(0.84, 0.97, silt + grain);
  col += cIce * sparkle * 0.35;

  float vig = smoothstep(1.25, 0.2, length(p * vec2(0.75, 1.0)));
  gl_FragColor = vec4(mix(bg, col, vig), 1.0);
}
