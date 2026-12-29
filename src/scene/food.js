// Free lunch. When the star lands at the end of the home page's story, it bursts: pizza, pop,
// chips and cookies fly out, bounce and settle at the foot of the mountains. Everything here follows from
// one clock, so it can be replayed, or shown already settled.
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Shape,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { foodVertex, foodFragment } from './shaders.js';

const COLOURS = {
  crust: '#d99a4e',
  dough: '#efc98a',
  cheese: '#ffd066',
  pepperoni: '#d9503c',
  can: '#2fbfa7',
  cola: '#e2574a',
  label: '#ffffff',
  metal: '#c9d6d8',
  lid: '#aebfc2',
  cookie: '#d79a5b',
  chocolate: '#5b3524',
  bag: '#4b78d1',
  seal: '#3a62b4',
  crisp: '#f6c549',
};

/** Paints a part one colour, ready to be merged with the others. */
function part(geometry, colour) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  flat.deleteAttribute('uv');
  const { r, g, b } = new Color().setStyle(COLOURS[colour], '');
  const count = flat.attributes.position.count;
  flat.setAttribute('tint', new Float32BufferAttribute(Array.from({ length: count }, () => [r, g, b]).flat(), 3));
  return flat;
}

function wedge(radius, half, depth, bevel) {
  const s = new Shape();
  s.moveTo(0, 0);
  s.absarc(0, 0, radius, Math.PI / 2 - half, Math.PI / 2 + half, false);
  s.lineTo(0, 0);
  return new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 14 });
}

// Each one stands upright and faces the front, about one unit tall, centred on the origin.
function pizza() {
  const half = 0.4;
  const crust = new TorusGeometry(0.98, 0.095, 10, 18, half * 2 + 0.1).rotateZ(Math.PI / 2 - half - 0.05).translate(0, 0, 0.07);
  const ends = [-1, 1].map((side) => {
    const turn = Math.PI / 2 + side * (half + 0.05);
    return part(new SphereGeometry(0.095, 10, 8).translate(Math.cos(turn) * 0.98, Math.sin(turn) * 0.98, 0.07), 'crust');
  });
  const topping = (x, y, r) => part(new CylinderGeometry(r, r, 0.05, 18).rotateX(Math.PI / 2).translate(x, y, 0.15), 'pepperoni');
  return mergeGeometries([
    part(wedge(0.96, half, 0.05, 0.02), 'dough'),
    part(wedge(0.9, half - 0.035, 0.05, 0.018).translate(0, 0.045, 0.06), 'cheese'),
    part(crust, 'crust'),
    ...ends,
    topping(-0.13, 0.72, 0.115),
    topping(0.17, 0.6, 0.105),
    topping(-0.02, 0.37, 0.095),
  ]).translate(0, -0.54, -0.06);
}

// The logo's star, for the packaging: no real brands.
function logoStar() {
  const star = new Shape();
  star.moveTo(0, 0.19);
  star.quadraticCurveTo(0.024, 0.024, 0.145, 0);
  star.quadraticCurveTo(0.024, -0.024, 0, -0.19);
  star.quadraticCurveTo(-0.024, -0.024, -0.145, 0);
  star.quadraticCurveTo(-0.024, 0.024, 0, 0.19);
  return new ExtrudeGeometry(star, { depth: 0.02, bevelEnabled: false, curveSegments: 8 });
}

function can(colour) {
  const tube = (top, bottom, height, y, paint) => part(new CylinderGeometry(top, bottom, height, 28).translate(0, y, 0), paint);
  const badge = logoStar();
  return mergeGeometries([
    tube(0.29, 0.24, 0.07, -0.455, 'metal'),
    tube(0.29, 0.29, 0.74, -0.05, colour),
    tube(0.293, 0.293, 0.05, -0.33, 'label'),
    tube(0.293, 0.293, 0.05, 0.25, 'label'),
    tube(0.235, 0.29, 0.09, 0.365, 'metal'),
    tube(0.245, 0.245, 0.03, 0.425, 'metal'),
    tube(0.21, 0.21, 0.012, 0.444, 'lid'),
    part(new BoxGeometry(0.09, 0.02, 0.16).translate(0, 0.458, 0.04), 'metal'),
    // The logo's star on the front and the back.
    part(badge.clone().translate(0, -0.04, 0.283), 'label'),
    part(badge.clone().rotateY(Math.PI).translate(0, -0.04, -0.283), 'label'),
  ]);
}

