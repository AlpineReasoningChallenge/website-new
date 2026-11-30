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

// A square plate that shows Chladni figures. Each pattern is [n, m, sign] in the textbook model of
// a vibrating square plate: cos(n pi x) cos(m pi y) + sign * cos(m pi x) cos(n pi y), with x and y
// running 0 to 1 across it. The zero lines are where the plate stays still.
export const PLATE = {
  half: 2.2,
  top: 0.46,
  /** How far the surface stands above or below its resting height. */
  relief: 0.15,
  patterns: [
    [1, 3, -1],
    [3, 5, 1],
    [2, 4, -1],
    [1, 5, 1],
    [2, 5, -1],
  ],
};

// The two-robot puzzle from the 2026 Triathlon's algorithmic thinking round: both robots try
// every move together, and a robot with a wall in the way stays where it is. The goal is to get
// them into the same square. This maze was picked by a search: from either pair of starting
// corners the fewest moves is 10, and each of those moves stops exactly one robot.
export const MAZE = {
  cols: 6,
  rows: 4,
  /** Wall thickness (wider than two cells of the phone mesh) and the size of a square. */
  wall: 0.17,
  cell: 0.9,
  wallTop: 0.34,
  robotHalf: 0.23,
  robotTop: 0.82,
  metTop: 1.12,
  // Walls inside the edge: 'v c r' stands to the right of square (c, r), 'h c r' below it.
  walls: ['v 2 3', 'v 0 3', 'v 4 1', 'v 2 0', 'h 2 0', 'h 5 2', 'h 3 0', 'v 2 2', 'v 0 2', 'h 5 0', 'v 1 1'],
  /** Where the two robots start, in turn: opposite corners. */
  starts: [
    [
      [0, 0],
      [5, 3],
    ],
    [
      [5, 0],
      [0, 3],
    ],
  ],
};

const MOVES = { U: [0, -1], R: [1, 0], D: [0, 1], L: [-1, 0] };

/** Where a robot ends up when it tries a move. */
export function mazeStep([c, r], move) {
  const [dc, dr] = MOVES[move];
  const next = [c + dc, r + dr];
  if (next[0] < 0 || next[0] >= MAZE.cols || next[1] < 0 || next[1] >= MAZE.rows) return [c, r];
  const wall = dc ? `v ${Math.min(c, next[0])} ${r}` : `h ${c} ${Math.min(r, next[1])}`;
  return MAZE.walls.includes(wall) ? [c, r] : next;
}

/** The fewest moves that bring two robots into the same square, trying every list in turn. */
export function mazeSolve(first, second) {
  const queue = [{ pair: [first, second], moves: '' }];
  const seen = new Set([String([first, second])]);
  while (queue.length) {
    const { pair, moves } = queue.shift();
    for (const move of Object.keys(MOVES)) {
      const next = pair.map((robot) => mazeStep(robot, move));
      if (seen.has(String(next))) continue;
      seen.add(String(next));
      if (String(next[0]) === String(next[1])) return moves + move;
      queue.push({ pair: next, moves: moves + move });
    }
  }
  return '';
}

// The maze as a grid of tiles, thin ones for walls and wide ones for squares, taking turns.
const PITCH = MAZE.wall + MAZE.cell;
export const MAZE_HALF = [(MAZE.cols * PITCH + MAZE.wall) / 2, (MAZE.rows * PITCH + MAZE.wall) / 2];
/** The middle of a square, on the sheet. */
export const mazeCentre = ([c, r]) => [
  c * PITCH + MAZE.wall + MAZE.cell / 2 - MAZE_HALF[0],
  r * PITCH + MAZE.wall + MAZE.cell / 2 - MAZE_HALF[1],
];

/** One number per row of tiles: bit n is set where tile n is a piece of wall. */
export function mazeTiles() {
  const across = 2 * MAZE.cols + 1;
  const down = 2 * MAZE.rows + 1;
  const wall = Array.from({ length: down }, (_, j) =>
    Array.from({ length: across }, (_, i) => {
      if (i % 2 === j % 2) return false; // squares, and the posts, which are added below
      if (i === 0 || i === across - 1 || j === 0 || j === down - 1) return true;
      const name = i % 2 === 0 ? `v ${i / 2 - 1} ${(j - 1) / 2}` : `h ${(i - 1) / 2} ${j / 2 - 1}`;
      return MAZE.walls.includes(name);
    }),
  );
  // A post stands wherever a piece of wall reaches it.
  for (let j = 0; j < down; j += 2) {
    for (let i = 0; i < across; i += 2) {
      wall[j][i] = Boolean(wall[j][i - 1] || wall[j][i + 1] || wall[j - 1]?.[i] || wall[j + 1]?.[i]);
    }
  }
  return wall.map((row) => row.reduce((bits, solid, i) => (solid ? bits | (1 << i) : bits), 0));
}

// The rings a tap sends across a surface. Each tap gets its own, and they travel on together.
export const RIPPLES = {
  /** How many can travel at once. Even at seven taps a second each one has finished before its
   *  place is needed again (20 / 7 is longer than its life). */
  count: 20,
  /** Seconds each one lasts, and when it starts fading out to nothing. */
  life: 2.6,
  fadeFrom: 2.1,
  /** How fast a ring spreads, in sheet units a second. */
  speed: 3.2,
  /** How quickly it weakens as it goes. */
  decay: 0.95,
  /** Where rings cross they add up: one full ring is 1, and a pile can reach at most 1 + room. */
  room: 0.7,
};

// Top, lit side and shaded side, by day and by night.
export const PALETTE = {
  pale: [0xdcf5ef, 0x84d3c4, 0x1f8f7d],
  teal: [0x52d5bf, 0x2bae99, 0x0c6b5c],
  deep: [0x24ae97, 0x1e9884, 0x085a4d],
  frost: [0xcdf1ea, 0x5fc3b1, 0x147565],
  nightPale: [0x1f5c55, 0x14413d, 0x0a2724],
  nightTeal: [0x4cd3bc, 0x1f9581, 0x0d574b],
  nightDeep: [0x9df3e1, 0x37c4ab, 0x137565],
  nightFrost: [0xe0faf3, 0x86cfc0, 0x2f7467],
  // The maze's walls are its whole shape, so at night they stand a little brighter than low blocks.
  nightWall: [0x2b7a6f, 0x1c574f, 0x0e342f],
};

export const SOLID_SUN = [0.55, 0.78, 0.42];
