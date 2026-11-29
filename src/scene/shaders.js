// GLSL for the morphing surface. Shape ids: 0 peaks, 1 waves, 2 plot, 3 blocks, 4 gears.
import { BLOCKS, GEARS, PALETTE, SOLID_SUN } from './layout.js';

const num = (v) => v.toFixed(4);
const v2 = ([x, y]) => `vec2(${num(x)}, ${num(y)})`;
const rgb = (hex) => `vec3(${[16, 8, 0].map((s) => num(((hex >> s) & 255) / 255)).join(', ')})`;

// Pascal's triangle and the gears as heights, so the surface can morph into and out of them.
// 'inset' shrinks them slightly while the crisp solid is taking over, so they stay inside it.
const solidShapes = /* glsl */ `
float choose(float n, float k) {
  float c = 1.0;
  for (int i = 1; i <= 6; i++) {
    if (float(i) <= k + 0.5) c *= (n - k + float(i)) / float(i);
  }
  return c;
}

// The column nearest a point: its centre and its full height.
vec3 blockAt(vec2 p) {
  float row = clamp(floor((p.y - (${num(BLOCKS.backZ)})) / ${num(BLOCKS.spacingZ)} + 0.5), 0.0, 6.0);
  float col = clamp(floor(p.x / ${num(BLOCKS.spacingX)} + row * 0.5 + 0.5), 0.0, row);
  vec2 centre = vec2((col - row * 0.5) * ${num(BLOCKS.spacingX)}, ${num(BLOCKS.backZ)} + row * ${num(BLOCKS.spacingZ)});
  return vec3(centre, ${num(BLOCKS.base)} + choose(row, col) * ${num(BLOCKS.unit)});
}

// Rises from 0 to 1 over about a mesh cell where d crosses zero.
float edgeStep(float d) {
  return smoothstep(-0.022, 0.022, d);
}

float blocksShape(vec2 p, float inset) {
  vec3 block = blockAt(p);
  vec2 d = abs(p - block.xy) - (${v2([BLOCKS.halfX, BLOCKS.halfZ])} - inset);
  return (1.0 - edgeStep(max(d.x, d.y))) * block.z;
}

float gearShape(vec2 q, float radius, float teeth, float angle, float inset) {
  float r = length(q);
  float local = atan(-q.y, q.x) - angle;
  float pitch = 6.2831853 / teeth;
  // The inset narrows each tooth from the sides as well as from its tip.
  float fromTooth = abs(fract(local / pitch - 0.4 + 0.5) - 0.5) + inset / (radius * pitch);
  float rim = radius - ${num(GEARS.tooth)} + ${num(2 * GEARS.tooth)} * clamp((0.23 - fromTooth) / 0.11, 0.0, 1.0);
  float body = (1.0 - edgeStep(r - rim + inset)) * edgeStep(r - ${num(GEARS.bore)} - inset);
  // Five windows between the hub and the rim leave five spokes.
  float sector = 6.2831853 / 5.0;
  float fromSpoke = abs(fract((local - ${num(GEARS.spokeStart)}) / sector + 0.5) - 0.5) * sector;
  float window = edgeStep(r - ${num(GEARS.windowInner)} + inset)
    * (1.0 - edgeStep(r - (radius - ${num(GEARS.rimWidth)}) - inset))
    * edgeStep(r * sin(min(fromSpoke, 1.5707963)) - ${num(GEARS.spokeHalf)} + inset);
  float hub = 1.0 - edgeStep(r - ${num(GEARS.hub)} + inset);
  return body * (1.0 - window) * mix(${num(GEARS.bodyTop)}, ${num(GEARS.hubTop)}, hub);
}

float gearsShape(vec2 p, vec2 angles, float inset) {
  float big = gearShape(p - ${v2(GEARS.big.at)}, ${num(GEARS.big.radius)}, ${num(GEARS.big.teeth)}, angles.x, inset);
  float small = gearShape(p - ${v2(GEARS.small.at)}, ${num(GEARS.small.radius)}, ${num(GEARS.small.teeth)}, angles.y, inset);
  return max(big, small);
}
`;