function cookie() {
  const chip = (x, y, r) => part(new SphereGeometry(r, 9, 7).scale(1, 1, 0.7).translate(x, y, 0.105 - Math.hypot(x, y) * 0.07), 'chocolate');
  return mergeGeometries([
    part(new SphereGeometry(0.45, 26, 16).scale(1, 1, 0.27), 'cookie'),
    chip(-0.16, 0.17, 0.062),
    chip(0.14, 0.2, 0.05),
    chip(0.03, -0.02, 0.066),
    chip(0.24, -0.08, 0.055),
    chip(-0.23, -0.08, 0.05),
    chip(-0.05, -0.25, 0.058),
  ]);
}

/** One potato chip: a thin oval, bent like a saddle. */
function crispShape(width, height, thick) {
  const shape = new SphereGeometry(1, 24, 14).scale(width, height, thick);
  const p = shape.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.9 * p.getX(i) ** 2 - 1.1 * p.getY(i) ** 2);
  shape.computeVertexNormals();
  return shape;
}

const crisp = () => part(crispShape(0.3, 0.23, 0.025), 'crisp');

function chipBag() {
  const width = 0.66;
  const height = 0.84;
  // One puffed side: full in the middle, flat where it is sealed.
  const side = new PlaneGeometry(width, height, 14, 18);
  const p = side.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const across = (p.getX(i) / width) * 2;
    const up = (p.getY(i) / height) * 2;
    p.setZ(i, 0.17 * Math.sqrt(Math.max(0, (1 - across ** 4) * (1 - up ** 4))));
    p.setX(i, p.getX(i) * (0.93 + 0.07 * up ** 2));
  }
  side.computeVertexNormals();
  // The sealed strip, with its zigzag edge.
  const teeth = 11;
  const strip = new Shape();
  strip.moveTo(-width / 2, 0);
  for (let i = 0; i <= teeth * 2; i++) strip.lineTo(-width / 2 + (width * i) / (teeth * 2), i % 2 ? 0.1 : 0.07);
  strip.lineTo(width / 2, 0);
  const seal = new ExtrudeGeometry(strip, { depth: 0.024, bevelEnabled: false }).translate(0, height / 2 - 0.012, -0.012);
  // Both sides carry a white spot with a chip on it, under the logo's star.
  const front = [
    part(side, 'bag'),
    part(new CylinderGeometry(0.2, 0.2, 0.05, 30).rotateX(Math.PI / 2).translate(0, -0.08, 0.155), 'label'),
    part(crispShape(0.145, 0.11, 0.02).translate(0, -0.08, 0.19), 'crisp'),
    part(logoStar().scale(0.62, 0.62, 1).translate(0, 0.235, 0.15), 'label'),
  ];
  return mergeGeometries([
    ...front,
    ...front.map((piece) => piece.clone().rotateY(Math.PI)),
    part(seal, 'seal'),
    part(seal.clone().rotateZ(Math.PI), 'seal'),
  ]);
}

const SIZE = { pizza: 0.62, teal: 0.66, red: 0.66, cookie: 0.6, bag: 0.8, crisp: 0.5 };
// How far above the ground each one's middle rests, as a share of its size.
const REST = { pizza: 0.47, teal: 0.47, red: 0.47, cookie: 0.4, bag: 0.5, crisp: 0.2 };
// Where each one comes to rest (x, z), how hard it is thrown upwards, when it leaves the star, how
// it leans at rest and how far it turns on the way.
const SERVING = [
  { kind: 'pizza', x: 0.55, z: 2.05, up: 3.9, wait: 0, lean: [-0.5, 0.1, 0.5], spin: [1.2, 0.6, -2] },
  { kind: 'teal', x: -1.35, z: 2.2, up: 3.2, wait: 0.03, lean: [0, 0.35, 0], spin: [2, 0, 1] },
  { kind: 'cookie', x: -3.75, z: 1.75, up: 2.7, wait: 0.05, lean: [-0.45, 0.1, 0.4], spin: [1, 1, 1] },
  { kind: 'red', x: 2.12, z: 2.1, up: 4.2, wait: 0.07, lean: [0, -0.3, 0], spin: [2, 0, -2] },
  { kind: 'pizza', x: -2.75, z: 2.15, up: 3.7, wait: 0.12, lean: [-0.5, -0.1, -0.35], spin: [1, 0.5, 1] },
  { kind: 'cookie', x: 1.4, z: 2.4, up: 3.6, wait: 0.16, lean: [-0.45, 0.15, 0.9], spin: [1, 1, -2] },
  { kind: 'pizza', x: 3.78, z: 1.8, up: 4.3, wait: 0.2, lean: [-0.5, 0, 0.3], spin: [2, 0.4, -2] },
  { kind: 'bag', x: -0.42, z: 2.15, up: 3.5, wait: 0.09, lean: [-0.12, 0.2, 0.1], spin: [1, 0, -1] },
  { kind: 'bag', x: 2.88, z: 1.95, up: 3.9, wait: 0.24, lean: [-0.12, -0.25, -0.1], spin: [1, 0, -2] },
  { kind: 'crisp', x: 0.08, z: 2.7, up: 3.0, wait: 0.14, lean: [-0.75, 0.2, 0.4], spin: [2, 1, 1] },
  { kind: 'crisp', x: -0.86, z: 2.75, up: 3.4, wait: 0.22, lean: [-0.75, -0.2, -0.5], spin: [2, 1, -1] },
  { kind: 'crisp', x: 2.5, z: 2.65, up: 3.6, wait: 0.29, lean: [-0.75, 0.1, 0.2], spin: [2, 1, -2] },
  { kind: 'red', x: -2.05, z: 1.75, up: 2.9, wait: 0.3, lean: [0, 0.2, 0], spin: [1, 0, 1] },
];
const GRAVITY = 6.4;
const SPARKS = 12;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const TURN = Math.PI * 2;

