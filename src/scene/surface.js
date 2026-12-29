// The morphing surface: ARC's mountain range, drawn as a surface plot, that turns into other
// things ARC students work on. One mesh; the heights are computed in the vertex shader.

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  ExtrudeGeometry,
  FloatType,
  HalfFloatType,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Shape,
  Sprite,
  SpriteMaterial,
  TubeGeometry,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import {
  surfaceVertex,
  surfaceFragment,
  bakeVertex,
  bakeFragment,
  accentVertex,
  accentFragment,
} from './shaders.js';
import { createFeast } from './food.js';
import { FIB, gearAngles, MAZE, mazeCentre, mazeSolve, mazeStep, PLATE, RIPPLES, spiralAt } from './layout.js';

const HALF_X = 5.1;
const HALF_Z = 3.0;
const FOV = 24;

// How the camera looks at each shape. el: height angle, yaw: turn, fit: the box kept in frame,
// frame: the share of the width and height over which the sheet fades out at the canvas edges.
const VIEWS = {
  peaks: { id: 0, el: 0.15, yaw: 0, target: [0.05, 2.19, 0], fit: [9.5, 6.14], sway: 0, frame: [0.035, 0.025] },
  waves: { id: 1, el: 0.66, yaw: -0.24, target: [0, 0.35, 0], fit: [9.4, 5.4], sway: 0.1, frame: [0.11, 0.08] },
  plot: { id: 2, el: 0.46, yaw: 0.5, target: [0, 0.85, 0], fit: [8.9, 5.3], sway: 0.2, frame: [0.11, 0.08] },
  blocks: { id: 3, solid: true, el: 0.62, yaw: 0.46, target: [0.1, 0.5, 0.42], fit: [8.7, 5.8], sway: 0.11, frame: [0.08, 0.06] },
  gears: { id: 4, solid: true, el: 0.9, yaw: 0, target: [0, 0.2, 0], fit: [7.8, 5.0], sway: 0.05, frame: [0.08, 0.06] },
  fib: { id: 5, solid: true, el: 0.74, yaw: -0.38, target: [0, 0.45, 0.35], fit: [9.9, 6.53], sway: 0.07, frame: [0.08, 0.06] },
  swirl: { id: 10, el: 0.56, yaw: 0.46, target: [0, 0.82, 0], fit: [8.9, 5.3], sway: 0.18, frame: [0.11, 0.08] },
  saddle: { id: 6, el: 0.6, yaw: 0.36, target: [0, 0.85, 0], fit: [8.6, 5.3], sway: 0.14, frame: [0.11, 0.08] },
  plate: { id: 7, solid: true, el: 0.82, yaw: 0.5, target: [0.5, 0.8, 0.75], fit: [8.4, 5.38], sway: 0.1, frame: [0.08, 0.06] },
  maze: { id: 9, solid: true, el: 0.94, yaw: -0.24, target: [-0.05, 1, 0.55], fit: [10.3, 6.59], sway: 0.07, frame: [0.08, 0.06] },
  lost: { id: 8, solid: true, el: 1.0, yaw: -0.1, target: [0, 0.25, 0.1], fit: [9.5, 5.5], sway: 0.09, frame: [0.08, 0.06] },
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);

// The Fibonacci staircase at a moment. When it opens, the squares grow in the order of the
// numbers. Then, over and over, the star flies up the spiral: each square lifts as it passes, and
// the line it draws stays a while before fading. finished shows it complete, for still pictures.
const FIB_START = 2.3;
const FIB_CYCLE = 9;
const FIB_END = 6.7; // the wave carries on past the middle until it has died away
function fibState(time, growing, finished) {
  const n = FIB.length;
  const lap = finished || time < FIB_START ? null : ((time - FIB_START) / FIB_CYCLE) % 1;
  // How far the wave has travelled; the star and the line it draws stop at the middle.
  const wave = lap === null ? 0 : FIB_END * ease(clamp(lap / 0.62, 0, 1));
  const along = finished ? n : Math.min(n, wave);
  const strength = finished ? 1 : lap === null ? 0 : 1 - ease(clamp((lap - 0.86) / 0.14, 0, 1));
  const lifting = lap === null ? 0 : ease(clamp(lap / 0.08, 0, 1)) * (1 - ease(clamp((lap - 0.55) / 0.12, 0, 1)));
  const clock = growing ? time : 100;
  const shine = finished ? 1 : lap === null ? 0 : ease(clamp(lap / 0.05, 0, 1)) * (1 - ease(clamp((lap - 0.86) / 0.08, 0, 1)));
  return { wave, along, lifting, clock, strength, shine };
}

/** The height that clears the blocks, a distance along the spiral. Each square's stretch climbs
 *  to the next square's step by the time it gets there, as one smooth curve with no kinks. */
function fibClear(state, s) {
  const last = FIB.length - 1;
  // The star only sets off once every block has grown, so the full heights will do.
  const at = (k) => FIB[clamp(k, 0, last)].height;
  const i = Math.min(last, Math.max(0, Math.floor(s)));
  const u = clamp(s - i, 0, 1);
  // A Catmull-Rom curve through the height at the start of each square.
  const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  const step =
    0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u);
  // A block rises by how far along the spiral its own middle is, which can be half a square away
  // from the line passing over it. So the line stays fully raised that far either side of the wave.
  const apart = Math.max(0, Math.abs(state.wave - s) - 0.45);
  return step + 0.36 * state.lifting * Math.exp(-((apart / 0.4) ** 2)) + 0.19;
}

