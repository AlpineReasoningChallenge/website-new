// GLSL for the morphing surface. Shape ids: 0 peaks, 1 waves, 2 plot, 3 blocks, 4 gears.

const noise = /* glsl */ `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }
float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}
`;

const peaksCode = /* glsl */ `
// 0. ARC's three peaks, measured from the logo (70 logo pixels = 1 unit).
// Each peak is a four-cornered pyramid whose front ridge splits the teal face from the white one.
float edgeGauge(vec2 q, vec2 a, vec2 b) {
  vec2 n = vec2(b.y - a.y, a.x - b.x);
  return dot(n, q) / dot(n, a);
}

// Returns (height, how much this point sits on the left-hand face).
vec2 pyramid(vec2 p, vec2 apex, float height, float west, vec2 front, float east, vec2 back) {
  vec2 q = p - apex;
  vec2 w = vec2(-west, 0.0);
  vec2 e = vec2(east, 0.0);
  float leftG = max(edgeGauge(q, w, front), edgeGauge(q, back, w));
  float rightG = max(edgeGauge(q, front, e), edgeGauge(q, e, back));
  float g = max(leftG, rightG);
  return vec2(height * pow(max(0.0, 1.0 - g), 1.22), smoothstep(-0.007, 0.007, leftG - rightG));
}

vec2 higher(vec2 a, vec2 b) {
  return a.x >= b.x ? a : b;
}

vec2 peaksRange(vec2 p) {
  // A little warping keeps the ridges and the foot of each slope from looking ruled.
  vec2 warp = vec2(snoise(p * 1.25 + vec2(1.7, 9.2)), snoise(p * 1.25 + vec2(8.3, 2.8)));
  vec2 fine = vec2(snoise(p * 3.4 + vec2(4.4, 1.1)), snoise(p * 3.4 + vec2(0.6, 6.5)));
  vec2 q = p + warp * 0.07 + fine * 0.028;
  vec2 a = pyramid(q, vec2(-2.33, 0.42), 2.36, 2.26, vec2(-0.74, 1.75), 2.0, vec2(0.3, -1.25));
  vec2 b = pyramid(q, vec2(-0.14, 0.0), 2.95, 2.42, vec2(-0.82, 2.1), 3.15, vec2(0.35, -1.7));
  vec2 c = pyramid(q, vec2(2.17, -0.4), 2.58, 2.07, vec2(-0.42, 1.85), 2.5, vec2(0.35, -1.35));
  vec2 shoulder = pyramid(q, vec2(-1.16, 0.46), 1.8, 1.12, vec2(-0.42, 1.05), 0.86, vec2(0.12, -0.7));
  return higher(higher(a, b), higher(c, shoulder));
}

float peaksShape(vec2 p) {
  float h = peaksRange(p).x;
  float ridged = 1.0 - abs(snoise(p * 1.7 + vec2(3.1, 7.7)));
  float gully = 1.0 - abs(snoise(vec2(p.x * 3.9, p.y * 1.5) + vec2(5.2, 1.3)));
  float body = smoothstep(0.03, 0.8, h);
  h += (ridged * ridged - 0.5) * 0.12 * body;
  h += (gully * gully - 0.45) * 0.055 * body;
  return max(h, 0.0);
}
`;

const shapes = /* glsl */ `
// 1. Two sources making an interference pattern (science).
float wavesShape(vec2 p, float t) {
  float d1 = length(p - vec2(-1.65, -0.35));
  float d2 = length(p - vec2(1.65, -0.35));
  float w = sin(d1 * 5.4 - t * 2.6) / (1.0 + d1 * 0.5) + sin(d2 * 5.4 - t * 2.6) / (1.0 + d2 * 0.5);
  return 0.56 + 0.3 * w;
}

// 2. A surface plot of sin(r) / r (mathematics).
float plotShape(vec2 p) {
  float r = length(p * vec2(0.98, 1.12)) * 2.75 + 0.0001;
  return 0.66 + 2.35 * sin(r) / r;
}

// 3. Pascal's triangle as columns (counting and algorithms).
float choose(float n, float k) {
  float c = 1.0;
  for (int i = 1; i <= 6; i++) {
    if (float(i) <= k + 0.5) c *= (n - k + float(i)) / float(i);
  }
  return c;
}

float blocksShape(vec2 p) {
  float row = clamp(floor((p.y + 1.98) / 0.66 + 0.5), 0.0, 6.0);
  float col = clamp(floor(p.x / 0.98 + row * 0.5 + 0.5), 0.0, row);
  vec2 centre = vec2((col - row * 0.5) * 0.98, -1.98 + row * 0.66);
  vec2 d = abs(p - centre) - vec2(0.36, 0.235);
  float inside = 1.0 - smoothstep(-0.012, 0.022, max(d.x, d.y));
  return inside * (0.2 + choose(row, col) * 0.118);
}

// 4. Two meshing gears (engineering).
float gearShape(vec2 q, float radius, float teeth, float angle) {
  float r = length(q);
  float a = atan(q.y, q.x) - angle;
  float rim = radius - 0.1 + 0.2 * smoothstep(-0.45, 0.45, sin(a * teeth));
  float body = 1.0 - smoothstep(rim - 0.04, rim + 0.04, r);
  float bore = smoothstep(0.16, 0.23, r);
  float spokes = smoothstep(0.52, 0.59, r) * (1.0 - smoothstep(radius - 0.38, radius - 0.31, r))
    * smoothstep(0.31, 0.43, abs(sin(a * 2.5)));
  float hub = (1.0 - smoothstep(0.4, 0.44, r)) * 0.24;
  return body * bore * (0.5 * (1.0 - spokes) + hub);
}

float gearsShape(vec2 p, float t) {
  float spin = t * 0.32;
  float line = atan(-0.22, 3.02);
  float big = gearShape(p - vec2(-1.28, 0.1), 1.72, 18.0, spin);
  float small = gearShape(p - vec2(1.74, -0.12), 1.14, 12.0, -spin * 1.5 + line * 2.5 + 3.14159265);
  return max(big, small * 1.28);
}

// The mountains never change, so they are worked out once into a texture (height, left face).
vec2 bakedPeaks(vec2 p) {
  return texture2D(uPeaks, p / (uHalf * 2.0) + 0.5).rg;
}

float shapeHeight(float id, vec2 p, float t) {
  if (id < 0.5) return bakedPeaks(p).x;
  if (id < 1.5) return wavesShape(p, t);
  if (id < 2.5) return plotShape(p);
  if (id < 3.5) return blocksShape(p);
  return gearsShape(p, t);
}
`;