// The same colours and light as the crisp solids, so swapping one for the other is hard to see.
const solidColours = /* glsl */ `
vec3 solidShade(vec3 cap, vec3 side, vec3 deep, vec3 n, float up) {
  float diffuse = clamp(dot(n, normalize(vec3(${SOLID_SUN.map(num).join(', ')}))), 0.0, 1.0);
  float top = smoothstep(0.55, 0.96, n.y);
  vec3 wall = mix(deep, side, smoothstep(0.0, 0.82, diffuse));
  wall *= mix(0.86, 1.0, smoothstep(0.0, 1.0, up));
  return mix(wall, cap * (0.93 + 0.1 * diffuse), top);
}

// 1 where a column or a gear stands (and just around it), 0 on the open paper between them.
float footprint(float id, vec2 p) {
  if (id < 2.5) return 0.0;
  float away;
  if (id < 3.5) {
    vec2 d = abs(p - blockAt(p).xy) - ${v2([BLOCKS.halfX, BLOCKS.halfZ])};
    away = max(d.x, d.y);
  } else {
    away = min(length(p - ${v2(GEARS.big.at)}) - ${num(GEARS.big.radius + GEARS.tooth)},
      length(p - ${v2(GEARS.small.at)}) - ${num(GEARS.small.radius + GEARS.tooth)});
  }
  return 1.0 - smoothstep(0.02, 0.07, away);
}

vec3 blocksColour(vec2 p, vec3 n, float up) {
  float height = blockAt(p).z;
  float mid = smoothstep(0.35, 1.35, height);
  float tall = smoothstep(1.7, 2.6, height);
  vec3 cap = mix(mix(mix(${rgb(PALETTE.pale[0])}, ${rgb(PALETTE.teal[0])}, mid), ${rgb(PALETTE.deep[0])}, tall),
    mix(mix(${rgb(PALETTE.nightPale[0])}, ${rgb(PALETTE.nightTeal[0])}, mid), ${rgb(PALETTE.nightDeep[0])}, tall), uNight);
  vec3 side = mix(mix(mix(${rgb(PALETTE.pale[1])}, ${rgb(PALETTE.teal[1])}, mid), ${rgb(PALETTE.deep[1])}, tall),
    mix(mix(${rgb(PALETTE.nightPale[1])}, ${rgb(PALETTE.nightTeal[1])}, mid), ${rgb(PALETTE.nightDeep[1])}, tall), uNight);
  vec3 deep = mix(mix(mix(${rgb(PALETTE.pale[2])}, ${rgb(PALETTE.teal[2])}, mid), ${rgb(PALETTE.deep[2])}, tall),
    mix(mix(${rgb(PALETTE.nightPale[2])}, ${rgb(PALETTE.nightTeal[2])}, mid), ${rgb(PALETTE.nightDeep[2])}, tall), uNight);
  return solidShade(cap, side, deep, n, up);
}

vec3 gearsColour(vec2 p, vec3 n, float up) {
  float small = step(length(p - ${v2(GEARS.small.at)}) - ${num(GEARS.small.radius)}, length(p - ${v2(GEARS.big.at)}) - ${num(GEARS.big.radius)});
  vec3 cap = mix(mix(${rgb(PALETTE.teal[0])}, ${rgb(PALETTE.frost[0])}, small), mix(${rgb(PALETTE.nightTeal[0])}, ${rgb(PALETTE.nightFrost[0])}, small), uNight);
  vec3 side = mix(mix(${rgb(PALETTE.teal[1])}, ${rgb(PALETTE.frost[1])}, small), mix(${rgb(PALETTE.nightTeal[1])}, ${rgb(PALETTE.nightFrost[1])}, small), uNight);
  vec3 deep = mix(mix(${rgb(PALETTE.teal[2])}, ${rgb(PALETTE.frost[2])}, small), mix(${rgb(PALETTE.nightTeal[2])}, ${rgb(PALETTE.nightFrost[2])}, small), uNight);
  return solidShade(cap, side, deep, n, up);
}
`;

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

// The higher of two slopes, with the join rounded over. A hard max() leaves a sharp crease
// that cuts across the mesh and shows as tiny teeth where two peaks meet.
float softMax(float a, float b) {
  float top = max(a, b);
  float k = 0.14 * smoothstep(0.03, 0.4, top);
  float d = max(k - abs(a - b), 0.0);
  return top + d * d / max(4.0 * k, 0.0001);
}

// abs() with its corner rounded off.
float crest(float v, float soft) {
  return sqrt(v * v + soft);
}

