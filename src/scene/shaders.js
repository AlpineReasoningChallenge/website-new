// GLSL for the morphing surface. Shape ids: 0 peaks, 1 waves, 2 plot, 3 blocks, 4 gears, 5 fib,
// 6 saddle, 7 plate, 8 lost, 9 maze, 10 swirl.
// Each version of the shader is built with HAS_<NAME> defined for the shapes its page uses, so a
// page doesn't carry code for shapes it never shows.
import {
  BLOCKS,
  FIB,
  FIB_HALF,
  FIB_TILES,
  FIB_UNIT,
  GEARS,
  LOST,
  MAZE,
  MAZE_HALF,
  mazeTiles,
  PALETTE,
  PLATE,
  RIPPLES,
  SOLID_SUN,
} from './layout.js';

const num = (v) => v.toFixed(4);
const v2 = ([x, y]) => `vec2(${num(x)}, ${num(y)})`;
const rgb = (hex) => `vec3(${[16, 8, 0].map((s) => num(((hex >> s) & 255) / 255)).join(', ')})`;

// Pascal's triangle and the gears have upright walls. They are described by their outlines, and
// the surface itself draws them: while a shape is moving it is an ordinary height field, and as it
// settles, the mesh points next to an outline slide onto it, so the walls come out straight and
// sharp. There is only ever one version of a shape, so nothing has to be swapped in.
// What kind each shape is. The mountains are their own kind. Smooth shapes are heights over the
// whole sheet. Solids have upright walls described by outlines: the gears, or upright boxes.
const kinds = /* glsl */ `
bool isPeaks(float id) {
  return id < 0.5;
}

bool isSaddle(float id) {
  return id > 5.5 && id < 6.5;
}

bool isPlate(float id) {
  return id > 6.5 && id < 7.5;
}

bool isSwirl(float id) {
  return id > 9.5 && id < 10.5;
}

bool isSmooth(float id) {
  return (id > 0.5 && id < 2.5) || isSaddle(id) || isSwirl(id);
}

bool isSolid(float id) {
  return !isPeaks(id) && !isSmooth(id);
}

bool isGears(float id) {
  return id > 3.5 && id < 4.5;
}

bool isFib(float id) {
  return id > 4.5 && id < 5.5;
}

bool isLost(float id) {
  return id > 7.5 && id < 8.5;
}

bool isMaze(float id) {
  return id > 8.5 && id < 9.5;
}

// The rings spreading out from where the surface has been tapped.
uniform vec3 uRings[${RIPPLES.count}]; // each: where it started (x, z) and its age in seconds
uniform int uRingCount;

// How strongly the rings pass through a point: 1 for one fresh ring. width is how broad each is.
// capRings in surface.js must match what this does where they cross.
float ringsAt(vec2 p, float width) {
  float sum = 0.0;
  for (int i = 0; i < ${RIPPLES.count}; i++) {
    if (i >= uRingCount) break;
    float age = uRings[i].z;
    float front = (length(p - uRings[i].xy) - age * ${num(RIPPLES.speed)}) / width;
    sum += exp(-front * front) * exp(-age * ${num(RIPPLES.decay)})
      * (1.0 - smoothstep(${num(RIPPLES.fadeFrom)}, ${num(RIPPLES.life)}, age));
  }
  // Rings that cross pile up, levelling off smoothly instead of growing into spikes.
  return sum <= 1.0 ? sum : 1.0 + ${num(RIPPLES.room)} * (1.0 - exp(-(sum - 1.0) / ${num(RIPPLES.room)}));
}
`;

