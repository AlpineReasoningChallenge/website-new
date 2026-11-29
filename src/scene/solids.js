// The two shapes with upright walls: Pascal's triangle and the gears. A height surface can't
// draw a clean wall, so once it has morphed into one of these, a real bevelled solid takes over
// (see the handover in surface.js).

import {
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Path,
  PlaneGeometry,
  Shape,
  ShaderMaterial,
  Vector2,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { solidVertex, solidFragment, shadowVertex, shadowFragment } from './shaders.js';
import { BLOCKS, GEARS, PALETTE, SOLID_SUN } from './layout.js';

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// Colours for the lit top, the lit side and the shaded side, by day and by night.
const colour = (hex) => new Vector3(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);
const look = (name) => PALETTE[name].map(colour);

const mixInto = (target, a, b, t) => target.copy(a).lerp(b, clamp01(t));
const smooth = (lo, hi, v) => {
  const t = clamp01((v - lo) / (hi - lo));
  return t * t * (3 - 2 * t);
};

function solidMaterial() {
  return new ShaderMaterial({
    vertexShader: solidVertex,
    fragmentShader: solidFragment,
    transparent: true,
    uniforms: {
      uOpacity: { value: 1 },
      uCap: { value: new Vector3() },
      uSide: { value: new Vector3() },
      uDeep: { value: new Vector3() },
      uSun: { value: new Vector3(...SOLID_SUN).normalize() },
    },
  });
}

// A soft patch of shade where a solid stands on the paper.
function blockShadow(geometry, half) {
  const material = new ShaderMaterial({
    vertexShader: shadowVertex,
    fragmentShader: shadowFragment,
    uniforms: { uHalf: { value: half }, uStrength: { value: 0 } },
    transparent: true,
    depthWrite: false,
  });
  const mesh = new Mesh(geometry, material);
  mesh.renderOrder = 1;
  return mesh;
}

function choose(n, k) {
  let c = 1;
  for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i;
  return c;
}

// Pascal's triangle, rows 0 to 6. Each column's height is its number.
function blocks() {
  const group = new Group();
  const items = [];
  const depth = BLOCKS.halfZ * 2;
  for (let n = 0; n <= 6; n++) {
    for (let k = 0; k <= n; k++) {
      const height = BLOCKS.base + choose(n, k) * BLOCKS.unit;
      const geometry = new RoundedBoxGeometry(BLOCKS.halfX * 2, height, depth, 3, BLOCKS.corner);
      geometry.translate(0, height / 2, 0);
      const mesh = new Mesh(geometry, solidMaterial());
      mesh.position.set((k - n / 2) * BLOCKS.spacingX, 0, BLOCKS.backZ + n * BLOCKS.spacingZ);
      const patch = blockShadow(
        new PlaneGeometry(BLOCKS.halfX * 2 + 0.48, depth + 0.48).rotateX(-Math.PI / 2),
        new Vector2(BLOCKS.halfX, BLOCKS.halfZ),
      );
      patch.position.set(mesh.position.x + 0.06, 0.004, mesh.position.z + 0.04);
      mesh.renderOrder = 1.5; // after the surface and the shadows, so it fades in over them
      group.add(patch, mesh);
      items.push({ mesh, patch, height });
    }
  }
  return {
    group,
    paint(night) {
      const [pale, teal, deep] = (night ? ['nightPale', 'nightTeal', 'nightDeep'] : ['pale', 'teal', 'deep']).map(look);
      for (const { mesh, height } of items) {
        ['uCap', 'uSide', 'uDeep'].forEach((name, i) => {
          const target = mesh.material.uniforms[name].value;
          mixInto(target, pale[i], teal[i], smooth(0.35, 1.35, height));
          mixInto(target, target, deep[i], smooth(1.7, 2.6, height));
        });
      }
    },
    /** shown: 0 to 1 as the solid takes over. A ripple lifts each column as it passes. */
    update(shown, angles, ripple) {
      for (const { mesh, patch } of items) {
        const age = ripple.z;
        const front = (Math.hypot(mesh.position.x - ripple.x, mesh.position.z - ripple.y) - age * 3.4) / 0.3;
        const wave = age < 2.6 ? Math.exp(-front * front - age * 1.25) : 0;
        mesh.position.y = wave * 0.3;
        mesh.visible = patch.visible = shown > 0.004;
        mesh.material.uniforms.uOpacity.value = shown;
        patch.material.uniforms.uStrength.value = shown;
      }
    },
  };
}

// The outline of one spur gear. Tooth tips are centred 0.4 of the way through each pitch, and the
// gaps 0.9 of the way, which the meshing below relies on.
function gearOutline(radius, teeth) {
  const shape = new Shape();
  const pitch = (Math.PI * 2) / teeth;
  const tip = radius + GEARS.tooth;
  const root = radius - GEARS.tooth;
  const at = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
  shape.moveTo(...at(root, 0.17 * pitch));
  for (let i = 0; i < teeth; i++) {
    const a = i * pitch;
    shape.lineTo(...at(tip, a + 0.28 * pitch));
    shape.absarc(0, 0, tip, a + 0.28 * pitch, a + 0.52 * pitch, false);
    shape.lineTo(...at(root, a + 0.63 * pitch));
    shape.absarc(0, 0, root, a + 0.63 * pitch, a + 1.17 * pitch, false);
  }
  return shape;
}

function ring(outer, inner) {
  const shape = new Shape();
  shape.absarc(0, 0, outer, 0, Math.PI * 2, false);
  const hole = new Path();
  hole.absarc(0, 0, inner, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  return shape;
}

function extrude(shape, depth) {
  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.028,
    bevelSegments: 3,
    curveSegments: 40,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0.035, 0);
  return geometry;
}

function gear({ radius, teeth }) {
  const shape = gearOutline(radius, teeth);
  const bore = new Path();
  bore.absarc(0, 0, GEARS.bore, 0, Math.PI * 2, true);
  shape.holes.push(bore);
  // Five windows between the hub and the rim leave five spokes.
  const inner = GEARS.windowInner;
  const outer = radius - GEARS.rimWidth;
  for (let i = 0; i < 5; i++) {
    const start = (i / 5) * Math.PI * 2 + GEARS.spokeStart;
    const end = start + (Math.PI * 2) / 5;
    const gapIn = GEARS.spokeHalf / inner;
    const gapOut = GEARS.spokeHalf / outer;
    const hole = new Path();
    hole.absarc(0, 0, outer, start + gapOut, end - gapOut, false);
    hole.absarc(0, 0, inner, end - gapIn, start + gapIn, true);
    hole.closePath();
    shape.holes.push(hole);
  }
  const material = solidMaterial();
  // The bevel adds 0.035 above and below the extruded depth.
  const body = extrude(shape, GEARS.bodyTop - 0.07);
  const wheel = new Group();
  wheel.add(new Mesh(body, material));
  wheel.add(new Mesh(extrude(ring(GEARS.hub, GEARS.bore), GEARS.hubTop - 0.07), material));
  for (const mesh of wheel.children) mesh.renderOrder = 1.5;
  // The shadow is the gear's own outline, laid flat on the paper and nudged away from the light.
  const cast = new Mesh(
    body,
    new MeshBasicMaterial({ color: 0x052a27, transparent: true, opacity: 0, depthWrite: false }),
  );
  cast.scale.y = 0.004;
  cast.renderOrder = 1;
  return { wheel, material, cast };
}

// 18 teeth driving 12.
function gears() {
  const group = new Group();
  const parts = [gear(GEARS.big), gear(GEARS.small)];
  [GEARS.big, GEARS.small].forEach(({ at: [x, z] }, i) => {
    parts[i].wheel.position.set(x, 0, z);
    parts[i].cast.position.set(x + 0.13, 0.002, z + 0.1);
    group.add(parts[i].cast, parts[i].wheel);
  });
  return {
    group,
    paint(night) {
      const looks = (night ? ['nightTeal', 'nightFrost'] : ['teal', 'frost']).map(look);
      parts.forEach((part, i) => {
        ['uCap', 'uSide', 'uDeep'].forEach((name, j) => part.material.uniforms[name].value.copy(looks[i][j]));
      });
    },
    update(shown, angles) {
      group.visible = shown > 0.004;
      parts.forEach((part, i) => {
        part.wheel.rotation.y = part.cast.rotation.y = angles[i];
        part.material.uniforms.uOpacity.value = shown;
        part.cast.material.opacity = 0.11 * shown;
      });
    },
  };
}

/** Keyed by shape id: 3 is Pascal's triangle, 4 is the gears. */
export function createSolids() {
  return { 3: blocks(), 4: gears() };
}