/** spark: the shape and material of the logo's star, borrowed for the sparkle around the burst. */
export function createFeast(spark) {
  const shapes = { pizza: pizza(), teal: can('can'), red: can('cola'), cookie: cookie(), bag: chipBag(), crisp: crisp() };
  const material = new ShaderMaterial({ vertexShader: foodVertex, fragmentShader: foodFragment, uniforms: { uNight: { value: 0 } } });
  const group = new Group();
  const items = SERVING.map((plan) => {
    const mesh = new Mesh(shapes[plan.kind], material);
    mesh.frustumCulled = false;
    group.add(mesh);
    return { ...plan, mesh, size: SIZE[plan.kind], ground: SIZE[plan.kind] * REST[plan.kind] };
  });
  const sparks = Array.from({ length: SPARKS }, (_, i) => {
    const mesh = new Mesh(spark.geometry, spark.material);
    mesh.renderOrder = 3;
    mesh.frustumCulled = false;
    group.add(mesh);
    return { mesh, angle: (i / SPARKS) * TURN + (i % 3) * 0.2, far: 0.75 + (i % 4) * 0.22, size: 0.055 + (i % 3) * 0.022 };
  });

  return {
    group,
    material,
    /**
     * clock: seconds since the burst. there: 1 while the mountains stand, falling to 0 as they go.
     * from: where the star is.
     */
    pose(clock, there, from) {
      for (const item of items) {
        const t = clock - item.wait;
        const { mesh } = item;
        mesh.visible = t > 0 && there > 0.01;
        if (!mesh.visible) continue;
        const drop = from.y - item.ground;
        const flight = (item.up + Math.sqrt(item.up * item.up + 2 * GRAVITY * drop)) / GRAVITY;
        const hop = 0.42;
        const way = clamp(t / flight, 0, 1);
        const bounce = clamp((t - flight) / hop, 0, 1);
        // The last little hop carries on in the same direction.
        const roll = Math.sign(item.x - from.x) * 0.24;
        // It comes forward early, so it passes in front of the mountains and never through them.
        const near = 1 - (1 - clamp(way * 1.7, 0, 1)) ** 2;
        mesh.position.set(
          from.x + (item.x - roll - from.x) * way + roll * bounce,
          t < flight ? from.y + item.up * t - (GRAVITY / 2) * t * t : item.ground + bounce * (1 - bounce) * 0.85,
          from.z + (item.z - from.z) * near,
        );
        const left = (1 - clamp(t / (flight + hop), 0, 1)) ** 1.35;
        mesh.rotation.set(...item.lean.map((angle, axis) => angle + item.spin[axis] * TURN * left));
        mesh.scale.setScalar(item.size * clamp(0.15 + t / 0.22, 0, 1) * there);
      }
      for (const bit of sparks) {
        const t = clamp(clock / 0.95, 0, 1);
        bit.mesh.visible = clock > 0 && t < 1 && there > 0.5;
        if (!bit.mesh.visible) continue;
        const reach = 0.2 + bit.far * (1 - (1 - t) ** 3);
        bit.mesh.position.set(from.x + Math.cos(bit.angle) * reach, from.y + Math.sin(bit.angle) * reach - t * t * 0.3, from.z + 0.3);
        bit.mesh.rotation.set(0, 0, bit.angle + t * 2.5);
        bit.mesh.scale.setScalar(bit.size * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.15)) * 1.6);
      }
    },
    dispose() {
      Object.values(shapes).forEach((shape) => shape.dispose());
      material.dispose();
    },
  };
}