/** How strong a ring still is at an age, and how high rings can pile up: as ringsAt in shaders.js. */
function ringStrength(age) {
  const fading = clamp((age - RIPPLES.fadeFrom) / (RIPPLES.life - RIPPLES.fadeFrom), 0, 1);
  return Math.exp(-age * RIPPLES.decay) * (1 - ease(fading));
}
const capRings = (sum) => (sum <= 1 ? sum : 1 + RIPPLES.room * (1 - Math.exp(-(sum - 1) / RIPPLES.room)));

/** Room for the line and star while tapped rings of blocks pass under them. rings: (x, z, age). */
function tapLift(rings, x, z) {
  let sum = 0;
  for (const ring of rings ?? []) {
    // A block's middle can be this far from a point over its corner.
    const apart = Math.max(0, Math.abs(Math.hypot(x - ring.x, z - ring.y) - ring.z * RIPPLES.speed) - 0.4);
    sum += Math.exp(-((apart / 0.4) ** 2)) * ringStrength(ring.z);
  }
  return 0.3 * capRings(sum);
}

// The plate holds each pattern for a while, then eases into the next. A tap moves it on at once.
const PLATE_HOLD = 3;
const PLATE_CHANGE = 1.5;
function plateState(time) {
  const span = PLATE_HOLD + PLATE_CHANGE;
  const turn = Math.floor(time / span);
  const mix = ease(clamp((time - turn * span - PLATE_HOLD) / PLATE_CHANGE, 0, 1));
  const count = PLATE.patterns.length;
  return { from: PLATE.patterns[turn % count], to: PLATE.patterns[(turn + 1) % count], mix };
}

// The maze plays the 2026 robot puzzle: the two robots rise in opposite corners, follow the
// shortest list of moves that brings them together, then sink and start again from the other
// corners.
const MAZE_APPEAR = 0.7;
const MAZE_WAIT = 0.9;
const MAZE_MOVE = 0.64;
const MAZE_GLIDE = 0.44;
const MAZE_MET = 2.4;
const MAZE_LEAVE = 0.6;
function mazePuzzles() {
  return MAZE.starts.map((start) => {
    const steps = [start];
    for (const move of mazeSolve(...start)) steps.push(steps.at(-1).map((robot) => mazeStep(robot, move)));
    const play = MAZE_APPEAR + MAZE_WAIT + (steps.length - 1) * MAZE_MOVE;
    return { steps, play, length: play + MAZE_MET + MAZE_LEAVE };
  });
}

/** The four robot blocks at a moment, as [x, z, height, which robot], and how far they have met. */
function mazeState(puzzles, time) {
  let t = time % puzzles.reduce((sum, puzzle) => sum + puzzle.length, 0);
  let which = 0;
  while (t >= puzzles[which].length) t -= puzzles[which++].length;
  const { steps, play, length } = puzzles[which];
  const H = MAZE.robotTop;
  const blocks = [];
  const place = (square, height, robot) => blocks.push([...mazeCentre(square), height, robot]);
  const last = steps.at(-1);
  let met = 0;
  if (t < MAZE_APPEAR + MAZE_WAIT) {
    const up = ease(clamp(t / MAZE_APPEAR, 0, 1));
    for (let r = 0; r < 2; r++) {
      place(steps[0][r], H * up, r);
      place(steps[0][r], 0, r);
    }
  } else if (t < play) {
    const moving = t - MAZE_APPEAR - MAZE_WAIT;
    const k = Math.min(steps.length - 2, Math.floor(moving / MAZE_MOVE));
    const u = ease(clamp((moving - k * MAZE_MOVE) / MAZE_GLIDE, 0, 1));
    for (let r = 0; r < 2; r++) {
      const from = steps[k][r];
      const to = steps[k + 1][r];
      if (from[0] === to[0] && from[1] === to[1]) {
        // A wall is in the way: a small hop on the spot shows it tried.
        place(from, H + 0.12 * Math.sin(Math.PI * u), r);
        place(from, 0, r);
      } else {
        place(from, H * (1 - u), r);
        place(to, H * u, r);
      }
    }
  } else {
    // Together: one taller block, which then sinks away before the next start.
    const since = t - play;
    met = ease(clamp(since / 0.5, 0, 1));
    const gone = ease(clamp((t - (length - MAZE_LEAVE)) / MAZE_LEAVE, 0, 1));
    const height = lerp(H, MAZE.metTop, met) * (1 - gone);
    for (let r = 0; r < 2; r++) {
      place(last[r], height, r);
      place(last[r], 0, r);
    }
  }
  const star = t < play ? 0 : met * (1 - ease(clamp((t - (length - MAZE_LEAVE)) / (MAZE_LEAVE * 0.6), 0, 1)));
  return { blocks, met, star, meet: mazeCentre(last[0]) };
}