// One peak. Returns (height, how much of this point is on the left-hand face, rock texture).
vec3 pyramid(vec2 p, vec2 apex, float height, float west, vec2 front, float east, vec2 back, float seed) {
  vec2 q = p - apex;
  vec2 w = vec2(-west, 0.0);
  vec2 e = vec2(east, 0.0);
  float leftG = max(edgeGauge(q, w, front), edgeGauge(q, back, w));
  float rightG = max(edgeGauge(q, front, e), edgeGauge(q, e, back));
  float g = max(leftG, rightG);
  // The foot of the slope is a little uneven, so it doesn't meet the paper on a ruled line.
  float gh = g + snoise(p * 1.9 + seed) * 0.045 * smoothstep(0.55, 1.0, g);
  // Concave slopes: steep under the summit, easing out towards the foot, like real peaks.
  float h = height * pow(max(0.0, 1.0 - gh), 1.42);
  h = h * h / (h + 0.045);
  // A few spurs fan down from the summit, fading out towards the ridges. They only tilt the light
  // and never raise the surface: the range is seen almost edge-on, where a raised spur hides the
  // slope behind it along an edge that follows the mesh's triangles, which looks like stairs.
  // The angle round the summit is measured from the front, so the one place it jumps (from +pi
  // to -pi) is straight behind the peak, out of sight. East and west are at +-pi/2.
  float angle = atan(q.x, q.y);
  float frontAngle = atan(front.x, front.y);
  float clear = smoothstep(0.12, 0.6, abs(cos(angle))) * smoothstep(0.05, 0.42, abs(angle - frontAngle));
  float along = smoothstep(0.03, 0.34, g) * (1.0 - smoothstep(0.62, 0.98, g));
  float spur = 1.04 - crest(sin(angle * 3.3 + seed + snoise(q * 0.9 + seed) * 1.15), 0.0016);
  float rib = 1.07 - crest(sin(angle * 7.4 - seed + snoise(q * 1.5 - seed) * 1.3), 0.0049);
  float relief = (pow(spur, 2.6) - 0.24) * 0.25 * clear * along * (height / 2.9)
    + (pow(rib, 2.2) - 0.28) * 0.07 * clear * along * (1.0 - g * 0.4);
  // Gullies running downhill. They only tilt the light and never move the outline.
  float wiggle = snoise(q * 1.4 + seed * 2.0);
  float gully = 1.07 - crest(snoise(vec2(angle * 5.2 + wiggle * 0.22 + seed, g * 1.15)), 0.0049);
  float crag = snoise(q * 4.2 + seed * 3.0);
  float rock = (gully * gully * gully * 0.03 + crag * 0.005) * smoothstep(0.05, 0.32, g) * (1.0 - smoothstep(0.72, 1.0, g))
    + relief * 0.6;
  return vec3(h, smoothstep(-0.016, 0.016, leftG - rightG), rock);
}