const solidShapes = /* glsl */ `
// A tap sends a ring outwards through the block shapes. Each block rises with it whole, so every
// edge stays sharp. (Bending the sheet, as on the smooth shapes, tears solid shapes apart.)
float tapRise(vec2 centre) {
  return 0.3 * ringsAt(centre, 0.34);
}

#ifdef HAS_FIB
// The Fibonacci staircase: unit blocks on a grid, grouped into squares. Each square's lower-left
// corner and side, in blocks, and its height; then the circle its piece of the spiral lies on.
const vec4 FIB_TILE[6] = vec4[6](
  ${FIB_TILES.map((t) => `vec4(${num(t.corner[0])}, ${num(t.corner[1])}, ${num(t.side)}, ${num(t.height)})`).join(',\n  ')});
const vec4 FIB_TURN[6] = vec4[6](
  ${FIB.map((s) => `vec4(${num(s.pivot[0])}, ${num(s.pivot[1])}, ${num(s.radius)}, ${num(s.from)})`).join(',\n  ')});
uniform float uFibClock; // seconds since the staircase began to grow
uniform vec2 uFibWave; // where the wave of rising blocks is along the spiral (0 to 6), and its strength

// The centre of the block nearest a point.
vec2 fibBlock(vec2 p) {
  vec2 at = vec2(p.x / ${num(FIB_UNIT)} - 2.5, 2.0 - p.y / ${num(FIB_UNIT)});
  vec2 cell = clamp(floor(at), vec2(-9.0, -2.0), vec2(3.0, 5.0)) + 0.5;
  return vec2((cell.x + 2.5) * ${num(FIB_UNIT)}, -(cell.y - 2.0) * ${num(FIB_UNIT)});
}

// A block's height: its square's step, plus a lift while the wave passes. How far along the spiral
// a block is comes from its angle round the circle of its square.
float fibHeight(vec2 p) {
  vec2 centre = fibBlock(p);
  vec2 cell = vec2(centre.x / ${num(FIB_UNIT)} - 2.5, 2.0 - centre.y / ${num(FIB_UNIT)});
  for (int i = 0; i < 6; i++) {
    vec2 inside = cell - FIB_TILE[i].xy;
    if (min(inside.x, inside.y) > 0.0 && max(inside.x, inside.y) < FIB_TILE[i].z) {
      vec2 from = centre - FIB_TURN[i].xy;
      float turned = mod(FIB_TURN[i].w - atan(-from.y, from.x) + 0.785398, 6.2831853) - 0.785398;
      float along = float(i) + clamp(turned / 1.5707963, 0.0, 1.0);
      // They grow in the order of the numbers, block after block round each quarter circle, so a
      // whole square never appears all at once.
      float since = uFibClock - 0.05 - (5.0 - float(i)) * 0.19 - 0.42 * (along - float(i));
      float grown = smoothstep(0.0, 0.62, since);
      float gap = (uFibWave.x - along) / 0.34;
      return FIB_TILE[i].w * grown + 0.36 * uFibWave.y * exp(-gap * gap);
    }
  }
  return 0.0;
}
#endif

#ifdef HAS_LOST
// "404" in unit blocks. They rise from left to right as the page opens, and then a single wave
// keeps rolling across them.
const int LOST_ROWS[7] = int[7](${LOST.rows.join(', ')});
uniform vec2 uLost; // seconds since the page opened, and the time the wave runs on

vec2 lostCell(vec2 p) {
  return clamp(floor(p / ${num(LOST.unit)} + vec2(8.5, 3.5)), vec2(0.0), vec2(16.0, 6.0));
}

vec2 lostBlock(vec2 p) {
  return (lostCell(p) - vec2(8.0, 3.0)) * ${num(LOST.unit)};
}

float lostHeight(vec2 p) {
  vec2 cell = lostCell(p);
  if (((LOST_ROWS[int(cell.y)] >> int(cell.x)) & 1) == 0) return 0.0;
  float grown = smoothstep(0.0, 0.6, uLost.x - 0.1 - cell.x * 0.055 - (6.0 - cell.y) * 0.035);
  vec2 at = lostBlock(p);
  float crest = max(0.0, cos((at.x * 0.75 + at.y * 0.4) * 0.62 - uLost.y * 1.4));
  return (0.5 + 0.42 * pow(crest, 10.0)) * grown;
}
#endif

#ifdef HAS_PLATE
// A square plate showing Chladni figures: it eases from one pattern into the next by sharing the
// two, so it is never flat.
uniform vec3 uPlateA; // the pattern it is leaving: n, m, sign
uniform vec3 uPlateB; // and the one it is heading for
uniform float uPlateMix; // 0 to 1 between them

// One pattern at a place on the plate: (value, slope across, slope along), in sheet units.
vec3 plateWave(vec3 k, vec2 p) {
  const float TURN = ${num(Math.PI / (2 * PLATE.half))};
  vec2 u = (p + ${num(PLATE.half)}) * TURN;
  float value = cos(k.x * u.x) * cos(k.y * u.y) + k.z * cos(k.y * u.x) * cos(k.x * u.y);
  float dx = -k.x * sin(k.x * u.x) * cos(k.y * u.y) - k.z * k.y * sin(k.y * u.x) * cos(k.x * u.y);
  float dz = -k.y * cos(k.x * u.x) * sin(k.y * u.y) - k.z * k.x * cos(k.y * u.x) * sin(k.x * u.y);
  return vec3(value, dx * TURN, dz * TURN);
}

vec3 plateAt(vec2 p) {
  vec2 inside = clamp(p, vec2(${num(-PLATE.half)}), vec2(${num(PLATE.half)}));
  float turn = uPlateMix * 1.5707963;
  return plateWave(uPlateA, inside) * cos(turn) + plateWave(uPlateB, inside) * sin(turn);
}

float plateHeight(vec2 p) {
  return ${num(PLATE.top)} + ${num(PLATE.relief / 2)} * plateAt(p).x;
}
#endif

float choose(float n, float k) {
  float c = 1.0;
  for (int i = 1; i <= 6; i++) {
    if (float(i) <= k + 0.5) c *= (n - k + float(i)) / float(i);
  }
  return c;
}

// The column nearest a point: its row, and its place along the row.
vec2 cellAt(vec2 p) {
  float row = clamp(floor((p.y - (${num(BLOCKS.backZ)})) / ${num(BLOCKS.spacingZ)} + 0.5), 0.0, 6.0);
  return vec2(row, clamp(floor(p.x / ${num(BLOCKS.spacingX)} + row * 0.5 + 0.5), 0.0, row));
}

vec2 cellCentre(vec2 cell) {
  return vec2((cell.y - cell.x * 0.5) * ${num(BLOCKS.spacingX)}, ${num(BLOCKS.backZ)} + cell.x * ${num(BLOCKS.spacingZ)});
}

// Working out the Pascal's triangle number takes a loop, so only do it where the height is needed.
float blockHeight(vec2 p) {
  vec2 cell = cellAt(p);
  return ${num(BLOCKS.base)} + choose(cell.x, cell.y) * ${num(BLOCKS.unit)};
}

// Outlines: the distance to the edge of a shape, negative inside it and positive outside.
float boxDistance(vec2 p, vec4 box) {
  vec2 d = abs(p - box.xy) - box.zw;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

#ifdef HAS_MAZE
// The maze: walls on a grid of tiles, thin and wide in turn, and up to four robot blocks. A robot
// moves by sinking in one square as it rises in the next, so nothing ever slides.
const int MAZE_TILES[${2 * MAZE.rows + 1}] = int[${2 * MAZE.rows + 1}](${mazeTiles().join(', ')});
uniform vec4 uBot[4]; // each: where it stands (x, z), its height, and which robot it is (0 or 1)
uniform float uMet; // 0 to 1 once the two robots share a square

// Along one direction: which tile a place is in, and where a tile starts and ends.
float mazeTile(float at, float half_) {
  float u = at + half_;
  float k = floor(u / ${num(MAZE.wall + MAZE.cell)});
  return 2.0 * k + step(${num(MAZE.wall)}, u - k * ${num(MAZE.wall + MAZE.cell)});
}

vec2 mazeSpan(float i, float half_) {
  float k = floor(i * 0.5 + 0.001);
  float wide = i - 2.0 * k;
  float low = k * ${num(MAZE.wall + MAZE.cell)} + wide * ${num(MAZE.wall)} - half_;
  return vec2(low, low + (wide > 0.5 ? ${num(MAZE.cell)} : ${num(MAZE.wall)}));
}

bool mazeWall(float i, float j) {
  if (i < 0.0 || i > ${num(2 * MAZE.cols)} || j < 0.0 || j > ${num(2 * MAZE.rows)}) return false;
  return ((MAZE_TILES[int(j + 0.5)] >> int(i + 0.5)) & 1) == 1;
}

vec4 mazeTileBox(float i, float j) {
  vec2 x = mazeSpan(i, ${num(MAZE_HALF[0])});
  vec2 z = mazeSpan(j, ${num(MAZE_HALF[1])});
  return vec4((x.x + x.y) * 0.5, (z.x + z.y) * 0.5, (x.y - x.x) * 0.5, (z.y - z.x) * 0.5);
}

float wallsDistance(vec2 p) {
  float i = mazeTile(p.x, ${num(MAZE_HALF[0])});
  float j = mazeTile(p.y, ${num(MAZE_HALF[1])});
  bool inside = mazeWall(i, j);
  // The nearest tile of the other kind, among the neighbours.
  float best = 0.6;
  for (int dj = -1; dj <= 1; dj++) {
    for (int di = -1; di <= 1; di++) {
      float a = i + float(di);
      float b = j + float(dj);
      if (mazeWall(a, b) != inside) best = min(best, boxDistance(p, mazeTileBox(a, b)));
    }
  }
  return inside ? -best : best;
}

vec4 botBox(int k) {
  return vec4(uBot[k].xy, ${v2([MAZE.robotHalf, MAZE.robotHalf]).slice(5, -1)});
}

// The robot block nearest a point: (distance to its edge, which of the four it is).
vec2 botNear(vec2 p) {
  vec2 best = vec2(9.0, -1.0);
  for (int k = 0; k < 4; k++) {
    if (uBot[k].z < 0.001) continue;
    float d = boxDistance(p, botBox(k));
    if (d < best.x) best = vec2(d, float(k));
  }
  return best;
}

// The height of whatever stands at a point. Two blocks can share a square while one robot leaves
// as the other arrives, and then the taller one shows.
float mazeHeight(vec2 p) {
  float tall = 0.0;
  for (int k = 0; k < 4; k++) {
    if (uBot[k].z < 0.001 || boxDistance(p, botBox(k)) > 0.1) continue;
    tall = max(tall, uBot[k].z);
  }
  // The maze doesn't answer taps: its walls are many small tiles, and lifting them one by one
  // breaks them into steps and notches.
  return tall > 0.0 ? tall : ${num(MAZE.wallTop)};
}

// How high the maze stands just here, 0 on the floor.
float mazeLevel(vec2 p) {
  bool wall = mazeWall(mazeTile(p.x, ${num(MAZE_HALF[0])}), mazeTile(p.y, ${num(MAZE_HALF[1])}));
  return wall || botNear(p).x <= 0.0 ? mazeHeight(p) : 0.0;
}

// A mesh point close to an edge slides onto it. Every wall's edge lies on a line between tiles, so
// each direction snaps by itself. Robots stand well clear of the walls.
vec2 mazeSnap(vec2 p, vec2 near) {
  vec2 bot = botNear(p);
  if (bot.y >= 0.0) {
    vec4 box = botBox(int(bot.y));
    vec2 from = p - box.xy;
    vec2 gap = abs(from) - box.zw;
    if (gap.x <= near.x && gap.y <= near.y) {
      if (abs(gap.x) <= near.x) p.x = box.x + sign(from.x) * box.z;
      if (abs(gap.y) <= near.y) p.y = box.y + sign(from.y) * box.w;
      return p;
    }
  }
  vec2 x = mazeSpan(mazeTile(p.x, ${num(MAZE_HALF[0])}), ${num(MAZE_HALF[0])});
  vec2 z = mazeSpan(mazeTile(p.y, ${num(MAZE_HALF[1])}), ${num(MAZE_HALF[1])});
  if (p.x - x.x <= near.x) p.x = x.x;
  else if (x.y - p.x <= near.x) p.x = x.y;
  if (p.y - z.x <= near.y) p.y = z.x;
  else if (z.y - p.y <= near.y) p.y = z.y;
  return p;
}

// Which way a wall at this point faces.
vec3 mazeFacing(vec2 p) {
  vec2 bot = botNear(p);
  if (bot.x < 0.06) {
    vec4 box = botBox(int(bot.y));
    vec2 from = p - box.xy;
    vec2 gap = abs(from) - box.zw;
    return gap.x > gap.y ? vec3(sign(from.x), 0.0, 0.0) : vec3(0.0, 0.0, sign(from.y));
  }
  vec2 x = mazeSpan(mazeTile(p.x, ${num(MAZE_HALF[0])}), ${num(MAZE_HALF[0])});
  vec2 z = mazeSpan(mazeTile(p.y, ${num(MAZE_HALF[1])}), ${num(MAZE_HALF[1])});
  float edgeX = p.x - x.x < x.y - p.x ? x.x : x.y;
  float edgeZ = p.y - z.x < z.y - p.y ? z.x : z.y;
  // It faces away from whichever side of the edge stands higher.
  if (abs(p.x - edgeX) < abs(p.y - edgeZ)) {
    return vec3(mazeLevel(vec2(edgeX - 0.02, p.y)) > mazeLevel(vec2(edgeX + 0.02, p.y)) ? 1.0 : -1.0, 0.0, 0.0);
  }
  return vec3(0.0, 0.0, mazeLevel(vec2(p.x, edgeZ - 0.02)) > mazeLevel(vec2(p.x, edgeZ + 0.02)) ? 1.0 : -1.0);
}
#endif

// For a shape made of boxes: the box nearest a point, as its centre and half its size.
vec4 boxAt(float id, vec2 p) {
#ifdef HAS_FIB
  if (isFib(id)) return vec4(fibBlock(p), ${v2([FIB_HALF, FIB_HALF])});
#endif
#ifdef HAS_LOST
  if (isLost(id)) return vec4(lostBlock(p), ${v2([LOST.half, LOST.half])});
#endif
#ifdef HAS_PLATE
  if (isPlate(id)) return vec4(0.0, 0.0, ${v2([PLATE.half, PLATE.half]).slice(5, -1)});
#endif
  return vec4(cellCentre(cellAt(p)), ${v2([BLOCKS.halfX, BLOCKS.halfZ])});
}

float boxHeight(float id, vec2 p) {
#ifdef HAS_MAZE
  if (isMaze(id)) return mazeHeight(p);
#endif
#ifdef HAS_PLATE
  if (isPlate(id)) return plateHeight(p); // a tap changes its pattern instead (surface.js)
#endif
  float lift = tapRise(boxAt(id, p).xy);
#ifdef HAS_FIB
  if (isFib(id)) return fibHeight(p) + lift;
#endif
#ifdef HAS_LOST
  if (isLost(id)) {
    // Only the digits' blocks rise to a tap, never the paper between them.
    float tall = lostHeight(p);
    return tall > 0.001 ? tall + lift : 0.0;
  }
#endif
  return blockHeight(p) + lift;
}

// Half width r1 at y = -half and r2 at y = +half (after Inigo Quilez).
float trapezoid(vec2 p, float r1, float r2, float tall) {
  vec2 k1 = vec2(r2, tall);
  vec2 k2 = vec2(r2 - r1, 2.0 * tall);
  p.x = abs(p.x);
  vec2 ca = vec2(p.x - min(p.x, p.y < 0.0 ? r1 : r2), abs(p.y) - tall);
  vec2 cb = p - k1 + k2 * clamp(dot(k1 - p, k2) / dot(k2, k2), 0.0, 1.0);
  float inside = (cb.x < 0.0 && ca.y < 0.0) ? -1.0 : 1.0;
  return inside * sqrt(min(dot(ca, ca), dot(cb, cb)));
}

float gearOutline(vec2 q, float radius, float teeth, float angle) {
  float r = length(q);
  float reach = radius + ${num(GEARS.tooth)};
  if (r > reach + 0.4) return r - reach;
  float turned = atan(-q.y, q.x) - angle;
  float pitch = 6.2831853 / teeth;
  // The angle from the middle of the nearest tooth.
  float off = (fract(turned / pitch - 0.4 + 0.5) - 0.5) * pitch;
  float root = radius - ${num(GEARS.tooth)};
  float low = root - 0.05;
  float tipHalf = 0.13 * pitch * reach;
  float rootHalf = 0.225 * pitch * root;
  float lowHalf = rootHalf + (rootHalf - tipHalf) * 0.05 / (reach - root);
  float tall = (reach - low) * 0.5;
  float one = trapezoid(vec2(r * sin(off), r * cos(off) - low - tall), lowHalf, tipHalf, tall);
  float body = max(min(r - root, one), ${num(GEARS.bore)} - r);
  // Five windows between the hub and the rim leave five spokes.
  float sector = 6.2831853 / 5.0;
  float fromSpoke = abs(fract((turned - ${num(GEARS.spokeStart)}) / sector + 0.5) - 0.5) * sector;
  float window = max(max(${num(GEARS.windowInner)} - r, r - (radius - ${num(GEARS.rimWidth)})),
    ${num(GEARS.spokeHalf)} - r * sin(min(fromSpoke, 1.5707963)));
  return max(body, -window);
}

float bigGear(vec2 p) {
  return gearOutline(p - ${v2(GEARS.big.at)}, ${num(GEARS.big.radius)}, ${num(GEARS.big.teeth)}, uGears.x);
}

float smallGear(vec2 p) {
  return gearOutline(p - ${v2(GEARS.small.at)}, ${num(GEARS.small.radius)}, ${num(GEARS.small.teeth)}, uGears.y);
}

float gearsOutline(vec2 p) {
  return min(bigGear(p), smallGear(p));
}

// The step up to each gear's hub.
float hubOutline(vec2 p) {
  return min(length(p - ${v2(GEARS.big.at)}), length(p - ${v2(GEARS.small.at)})) - ${num(GEARS.hub)};
}

float outline(float id, vec2 p) {
#ifdef HAS_MAZE
  if (isMaze(id)) return min(wallsDistance(p), botNear(p).x);
#endif
  return isGears(id) ? gearsOutline(p) : boxDistance(p, boxAt(id, p));
}

// The nearest edge of any kind: (distance, the direction leading away from the higher side).
vec3 nearestEdge(float id, vec2 p) {
  const vec2 e = vec2(0.003, 0.0);
  float d = outline(id, p);
  vec2 away;
  if (isGears(id) && d < 0.0 && abs(hubOutline(p)) < -d) {
    d = hubOutline(p);
    away = vec2(hubOutline(p + e.xy) - hubOutline(p - e.xy), hubOutline(p + e.yx) - hubOutline(p - e.yx));
  } else {
    away = vec2(outline(id, p + e.xy) - outline(id, p - e.xy), outline(id, p + e.yx) - outline(id, p - e.yx));
  }
  return vec3(d, away / max(length(away), 0.00001));
}

// 1 inside an edge and 0 outside, either as a clean step or rounded over about a mesh cell.
float within(float d, float soft) {
  return mix(step(d, 0.0), 1.0 - smoothstep(-0.022, 0.022, d), soft);
}

float solidHeight(float id, vec2 p, float soft) {
  float inside = within(outline(id, p), soft);
  if (inside <= 0.0) return 0.0;
  if (!isGears(id)) return inside * boxHeight(id, p);
  return inside * mix(${num(GEARS.bodyTop)}, ${num(GEARS.hubTop)}, within(hubOutline(p), soft));
}
`;