// The line the star draws up the spiral: a tube like the logo's arc, thin where it began and
// fuller towards the star. Its points are moved each frame to ride over the blocks.
function fibTrail() {
  const segments = 220;
  const radial = 10;
  const geometry = new BufferGeometry();
  const positions = new Float32Array((segments + 1) * (radial + 1) * 3);
  const normals = new Float32Array(positions.length);
  const index = [];
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j;
      const b = a + radial + 1;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
  geometry.setIndex(index);
  const mesh = new Mesh(geometry, accentMaterial());
  mesh.frustumCulled = false;
  const point = new Vector3();
  const ahead = new Vector3();
  const tangent = new Vector3();
  const side = new Vector3();
  const lift = new Vector3();
  const UP = new Vector3(0, 1, 0);
  const onSpiral = (state, s, into) => {
    const [x, z] = spiralAt(s);
    return into.set(x, fibClear(state, s) + tapLift(state.rings, x, z), z);
  };
  mesh.userData.shape = (state) => {
    const reach = Math.max(0.001, state.along);
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const s = reach * t;
      onSpiral(state, s, point);
      onSpiral(state, Math.min(FIB.length, s + 0.01), ahead);
      if (ahead.distanceToSquared(point) < 1e-10) onSpiral(state, s - 0.01, ahead).sub(point).negate().add(point);
      tangent.subVectors(ahead, point).normalize();
      side.crossVectors(tangent, UP).normalize();
      lift.crossVectors(side, tangent);
      // Pointed at both ends, thickening towards the star.
      const radius = 0.05 * (0.42 + 0.58 * t) * Math.min(1, t * 22) * Math.min(1, (1 - t) * 30 + 0.2);
      for (let j = 0; j <= radial; j++) {
        const turn = (j / radial) * Math.PI * 2;
        const n = (i * (radial + 1) + j) * 3;
        const nx = Math.cos(turn) * side.x + Math.sin(turn) * lift.x;
        const ny = Math.cos(turn) * side.y + Math.sin(turn) * lift.y;
        const nz = Math.cos(turn) * side.z + Math.sin(turn) * lift.z;
        normals[n] = nx;
        normals[n + 1] = ny;
        normals[n + 2] = nz;
        positions[n] = point.x + nx * radius;
        positions[n + 1] = point.y + ny * radius;
        positions[n + 2] = point.z + nz * radius;
      }
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.normal.needsUpdate = true;
  };
  return mesh;
}

function gridGeometry(cols, rows) {
  const positions = new Float32Array((cols + 1) * (rows + 1) * 3);
  let p = 0;
  // Rows run from the back to the front, so the see-through edges blend in the right order.
  for (let j = 0; j <= rows; j++) {
    const z = -HALF_Z + (2 * HALF_Z * j) / rows;
    for (let i = 0; i <= cols; i++) {
      positions[p++] = -HALF_X + (2 * HALF_X * i) / cols;
      positions[p++] = 0;
      positions[p++] = z;
    }
  }
  const index = new Uint32Array(cols * rows * 6);
  let k = 0;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i;
      const b = a + cols + 1;
      index.set([a, b, a + 1, b, b + 1, a + 1], k);
      k += 6;
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setIndex(new BufferAttribute(index, 1));
  return geometry;
}

// Draws the mountains' heights once into a texture, so each frame only has to read them.
function peaksBaker(renderer, width, height) {
  const precise = renderer.extensions.has('EXT_color_buffer_float') && renderer.extensions.has('OES_texture_float_linear');
  const target = new WebGLRenderTarget(width, height, {
    type: precise ? FloatType : HalfFloatType,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    depthBuffer: false,
  });
  const material = new ShaderMaterial({
    vertexShader: bakeVertex,
    fragmentShader: bakeFragment,
    uniforms: { uHalf: { value: new Vector2(HALF_X, HALF_Z) } },
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const stage = new Scene().add(quad);
  const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    texture: target.texture,
    texel: new Vector2((2 * HALF_X) / width, (2 * HALF_Z) / height),
    /** False if this device can't draw into the texture, or the summit didn't come out. */
    bake() {
      renderer.setRenderTarget(target);
      renderer.render(stage, flat);
      const gl = renderer.getContext();
      let good = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      renderer.setRenderTarget(null);
      if (good && precise) {
        const summit = new Float32Array(4);
        // The middle summit, at x = -0.14, z = 0.
        const column = Math.floor(((HALF_X - 0.14) / (2 * HALF_X)) * width);
        renderer.readRenderTargetPixels(target, column, Math.floor(height / 2), 1, 1, summit);
        good = summit[0] > 1;
      }
      return good;
    },
    dispose() {
      target.dispose();
      material.dispose();
      quad.geometry.dispose();
    },
  };
}

function accentMaterial() {
  return new ShaderMaterial({
    vertexShader: accentVertex,
    fragmentShader: accentFragment,
    uniforms: { uOpacity: { value: 1 }, uNight: { value: 0 } },
    transparent: true,
  });
}

// At night the star carries a soft halo.
function starGlow() {
  const art = document.createElement('canvas');
  art.width = art.height = 128;
  const pen = art.getContext('2d');
  const fade = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, 'rgba(160, 255, 232, 0.75)');
  fade.addColorStop(0.18, 'rgba(100, 226, 202, 0.3)');
  fade.addColorStop(1, 'rgba(82, 213, 191, 0)');
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 128, 128);
  const sprite = new Sprite(
    new SpriteMaterial({ map: new CanvasTexture(art), transparent: true, depthWrite: false, blending: AdditiveBlending }),
  );
  sprite.renderOrder = 1;
  return sprite;
}