vec3 peaksData(vec2 p) {
  // A slow, slight warp keeps the ridges from looking ruled, without teeth on the skyline.
  vec2 warp = vec2(snoise(p * 0.75 + vec2(1.7, 9.2)), snoise(p * 0.75 + vec2(8.3, 2.8)));
  vec2 q = p + warp * 0.04;
  vec3 a = pyramid(q, vec2(-2.33, 0.42), 2.38, 2.28, vec2(-0.74, 1.75), 2.0, vec2(0.3, -1.25), 1.3);
  vec3 b = pyramid(q, vec2(-0.14, 0.0), 2.97, 2.52, vec2(-0.82, 2.1), 3.15, vec2(0.35, -1.7), 3.9);
  vec3 c = pyramid(q, vec2(2.17, -0.4), 2.6, 2.09, vec2(-0.42, 1.85), 2.5, vec2(0.35, -1.35), 5.6);
  // The logo's knees: one on the middle peak's left ridge, a notch on the right peak's right ridge.
  vec2 fromB = q - vec2(-0.14, 0.0);
  vec2 fromC = q - vec2(2.17, -0.4);
  float reachB = length(fromB);
  float reachC = length(fromC);
  b.x += 0.11 * smoothstep(0.3, 1.0, -fromB.x / max(reachB, 0.001))
    * exp(-pow((reachB - 1.02) / 0.31, 2.0)) * smoothstep(0.05, 0.45, b.x);
  c.x += smoothstep(0.55, 0.95, fromC.x / max(reachC, 0.001)) * smoothstep(0.05, 0.35, c.x)
    * (0.17 * exp(-pow((reachC - 0.86) / 0.16, 2.0)) - 0.09 * exp(-pow((reachC - 0.56) / 0.13, 2.0)));
  float h = softMax(softMax(a.x, b.x), c.x);
  // Where two slopes meet, their colours blend over a hair's width, so the seam has no stitches.
  vec3 weight = exp((vec3(a.x, b.x, c.x) - h) / 0.014);
  weight /= weight.x + weight.y + weight.z;
  float face = dot(weight, vec3(a.y, b.y, c.y));
  float rock = dot(weight, vec3(a.z, b.z, c.z));
  // Broad, gentle unevenness along the ridges: natural, with nothing fine enough to make teeth.
  h += snoise(p * 1.9 + vec2(3.1, 7.7)) * 0.062 * smoothstep(0.08, 0.7, h) * (1.0 - smoothstep(2.0, 2.7, h));
  return vec3(max(h, 0.0), face, rock);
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

// The mountains never change, so they are worked out once into a texture.
float bakedHeight(vec2 p) {
  vec4 t = texture2D(uPeaks, p / (uHalf * 2.0) + 0.5);
  return t.r + t.a;
}

${solidShapes}

// copy: how much of a blocks or gears shape the surface is drawing (0 once the solid has it).
float shapeHeight(float id, vec2 p, float t, float copy, float inset) {
  if (id < 0.5) return bakedHeight(p);
  if (id < 1.5) return wavesShape(p, t);
  if (id < 2.5) return plotShape(p);
  if (copy <= 0.0) return 0.0;
  float h = id < 3.5 ? blocksShape(p, inset) : gearsShape(p, uGears, inset);
  // A hair lower while the solid is there too, so their tops never fight.
  return h * copy * (1.0 - min(inset * 0.35, 0.016));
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
  // Height is split into a coarse step (red) and the remainder (alpha). Half-precision textures,
  // which many phones use, would otherwise leave grain in the light near the summits. Filtering
  // is linear, so adding the two back together is exact.
  vec3 data = peaksData(p);
  float step32 = floor(data.x * 32.0) / 32.0;
  gl_FragColor = vec4(step32, data.y, data.z, data.x - step32);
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
uniform vec3 uRipple; // where it started (x, z) and its age in seconds
uniform vec2 uCopy; // for the shapes being left and entered
uniform vec2 uInset;
uniform vec2 uGears; // the gears' angles
varying float vWave;
varying vec3 vPos;
varying vec3 vNormalW;
varying float vH;
varying float vM;
varying float vRise;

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
  if (m <= 0.0) h = shapeHeight(uFrom, p, uTime, uCopy.x, uInset.x);
  else if (m >= 1.0) h = shapeHeight(uTo, p, uTime, uCopy.y, uInset.y);
  else h = mix(shapeHeight(uFrom, p, uTime, uCopy.x, uInset.x), shapeHeight(uTo, p, uTime, uCopy.y, uInset.y), m);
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
  // A ring spreading out from where the surface was tapped.
  float age = uRipple.z;
  float front = (length(p - uRipple.xy) - age * 3.2) / 0.24;
  float wave = age < 2.6 ? exp(-front * front) * exp(-age * 0.95) : 0.0;
  vWave = wave;
  h += wave * 0.3;
  vM = morphAt(p);
  vRise = clamp(uRise * 1.5 - abs(p.x) * 0.095, 0.0, 1.0);
  vPos = vec3(p.x, h, p.y);

  gl_Position = projectionMatrix * modelViewMatrix * vec4(vPos, 1.0);
}
`;

export const surfaceFragment = /* glsl */ `
uniform vec2 uPixels; // the canvas size in pixels
uniform vec2 uMargin; // how much of it, at each side and at top and bottom, the sheet fades over
uniform vec2 uGears;
uniform float uFrom;
uniform float uTo;
uniform vec2 uHalf;
uniform sampler2D uPeaks;
uniform vec2 uTexel;
uniform float uNight;
uniform vec3 uSun;
varying float vWave;
varying vec3 vPos;
varying vec3 vNormalW;
varying float vH;
varying float vM;
varying float vRise;

const vec3 SNOW = vec3(0.972, 0.987, 0.99);
const vec3 SNOW_SHADE = vec3(0.765, 0.848, 0.866);
const vec3 TEAL = vec3(0.322, 0.835, 0.749);
const vec3 TEAL_LIGHT = vec3(0.47, 0.89, 0.81);
const vec3 TEAL_MID = vec3(0.118, 0.655, 0.571);
const vec3 TEAL_DEEP = vec3(0.035, 0.42, 0.36);
const vec3 GRID = vec3(0.03, 0.34, 0.30);

// By moonlight, against the logo's night sky.
const vec3 N_SNOW = vec3(0.8, 0.9, 0.935);
const vec3 N_SNOW_SHADE = vec3(0.175, 0.3, 0.37);
const vec3 N_TEAL_MID = vec3(0.065, 0.46, 0.405);
const vec3 N_TEAL_DEEP = vec3(0.025, 0.2, 0.19);
const vec3 N_LOW = vec3(0.055, 0.155, 0.19);
const vec3 N_CREST = vec3(0.68, 0.96, 0.9);
const vec3 N_AIR = vec3(0.036, 0.083, 0.11);
const vec3 N_GRID = vec3(0.33, 0.8, 0.72);

${solidShapes}
${solidColours}

// (height, left-face share, spurs and rock)
vec3 peaksAt(vec2 p) {
  vec4 t = texture2D(uPeaks, p / (uHalf * 2.0) + 0.5);
  return vec3(t.r + t.a, t.g, t.b);
}

// Height plus spurs and rock texture, for lighting only. Moonlight shows a little less of it.
float rockAt(vec2 p) {
  vec3 t = peaksAt(p);
  return t.x + t.z * mix(1.0, 0.7, uNight);
}

// The logo's two-tone peaks, shaded for every pixel so the ridges stay sharp at any mesh size:
// the face left of each front ridge is teal, the rest is snow. The light comes from the left,
// so the snow falls into a soft shade and keeps its shape.
vec3 mountainColor(vec2 p, vec3 meshNormal, float exact) {
  vec3 here = peaksAt(p);
  // Sample exactly two texels apart, so the light has no stair steps in it.
  vec2 e = uTexel * 2.0;
  float hx = rockAt(p + vec2(e.x, 0.0)) - rockAt(p - vec2(e.x, 0.0));
  float hz = rockAt(p + vec2(0.0, e.y)) - rockAt(p - vec2(0.0, e.y));
  vec3 n = normalize(mix(meshNormal, normalize(vec3(-hx / e.x, 2.0, -hz / e.y)), exact));

  // Hollows are a little darker and crests a little lighter.
  const float r = 0.11;
  float around = (peaksAt(p + vec2(r, 0.0)).x + peaksAt(p - vec2(r, 0.0)).x
    + peaksAt(p + vec2(0.0, r)).x + peaksAt(p - vec2(0.0, r)).x) * 0.25;
  float cavity = clamp((here.x - around) * 9.0, -1.0, 1.0) * exact;

  float diffuse = clamp(dot(n, normalize(uSun)), 0.0, 1.0);
  vec3 snow = mix(SNOW_SHADE, SNOW, smoothstep(0.18, 1.02, diffuse));
  snow = mix(snow * vec3(0.945, 0.972, 0.978), snow, smoothstep(0.1, 2.1, here.x));
  vec3 teal = mix(TEAL_DEEP, TEAL_MID, smoothstep(-0.16, 0.52, diffuse));
  teal = mix(teal, TEAL, smoothstep(0.5, 0.9, diffuse));

  vec3 moonSnow = mix(N_SNOW_SHADE, N_SNOW, smoothstep(0.02, 1.05, diffuse));
  moonSnow *= mix(0.66, 1.04, smoothstep(0.05, 2.35, here.x));
  // A second, faint light catches the slopes that face away from the moon.
  moonSnow += vec3(0.02, 0.085, 0.085) * smoothstep(0.35, 0.95, dot(n, normalize(vec3(0.85, 0.32, -0.3))));
  vec3 moonTeal = mix(N_TEAL_DEEP, N_TEAL_MID, smoothstep(-0.14, 0.55, diffuse));
  moonTeal = mix(moonTeal, TEAL, smoothstep(0.52, 0.94, diffuse));
  moonTeal *= mix(0.74, 1.0, smoothstep(0.05, 2.0, here.x));
  // Flat ground melts into the night, so a morph never shows a pale sheet.
  moonSnow = mix(N_AIR, moonSnow, smoothstep(0.02, 0.3, here.x));
  snow = mix(snow, moonSnow, uNight);
  teal = mix(teal, moonTeal, uNight);

  // Sharpen the teal edge to about one screen pixel.
  float face = clamp((here.y - 0.5) / max(fwidth(here.y), 0.002) + 0.5, 0.0, 1.0);
  vec3 col = mix(snow, teal, face);
  return col * (1.0 + max(cavity, -0.5) * 0.06);
}

vec3 shapeColor(float id, vec3 n, vec3 flatN, float h, vec2 p, float exact) {
  if (id < 0.5) return mountainColor(p, n, exact);
  vec3 light = normalize(vec3(0.55, 0.78, 0.42));
  if (id < 2.5) {
    float diffuse = clamp(dot(n, light), 0.0, 1.0);
    float lo = id < 1.5 ? 0.18 : 0.28;
    float hi = id < 1.5 ? 0.98 : 2.2;
    float rise = smoothstep(lo, hi, h);
    float top = smoothstep(hi, hi + (id < 1.5 ? 0.3 : 0.75), h);
    float lit = smoothstep(0.08, 0.92, diffuse);
    vec3 base = mix(mix(vec3(0.965, 0.988, 0.988), TEAL, rise), TEAL_MID, top);
    vec3 day = mix(base * vec3(0.60, 0.76, 0.77), base * 1.045, lit);
    vec3 moonBase = mix(mix(N_LOW, TEAL * 0.9, rise), N_CREST, top);
    vec3 moon = mix(moonBase * vec3(0.4, 0.5, 0.56), moonBase * 1.08, lit);
    return mix(day, moon, uNight);
  }
  // Blocks and gears: flat paper takes the page's own colour, so it never flashes in a morph.
  vec3 solid = id < 3.5 ? blocksColour(p, flatN, h) : gearsColour(p, flatN, h);
  return mix(mix(SNOW, N_AIR, uNight), solid, smoothstep(0.01, 0.07, h) * footprint(id, p));
}

// Shapes drawn on graph paper: only the raised parts are solid.
float onPaper(float id) {
  return (id < 0.5 || id > 2.5) ? 1.0 : 0.0;
}

void main() {
  vec3 n = normalize(vNormalW);

  // Columns and gear teeth are lit mostly by their flat faces, softened a little so that walls
  // crossing the mesh at a slant don't come out striped.
  vec3 flatN = normalize(cross(dFdx(vPos), dFdy(vPos)));
  if (flatN.y < 0.0) flatN = -flatN;
  flatN = normalize(mix(flatN, n, 0.55));

  // Per-pixel mountain detail only holds while the surface really is the mountains.
  float risen = smoothstep(0.9, 1.0, vRise);
  vec3 colFrom = shapeColor(uFrom, n, flatN, vH, vPos.xz, (1.0 - smoothstep(0.0, 0.3, vM)) * risen);
  vec3 colTo = shapeColor(uTo, n, flatN, vH, vPos.xz, smoothstep(0.7, 1.0, vM) * risen);
  vec3 col = mix(colFrom, colTo, vM);

  // Plot lines every quarter unit, held to about one screen pixel.
  vec2 coord = vPos.xz / 0.25;
  vec2 g = abs(fract(coord - 0.5) - 0.5) / max(fwidth(coord), vec2(0.0001));
  float line = 1.0 - clamp(min(g.x, g.y), 0.0, 1.0);

  float paper = mix(onPaper(uFrom), onPaper(uTo), vM);
  float ground = (1.0 - smoothstep(0.012, 0.075, vH)) * paper;

  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  vec3 lineCol = mix(lum < 0.62 ? vec3(1.0) : GRID, N_GRID, uNight);
  float lineStrength = mix(lum < 0.62 ? 0.24 : 0.17, 0.2, uNight);
  // No plot lines across the mountain faces, where they would read as scratches, or on the
  // raised parts of the columns and gears.
  float mountain = mix(1.0 - step(0.5, uFrom), 1.0 - step(0.5, uTo), vM);
  float blocky = mix(footprint(uFrom, vPos.xz), footprint(uTo, vPos.xz), vM) * smoothstep(0.012, 0.075, vH);
  lineStrength *= (1.0 - mountain) * (1.0 - blocky);
  col = mix(col, lineCol, line * lineStrength);

  // Soft shade where slopes meet the paper, and a little air towards the back.
  col *= mix(1.0, mix(0.93, 1.0, smoothstep(0.0, 0.5, vH)), paper * (1.0 - blocky));
  col = mix(col, mix(vec3(1.0), N_AIR, uNight), smoothstep(-0.9, -3.0, vPos.z) * mix(0.42, 0.55, uNight) * (1.0 - blocky));

  // The sheet fades out at its edges, but solid columns and gears stay whole.
  float edge = 1.0 - smoothstep(0.74, 1.0, length(vPos.xz / uHalf));
  edge = mix(edge, 1.0, max(mountain * (1.0 - ground), blocky));
  float alpha = mix(1.0, line * mix(0.2, 0.17, uNight), ground);
  col = mix(col, mix(GRID, N_GRID, uNight), ground);
  // The ripple lights up as it passes, most visibly on the graph paper.
  col = mix(col, mix(TEAL_MID, N_CREST, uNight), clamp(vWave * 1.4, 0.0, 0.85));
  alpha = max(alpha, clamp(vWave * 1.3, 0.0, 1.0) * mix(0.4, 0.75, ground) * (ground > 0.5 ? line * 0.6 + 0.4 : 1.0));
  // The sheet is wider than some views, so it always fades out before the canvas ends.
  // Without this it stops in a hard straight line.
  vec2 inside = clamp(min(gl_FragCoord.xy, uPixels - gl_FragCoord.xy) / (uPixels * uMargin), 0.0, 1.0);
  inside = inside * inside * (3.0 - 2.0 * inside);
  gl_FragColor = vec4(col, alpha * edge * inside.x * inside.y);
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
uniform float uNight;
varying vec3 vNormalW;
void main() {
  float d = clamp(dot(normalize(vNormalW), normalize(vec3(0.3, 0.75, 0.62))), 0.0, 1.0);
  vec3 day = mix(vec3(0.035, 0.45, 0.39), vec3(0.25, 0.80, 0.70), smoothstep(0.1, 0.95, d));
  vec3 night = mix(vec3(0.2, 0.74, 0.65), vec3(0.74, 1.0, 0.94), smoothstep(0.1, 0.95, d));
  vec3 col = mix(day, night, uNight);
  gl_FragColor = vec4(col, uOpacity);
}
`;

// The bevelled solids (Pascal's triangle and the gears), lit like the surface.
export const solidVertex = /* glsl */ `
varying vec3 vNormalW;
varying float vUp;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vUp = world.y;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const solidFragment = /* glsl */ `
uniform float uOpacity;
uniform vec3 uCap;
uniform vec3 uSide;
uniform vec3 uDeep;
uniform vec3 uSun;
varying vec3 vNormalW;
varying float vUp;
void main() {
  vec3 n = normalize(vNormalW);
  float diffuse = clamp(dot(n, uSun), 0.0, 1.0);
  float top = smoothstep(0.55, 0.96, n.y);
  vec3 side = mix(uDeep, uSide, smoothstep(0.0, 0.82, diffuse));
  side *= mix(0.86, 1.0, smoothstep(0.0, 1.0, vUp));
  vec3 col = mix(side, uCap * (0.93 + 0.1 * diffuse), top);
  // A thin catch of light along the bevels.
  col += 0.1 * (1.0 - smoothstep(0.0, 0.24, abs(n.y - 0.66))) * diffuse;
  gl_FragColor = vec4(col, uOpacity);
}
`;

export const shadowVertex = /* glsl */ `
varying vec2 vAt;
void main() {
  vAt = position.xz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// A soft-edged rectangle of half size uHalf.
export const shadowFragment = /* glsl */ `
uniform vec2 uHalf;
uniform float uStrength;
varying vec2 vAt;
void main() {
  float away = length(max(abs(vAt) - uHalf, 0.0));
  float a = (1.0 - smoothstep(0.0, 0.3, away)) * 0.16 * uStrength;
  gl_FragColor = vec4(0.02, 0.16, 0.15, a);
}
`;
