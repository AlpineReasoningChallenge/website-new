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
