// The measurements and colours of the two shapes with upright walls, Pascal's triangle and the
// gears. The shaders build their outlines from these numbers.

export const BLOCKS = {
  spacingX: 0.98,
  spacingZ: 0.66,
  backZ: -1.98,
  halfX: 0.36,
  halfZ: 0.235,
  base: 0.2,
  /** Height added for each 1 in the Pascal's triangle number. */
  unit: 0.118,
  corner: 0.04,
};

const AXIS_BIG = [-1.2, 0.1];
// A touch further apart than the pitch circles (2.86), so that a tooth tip never comes closer to
// the other gear than 0.077. That is more than the longest edge in the phone mesh (0.070); any
// closer and the surface joins the two gears with a web.
const REACH = 2.94;
const TURN = -0.07; // the line between the axles, measured on the paper

export const GEARS = {
  big: { radius: 1.72, teeth: 18, at: AXIS_BIG },
  small: { radius: 1.14, teeth: 12, at: [AXIS_BIG[0] + REACH * Math.cos(TURN), AXIS_BIG[1] + REACH * Math.sin(TURN)] },
  tooth: 0.11,
  bore: 0.21,
  hub: 0.45,
  bodyTop: 0.43,
  hubTop: 0.63,
  // Every flat strip between two edges must be wider than two mesh cells (see ontoEdge),
  // or the walls beside it come out broken on phones.
  windowInner: 0.62,
  rimWidth: 0.34,
  spokeHalf: 0.095,
  spokeStart: 0.31,
};

/** Both gears' angles at a moment: 18 teeth driving 12, with a tooth always meeting a gap. */
export function gearAngles(time) {
  const contact = -TURN;
  const pitchBig = (Math.PI * 2) / GEARS.big.teeth;
  const pitchSmall = (Math.PI * 2) / GEARS.small.teeth;
  const big = time * 0.4;
  const small = contact + Math.PI - 0.9 * pitchSmall + (contact - big - 0.4 * pitchBig) * 1.5;
  return [big, small];
}

// The Fibonacci squares 1, 1, 2, 3, 5 and 8, built from unit blocks: 1 + 1 + 4 + 9 + 25 + 64 =
// 104, which is also the 8 by 13 rectangle they fill. Each square stands a step higher than the
// one outside it. Listed from the outside of the spiral inwards, in block units with y pointing
// away from the viewer: lower-left corner, side, and the centre its quarter circle turns about.
export const FIB_TILES = [
  { corner: [-9, -2], side: 8, pivot: [-1, -2], height: 0.28 },
  { corner: [-1, 1], side: 5, pivot: [-1, 1], height: 0.46 },
  { corner: [1, -2], side: 3, pivot: [1, 1], height: 0.64 },
  { corner: [-1, -2], side: 2, pivot: [1, 0], height: 0.84 },
  { corner: [-1, 0], side: 1, pivot: [0, 0], height: 1.04 },
  { corner: [0, 0], side: 1, pivot: [0, 0], height: 1.24 },
];
export const FIB_UNIT = 0.52;
// The gap between blocks is wider than two cells of the phone mesh (0.10), or their walls break up.
export const FIB_HALF = (FIB_UNIT - 0.12) / 2;
/** From block units to a place on the sheet. */
export const fibPlace = ([x, y]) => [(x + 2.5) * FIB_UNIT, -(y - 2) * FIB_UNIT];

export const FIB = FIB_TILES.map((tile, i) => ({
  pivot: fibPlace(tile.pivot),
  radius: tile.side * FIB_UNIT,
  /** The angle where the spiral enters this square; it turns a quarter circle clockwise. */
  from: Math.PI - (Math.PI / 2) * i,
  height: tile.height,
}));

/** The point a distance along the spiral: 0 is its outer end, FIB.length its middle. */
export function spiralAt(s) {
  const i = Math.min(FIB.length - 1, Math.max(0, Math.floor(s)));
  const square = FIB[i];
  const angle = square.from - (s - i) * (Math.PI / 2);
  return [square.pivot[0] + square.radius * Math.cos(angle), square.pivot[1] - square.radius * Math.sin(angle)];
}

// "404" in unit blocks, for the page that can't be found: each digit 5 by 7, a column apart.
const DIGIT = {
  4: ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  0: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
};
export const LOST = {
  unit: 0.46,
  half: (0.46 - 0.12) / 2,
  /** One number per row, back to front: bit n is set where column n has a block. */
  rows: Array.from({ length: 7 }, (_, row) =>
    [...[DIGIT[4], DIGIT[0], DIGIT[4]].map((digit) => digit[row]).join('.')].reduce(
      (bits, mark, column) => (mark === '#' ? bits | (1 << column) : bits),
      0,
    ),
  ),
};

// Top, lit side and shaded side, by day and by night.
export const PALETTE = {
  pale: [0xdcf5ef, 0x84d3c4, 0x1f8f7d],
  teal: [0x52d5bf, 0x2bae99, 0x0c6b5c],
  deep: [0x24ae97, 0x1e9884, 0x085a4d],
  frost: [0xcdf1ea, 0x5fc3b1, 0x147565],
  nightPale: [0x2b5961, 0x1d4048, 0x0d242c],
  nightTeal: [0x52d5bf, 0x1f8d7b, 0x0a4a42],
  nightDeep: [0x8cebd8, 0x2cae98, 0x0c5c50],
  nightFrost: [0xbfd8dc, 0x537f8a, 0x1c3c47],
};

export const SOLID_SUN = [0.55, 0.78, 0.42];