// How settled each end of a move is: 1 at rest, 0 once it is well on its way.
// The two ranges must not overlap: a mesh point can only slide towards one shape at a time.
const settling = /* glsl */ `
float settledFrom(float m) {
  return 1.0 - smoothstep(0.0, 0.48, m);
}

float settledTo(float m) {
  return smoothstep(0.48, 1.0, m);
}
`;

const solidColours = /* glsl */ `
vec3 solidShade(vec3 cap, vec3 side, vec3 deep, vec3 n, float up) {
  float diffuse = clamp(dot(n, normalize(vec3(${SOLID_SUN.map(num).join(', ')}))), 0.0, 1.0);
  float top = smoothstep(0.55, 0.96, n.y);
  vec3 wall = mix(deep, side, smoothstep(0.0, 0.82, diffuse));
  wall *= mix(0.86, 1.0, smoothstep(0.0, 1.0, up));
  return mix(wall, cap * (0.93 + 0.1 * diffuse), top);
}

// 1 where a column or a gear stands (and just around it), 0 on the open paper between them.
// d is the distance to the shape's outline, worked out once for each pixel.
float footprint(float d) {
  return 1.0 - smoothstep(0.015, 0.06, d);
}

// A soft shadow on the paper, falling away from the light.
float contactShadow(float id, vec2 p) {
  if (!isSolid(id)) return 0.0;
  vec2 from = p - vec2(0.11, 0.08);
  float shade = 1.0 - smoothstep(-0.02, 0.2, outline(id, from));
  // On a grid with gaps or growing blocks, a place with next to no block casts next to no shadow.
  if ((isFib(id) || isLost(id) || isMaze(id)) && shade > 0.0) shade *= smoothstep(0.02, 0.24, boxHeight(id, from));
  return shade;
}

// At rest, tops face straight up and walls take their direction from the true outline, so curved
// walls shade smoothly instead of in stripes. While moving, the mesh's own faces are used.
vec3 solidNormal(float id, vec2 p, vec3 face, vec3 soft, float settled) {
  vec3 moving = normalize(mix(face, soft, 0.55));
  if (settled <= 0.0) return moving;
  vec3 exact = vec3(0.0, 1.0, 0.0);
#ifdef HAS_PLATE
  // The plate's top is curved, so its light follows the pattern. Away from its sides that holds
  // even where a face is steep partway through a morph, which would otherwise be lit as a wall.
  bool top = isPlate(id) && (face.y >= 0.8 || boxDistance(p, boxAt(id, p)) < -0.09);
  if (top) {
    vec3 wave = plateAt(p);
    exact = normalize(vec3(-${num(PLATE.relief / 2)} * wave.y, 1.0, -${num(PLATE.relief / 2)} * wave.z));
  }
#else
  const bool top = false;
#endif
  if (face.y < 0.8 && !top) {
#ifdef HAS_MAZE
    if (isMaze(id)) return normalize(mix(moving, mazeFacing(p), settled));
#endif
    if (!isGears(id)) {
      // A box's wall faces straight out along whichever side of the box the pixel is on.
      vec4 box = boxAt(id, p);
      vec2 from = p - box.xy;
      vec2 gap = abs(from) - box.zw;
      exact = gap.x > gap.y ? vec3(sign(from.x), 0.0, 0.0) : vec3(0.0, 0.0, sign(from.y));
    } else {
      vec3 edge = nearestEdge(id, p);
      exact = vec3(edge.y, 0.0, edge.z);
    }
  }
  return normalize(mix(moving, exact, settled));
}

// A thin catch of light round the top edge, like a bevel.
float bevel(float id, vec2 p, float d, float faceUp, float settled) {
  if (settled <= 0.0 || faceUp < 0.8 || d > 0.04) return 0.0;
  float away = abs(d);
  if (isGears(id) && d < 0.0) away = min(away, abs(hubOutline(p)));
  return (1.0 - smoothstep(0.012, 0.04, away)) * settled;
}

// Boxes are paler when low and deeper when tall.
vec3 boxColour(float height, vec3 n, float up) {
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

#ifdef HAS_PLATE
// Teal metal with white sand lying along the lines where the plate stays still.
vec3 plateColour(vec2 p, vec3 n, float up, float faceUp, float d) {
  vec3 cap = mix(${rgb(PALETTE.teal[0])}, ${rgb(PALETTE.nightPale[0])}, uNight);
  vec3 side = mix(${rgb(PALETTE.teal[1])}, ${rgb(PALETTE.nightPale[1])}, uNight);
  vec3 deep = mix(${rgb(PALETTE.teal[2])}, ${rgb(PALETTE.nightPale[2])}, uNight);
  vec3 metal = solidShade(cap, side, deep, n, up);
  // Only the plate's own sides go without sand. Judging every steep face would cut the sand off
  // triangle by triangle while the plate is still forming, leaving stair-stepped edges.
  if (faceUp < 0.8 && d > -0.09) return metal;
  vec3 wave = plateAt(p);
  float away = abs(wave.x) / max(length(wave.yz), 2.6);
  float soft = max(fwidth(away), 0.004);
  float sand = 1.0 - smoothstep(0.032 - soft, 0.032 + soft, away);
  return mix(metal, mix(vec3(1.0), vec3(0.8, 1.0, 0.95), uNight), sand);
}
#endif

#ifdef HAS_MAZE
// Pale walls, and two robots that can be told apart. Where two blocks share a square the colour
// shifts smoothly from one to the other as their heights cross.
vec3 mazeColour(vec2 p, vec3 n, float up) {
  float first = 0.0;
  float second = 0.0;
  for (int k = 0; k < 4; k++) {
    if (uBot[k].z < 0.001 || boxDistance(p, botBox(k)) > 0.07) continue;
    float weight = pow(uBot[k].z, 4.0);
    if (uBot[k].w < 0.5) first += weight;
    else second += weight;
  }
  if (first + second <= 0.0) {
    return solidShade(mix(${rgb(PALETTE.pale[0])}, ${rgb(PALETTE.nightWall[0])}, uNight),
      mix(${rgb(PALETTE.pale[1])}, ${rgb(PALETTE.nightWall[1])}, uNight),
      mix(${rgb(PALETTE.pale[2])}, ${rgb(PALETTE.nightWall[2])}, uNight), n, up);
  }
  float other = second / (first + second);
  vec3 cap = mix(mix(${rgb(PALETTE.teal[0])}, ${rgb(0x17695c)}, other), mix(${rgb(PALETTE.nightFrost[0])}, ${rgb(PALETTE.nightTeal[0])}, other), uNight);
  vec3 side = mix(mix(${rgb(PALETTE.teal[1])}, ${rgb(0x10564b)}, other), mix(${rgb(PALETTE.nightFrost[1])}, ${rgb(PALETTE.nightTeal[1])}, other), uNight);
  vec3 deep = mix(mix(${rgb(PALETTE.teal[2])}, ${rgb(0x073a32)}, other), mix(${rgb(PALETTE.nightFrost[2])}, ${rgb(PALETTE.nightTeal[2])}, other), uNight);
  // Once they meet they turn one shared colour.
  cap = mix(cap, mix(${rgb(PALETTE.teal[0])}, ${rgb(PALETTE.nightDeep[0])}, uNight), uMet);
  side = mix(side, mix(${rgb(PALETTE.teal[1])}, ${rgb(PALETTE.nightDeep[1])}, uNight), uMet);
  deep = mix(deep, mix(${rgb(PALETTE.teal[2])}, ${rgb(PALETTE.nightDeep[2])}, uNight), uMet);
  return solidShade(cap, side, deep, n, up);
}
#endif

vec3 gearsColour(vec2 p, vec3 n, float up) {
  // A point belongs to whichever gear's own outline it is closer to. Judging by the gears'
  // circles instead paints the tips of meshing teeth in the other gear's colour.
  float small = step(smallGear(p), bigGear(p));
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

// 10. A spiral wave (mathematics): three arms winding out of a middle peak, turning as they run
// outwards. It levels off towards the rim.
float swirlShape(vec2 p, float t) {
  vec2 q = p * vec2(0.98, 1.12);
  float r = length(q);
  float around = atan(q.y, q.x + 0.00001);
  // The arms die away to nothing at the middle, so nothing turns sharply there.
  float near = r * r / (r * r + 0.45);
  float reach = near * sqrt(near) * exp(-pow(r / 2.6, 4.0));
  float peak = (2.02 + 0.12 * sin(1.7 * t)) * exp(-r * r / 0.36);
  float arms = 0.8 * reach * sin(4.0 * r - 3.0 * around - 2.0 * t);
  return 0.64 + peak + arms;
}

// 6. A monkey saddle, z = x^3 - 3xy^2 (r^3 cos 3a in polar form), turning slowly. It levels off
// towards the rim, so the sheet never ends in a torn edge.
float saddleShape(vec2 p, float t) {
  vec2 q = p * vec2(1.0, 1.08) / 1.75;
  float s = length(q);
  float around = atan(q.y, q.x + 0.00001) - t * 0.2;
  return 1.12 + 1.06 * s * s * s * exp(1.5 * (1.0 - s * s)) * cos(3.0 * around);
}

// The mountains never change, so they are worked out once into a texture.
float bakedHeight(vec2 p) {
  vec4 t = texture2D(uPeaks, p / (uHalf * 2.0) + 0.5);
  return t.r + t.a;
}

// p is where the vertex ends up and grid is where it started: which side of an edge a vertex is
// on is decided from where it started. settled sharpens the blocks and gears.
float shapeHeight(float id, vec2 p, vec2 grid, float t, float settled) {
  if (isPeaks(id)) return bakedHeight(p);
  if (id < 1.5) return wavesShape(p, t);
  if (id < 2.5) return plotShape(p);
  if (isSaddle(id)) return saddleShape(p, t);
  if (isSwirl(id)) return swirlShape(p, t);
#ifdef SOLIDS
  if (isSolid(id)) return solidHeight(id, grid, 1.0 - settled);
#endif
  return 0.0;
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
uniform float uReach; // how close to an edge a vertex must be to slide onto it
uniform vec2 uCell; // the mesh spacing
uniform vec2 uGears; // the gears' angles
varying float vWave;
varying vec3 vPos;
varying vec3 vNormalW;
varying float vH;
varying float vM;
varying float vRise;

${noise}
${kinds}
${settling}
#ifdef SOLIDS
${solidShapes}
#endif
${shapes}

// The morph sweeps across from left to right instead of moving everything at once.
float morphAt(vec2 p) {
  float lag = (p.x + 5.0) / 10.0;
  return smoothstep(0.0, 1.0, clamp(uMix * 1.55 - lag * 0.55, 0.0, 1.0));
}

// The height of the moving surface at p. settledA and settledB sharpen the shape being left and
// the one being entered.
float heightAt(vec2 p, vec2 grid, float m, float settledA, float settledB) {
  float h;
  if (m <= 0.0) h = shapeHeight(uFrom, p, grid, uTime, settledA);
  else if (m >= 1.0) h = shapeHeight(uTo, p, grid, uTime, settledB);
  else h = mix(shapeHeight(uFrom, p, grid, uTime, settledA), shapeHeight(uTo, p, grid, uTime, settledB), m);
  // The opening: the range grows out of the grid, middle first.
  float rise = clamp(uRise * 1.5 - abs(p.x) * 0.095, 0.0, 1.0);
  return h * (1.0 - pow(1.0 - rise, 3.0));
}

float softHeight(vec2 p) {
  return heightAt(p, p, morphAt(p), 0.0, 0.0);
}

#ifdef SOLIDS
// The point at this radius and angle on a gear that has turned by 'angle'.
vec2 onGear(float radius, float turned, float angle) {
  return radius * vec2(cos(turned + angle), -sin(turned + angle));
}

// The corner nearest q: either of a tooth, or of an opening between two spokes.
vec2 gearCorner(vec2 q, float radius, float teeth, float angle) {
  float r = length(q);
  float turned = atan(-q.y, q.x) - angle;
  if (r > radius - ${num(GEARS.rimWidth / 2)} - 0.04) {
    float pitch = 6.2831853 / teeth;
    float middle = (floor(turned / pitch - 0.4 + 0.5) + 0.4) * pitch;
    bool atTip = r > radius;
    float up = atTip ? radius + ${num(GEARS.tooth)} : radius - ${num(GEARS.tooth)};
    float across = (atTip ? 0.13 : 0.225) * pitch * up * (turned < middle ? -1.0 : 1.0);
    if (!atTip) up = sqrt(up * up - across * across);
    return onGear(length(vec2(up, across)), middle + atan(across, up), angle);
  }
  float sector = 6.2831853 / 5.0;
  float spoke = ${num(GEARS.spokeStart)} + floor((turned - ${num(GEARS.spokeStart)}) / sector + 0.5) * sector;
  float ring = r < (${num(GEARS.windowInner)} + radius - ${num(GEARS.rimWidth)}) * 0.5 ? ${num(GEARS.windowInner)} : radius - ${num(GEARS.rimWidth)};
  return onGear(ring, spoke + asin(${num(GEARS.spokeHalf)} / ring) * (turned < spoke ? -1.0 : 1.0), angle);
}

// Slides a vertex that is close to an edge onto it. Neighbours on both sides land on the same
// line, one up and one down, so the wall between them stands straight and follows the true shape.
vec2 ontoEdge(float id, vec2 p) {
#ifdef HAS_MAZE
  if (isMaze(id)) return mazeSnap(p, uCell * 1.02);
#endif
  if (!isGears(id)) {
    // Boxes line up with the mesh, so each direction snaps by itself and corners are exact.
    vec4 box = boxAt(id, p);
    vec2 from = p - box.xy;
    vec2 gap = abs(from) - box.zw;
    vec2 near = uCell * 1.02;
    if (gap.x > near.x || gap.y > near.y) return p;
    if (abs(gap.x) <= near.x) p.x = box.x + sign(from.x) * box.z;
    if (abs(gap.y) <= near.y) p.y = box.y + sign(from.y) * box.w;
    return p;
  }
  // Most points are nowhere near an edge, and can stop here without working out a direction.
  float d = outline(id, p);
  if (abs(d) > uReach && !(d < 0.0 && abs(hubOutline(p)) <= uReach)) return p;
  // Where two teeth nearly meet there is only room for one point between them. It goes to the
  // middle, so each gear's wall comes down on its own side instead of one reaching across.
  if (d > 0.0) {
    float a = bigGear(p);
    float b = smallGear(p);
    if (a < uReach && b < uReach) return p + nearestEdge(id, p).yz * abs(a - b) * 0.5;
  }
  // Points near a corner go exactly to it. Otherwise corners would change shape from frame to
  // frame as the gears turn through the mesh, and their edges would shimmer.
  bool second = abs(smallGear(p)) < abs(bigGear(p));
  vec2 axle = second ? ${v2(GEARS.small.at)} : ${v2(GEARS.big.at)};
  vec2 corner = axle + (second
    ? gearCorner(p - axle, ${num(GEARS.small.radius)}, ${num(GEARS.small.teeth)}, uGears.y)
    : gearCorner(p - axle, ${num(GEARS.big.radius)}, ${num(GEARS.big.teeth)}, uGears.x));
  if (distance(p, corner) < uReach * 1.2) return corner;
  vec3 edge = nearestEdge(id, p);
  if (abs(edge.x) > uReach) return p;
  vec2 moved = p - edge.yz * edge.x;
  // A second step lands it properly where two edges meet.
  vec3 again = nearestEdge(id, moved);
  return abs(again.x) < uReach ? moved - again.yz * again.x : moved;
}
#endif

void main() {
  vec2 grid = position.xz;
  float m = morphAt(grid);
  float settledA = isSolid(uFrom) ? settledFrom(m) : 0.0;
  float settledB = isSolid(uTo) ? settledTo(m) : 0.0;
  vec2 p = grid;
#ifdef SOLIDS
  if (settledA > 0.0) p = mix(grid, ontoEdge(uFrom, grid), settledA);
  else if (settledB > 0.0) p = mix(grid, ontoEdge(uTo, grid), settledB);
#endif
  float h = heightAt(p, grid, m, settledA, settledB);
  // A column or gear at rest is lit from its outlines, so its vertex normals aren't needed.
  if ((isSolid(uFrom) && m <= 0.0) || (isSolid(uTo) && m >= 1.0)) {
    vNormalW = vec3(0.0, 1.0, 0.0);
  } else {
    float e = uStep;
    float hx = softHeight(p + vec2(e, 0.0)) - softHeight(p - vec2(e, 0.0));
    float hz = softHeight(p + vec2(0.0, e)) - softHeight(p - vec2(0.0, e));
    vNormalW = normalize(vec3(-hx, 2.0 * e, -hz));
  }
  vH = h;
  // The rings spreading out from where the surface has been tapped.
  float wave = ringsAt(p, 0.24);
  // Solid shapes don't bend: block shapes lift whole blocks instead (tapRise).
  if (isSolid(m < 0.5 ? uFrom : uTo)) wave = 0.0;
  vWave = wave;
  h += wave * 0.3;
  vM = m;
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
uniform float uRingTint; // less than 1 when many rings crowd the surface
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

// By moonlight, against the logo's night sky. The shades stay on the logo's green side of blue
// and keep their colour as they darken, so nothing turns grey.
const vec3 N_SNOW = vec3(0.91, 0.99, 0.975);
const vec3 N_SNOW_MID = vec3(0.52, 0.79, 0.78);
const vec3 N_SNOW_SHADE = vec3(0.1, 0.31, 0.35);
const vec3 N_TEAL_MID = vec3(0.07, 0.52, 0.44);
const vec3 N_TEAL_DEEP = vec3(0.012, 0.23, 0.195);
const vec3 N_DEEP = vec3(0.035, 0.34, 0.29);
const vec3 N_CREST = vec3(0.73, 0.99, 0.92);
uniform vec3 uAir; // the page colour behind the canvas at night (surface.js reads it)
const vec3 N_GRID = vec3(0.33, 0.8, 0.72);

${kinds}
${settling}
#ifdef SOLIDS
${solidShapes}
${solidColours}
#endif

// (height, left-face share, spurs and rock)
vec3 peaksAt(vec2 p) {
  vec4 t = texture2D(uPeaks, p / (uHalf * 2.0) + 0.5);
  return vec3(t.r + t.a, t.g, t.b);
}

// Height plus spurs and rock texture, for lighting only. Moonlight shows a little less of it.
float rockAt(vec2 p) {
  vec3 t = peaksAt(p);
  return t.x + t.z * mix(1.0, 0.3, uNight);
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

  // Three stops: mixing straight from the shade to white passes through grey.
  vec3 moonSnow = mix(N_SNOW_SHADE, N_SNOW_MID, smoothstep(-0.08, 0.62, diffuse));
  moonSnow = mix(moonSnow, N_SNOW, smoothstep(0.5, 1.1, diffuse));
  moonSnow *= mix(0.82, 1.03, smoothstep(0.05, 2.35, here.x));
  // A second, faint light catches the slopes that face away from the moon.
  moonSnow += vec3(0.02, 0.085, 0.085) * smoothstep(0.35, 0.95, dot(n, normalize(vec3(0.85, 0.32, -0.3))));
  vec3 moonTeal = mix(N_TEAL_DEEP, N_TEAL_MID, smoothstep(-0.14, 0.55, diffuse));
  moonTeal = mix(moonTeal, TEAL, smoothstep(0.52, 0.94, diffuse));
  moonTeal *= mix(0.84, 1.02, smoothstep(0.05, 2.0, here.x));
  snow = mix(snow, moonSnow, uNight);
  teal = mix(teal, moonTeal, uNight);

  // Sharpen the teal edge to about one screen pixel.
  float face = clamp((here.y - 0.5) / max(fwidth(here.y), 0.002) + 0.5, 0.0, 1.0);
  vec3 col = mix(snow, teal, face);
  return col * (1.0 + max(cavity, -0.5) * 0.06);
}

// For a smooth shape: the heights where its colour starts to turn teal and is fully teal, and
// how much higher it takes to reach the deepest tone.
vec3 smoothRange(float id) {
  if (id < 1.5) return vec3(0.18, 0.98, 0.3);
  // The saddle's level rim stays pale, like the curve's, so its soft edge doesn't look smudged.
  if (isSaddle(id)) return vec3(0.9, 1.9, 0.34);
  if (isSwirl(id)) return vec3(0.46, 1.86, 0.68);
  return vec3(0.28, 2.2, 0.75);
}

vec3 shapeColor(float id, vec3 n, vec3 flatN, float h, vec2 p, float exact, float settled, float d) {
  if (isPeaks(id)) return mountainColor(p, n, exact);
  vec3 light = normalize(vec3(0.55, 0.78, 0.42));
  if (isSmooth(id)) {
    float diffuse = clamp(dot(n, light), 0.0, 1.0);
    vec3 range = smoothRange(id);
    float rise = smoothstep(range.x, range.y, h);
    float top = smoothstep(range.y, range.y + range.z, h);
    float lit = smoothstep(0.08, 0.92, diffuse);
    vec3 base = mix(mix(vec3(0.965, 0.988, 0.988), TEAL, rise), TEAL_MID, top);
    vec3 day = mix(base * vec3(0.60, 0.76, 0.77), base * 1.045, lit);
    // At night the low parts are the page itself, so the sheet has no hazy edge. Slopes there
    // catch a little teal light or fall into shadow. Higher up the colour turns rich teal first
    // and only then bright, which keeps the middle tones from going grey.
    float steep = clamp((1.0 - n.y) * 2.4, 0.0, 1.0);
    vec3 low = uAir + vec3(0.012, 0.2, 0.17) * steep * smoothstep(0.3, 1.0, diffuse)
      - uAir * 0.55 * steep * (1.0 - smoothstep(0.1, 0.62, diffuse));
    // The spiral's arms stand much lower than its middle peak, so at night they brighten sooner,
    // to match the waves shown just before it.
    float glow = isSwirl(id) ? smoothstep(range.x, 1.4, h) : rise;
    vec3 tone = mix(mix(N_DEEP, TEAL * 0.96, smoothstep(0.34, 1.0, glow)), N_CREST, top);
    vec3 moon = mix(low, tone * mix(vec3(0.46, 0.56, 0.56), vec3(1.07), lit), smoothstep(0.03, 0.62, glow));
    return mix(day, moon, uNight);
  }
  // Blocks and gears: flat paper takes the page's own colour, so it never flashes in a morph.
  // A wall is part of the solid right down to the paper.
  vec3 paperColour = mix(SNOW, uAir, uNight);
#ifndef SOLIDS
  return paperColour;
#else
  // A steep face this close to an outline is a wall, and walls are solid all the way across.
  float covered = max(footprint(d), (1.0 - smoothstep(0.55, 0.85, flatN.y)) * (1.0 - smoothstep(0.06, 0.09, d)));
  if (covered <= 0.0) return paperColour;
  vec3 normal = solidNormal(id, p, flatN, n, settled);
  // Lower staircases and the 404 spread their colours further, so each step and the wave show.
  float deepen = isFib(id) ? 1.55 : isLost(id) ? 1.75 : 1.0;
  vec3 solid = isGears(id) ? gearsColour(p, normal, h) : boxColour(boxHeight(id, p) * deepen, normal, h);
#ifdef HAS_PLATE
  if (isPlate(id)) solid = plateColour(p, normal, h, flatN.y, d);
#endif
#ifdef HAS_MAZE
  if (isMaze(id)) solid = mazeColour(p, normal, h);
#endif
  solid += 0.075 * bevel(id, p, d, flatN.y, settled);
  float raised = max(smoothstep(0.01, 0.07, h), 1.0 - smoothstep(0.55, 0.85, flatN.y));
  return mix(paperColour, solid, raised * covered);
#endif
}

// Shapes drawn on graph paper: only the raised parts are solid.
float onPaper(float id) {
  return isSmooth(id) ? 0.0 : 1.0;
}

void main() {
  vec3 n = normalize(vNormalW);

  // The mesh's own face directions, used for the walls of the columns and gears.
  vec3 flatN = normalize(cross(dFdx(vPos), dFdy(vPos)));
  if (flatN.y < 0.0) flatN = -flatN;
  float settledA = isSolid(uFrom) ? settledFrom(vM) : 0.0;
  float settledB = isSolid(uTo) ? settledTo(vM) : 0.0;

  // How far this pixel is from the outline of each end of the move, if it has one.
#ifdef SOLIDS
  float edgeA = isSolid(uFrom) ? outline(uFrom, vPos.xz) : 1.0;
  float edgeB = isSolid(uTo) ? (uTo == uFrom ? edgeA : outline(uTo, vPos.xz)) : 1.0;
#else
  float edgeA = 1.0;
  float edgeB = 1.0;
#endif

  // Per-pixel mountain detail only holds while the surface really is the mountains.
  float risen = smoothstep(0.9, 1.0, vRise);
  vec3 colFrom = shapeColor(uFrom, n, flatN, vH, vPos.xz, (1.0 - smoothstep(0.0, 0.3, vM)) * risen, settledA, edgeA);
  vec3 colTo = vM > 0.0
    ? shapeColor(uTo, n, flatN, vH, vPos.xz, smoothstep(0.7, 1.0, vM) * risen, settledB, edgeB)
    : colFrom;
  vec3 col = mix(colFrom, colTo, vM);

  // Plot lines every quarter unit, held to about one screen pixel.
  vec2 coord = vPos.xz / 0.25;
  vec2 g = abs(fract(coord - 0.5) - 0.5) / max(fwidth(coord), vec2(0.0001));
  float line = 1.0 - clamp(min(g.x, g.y), 0.0, 1.0);

  float paper = mix(onPaper(uFrom), onPaper(uTo), vM);
#ifdef SOLIDS
  float standing = mix(footprint(edgeA), footprint(edgeB), vM);
#else
  float standing = 0.0;
#endif
  float wall = (1.0 - smoothstep(0.55, 0.85, flatN.y)) * standing;
  float ground = (1.0 - smoothstep(0.012, 0.075, vH)) * paper * (1.0 - wall);
  // At night the mountains' feet fade into the paper. Painting them a fixed dark colour left a
  // band along the bottom wherever the page behind was any lighter.
  float footing = mix(1.0 - step(0.5, uFrom), 1.0 - step(0.5, uTo), vM) * uNight;
  ground = max(ground, footing * (1.0 - smoothstep(0.0, 0.52, vH)));
  // Between a smooth shape and a solid, what is left of the smooth one goes back to see-through
  // graph paper while it is still a little raised. Otherwise the last of it sweeps off as a
  // solid grey smudge.
  if (isSmooth(uFrom) != isSmooth(uTo) && !isPeaks(uFrom) && !isPeaks(uTo)) {
    float going = isSmooth(uFrom) ? vM : 1.0 - vM;
    ground = max(ground, smoothstep(0.38, 0.84, going) * (1.0 - standing) * (1.0 - wall) * (1.0 - smoothstep(0.2, 0.84, vH)));
  }

  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  vec3 lineCol = mix(lum < 0.62 ? vec3(1.0) : GRID, N_GRID, uNight);
  float lineStrength = mix(lum < 0.62 ? 0.24 : 0.17, 0.2, uNight);
  // No plot lines across the mountain faces, where they would read as scratches, or on the
  // raised parts of the columns and gears.
  float mountain = mix(1.0 - step(0.5, uFrom), 1.0 - step(0.5, uTo), vM);
  float blocky = standing * max(smoothstep(0.012, 0.075, vH), wall);
  lineStrength *= (1.0 - mountain) * (1.0 - blocky);
  col = mix(col, lineCol, line * lineStrength);

  // Soft shade where slopes meet the paper, and a little air towards the back.
  col *= mix(1.0, mix(0.93, 1.0, smoothstep(0.0, 0.5, vH)), paper * (1.0 - blocky));
  col = mix(col, mix(vec3(1.0), uAir, uNight), smoothstep(-0.9, -3.0, vPos.z) * mix(0.42, 0.55, uNight) * (1.0 - blocky));

  // The sheet fades out at its edges, but solid columns and gears stay whole.
  float edge = 1.0 - smoothstep(0.74, 1.0, length(vPos.xz / uHalf));
  edge = mix(edge, 1.0, max(mountain * (1.0 - ground), blocky));
  float inked = line * mix(0.2, 0.17, uNight);
  float alpha = mix(1.0, inked, ground);
  // During a morph, large areas are only partly paper. There, colour and see-through have to be
  // blended together: mixing them one at a time leaves a dim wash of the grid's dark colour.
  bool resting = uFrom == uTo || vM <= 0.0 || vM >= 1.0;
  float share = resting && footing <= 0.0 ? ground : ground * inked / max(alpha, 0.0001);
  col = mix(col, mix(GRID, N_GRID, uNight), share);
  // Where the columns and gears stand on the paper, they cast a soft shadow.
  float shade = 0.0;
#ifdef SOLIDS
  if (ground > 0.0) {
    if (vM < 0.5 && settledA > 0.0) shade = ground * settledA * contactShadow(uFrom, vPos.xz);
    else if (vM >= 0.5 && settledB > 0.0) shade = ground * settledB * contactShadow(uTo, vPos.xz);
  }
#endif
  col = mix(col, mix(vec3(0.02, 0.16, 0.15), vec3(0.0, 0.02, 0.03), uNight), shade);
  alpha = max(alpha, shade * mix(0.15, 0.34, uNight));
  // The ripple lights up as it passes, most visibly on the graph paper.
  // At night a faint wash of the pale crest colour looks grey, so crowded rings turn the logo's
  // teal instead.
  vec3 nightRing = mix(TEAL, N_CREST, uRingTint * uRingTint * uRingTint);
  col = mix(col, mix(TEAL_MID, nightRing, uNight), clamp(vWave * 1.4, 0.0, 0.85) * uRingTint);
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

// The food at the end of the story: each part's own colour, in the same light.
export const foodVertex = /* glsl */ `
attribute vec3 tint;
varying vec3 vTint;
varying vec3 vNormalW;
void main() {
  vTint = tint;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const foodFragment = /* glsl */ `
uniform float uNight;
varying vec3 vTint;
varying vec3 vNormalW;
void main() {
  vec3 n = normalize(vNormalW);
  float d = clamp(dot(n, normalize(vec3(0.3, 0.75, 0.62))), 0.0, 1.0);
  float light = mix(0.66, 1.05, smoothstep(0.02, 0.9, d));
  float shine = pow(clamp(dot(n, normalize(vec3(-0.35, 0.45, 0.82))), 0.0, 1.0), 26.0) * 0.16;
  vec3 col = vTint * mix(light, light * 0.94, uNight) + shine;
  gl_FragColor = vec4(min(col, 1.0), 1.0);
}
`;