// The logo's four-point sparkle.
function starMesh() {
  const s = new Shape();
  const k = 0.13;
  s.moveTo(0, 1.08);
  s.quadraticCurveTo(k, k, 0.82, 0);
  s.quadraticCurveTo(k, -k, 0, -1.08);
  s.quadraticCurveTo(-k, -k, -0.82, 0);
  s.quadraticCurveTo(-k, k, 0, 1.08);
  const geometry = new ExtrudeGeometry(s, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.045,
    bevelSegments: 3,
    curveSegments: 18,
  });
  geometry.center();
  return new Mesh(geometry, accentMaterial());
}

// The logo's arc, traced from the mark. It thins towards the far end like a star's trail.
function arcMesh() {
  const curve = new CatmullRomCurve3(
    [
      [-2.5, 3.66],
      [-1.74, 4.37],
      [-0.6, 4.81],
      [0.56, 4.97],
      [1.72, 4.83],
      [2.82, 4.36],
    ].map(([x, y]) => new Vector3(x, y, 0.05)),
  );
  const segments = 140;
  const radial = 10;
  const radius = 0.062;
  const geometry = new TubeGeometry(curve, segments, radius, radial, false);
  const position = geometry.attributes.position;
  const centre = new Vector3();
  const v = new Vector3();
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPointAt(t, centre);
    const head = 0.45 + 0.55 * Math.sin((Math.min(1, t / 0.07) * Math.PI) / 2);
    const tail = 0.18 + 0.82 * Math.sqrt(Math.min(1, (1 - t) / 0.22));
    const taper = (1 - 0.42 * t) * head * tail;
    for (let j = 0; j <= radial; j++) {
      const n = i * (radial + 1) + j;
      v.fromBufferAttribute(position, n).sub(centre).multiplyScalar(taper).add(centre);
      position.setXYZ(n, v.x, v.y, v.z);
    }
  }
  const mesh = new Mesh(geometry, accentMaterial());
  mesh.userData = { segments, perSegment: radial * 6, curve };
  return mesh;
}

// The night colour of the page, for pictures with nothing solid behind them (the stills).
const NIGHT_AIR = [11 / 255, 15 / 255, 16 / 255];

/** The page colour behind an element: the nearest solid background around it. */
function backdropOf(element) {
  for (let node = element.parentElement; node; node = node.parentElement) {
    // With reduced motion every element has a very short transition (motion.css), so right after
    // a theme change the browser would still report the old colour. Switch it off to read.
    const before = node.style.transition;
    node.style.transition = 'none';
    const parts = getComputedStyle(node).backgroundColor.match(/[\d.]+/g);
    node.style.transition = before;
    if (parts && Number(parts[3] ?? 1) > 0.9) return parts.slice(0, 3).map((value) => value / 255);
  }
  return NIGHT_AIR;
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ sequence?: string[], intro?: boolean, reduced?: boolean, still?: boolean, night?: boolean,
 *           feast?: boolean, onReady?: () => void, onFail?: () => void, tilt?: HTMLElement | null }} options
 * Throws if this device can't draw the surface. onFail reports a later failure; either way the
 * caller shows the still picture instead.
 */
