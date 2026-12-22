precision highp float;

varying vec2 vUv;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uMouse;

#define S smoothstep
#define PI 3.14159265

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

float fieldLineGlow(vec2 lp, float numLines, float t) {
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

void main() {
  vec2 uv = (vUv - 0.5) * vec2(uResolution.x / max(1.0, uResolution.y), 1.0);
  float t = uTime * 0.9;
  float poleAngle = 0.0;
  if (uMouse.x > 0.001) {
    vec2 mUV = (uMouse - 0.5) * vec2(uResolution.x / max(1.0, uResolution.y), 1.0);
    poleAngle = atan(mUV.y, mUV.x) * 0.4;
  }
  vec2 pole1 = vec2(cos(poleAngle), sin(poleAngle)) * -0.32;
  vec2 pole2 = vec2(cos(poleAngle), sin(poleAngle)) * 0.32;
  vec2 axis = normalize(pole2 - pole1);
  vec2 lp = vec2(dot(uv, axis), dot(uv, vec2(-axis.y, axis.x)));
  float n = noise(vec2(lp.x * 3.0, t * 0.1)) * 0.012;
  lp += vec2(n, n * 0.5);

  float lines = uResolution.x < 768.0 ? 6.0 : 9.0;
  float glow = max(fieldLineGlow(lp, lines, t), fieldLineGlow(vec2(lp.x, -lp.y), lines, t));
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
