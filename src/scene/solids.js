// The two shapes with upright walls: Pascal's triangle and the gears. A height surface can't
// draw a clean wall, so these are real bevelled solids that rise out of the flat graph paper.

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

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

// Colours for the lit top, the lit side and the shaded side, by day and by night.
const rgb = (hex) => new Vector3(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);
const PALE = [rgb(0xdcf5ef), rgb(0x84d3c4), rgb(0x1f8f7d)];
const TEAL = [rgb(0x52d5bf), rgb(0x2bae99), rgb(0x0c6b5c)];
const DEEP = [rgb(0x24ae97), rgb(0x1e9884), rgb(0x085a4d)];
const FROST = [rgb(0xcdf1ea), rgb(0x5fc3b1), rgb(0x147565)];
const NIGHT_PALE = [rgb(0x2b5961), rgb(0x1d4048), rgb(0x0d242c)];
const NIGHT_TEAL = [rgb(0x52d5bf), rgb(0x1f8d7b), rgb(0x0a4a42)];
const NIGHT_DEEP = [rgb(0x8cebd8), rgb(0x2cae98), rgb(0x0c5c50)];
const NIGHT_FROST = [rgb(0xbfd8dc), rgb(0x537f8a), rgb(0x1c3c47)];

const mixInto = (target, a, b, t) => target.copy(a).lerp(b, clamp01(t));
const smooth = (lo, hi, v) => {
  const t = clamp01((v - lo) / (hi - lo));
  return t * t * (3 - 2 * t);
};

function solidMaterial() {
  return new ShaderMaterial({
    vertexShader: solidVertex,
    fragmentShader: solidFragment,
    uniforms: {
      uCap: { value: new Vector3() },
      uSide: { value: new Vector3() },
      uDeep: { value: new Vector3() },
      uSun: { value: new Vector3(0.55, 0.78, 0.42).normalize() },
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
  for (let n = 0; n <= 6; n++) {
    for (let k = 0; k <= n; k++) {
      const value = choose(n, k);
      const height = 0.2 + value * 0.118;
      const geometry = new RoundedBoxGeometry(0.72, height, 0.47, 3, 0.04);
      geometry.translate(0, height / 2, 0);
      const mesh = new Mesh(geometry, solidMaterial());
      mesh.position.set((k - n / 2) * 0.98, 0, -1.98 + n * 0.66);
      const patch = blockShadow(new PlaneGeometry(1.2, 0.95).rotateX(-Math.PI / 2), new Vector2(0.36, 0.235));
      patch.position.set(mesh.position.x + 0.06, 0.004, mesh.position.z + 0.04);
      group.add(patch, mesh);
      items.push({ mesh, patch, row: n, height });
    }
  }
  return {
    group,
    paint(night) {
      const [pale, teal, deep] = night ? [NIGHT_PALE, NIGHT_TEAL, NIGHT_DEEP] : [PALE, TEAL, DEEP];
      for (const { mesh, height } of items) {
        ['uCap', 'uSide', 'uDeep'].forEach((name, i) => {
          const colour = mesh.material.uniforms[name].value;
          mixInto(colour, pale[i], teal[i], smooth(0.35, 1.35, height));
          mixInto(colour, colour, deep[i], smooth(1.7, 2.6, height));
        });
      }
    },
    /** Rows rise one after another as the shape arrives. A ripple lifts each as it passes. */
    update(presence, time, ripple) {
      for (const { mesh, patch, row } of items) {
        const grow = easeOut(clamp01(presence * 1.85 - row * 0.14));
        const age = ripple.z;
        const front = (Math.hypot(mesh.position.x - ripple.x, mesh.position.z - ripple.y) - age * 3.4) / 0.3;
        const wave = age < 2.6 ? Math.exp(-front * front - age * 1.25) : 0;
        mesh.position.y = wave * 0.3;
        mesh.visible = patch.visible = grow > 0.004;
        mesh.scale.y = Math.max(grow, 0.001);
        patch.material.uniforms.uStrength.value = grow;
      }
    },
  };
}

// The outline of one spur gear. Tooth tips are centred 0.4 of the way through each pitch, and the
// gaps 0.9 of the way, which the meshing below relies on.
function gearOutline(radius, teeth) {
  const shape = new Shape();
  const pitch = (Math.PI * 2) / teeth;
  const tip = radius + 0.11;
  const root = radius - 0.11;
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

function gear(radius, teeth) {
  const shape = gearOutline(radius, teeth);
  const bore = new Path();
  bore.absarc(0, 0, 0.21, 0, Math.PI * 2, true);
  shape.holes.push(bore);
  // Five windows between the hub and the rim leave five spokes.
  const inner = 0.56;
  const outer = radius - 0.34;
  for (let i = 0; i < 5; i++) {
    const start = (i / 5) * Math.PI * 2 + 0.31;
    const end = start + (Math.PI * 2) / 5;
    const gapIn = 0.095 / inner;
    const gapOut = 0.095 / outer;
    const hole = new Path();
    hole.absarc(0, 0, outer, start + gapOut, end - gapOut, false);
    hole.absarc(0, 0, inner, end - gapIn, start + gapIn, true);
    hole.closePath();
    shape.holes.push(hole);
  }
  const material = solidMaterial();
  const body = extrude(shape, 0.36);
  const wheel = new Group();
  wheel.add(new Mesh(body, material));
  wheel.add(new Mesh(extrude(ring(0.45, 0.21), 0.56), material));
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
  const big = gear(1.72, 18);
  const small = gear(1.14, 12);
  const reach = 2.87; // the two pitch circles just touch
  const turn = -0.07; // the line between the axles, measured on the paper
  const bigAt = [-1.2, 0.1];
  const smallAt = [bigAt[0] + reach * Math.cos(turn), bigAt[1] + reach * Math.sin(turn)];
  for (const [part, [x, z]] of [[big, bigAt], [small, smallAt]]) {
    part.wheel.position.set(x, 0, z);
    part.cast.position.set(x + 0.13, 0.002, z + 0.1);
    group.add(part.cast, part.wheel);
  }
  const contact = -turn; // the same line, seen in the flat outline's own coordinates
  const pitch1 = (Math.PI * 2) / 18;
  const pitch2 = (Math.PI * 2) / 12;
  return {
    group,
    paint(night) {
      const looks = night ? [NIGHT_TEAL, NIGHT_FROST] : [TEAL, FROST];
      [big, small].forEach((part, i) => {
        ['uCap', 'uSide', 'uDeep'].forEach((name, j) => part.material.uniforms[name].value.copy(looks[i][j]));
      });
    },
    update(presence, time) {
      const grow = easeOut(clamp01(presence * 1.2));
      group.visible = grow > 0.004;
      const angle = time * 0.4 + (1 - grow) * 1.4;
      big.wheel.rotation.y = angle;
      // Where a tooth of one meets the line between the axles, the other shows a gap.
      small.wheel.rotation.y = contact + Math.PI - 0.9 * pitch2 + (contact - angle - 0.4 * pitch1) * 1.5;
      for (const part of [big, small]) {
        part.wheel.scale.set(1, Math.max(grow, 0.001), 1);
        part.cast.rotation.y = part.wheel.rotation.y;
        part.cast.material.opacity = 0.11 * grow;
      }
    },
  };
}

/** Keyed by shape id: 3 is Pascal's triangle, 4 is the gears. */
export function createSolids() {
  return { 3: blocks(), 4: gears() };
}
