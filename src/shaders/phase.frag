precision highp float;

varying vec2 vUv;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uMouse;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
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

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(1.0, uResolution.y);
  float t = uTime * 0.28;

  // Sweeping order-to-chaos wavefront influenced by pointer X
  float wavePos = mix(0.5 + 0.36 * sin(t * 0.72), clamp(uMouse.x, 0.08, 0.92), step(0.001, uMouse.x) * 0.55);
  float dist = uv.x - wavePos;
  float transW = 0.14;
  float phase = smoothstep(-transW, transW, dist);
  float front = exp(-dist * dist / (transW * transW * 0.28));

  // Ordered lattice vs chaotic drifted field
  vec2 gridUv = vec2(uv.x * aspect, uv.y) * 26.0;
  vec2 chaosShift = vec2(
    noise(gridUv * 0.18 + t) - 0.5,
    noise(gridUv * 0.18 - t * 0.8 + 11.7) - 0.5
  ) * 1.65;
  vec2 cell = fract(gridUv + chaosShift * phase) - 0.5;
  float dotMask = smoothstep(0.18 + front * 0.08, 0.03, length(cell));

  // Thin ordered grid lines on the left side
  vec2 lineD = abs(fract(gridUv) - 0.5);
  float lattice = (smoothstep(0.47, 0.495, lineD.x) + smoothstep(0.47, 0.495, lineD.y)) * (1.0 - phase) * 0.14;

  vec3 bg = vec3(0.024, 0.051, 0.094);
  vec3 cOrdered = vec3(0.220, 0.741, 0.973);
  vec3 cChaos = vec3(0.176, 0.831, 0.749);
  vec3 cFront = vec3(0.878, 0.949, 0.996);

  vec3 dotCol = mix(cOrdered, cChaos, phase);
  vec3 col = bg;
  col += cOrdered * lattice;
  col += dotCol * dotMask * (0.45 + front * 0.55);
  col += cFront * front * 0.12;

  float vFade = smoothstep(0.0, 0.14, uv.y) * smoothstep(0.0, 0.14, 1.0 - uv.y);
  gl_FragColor = vec4(mix(bg, col, vFade), 1.0);
}