export const bakeVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const bakeFragment = /* glsl */ `
uniform vec2 uHalf;
varying vec2 vUv;

${noise}
${peaksCode}

void main() {
  vec2 p = (vUv - 0.5) * uHalf * 2.0;
  gl_FragColor = vec4(peaksShape(p), peaksRange(p).y, 0.0, 1.0);
}
`;

export const surfaceVertex = /* glsl */ `
uniform float uFrom;
uniform float uTo;
uniform float uMix;
uniform float uTime;
uniform float uRise;
uniform float uStep;
uniform sampler2D uPeaks;
uniform vec2 uHalf;
varying vec3 vPos;
varying vec3 vNormalW;
varying float vH;
varying float vM;
varying float vFace;

${noise}
${shapes}

// The morph sweeps across from left to right instead of moving everything at once.
float morphAt(vec2 p) {
  float lag = (p.x + 5.0) / 10.0;
  return smoothstep(0.0, 1.0, clamp(uMix * 1.55 - lag * 0.55, 0.0, 1.0));
}

float heightAt(vec2 p) {
  float m = morphAt(p);
  float h;
  if (m <= 0.0) h = shapeHeight(uFrom, p, uTime);
  else if (m >= 1.0) h = shapeHeight(uTo, p, uTime);
  else h = mix(shapeHeight(uFrom, p, uTime), shapeHeight(uTo, p, uTime), m);
  // The opening: the range grows out of the grid, middle first.
  float rise = clamp(uRise * 1.5 - abs(p.x) * 0.095, 0.0, 1.0);
  return h * (1.0 - pow(1.0 - rise, 3.0));
}

void main() {
  vec2 p = position.xz;
  float h = heightAt(p);
  float e = uStep;
  float hx = heightAt(p + vec2(e, 0.0)) - heightAt(p - vec2(e, 0.0));
  float hz = heightAt(p + vec2(0.0, e)) - heightAt(p - vec2(0.0, e));
  vNormalW = normalize(vec3(-hx, 2.0 * e, -hz));
  vH = h;
  vM = morphAt(p);
  vFace = bakedPeaks(p).y;
  vPos = vec3(p.x, h, p.y);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vPos, 1.0);
}
`;