export function createSurface(canvas, options = {}) {
  const { sequence = ['peaks'], intro = false, reduced = false, still = false, feast: hasFeast = false, onReady, onFail, tilt = null } = options;
  let night = Boolean(options.night);
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  let broken = false;
  renderer.debug.onShaderError = (gl, program) => {
    broken = true;
    console.warn('3D surface shader failed:', gl.getProgramInfoLog(program));
  };

  const coarse = matchMedia('(pointer: coarse)').matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const light = coarse || small;
  const cols = light ? 204 : 300;
  const rows = light ? 122 : 180;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, light ? 1.6 : 1.8));

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1.5, 0.1, 100);

  const mountains = light ? peaksBaker(renderer, 1024, 600) : peaksBaker(renderer, 1536, 904);
  if (!mountains.bake() || broken) {
    mountains.dispose();
    renderer.dispose();
    throw new Error('This device cannot draw the 3D surface.');
  }

  const uniforms = {
    uPeaks: { value: mountains.texture },
    uTexel: { value: mountains.texel },
    uNight: { value: night ? 1 : 0 },
    uAir: { value: new Vector3(...(night ? backdropOf(canvas) : NIGHT_AIR)) },
    uSun: { value: new Vector3(-0.52, 0.66, 0.54) },
    uRings: { value: Array.from({ length: RIPPLES.count }, () => new Vector3(0, 0, 99)) },
    uRingCount: { value: 0 },
    uRingTint: { value: 1 },
    uPixels: { value: new Vector2(1, 1) },
    uMargin: { value: new Vector2(...VIEWS[sequence[0]].frame) },
    // A cell's diagonal: every mesh edge that crosses an outline has both ends within this.
    uReach: { value: Math.hypot((2 * HALF_X) / cols, (2 * HALF_Z) / rows) * 1.02 },
    uCell: { value: new Vector2((2 * HALF_X) / cols, (2 * HALF_Z) / rows) },
    uGears: { value: new Vector2(0, 0) },
    uFibClock: { value: 100 },
    uLost: { value: new Vector2(100, 1.2) },
    uPlateA: { value: new Vector3(...PLATE.patterns[0]) },
    uPlateB: { value: new Vector3(...PLATE.patterns[1]) },
    uPlateMix: { value: 0 },
    uBot: { value: Array.from({ length: 4 }, () => new Vector4(0, 0, 0, 0)) },
    uMet: { value: 0 },
    uFibWave: { value: new Vector2(0, 0) },
    uFrom: { value: VIEWS[sequence[0]].id },
    uTo: { value: VIEWS[sequence[0]].id },
    uMix: { value: 0 },
    uTime: { value: still ? 1.2 : 0 },
    uRise: { value: intro && !reduced ? 0 : 1 },
    uStep: { value: ((2 * HALF_X) / cols) * 0.55 },
    uHalf: { value: new Vector2(HALF_X, HALF_Z) },
  };
  // Two versions of the same shader, sharing their uniforms. The one for solid shapes also works
  // out their outlines, which is extra work some graphics chips would do for every shape, so it
  // is only used while a solid is on screen. Both only carry the shapes in this sequence.
  const shapeDefines = Object.fromEntries(sequence.map((name) => [`HAS_${name.toUpperCase()}`, 1]));
  const surfaceMaterial = (defines) =>
    new ShaderMaterial({
      vertexShader: surfaceVertex,
      fragmentShader: surfaceFragment,
      uniforms,
      defines: { ...shapeDefines, ...defines },
      transparent: true,
    });
  const plain = surfaceMaterial({});
  const withSolids = sequence.some((name) => VIEWS[name].solid) ? surfaceMaterial({ SOLIDS: 1 }) : null;
  const surface = new Mesh(gridGeometry(cols, rows), withSolids ?? plain);
  surface.frustumCulled = false;
  scene.add(surface);

  const star = starMesh();
  const arc = arcMesh();
  const glow = starGlow();
  star.renderOrder = arc.renderOrder = 2;
  star.material.uniforms.uNight.value = arc.material.uniforms.uNight.value = night ? 1 : 0;
  scene.add(glow, star, arc);
  const trail = sequence.includes('fib') ? fibTrail() : null;
  if (trail) {
    trail.renderOrder = 2;
    trail.material.uniforms.uNight.value = night ? 1 : 0;
    scene.add(trail);
  }

  // The star bursts into free lunch where the range forms again at the end of the story.
  const feast = hasFeast && !still ? createFeast(star) : null;
  let feastClock = 0;
  if (feast) {
    feast.material.uniforms.uNight.value = night ? 1 : 0;
    scene.add(feast.group);
  }

  // Draw once with each version now, then wipe the canvas. A graphics chip can leave part of the
  // work of building a shader until it first draws with it, which would drop a frame mid-scroll.
  if (withSolids) {
    renderer.render(scene, camera);
    surface.material = plain;
  }
  renderer.render(scene, camera);
  renderer.clear();

  let width = 0;
  let height = 0;
  // The shapes being moved through: the whole sequence when scrolling, or just two for a jump.
  let path = sequence;
  let phase = 0;
  let targetPhase = 0;
  let lift = 0;
  let targetLift = 0;
  let started = 0;
  let last = 0;
  let frame = 0;
  let visible = false;
  let ready = false;
  let destroyed = false;
  let lost = false;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const rings = []; // taps still travelling, oldest first: { x, z, born }
  let plateClock = 0;
  let mazeClock = 0;
  const puzzles = sequence.includes('maze') ? mazePuzzles() : null;
  let plateSkip = 0; // extra time still to run through, after a tap

  function resize() {
    const box = canvas.getBoundingClientRect();
    const w = Math.round(box.width);
    const h = Math.round(box.height);
    if (!w || !h || (w === width && h === height)) return;
    width = w;
    height = h;
    renderer.setSize(w, h, false);
    renderer.getDrawingBufferSize(uniforms.uPixels.value);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    request();
  }

  const onCurve = new Vector3();
  const HOME = new Vector3(-2.78, 3.36, 0.1);
  // From beyond the right-hand end, back along the arc, then down into the logo's place.
  function placeStar(flight, bob) {
    const along = clamp(flight / 0.9, 0, 1);
    arc.userData.curve.getPointAt(1 - along, onCurve);
    if (flight < 0.08) {
      const lead = 1 - flight / 0.08;
      onCurve.x += lead * 1.5;
      onCurve.y -= lead * 0.75;
    }
    const settle = ease(clamp((flight - 0.84) / 0.16, 0, 1));
    star.position.set(
      lerp(onCurve.x, HOME.x, settle),
      lerp(onCurve.y, HOME.y, settle) + bob,
      0.1,
    );
  }

  function viewAt(value) {
    const i = clamp(Math.floor(value), 0, path.length - 1);
    const j = Math.min(i + 1, path.length - 1);
    const t = clamp(value - i, 0, 1);
    return { a: VIEWS[path[i]], b: VIEWS[path[j]], t };
  }

  function placeCamera(a, b, t, time) {
    const e = ease(t);
    const tx = lerp(a.target[0], b.target[0], e);
    const ty = lerp(a.target[1], b.target[1], e);
    const tz = lerp(a.target[2], b.target[2], e);
    const fitW = lerp(a.fit[0], b.fit[0], e);
    const fitH = lerp(a.fit[1], b.fit[1], e);
    const tan = Math.tan(((FOV / 2) * Math.PI) / 180);
    const distance = Math.max(fitH / 2 / tan, fitW / 2 / (tan * camera.aspect));
    const sway = reduced || still ? 0 : lerp(a.sway, b.sway, e) * Math.sin(time * 0.32);
    const yaw = lerp(a.yaw, b.yaw, e) + sway + pointer.x * 0.12;
    // Scrolling away from the opening tips the view over, so the flat logo shows its depth.
    const el = clamp(lerp(a.el, b.el, e) + lift * 0.42 + pointer.y * 0.045, 0.03, 1.3);
    camera.position.set(
      tx + distance * Math.sin(yaw) * Math.cos(el),
      ty + distance * Math.sin(el),
      tz + distance * Math.cos(yaw) * Math.cos(el),
    );
    camera.lookAt(tx, ty, tz);
  }

  function draw(now) {
    frame = 0;
    if (destroyed || lost || !width) return;
    if (!started) started = now;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    const time = still ? 1.2 : (now - started) / 1000;
    const follow = reduced || still ? 1 : 1 - Math.exp(-dt * 7);
    phase += (targetPhase - phase) * follow;
    if (Math.abs(targetPhase - phase) < 0.0008) phase = targetPhase;
    lift += (targetLift - lift) * follow;
    pointer.x += (pointer.tx - pointer.x) * (reduced ? 1 : 1 - Math.exp(-dt * 3.5));
    pointer.y += (pointer.ty - pointer.y) * (reduced ? 1 : 1 - Math.exp(-dt * 3.5));

    const { a, b, t } = viewAt(phase);
    uniforms.uFrom.value = a.id;
    uniforms.uTo.value = b.id;
    uniforms.uTime.value = reduced ? 1.2 : time;
    const angles = gearAngles(uniforms.uTime.value);
    uniforms.uGears.value.set(angles[0], angles[1]);

    uniforms.uMix.value = t;
    if (withSolids) surface.material = a.solid || b.solid ? withSolids : plain;

    // The opening: the range rises, then the star shoots in and leaves its arc behind it.
    const opening = intro && !reduced && !still;
    // The staircase and the 404 have their own ways of growing, block by block.
    const rise = opening && sequence[0] !== 'fib' && sequence[0] !== 'lost' ? clamp(time / 1.5, 0, 1) : 1;
    uniforms.uLost.value.set(opening ? time : 100, reduced || still ? 1.2 : time);
    // The plate's clock only runs while it is on screen, so each visit starts on its first pattern.
    if (a !== VIEWS.plate && b !== VIEWS.plate) plateClock = 0;
    else if (!reduced && !still) plateClock += dt + (plateSkip > 0 ? Math.min(plateSkip, dt * 3) : 0);
    plateSkip = Math.max(0, plateSkip - dt * 3);
    const pattern = plateState(reduced || still ? 0 : plateClock);
    uniforms.uPlateA.value.set(...pattern.from);
    uniforms.uPlateB.value.set(...pattern.to);
    uniforms.uPlateMix.value = pattern.mix;
    uniforms.uRise.value = rise;
    const entrance = opening ? clamp((time - 0.85) / 1.35, 0, 1) : 1;
    const landed = opening ? clamp((time - 2.2) / 0.5, 0, 1) : 1;

    // The sun (the moon at night) follows the pointer a little, and swings as the page scrolls.
    const drift = reduced || still ? 0 : Math.sin(time * 0.21) * 0.07;
    uniforms.uSun.value.set(-0.52 + pointer.x * 0.62 + lift * 0.7 + drift, 0.66 - pointer.y * 0.2, 0.54);
    while (rings.length && now - rings[0].born > RIPPLES.life * 1000) rings.shift();
    rings.forEach((ring, i) => uniforms.uRings.value[i].set(ring.x, ring.z, Math.max(0, now - ring.born) / 1000));
    uniforms.uRingCount.value = rings.length;
    // A few rings light up fully as they pass. When many crowd the surface, they light up less, or
    // they would merge into one flat patch of colour.
    const crowd = rings.reduce((sum, ring) => sum + ringStrength(Math.max(0, now - ring.born) / 1000), 0);
    const tint = 1 / (1 + 0.3 * Math.max(0, crowd - 2));
    uniforms.uRingTint.value += (tint - uniforms.uRingTint.value) * (1 - Math.exp(-dt * 8));

    // The maze's clock only runs while it is on screen, so each visit starts with the robots rising.
    let meeting = null;
    if (puzzles) {
      if (a !== VIEWS.maze && b !== VIEWS.maze) mazeClock = 0;
      else if (!reduced && !still) mazeClock += dt;
      // A still picture shows the start: the two robots in opposite corners.
      meeting = mazeState(puzzles, reduced || still ? MAZE_APPEAR : mazeClock);
      meeting.blocks.forEach((block, i) => uniforms.uBot.value[i].set(...block));
      uniforms.uMet.value = meeting.met;
    }

    // The star and arc belong to the peaks and leave when the range turns into something else.
    const mountain = (a.id === 0 ? 1 - ease(clamp(t * 1.8, 0, 1)) : 0) + (b.id === 0 && a.id !== 0 ? ease(clamp((t - 0.45) / 0.55, 0, 1)) : 0);
    const presence = a.id === 0 && b.id === 0 ? 1 : clamp(mountain, 0, 1);
    // The flight also replays whenever the range forms again further down the page.
    const arriving = a.id !== 0 && b.id === 0 ? clamp((t - 0.45) / 0.55, 0, 1) : 1;
    const flight = ease(Math.min(entrance, arriving));
    const shown = flight > 0.001 ? presence : 0;
    star.visible = arc.visible = shown > 0.01;
    star.material.uniforms.uOpacity.value = shown * clamp(flight * 6, 0, 1);
    arc.material.uniforms.uOpacity.value = presence;
    const bob = reduced || still ? 0 : Math.sin(time * 1.3) * 0.045 * flight;
    placeStar(flight, bob);
    // The feast begins as the star lands, and is cleared away once the range has mostly gone.
    if (feast) {
      const there = Math.min(presence, arriving);
      if (there < 0.3) feastClock = 0;
      else if (feastClock > 0 || flight > 0.975) feastClock += reduced ? 99 : Math.max(dt, 0.001);
      feast.group.visible = feastClock > 0;
      if (feast.group.visible) feast.pose(feastClock, ease(clamp((there - 0.3) / 0.5, 0, 1)), star.position);
    }
    // A small flash as it settles into place, and a bigger one as it bursts.
    const burst = feastClock > 0 && feastClock < 0.45 ? Math.sin((feastClock / 0.45) * Math.PI) * 1.6 : 0;
    const ping = Math.max(burst, landed > 0 && landed < 1 ? Math.sin(landed * Math.PI) : 0);
    const pulse = 1 + (reduced || still ? 0 : Math.sin(time * 2.2) * 0.035) + ping * 0.35;
    star.scale.setScalar(0.33 * pulse);
    star.rotation.set(0, pointer.x * 0.5, 0.14 + (1 - flight) * Math.PI * 3);
    // The trail is drawn from its far end back to the star.
    const drawn = Math.floor(clamp(flight / 0.9, 0, 1) * arc.userData.segments);
    arc.geometry.setDrawRange((arc.userData.segments - drawn) * arc.userData.perSegment, drawn * arc.userData.perSegment);
    const flying = Math.sin(Math.PI * flight);
    glow.visible = star.visible && (night || flying > 0.05);
    glow.position.set(star.position.x, star.position.y, star.position.z - 0.05);
    glow.scale.setScalar((2.1 + flying * 0.9) * pulse);
    glow.material.opacity = shown * (night ? 1 : flying * 0.85);

    // The Fibonacci staircase borrows the star, which leads a wave of rising blocks up its spiral.
    const staircase = (a === VIEWS.fib ? 1 - t : 0) + (b === VIEWS.fib && a !== b ? t : 0);
    if (trail) trail.visible = false;
    if (staircase > 0) {
      const state = fibState(time, opening && sequence[0] === 'fib', reduced || still);
      state.rings = uniforms.uRings.value.slice(0, rings.length);
      uniforms.uFibClock.value = state.clock;
      uniforms.uFibWave.value.set(state.wave, state.lifting);
      const there = clamp(staircase * 2 - 1, 0, 1);
      trail.visible = state.along > 0.05 && state.strength * there > 0.01;
      if (trail.visible) {
        trail.userData.shape(state);
        trail.material.uniforms.uOpacity.value = state.strength * there;
      }
      const seen = state.shine * there;
      if (seen > 0.01) {
        const [x, z] = spiralAt(state.along);
        star.position.set(x, fibClear(state, state.along) + tapLift(state.rings, x, z) + 0.1, z);
        star.visible = true;
        star.material.uniforms.uOpacity.value = seen;
        star.scale.setScalar(0.23);
        star.rotation.set(-0.35, 0, reduced || still ? 0.14 : 0.14 - state.along * 1.9);
        glow.visible = night;
        glow.position.set(x, star.position.y, z - 0.05);
        glow.scale.setScalar(1.3);
        glow.material.opacity = seen;
      }
    }

    // When the two robots meet, the logo's star settles over them.
    if (meeting && meeting.star > 0.01) {
      const there = (a === VIEWS.maze ? 1 - t : 0) + (b === VIEWS.maze && a !== b ? t : 0);
      const seen = meeting.star * clamp(there * 2 - 1, 0, 1);
      if (seen > 0.01) {
        const [x, z] = meeting.meet;
        star.position.set(x, MAZE.metTop + 0.42 + Math.sin(time * 3) * 0.035, z);
        star.visible = true;
        star.material.uniforms.uOpacity.value = seen;
        star.scale.setScalar(0.27 * (0.6 + 0.4 * meeting.star));
        star.rotation.set(-0.35, 0, 0.14 + (1 - meeting.star) * 2.4);
        glow.visible = night;
        glow.position.set(x, star.position.y, z - 0.05);
        glow.scale.setScalar(1.5);
        glow.material.opacity = seen;
      }
    }

    uniforms.uMargin.value.set(lerp(a.frame[0], b.frame[0], ease(t)), lerp(a.frame[1], b.frame[1], ease(t)));
    placeCamera(a, b, t, time);
    renderer.render(scene, camera);

    if (broken) {
      destroyed = true;
      onFail?.();
      return;
    }

    if (!ready) {
      ready = true;
      onReady?.();
    }
    if (visible && !reduced && !still) request();
  }

  function request() {
    if (!frame && !destroyed) frame = requestAnimationFrame(draw);
  }

  const resizer = new ResizeObserver(resize);
  resizer.observe(canvas);

  const watcher = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        last = 0;
        request();
      }
    },
    { rootMargin: '80px' },
  );
  watcher.observe(canvas);

  const onPointer = (event) => {
    if (event.pointerType === 'touch') return;
    pointer.tx = clamp((event.clientX / window.innerWidth) * 2 - 1, -1, 1);
    pointer.ty = clamp((event.clientY / window.innerHeight) * 2 - 1, -1, 1);
  };
  if (!reduced && !still) (tilt || window).addEventListener('pointermove', onPointer, { passive: true });

  const ray = new Vector3();
  const onTap = (event) => {
    if (reduced || still || !ready) return;
    const box = canvas.getBoundingClientRect();
    ray.set(((event.clientX - box.left) / box.width) * 2 - 1, -(((event.clientY - box.top) / box.height) * 2 - 1), 0.5);
    ray.unproject(camera).sub(camera.position).normalize();
    // Where that line of sight meets a plane a little above the paper.
    const reach = (0.5 - camera.position.y) / ray.y;
    if (!(reach > 0)) return;
    // A new ring of its own, leaving the earlier ones to carry on.
    rings.push({
      x: clamp(camera.position.x + ray.x * reach, -HALF_X, HALF_X),
      z: clamp(camera.position.z + ray.z * reach, -HALF_Z, HALF_Z),
      born: performance.now(),
    });
    if (rings.length > RIPPLES.count) rings.shift();
    // On the plate, a tap hurries it to the next pattern.
    const into = plateClock % (PLATE_HOLD + PLATE_CHANGE);
    if (into < PLATE_HOLD) plateSkip = PLATE_HOLD - into;
    request();
  };
  canvas.addEventListener('click', onTap);
  // Tapping quickly mustn't select the words beside the picture, as a double click otherwise would.
  const onPress = (event) => {
    if (event.detail > 1) event.preventDefault();
  };
  canvas.addEventListener('mousedown', onPress);

  // Phones drop the 3D context when memory is short. Show the still until it comes back.
  const onLost = (event) => {
    event.preventDefault();
    lost = true;
    ready = false;
    onFail?.();
  };
  canvas.addEventListener('webglcontextlost', onLost);
  const onRestored = () => {
    if (!mountains.bake()) return;
    lost = false;
    request();
  };
  canvas.addEventListener('webglcontextrestored', onRestored);

  resize();
  request();

  return {
    /** Switch between daylight and moonlight. Draws at once, so a theme change is seen whole. */
    setNight(value) {
      night = Boolean(value);
      if (night) uniforms.uAir.value.set(...backdropOf(canvas));
      uniforms.uNight.value = star.material.uniforms.uNight.value = arc.material.uniforms.uNight.value = night ? 1 : 0;
      if (trail) trail.material.uniforms.uNight.value = uniforms.uNight.value;
      if (feast) feast.material.uniforms.uNight.value = uniforms.uNight.value;
      cancelAnimationFrame(frame);
      draw(performance.now());
    },
    /** A position along the sequence; 1.5 is halfway between the second and third shapes. */
    setPhase(value) {
      path = sequence;
      targetPhase = clamp(value, 0, sequence.length - 1);
      request();
    },
    /** Morph straight from the shape on screen to another, without passing through the ones between. */
    morphTo(index) {
      const target = sequence[clamp(index, 0, sequence.length - 1)];
      const showing = path[clamp(Math.round(phase), 0, path.length - 1)];
      if (path[Math.round(targetPhase)] === target) return;
      path = [showing, target];
      phase = 0;
      targetPhase = showing === target ? 0 : 1;
      request();
    },
    /** 0 at rest, 1 once the opening has scrolled away. */
    setLift(value) {
      targetLift = clamp(value, 0, 1);
      request();
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(frame);
      resizer.disconnect();
      watcher.disconnect();
      (tilt || window).removeEventListener('pointermove', onPointer);
      mountains.dispose();
      feast?.dispose();
      renderer.dispose();
    },
  };
}
