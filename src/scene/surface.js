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
import { createSolids } from './solids.js';
import { gearAngles } from './layout.js';

const HALF_X = 5.1;
const HALF_Z = 3.0;
const FOV = 24;
// The first and last tenth of a move to or from the blocks or gears swaps the crisp solid for
// the surface's own copy of it, which is what does the morphing.
const HANDOVER = 0.1;

// How the camera looks at each shape. el: height angle, yaw: turn, fit: the box kept in frame,
// frame: the share of the width and height over which the sheet fades out at the canvas edges.
const VIEWS = {
  peaks: { id: 0, el: 0.15, yaw: 0, target: [0.05, 2.19, 0], fit: [9.5, 6.14], sway: 0, frame: [0.035, 0.025] },
  waves: { id: 1, el: 0.66, yaw: -0.24, target: [0, 0.35, 0], fit: [9.4, 5.4], sway: 0.1, frame: [0.11, 0.08] },
  plot: { id: 2, el: 0.46, yaw: 0.5, target: [0, 0.85, 0], fit: [8.9, 5.3], sway: 0.2, frame: [0.11, 0.08] },
  blocks: { id: 3, el: 0.62, yaw: 0.46, target: [0.1, 0.5, 0.42], fit: [8.7, 5.8], sway: 0.11, frame: [0.08, 0.06] },
  gears: { id: 4, el: 0.9, yaw: 0, target: [0, 0.2, 0], fit: [7.8, 5.0], sway: 0.05, frame: [0.08, 0.06] },
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);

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

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ sequence?: string[], intro?: boolean, reduced?: boolean, still?: boolean, night?: boolean,
 *           onReady?: () => void, onFail?: () => void, tilt?: HTMLElement | null }} options
 * Throws if this device can't draw the surface. onFail reports a later failure; either way the
 * caller shows the still picture instead.
 */
export function createSurface(canvas, options = {}) {
  const { sequence = ['peaks'], intro = false, reduced = false, still = false, onReady, onFail, tilt = null } = options;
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
  const cols = light ? 170 : 300;
  const rows = light ? 104 : 180;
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
    uSun: { value: new Vector3(-0.52, 0.66, 0.54) },
    uRipple: { value: new Vector3(0, 0, 99) },
    uPixels: { value: new Vector2(1, 1) },
    uMargin: { value: new Vector2(...VIEWS[sequence[0]].frame) },
    uCopy: { value: new Vector2(1, 1) },
    uInset: { value: new Vector2(0, 0) },
    uGears: { value: new Vector2(0, 0) },
    uFrom: { value: VIEWS[sequence[0]].id },
    uTo: { value: VIEWS[sequence[0]].id },
    uMix: { value: 0 },
    uTime: { value: still ? 1.2 : 0 },
    uRise: { value: intro && !reduced ? 0 : 1 },
    uStep: { value: ((2 * HALF_X) / cols) * 0.55 },
    uHalf: { value: new Vector2(HALF_X, HALF_Z) },
  };
  const surface = new Mesh(
    gridGeometry(cols, rows),
    new ShaderMaterial({ vertexShader: surfaceVertex, fragmentShader: surfaceFragment, uniforms, transparent: true }),
  );
  surface.frustumCulled = false;
  scene.add(surface);

  const star = starMesh();
  const arc = arcMesh();
  const glow = starGlow();
  star.renderOrder = arc.renderOrder = 2;
  star.material.uniforms.uNight.value = arc.material.uniforms.uNight.value = night ? 1 : 0;
  scene.add(glow, star, arc);

  // Only build the solids a surface will actually show.
  const wanted = new Set(sequence.map((name) => VIEWS[name].id));
  const solids = createSolids();
  for (const [id, solid] of Object.entries(solids)) {
    if (!wanted.has(Number(id))) {
      delete solids[id];
      continue;
    }
    solid.paint(night);
    scene.add(solid.group);
  }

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
  let rippleAt = -1e9;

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

    // The handover is a cross-fade with both at full height, so it reads as the shape coming into
    // focus. Leaving blocks or gears: the surface's copy appears inside the solid, the solid fades
    // out, and the copy morphs. Arriving: the copy finishes morphing, the solid fades in around
    // it, and the copy is dropped.
    const moving = a !== b;
    const leaves = moving && a.id >= 3;
    const enters = moving && b.id >= 3;
    const from = leaves ? HANDOVER : 0;
    const to = enters ? 1 - HANDOVER : 1;
    uniforms.uMix.value = clamp((t - from) / (to - from), 0, 1);
    // The copy only comes and goes while the solid is fully opaque around it.
    const edge = HANDOVER * 0.2;
    const solidA = a.id >= 3 ? (moving ? 1 - ease(clamp((t - edge) / (HANDOVER - edge), 0, 1)) : 1) : 0;
    const solidB = enters ? ease(clamp((t - (1 - HANDOVER)) / (HANDOVER - edge), 0, 1)) : 0;
    uniforms.uCopy.value.set(
      a.id >= 3 ? (moving && t > 0 ? clamp(t / edge, 0, 1) : 0) : 1,
      b.id >= 3 ? (moving && t < 1 ? clamp((1 - t) / edge, 0, 1) : 0) : 1,
    );
    // Shrink the copy by about a mesh cell while the solid is around it.
    const inset = Math.max(0.045, ((2 * HALF_X) / cols) * 0.9);
    uniforms.uInset.value.set(clamp(solidA * 2, 0, 1) * inset, clamp(solidB * 2, 0, 1) * inset);

    // The opening: the range rises, then the star shoots in and leaves its arc behind it.
    const opening = intro && !reduced && !still;
    const rise = opening ? clamp(time / 1.5, 0, 1) : 1;
    uniforms.uRise.value = rise;
    const entrance = opening ? clamp((time - 0.85) / 1.35, 0, 1) : 1;
    const landed = opening ? clamp((time - 2.2) / 0.5, 0, 1) : 1;

    // The sun (the moon at night) follows the pointer a little, and swings as the page scrolls.
    const drift = reduced || still ? 0 : Math.sin(time * 0.21) * 0.07;
    uniforms.uSun.value.set(-0.52 + pointer.x * 0.62 + lift * 0.7 + drift, 0.66 - pointer.y * 0.2, 0.54);
    uniforms.uRipple.value.z = (now - rippleAt) / 1000;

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
    // A small flash as it settles into place.
    const ping = landed > 0 && landed < 1 ? Math.sin(landed * Math.PI) : 0;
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

    for (const [key, solid] of Object.entries(solids)) {
      const id = Number(key);
      solid.update(a.id === id ? solidA : b.id === id ? solidB : 0, angles, uniforms.uRipple.value);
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
    uniforms.uRipple.value.x = clamp(camera.position.x + ray.x * reach, -HALF_X, HALF_X);
    uniforms.uRipple.value.y = clamp(camera.position.z + ray.z * reach, -HALF_Z, HALF_Z);
    rippleAt = performance.now();
    request();
  };
  canvas.addEventListener('click', onTap);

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
      uniforms.uNight.value = star.material.uniforms.uNight.value = arc.material.uniforms.uNight.value = night ? 1 : 0;
      for (const solid of Object.values(solids)) solid.paint(night);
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
      renderer.dispose();
    },
  };
}