export const surfaceFragment = /* glsl */ `
uniform float uFrom;
uniform float uTo;
uniform vec2 uHalf;
varying vec3 vPos;
varying vec3 vNormalW;
varying float vH;
varying float vM;
varying float vFace;

const vec3 SNOW = vec3(0.995, 1.0, 1.0);
const vec3 SNOW_SHADE = vec3(0.765, 0.848, 0.866);
const vec3 TEAL = vec3(0.322, 0.835, 0.749);
const vec3 TEAL_LIGHT = vec3(0.47, 0.89, 0.81);
const vec3 TEAL_MID = vec3(0.118, 0.655, 0.571);
const vec3 TEAL_DEEP = vec3(0.035, 0.42, 0.36);
const vec3 GRID = vec3(0.03, 0.34, 0.30);

vec3 shapeColor(float id, vec3 n, vec3 flatN, float h, vec2 p) {
  vec3 light = normalize(vec3(0.55, 0.78, 0.42));
  if (id < 0.5) {
    // The logo's two-tone peaks: the face left of each front ridge is teal, the rest is snow.
    // The light comes from the left, so the snow faces fall into a soft shade and keep their shape.
    vec3 sun = normalize(vec3(-0.52, 0.66, 0.54));
    float diffuse = clamp(dot(n, sun), 0.0, 1.0);
    vec3 snow = mix(SNOW_SHADE, SNOW, smoothstep(0.2, 0.8, diffuse));
    snow = mix(snow * vec3(0.945, 0.972, 0.978), snow, smoothstep(0.1, 2.1, h));
    vec3 teal = mix(TEAL_DEEP, TEAL_MID, smoothstep(0.28, 0.68, diffuse));
    teal = mix(teal, TEAL, smoothstep(0.64, 0.96, diffuse));
    return mix(snow, teal, vFace);
  }
  if (id < 2.5) {
    float diffuse = clamp(dot(n, light), 0.0, 1.0);
    float lo = id < 1.5 ? 0.18 : 0.28;
    float hi = id < 1.5 ? 0.98 : 2.2;
    vec3 base = mix(vec3(0.965, 0.988, 0.988), TEAL, smoothstep(lo, hi, h));
    base = mix(base, TEAL_MID, smoothstep(hi, hi + (id < 1.5 ? 0.3 : 0.75), h));
    return mix(base * vec3(0.60, 0.76, 0.77), base * 1.045, smoothstep(0.08, 0.92, diffuse));
  }
  float diffuse = clamp(dot(flatN, light), 0.0, 1.0);
  float top = smoothstep(0.78, 0.97, flatN.y);
  vec3 cap;
  if (id < 3.5) {
    cap = mix(vec3(0.86, 0.968, 0.945), TEAL, smoothstep(0.3, 1.5, h));
    cap = mix(cap, TEAL_MID, smoothstep(1.7, 2.7, h));
  } else {
    cap = p.x < 0.55 ? TEAL : mix(TEAL_LIGHT, SNOW, 0.62);
  }
  vec3 side = mix(TEAL_DEEP, mix(TEAL_MID, cap, 0.35), smoothstep(0.05, 0.75, diffuse));
  return mix(side, cap * (0.9 + 0.12 * diffuse), top);
}

// Shapes drawn on graph paper: only the raised parts are solid.
float onPaper(float id) {
  return (id < 0.5 || id > 2.5) ? 1.0 : 0.0;
}

void main() {
  vec3 n = normalize(vNormalW);
  vec3 flatN = normalize(cross(dFdx(vPos), dFdy(vPos)));
  if (flatN.y < 0.0) flatN = -flatN;

  vec3 colFrom = shapeColor(uFrom, n, flatN, vH, vPos.xz);
  vec3 colTo = shapeColor(uTo, n, flatN, vH, vPos.xz);
  vec3 col = mix(colFrom, colTo, vM);

  // Plot lines every quarter unit, held to about one screen pixel.
  vec2 coord = vPos.xz / 0.25;
  vec2 g = abs(fract(coord - 0.5) - 0.5) / max(fwidth(coord), vec2(0.0001));
  float line = 1.0 - clamp(min(g.x, g.y), 0.0, 1.0);

  float paper = mix(onPaper(uFrom), onPaper(uTo), vM);
  float ground = (1.0 - smoothstep(0.012, 0.075, vH)) * paper;

  // On the walls of the columns and gears the plot lines would read as stripes, so they fade out.
  float walls = mix(step(2.5, uFrom), step(2.5, uTo), vM);
  line *= mix(1.0, smoothstep(0.55, 0.95, flatN.y), walls);

  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  vec3 lineCol = lum < 0.62 ? vec3(1.0) : GRID;
  float lineStrength = lum < 0.62 ? 0.24 : 0.17;
  // On the mountains the plot lines stay faint, so the rock and snow read first.
  float mountain = mix(1.0 - step(0.5, uFrom), 1.0 - step(0.5, uTo), vM);
  lineStrength *= mix(1.0, 0.62, mountain);
  col = mix(col, lineCol, line * lineStrength);

  // Soft shade where slopes meet the paper, and a little air towards the back.
  col *= mix(1.0, mix(0.93, 1.0, smoothstep(0.0, 0.5, vH)), paper);
  col = mix(col, vec3(1.0), smoothstep(-0.9, -3.0, vPos.z) * 0.42);

  // The sheet fades out at its edges, but solid columns and gears stay whole.
  float edge = 1.0 - smoothstep(0.74, 1.0, length(vPos.xz / uHalf));
  edge = mix(edge, 1.0, walls * (1.0 - ground));
  float alpha = mix(1.0, line * 0.2, ground);
  col = mix(col, GRID, ground);
  gl_FragColor = vec4(col, alpha * edge);
}
`;

// The logo's star and arc use the same light so they belong to the range.
export const accentVertex = /* glsl */ `
varying vec3 vNormalW;
void main() {
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const accentFragment = /* glsl */ `
uniform float uOpacity;
varying vec3 vNormalW;
void main() {
  float d = clamp(dot(normalize(vNormalW), normalize(vec3(0.3, 0.75, 0.62))), 0.0, 1.0);
  vec3 col = mix(vec3(0.035, 0.45, 0.39), vec3(0.25, 0.80, 0.70), smoothstep(0.1, 0.95, d));
  gl_FragColor = vec4(col, uOpacity);
}
`;
