// McKeldin Mall ground plan: walks, paving, tree rows, lamps and benches, traced from Esri World Imagery (z20) and
// ground photos (UMD / Wikimedia Commons). Metres, x east, z south. Pure data and geometry, no three.js, so the
// ground painter, street furniture, trees and the 3D walks (mall.js) all agree.

// The Mall's lawn: its lamps, benches, bins and trees all come from this file, none are placed automatically.
export const MALL = { x0: -247, x1: 141, z0: -80, z1: 80 };
export const inMall = (x, z, pad = 0) => x > MALL.x0 - pad && x < MALL.x1 + pad && z > MALL.z0 - pad && z < MALL.z1 + pad;
// The wider area this file's walks cover, out to the roads and round the buildings that face the Mall: convex rings
// that don't overlap. Inside it no mapped footway is painted on the ground.
export const AREA = [
  [[-279, -116], [143, -116], [143, 0], [-279, 0]],
  [[-290, 0], [143, 0], [146.2, 116], [-290, 116]],
  [[-75, -120.4], [-60, -120.4], [-60, -116], [-75, -116]], // the diagonal's last few metres, up to ESJ's plaza
  [[14.5, -121], [31.5, -121], [31.5, -116], [14.5, -116]], // the passage between ESJ's two wings
  [[-286.5, -52.5], [-279, -52.5], [-279, -46], [-286.5, -46]], // the library's north walk, out to the end of the lane
  [[-211.9, -126], [-200, -126], [-200, -116], [-211.9, -116]], // the corner behind Jimenez Hall
  [[-120, 116], [-102, 116], [-102, 121.5], [-120, 121.5]], // the rest of Key Hall's courtyard
  [[-47.5, 116], [-36, 116], [-36, 120], [-47.5, 120]], // beside Lot W1
];
const inRing = (x, z, r) => r.every(([ax, az], i) => { const [bx, bz] = r[(i + 1) % r.length]; return (bx - ax) * (z - az) - (bz - az) * (x - ax) >= 0; });
export const inArea = (x, z) => AREA.some((r) => inRing(x, z, r));

export const RAISE = 0.14; // walks stand this far above the lawn
const c = (w, ...pts) => ({ m: 'c', w, pts });
// the Y's curving arms: the only walks that bend gently
const curve = (w, ...pts) => ({ m: 'c', w, pts, curve: true });

// ---- the level paving: the sundial's plaza, then a landing beside each of the fountain's five basins, joined by
// three-step flights, down to the hub of the star walks. u runs along the fountain (east, downhill), v across it.
export const FOUNTAIN = { cx: 0.2, cz: -0.4, lx: 0.999885, lz: -0.015152, len: 72.61, wid: 4.0, rim: 0.6, tiers: 5 };
export const uvOf = (x, z) => [(x - FOUNTAIN.cx) * FOUNTAIN.lx + (z - FOUNTAIN.cz) * FOUNTAIN.lz, -(x - FOUNTAIN.cx) * FOUNTAIN.lz + (z - FOUNTAIN.cz) * FOUNTAIN.lx];
export const xzOf = (u, v) => [FOUNTAIN.cx + FOUNTAIN.lx * u - FOUNTAIN.lz * v, FOUNTAIN.cz + FOUNTAIN.lz * u + FOUNTAIN.lx * v];
export const STAIR = { rise: 0.18, tread: 0.3, steps: 3, top: 1.6 }; // top: the sundial plaza's elevation
export const BAND = 4.7; // half width of the rectangle of paving round the fountain (aerial imagery)
export const PLAZA = { u0: -50.2, u1: 52.8 }; // its ends: at the sundial's ring, and the rounded end by the star walks
const HALF = FOUNTAIN.len / 2, TIER = FOUNTAIN.len / FOUNTAIN.tiers;
// middle of each flight: above the first basin, at each weir, and below the last
export const FLIGHTS = [-HALF - 2, ...Array.from({ length: FOUNTAIN.tiers - 1 }, (_, i) => -HALF + (i + 1) * TIER), HALF + 1.6];
export const RISERS = FLIGHTS.flatMap((f) => [f - STAIR.tread, f, f + STAIR.tread]);
export const DROP = STAIR.rise * STAIR.steps;
export const stepLevel = (u) => STAIR.top - STAIR.rise * RISERS.reduce((n, r) => n + (u > r), 0);
// the lawn's version of the same fall: a smooth ramp past each flight (cheek walls hide the difference)
const rampLevel = (u) => FLIGHTS.reduce((y, f) => y - DROP * Math.max(0, Math.min(1, (u - f + 1.6) / 3.2)), STAIR.top);
// signed distance to the ground that is dead level (negative inside)
export const flatD = (x, z) => {
  const [u, v] = uvOf(x, z);
  return Math.min(rectD(u, v, { x0: PLAZA.u0, x1: PLAZA.u1 + BAND, z0: -BAND, z1: BAND }), Math.hypot(x + 59.1, z - 0.6) - 11.8);
};
// The regraded ground (walks stand RAISE above it): level under the sundial and the fountain's landings, easing back
// into the Mall's slope. It takes each lower level a little before the step, so lawn never shows through a tread.
export const GRADE = { bb: [-86, -28, 75, 28], ease: 12 };
const smooth = (t) => { const c2 = Math.max(0, Math.min(1, t)); return c2 * c2 * (3 - 2 * c2); };
export function mallGrade(x, z, h) {
  const d = flatD(x, z), [u] = uvOf(x, z);
  if (d >= GRADE.ease) return h;
  const near = smooth((d - 0.6) / 2.5), level = stepLevel(u + 0.7) * (1 - near) + rampLevel(u + 0.7) * near - RAISE;
  const k = smooth(d / GRADE.ease);
  return level * (1 - k) + h * k;
}

// ---- walks (w = full width). A walk that meets another runs on to its centre line, so the two always join.
// ESJ's upper sidewalk is x -63.52 to -59.52 and ends at z -78.57, level with the stair landing beside it: the front
// walk's edge lies along both, and the walk on to the sundial carries the sidewalk's own two edges straight on.
const ESJ_X = -61.52, ESJ_Z = -76.57, SPOKE_X = -60.42;
// the two long walks, as straight lines
const north = (x) => -55.5 - (5.5 * (x + 238)) / 375, south = (x) => 59.7 - (2.1 * (x + 238)) / 375;
const N = (x) => [x, north(x)], S = (x) => [x, south(x)];
// the walks along the fronts of the buildings, and their height on the map at any x
const FRONT_N = [[-207.7, -79.8], [-101.6, -79.8], [-72, ESJ_Z], [-55.5, ESJ_Z], [-38, -72.8], [118, -74.9]];
const FRONT_S = [[-290, 69], [-214.5, 69], [-200, 75], [-66.5, 75], [-43, 72.2], [48, 72.2], [64, 68], [117, 68], [143.2, 93]];
const on = (pts, x) => { let i = 0; while (i + 2 < pts.length && x > pts[i + 1][0]) i++; const [ax, az] = pts[i], [bx, bz] = pts[i + 1]; return [x, az + ((bz - az) * (x - ax)) / (bx - ax)]; };
const FN = (x) => on(FRONT_N, x), FS = (x) => on(FRONT_S, x);
const HUB = xzOf(50, 0); // where the star of walks meets, on the fountain's axis
const HUB_END = xzOf(PLAZA.u1, 0), TILT = (Math.atan2(FOUNTAIN.lz, FOUNTAIN.lx) * 180) / Math.PI;
const SIDEWALK = [[137.8, -116], [140.2, -97], [140.3, -50], [144.2, 116]]; // along Regents Drive, at the kerb

// Library front, north up in Esri World Imagery. The two walks continue across
// Testudo's brick square. Between them are two brick planter bays and six beds.
// The short crossings line up with the diagonals and the walks around the library.
export const LIBRARY = { level: 9.25, west: -238, east: -231.2, x0: -239.8, x1: -227.6 };
// Esri World Imagery and the mapped stair runs: east off Testudo's square,
// north/south off the brick landing, then east again onto the lawn. Widths
// along z are distances from the library axis. All three flights use 14 cm rises.
const head = LIBRARY.x1 + 0.8, landing = head + 10 * 0.44, face = landing + 4.6;
const half = 5.4, wing = half + 5 * 0.4, rise = 0.14;
export const TERRACE = {
  head, landing, face, foot: face + 9 * 0.36, half, wing, outer: wing + 7, rise,
  middle: LIBRARY.level - 10 * rise, lower: LIBRARY.level - 15 * rise, lawn: LIBRARY.level - 24 * rise,
};
const west = LIBRARY.west, east = LIBRARY.east, bedW = west + 1.5, bedE = east - 1.3;
const frontWalks = [c(3, N(west), S(west)), c(2.6, N(east), S(east))];
const crossings = [
  [-50.6, -47.4], [-31.3, -28.7], [-13.6, -11.6], [-3.5, -2],
  [7.1, 8.6], [15.9, 17.9], [31.2, 33.8], [52, 55.2],
];
const median = (z0, z1) => ({ x0: bedW, x1: bedE, z0, z1 });
const between = i => median(crossings[i][1], crossings[i + 1][0]);
export const BEDS = [median(-53.3, crossings[0][0]), between(0), between(1),
  between(5), between(6), median(crossings[7][1], 57.4)];
export const PLANTERS = [between(2), between(4)];

export const WALKS = [
  // the two long tree-lined walks, ruled straight, out to the crossings of Regents Drive
  c(4.4, N(west), N(141.6)),
  c(4.4, S(west), S(143.8)),
  c(4, ...FRONT_N),
  c(3.4, ...FRONT_S),
  c(3.6, ...SIDEWALK),

  // ---- the lawn
  // the long diagonal from the library's north-west corner, and the straight walk west of the Y
  c(3.3, N(east), S(-153.6)),
  c(3.2, N(-154.6), S(-152.4)),
  c(2.8, N(-207.7), [east, -30]),
  c(2.8, [east, 32.5], S(-205)),
  // the Y-shaped crossing: two curving arms north and south of a short stem
  curve(3.3, N(-153.4), [-150, -50], [-143, -41.7], [-132, -26], [-125, -16], [-122.6, -9], [-122.3, 0], [-122.6, 12], [-128, 25], [-136, 36], [-143, 46], S(-151.4)),
  curve(3.3, N(-95.5), [-97, -52.8], [-104, -38.9], [-113, -27.8], [-119, -18], [-122, -10], [-122.3, 0], [-121, 14], [-112.5, 28], [-104, 37.5], [-97, 48.6], S(-89)),
  // the sundial's two spokes and the short walk off the north one
  c(6.2, N(SPOKE_X), [SPOKE_X, -9]),
  c(6.2, [SPOKE_X, 10.2], S(SPOKE_X)),
  c(2.7, [SPOKE_X, -28], N(-37.5)),
  // straight across the fountain's middle landing, from ESJ's front steps to Woods Hall's
  c(3.3, FN(-4.4), [-1.9, -4]),
  c(3.3, [-1.5, 4], FS(-0.5)),
  // the star of walks east of the fountain
  c(3.2, HUB, N(-3.8)),
  c(3.2, HUB, S(-1)),
  c(3.1, FN(45.6), [50.4, 116]),
  c(3.2, HUB, N(88.2)),
  c(3.2, HUB, N(118.4)),
  c(3.2, HUB, S(136)),
  c(3.0, HUB, S(91.4)),

  // ---- round the library: walks either side of the planting beds, and the corners
  ...frontWalks,
  ...crossings.map(([a, b]) => c(b - a, [west, (a + b) / 2], [east, (a + b) / 2])),
  // Shortcuts around the lawn corners and the branches beside the pavilion.
  c(2.4, [-249.6, -49], N(west)),
  curve(2.4, [-249.6, -49], [-242.9, -43.1], [west, -37.2]),
  c(2.4, [west, -26.8], [-245.3, -12.6], [-246, -10], [-246, -6.65]),
  c(2, [-245.3, -12.6], [west, -12.6]),
  c(2, [-246, 11.7], [-246, 16.9], [west, 16.9]),
  curve(2.6, [west, 39.2], [-241.9, 46.5], [-248.6, 53.6]),
  c(2.6, [-248.6, 53.6], S(west)),
  c(3.2, [-284.4, -49], [west, -49]),
  c(2.6, [-263, -49], [-279, -42.2]),
  c(3.2, [-290, 53.6], [west, 53.6]),
  c(2.6, S(east), FS(east)), // up to Chincoteague Hall's steps
  c(2.6, [-273, 69], [-253, 53.6]),
  // Jimenez Hall
  c(3.4, [-279.4, -65.8], [-207.7, -65.8]),
  c(4.4, [-234.7, -65.8], N(-234.7)),
  c(2.8, [-206.2, -126], [-206.2, -124.4], [-207.7, -116], N(-207.7)),
  c(2.6, [-206.2, -124.4], [-200, -124.4]), c(2.6, [-211.9, -118.1], [-207.3, -118.1]),
  c(2.6, [-263, -65.8], [-250.5, -49]),
  c(2.6, [-257.5, -65.8], [-276.4, -84.5], [-279, -93]),
  c(2.6, [-276.4, -84.5], [-279, -84.5]),

  // ---- between the north long walk and the buildings
  c(2.8, N(-154), FN(-186)), c(2.8, N(-153), FN(-113)), // H. J. Patterson Hall
  c(2.6, FN(-180.6), [-180.6, -88]), c(2.6, FN(-117.2), [-117.2, -90]), // its two side doors
  c(2.8, [-101.6, -116], FN(-101.6)),
  c(2.8, [-62, -120.3], N(-95.5)), // the diagonal down from ESJ's plaza
  c(4, [ESJ_X, -78.62], N(ESJ_X)),
  c(3.8, [-36.9, -86.6], FN(-36.9)), // up from ESJ's lower court
  c(2.8, N(-35.5), FN(-27)), c(2.8, N(-13.5), FN(-27)),
  c(2.8, N(12.5), FN(30)),
  c(2.8, FN(27.6), [26.6, -121]),
  c(2.8, FN(55.1), [55.1, -112], [54.6, -116]),
  c(2.6, [27.5, -84.7], [55.1, -84.7]),
  c(2.8, N(86), FN(62)), c(2.8, N(89.1), FN(89.1)), // Symons Hall
  c(2.4, [55.1, -112.4], [90.6, -113.2], [90.6, -116]), c(2.4, [79, -112.9], [79.5, -97.5]),
  c(2.8, N(118.4), [116.5, -116]),
  c(2.6, FN(118), N(133.4)), c(2.6, FN(118), [139.8, -102]), c(2.6, [139.8, -102], [143, -102.4]),
  c(2.6, [116.6, -112.8], [138.6, -112.8]), c(2.4, [124.7, -112.8], [124.7, -116]),

  // ---- between the south long walk and the buildings
  c(2.8, S(-200.5), [-189.2, 70.8], [-189.2, 116]),
  c(2.6, FS(-200), [-200, 94.7]), c(2.6, [-256.8, 94.7], [-189.2, 94.7]), // round Chincoteague Hall
  c(2.6, [-225.1, 94.7], [-224.2, 116]),
  c(2.4, [-285.6, 53.6], [-285, 116]), c(2.6, [-255.4, 94.7], [-255.4, 113.4], [-252.7, 116]), // round Lot D
  c(2.4, [-285, 114.4], [-254, 114.4]), c(2.4, [-264.9, 114.4], [-264.9, 116]),
  c(2.6, FS(-180), [-151.4, 91.5]), c(2.6, FS(-156.5), [-185, 94.7], [-189.2, 94.7]), // Tydings Hall
  c(2.8, S(-152.2), [-150.4, 116]),
  c(2.8, S(-142.5), FS(-133)),
  c(2.8, S(-121.8), FS(-112.5)), c(2.8, S(-103.2), FS(-112.5)), // Francis Scott Key Hall's steps
  c(2.4, [-150.7, 108], [-104.7, 108], [-104.7, 119.3], [-117.4, 119.3], [-117.4, 108]), // and its courtyard
  c(2.8, S(-89), [-66.5, 84.5]),
  c(2.8, S(SPOKE_X), FS(SPOKE_X)),
  c(2.6, FS(-66.5), [-66.5, 116]), c(2.6, [-66.5, 84.5], [-45.5, 84.5]), c(2.6, FS(-45.5), [-45.5, 116], [-45, 120]), // round Lot W1
  c(2.2, [-66.5, 103.6], [-78.2, 98.2]), c(2.2, [-66.5, 108.2], [-72.3, 112], [-84, 112]),
  c(2.4, [-45.5, 93.7], [-38, 110.5], [-15.4, 110.5], [-15.4, 97.6]), // to Woods Hall's court door
  c(2.8, S(-25.2), FS(-41)), // Woods Hall
  c(2.8, S(17), FS(34)), c(2.8, S(43), FS(34)),
  c(2.6, FS(34), [34, 89.8]), c(2.6, [27.6, 89.8], [49.6, 89.8]), c(2.4, [34, 89.8], [50, 104.6]), c(2.4, [49.6, 89.8], [37.6, 107.2]),
  c(2.8, S(55.5), FS(66.5)), c(2.8, S(77.5), FS(66.5)), c(2.8, S(92.1), FS(92.1)), // Marie Mount Hall
  c(2.6, [142.9, 66], [121.8, 98.1]), c(2.6, [113.6, 79.8], on(FRONT_S, 129.3)),
  c(2.6, [117, 79.8], [121.8, 98.1], [129, 116]), c(2.6, on(FRONT_S, 133.5), [129, 116]), c(2.2, [121.8, 98.1], [109.4, 97.2]),
];
// where walks run on into a path painted on the ground beyond the area, they ease down to it over RAMP metres
export const RAMP = 3;

// ---- round paving. from / to in degrees (0 = east, 90 = south) for part circles; r0 is the inner edge of a ring.
// 'x': paved, but built elsewhere
export const SUNDIAL_R = 8.1, ROUND = 64; // the sundial's brick disc (sundial.js): the ring's inner edge is the same polygon
export const DISCS = [
  { m: 'c', x: -59.1, z: 0.6, r: 11.5, r0: SUNDIAL_R, n: ROUND }, // the sundial's ring
  { m: 'x', x: -59.1, z: 0.6, r: SUNDIAL_R, n: ROUND },
  { m: 'c', x: HUB_END[0], z: HUB_END[1], r: BAND, from: -90 + TILT, to: 90 + TILT, n: 32 }, // the fountain rectangle's rounded east end
  // the half-round overlook at the east end: brick inside a pale rim, stopping at its walls
  { m: 'c', x: 134.2, z: -1.5, r: 13, r0: 11, from: 90, to: 270, n: 40 },
  { m: 'b', x: 134.2, z: -1.5, r: 11, from: 90, to: 270, n: 40 },
];
const box = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export const STRIP = { u0: 40, u1: 51.4, v: 1.9 }; // the brick strip off the fountain's foot, centred on its axis
// The brick strip is the starting platform: you start alone in its middle, or with friends round its sides and end,
// everyone facing up the fountain.
const MID = (STRIP.u0 + STRIP.u1) / 2;
export const SPAWN = {
  yaw: Math.atan2(-FOUNTAIN.lx, -FOUNTAIN.lz),
  solo: xzOf(MID, 0),
  friends: [...[-3.5, 0, 3.5].flatMap((u) => [-3.1, 3.1].map((v) => xzOf(MID + u, v))), xzOf(STRIP.u1 + 1.6, -1.1), xzOf(STRIP.u1 + 1.6, 1.1)],
};
const square = box(LIBRARY.x0, LIBRARY.x1, crossings[3][1], crossings[4][0]);
export const SLABS = [
  { m: 'b', r: [xzOf(STRIP.u0, -STRIP.v), xzOf(STRIP.u1, -STRIP.v), xzOf(STRIP.u1, STRIP.v), xzOf(STRIP.u0, STRIP.v)] },
  // the paved corners at the library end, their edges in line with the walks that leave them
  { m: 'c', r: box(-239.5, -229.9, north(-229.9) - 2.2, BEDS[0].z0) },
  { m: 'c', r: box(-239.5, -229.9, BEDS.at(-1).z1, south(-229.9) + 2.2) },
  { m: 'b', r: square },
  ...PLANTERS.map(({ x0, x1, z0, z1 }) => ({ m: 'b', r: box(x0, x1, z0, z1) })),
  ...[3, 4].map(i => ({ m: 'c', r: box(LIBRARY.x0, LIBRARY.x1, ...crossings[i]) })),
  // Aprons along the door steps and under the two granite benches.
  ...[[-6.6, -3.5], [8.6, 11.6]].map(([a, b]) => ({ m: 'c', r: box(LIBRARY.x0, west - 1.5, a, b) })),
  ...[[-14, -3.5], [8.6, 19]].map(([a, b]) => ({ m: 'c', r: box(east + 1.3, LIBRARY.x1, a, b) })),
  { m: 'c', r: box(134.2, 140.6, -14.5, 11.5) }, // from the overlook's walls to the Regents Drive sidewalk
  { m: 'c', r: box(-274, -258, 43.5, 52.2) }, // the court by the library's south side
  { m: 'c', r: box(55, 65, -109.5, -86) }, { m: 'c', r: box(37.2, 55.1, -88.8, -83.4) }, // beside ESJ and Symons
];
// low concrete seat walls round the sundial ring, between the three walks into it: [from, to] degrees, 0 = east,
// 90 = south
export const SEAT_WALL = { x: -59.1, z: 0.6, r: 11.7, arcs: [[120, 240], [34, 62], [298, 326]] };

// ---- east end: the brick overlook facing Regents Drive (imagery and photos)
export const EAST = {
  x: 133, z: -2, r: 13, // half-round paving bulging west
  walls: [ // brick walls [x0, z0, x1, z1]
    [134.2, -13, 134.2, 10], [134.2, -13, 135.7, -14.8], [134.2, 10, 135.7, 11.8],
  ],
  bollardsZ: { x: [141.9, 152.2], // at each kerb
    z0: -13, z1: 9, step: 2.45 },
};
// brick gate piers where the long walks begin, at the library end (photos)
export const GATE_PIERS = [[-226, -58.6], [-226, -52.6], [-226, 56.6], [-226, 62.8]];

// ---- willow oaks: allees flanking the two long walks, and the groves at both ends
const row = (z, x0, x1, step = 9.6) => Array.from({ length: Math.floor((x1 - x0) / step) + 1 }, (_, i) => [x0 + i * step, z]);
export const TREE_ROWS = [
  ...row(-50.2, -221, 125), ...row(-65.6, -218, 128), ...row(-44.5, -216, -166, 12),
  ...row(53.6, -218, 128), ...row(65.4, -221, 128), ...row(47.5, -212, -168, 12), ...row(48, -48, 40, 13), ...row(46.5, 66, 112, 12),
  [-224, -36], [-221, -22], [-226, -44], [-224, 26], [-220, 38],
  [124, -24], [129, -34], [123, -42], [129, -17], [122, 20], [130, 17], [127, 28], [121, 37], [131, 38],
];

// ---- tall square-headed walk lamps [x, z], just off the edge of a walk
const LAMP_X = [-214, -184, -136, -108, -80, -44, 16, 34, 66, 104], LAMP_XS = [-214, -184, -136, -112, -78, -46, -18, 24, 68, 108];
export const LAMPS = [
  ...LAMP_X.map((x) => [x, north(x) + 2.85]), ...LAMP_XS.map((x) => [x, south(x) + 2.85]),
  [-242.4, -38], [-243.8, -20.5], [-240.4, 27], [-242.6, 42],
  [-66.6, -30], [-66, 26], [-44, -8.2], [-14, -8.2], [20, 7.4], [44, -8.6],
  [137.6, -40], [137.8, -22], [138.6, 20], [139, 40],
];

export const TALL_LAMPS = [-192, -84, 16, 100].flatMap((x) => [[x, -45.2 - (x + 160) * 0.012], [x, 49.2]]);

// ---- black steel benches [x, z, ry] (ry: the way the seat faces, 0 = south), all on the grass beside a walk
const benches = [];
for (let i = 0; i < 5; i++) for (const o of [-3.6, 3.6]) {
  const u = -36.3 + (i + 0.5) * 14.52 + o;
  benches.push([...xzOf(u, -BAND - 0.6), 0], [...xzOf(u, BAND + 0.6), Math.PI]);
}
for (const x of [-192, -124, -22, 70]) benches.push([x, north(x) + 2.8, Math.PI]);
for (const x of [-182, -130, -30, 66]) benches.push([x, south(x) - 2.8, 0]);
export const BENCHES = benches;
export const BINS = [[-41, -7.6], [-5.4, 7.2], [46, 8.4], [-146, north(-146) + 2.8], [-142, south(-142) - 2.8], [77, north(77) + 2.8], [-84, south(-84) - 2.8], [-226.5, -28]];

// ---- signed distance to the paving (negative inside)
function segD(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)));
  const ex = px - ax - dx * t, ez = pz - az - dz * t;
  return Math.sqrt(ex * ex + ez * ez); // Math.hypot is several times slower, and this is the hot line
}
function rectD(x, z, r) {
  const dx = Math.max(r.x0 - x, x - r.x1), dz = Math.max(r.z0 - z, z - r.z1);
  return dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz);
}
// round off the bends (Chaikin corner cutting keeps both ends)
const round = (pts) => {
  for (let n = 0; n < 3 && pts.length > 2; n++) {
    const out = [pts[0]];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      if (i > 0) out.push([ax + (bx - ax) * 0.25, az + (bz - az) * 0.25]);
      if (i + 2 < pts.length) out.push([ax + (bx - ax) * 0.75, az + (bz - az) * 0.75]);
    }
    out.push(pts[pts.length - 1]);
    pts = out;
  }
  return pts;
};

// ---- the paving as convex slabs: { m, r: ring }. Everything else (the 3D walks, distances, the map) reads these.
const area2 = (r) => r.reduce((a, [x, z], i) => { const [p, q] = r[(i + 1) % r.length]; return a + x * q - p * z; }, 0);
const ccw = (r) => (area2(r) < 0 ? r.slice().reverse() : r);
// keep the part of a convex ring on the left of the line a -> b (the right of it when flip)
export function cutRing(r, a, b, flip = false) {
  const s = flip ? -1 : 1, side = ([x, z]) => s * ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])), out = [];
  for (let i = 0; i < r.length; i++) {
    const p = r[i], q = r[(i + 1) % r.length], sp = side(p), sq = side(q);
    if (sp >= 0) out.push(p);
    if ((sp > 0 && sq < 0) || (sp < 0 && sq > 0)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return out;
}
// a convex ring less another, as convex rings
export function lessRing(r, hole) {
  const out = []; let rest = r;
  for (let i = 0; i < hole.length && rest.length > 2; i++) {
    const a = hole[i], b = hole[(i + 1) % hole.length], off = cutRing(rest, a, b, true);
    if (off.length > 2 && area2(off) > 0.004) out.push(off);
    rest = cutRing(rest, a, b);
  }
  return rest.length > 2 && area2(rest) > 0.004 ? out : [r]; // (never met the hole)
}
export const RAMPS = []; // { x, z, ux, uz, half }: the end of a walk and the way back along it
const EDGE_ENDS = [[-206.2, -126], [-200, -124.4], [-211.9, -118.1], [-45, 120]];
const onEdge = ([x, z]) => EDGE_ENDS.some((e) => e[0] === x && e[1] === z) || Math.abs(Math.abs(z) - 116) < 0.01 || (x < -278.9 && z > -100 && z < -80 && z !== -84.5) || (x < -278.9 && z > -45 && z < -40);
function walkRings(w) {
  let p = w.curve ? round(w.pts) : w.pts.slice();
  const half = w.w / 2, rings = [], left = [], right = [];
  for (const end of [0, 1]) { // a walk that leaves the area gets a ramp for its last few metres
    if (end) p.reverse();
    if (onEdge(p[0])) {
      const l = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), ux = (p[1][0] - p[0][0]) / l, uz = (p[1][1] - p[0][1]) / l;
      RAMPS.push({ x: p[0][0], z: p[0][1], ux, uz, half });
      if (l > RAMP + 0.1) p.splice(1, 0, [p[0][0] + ux * RAMP, p[0][1] + uz * RAMP]);
    }
    if (end) p.reverse();
  }
  const dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  for (let i = 0; i < p.length; i++) { // offset each side of the line, mitred at the bends
    const t0 = i ? dir(p[i - 1], p[i]) : dir(p[0], p[1]), t1 = i + 1 < p.length ? dir(p[i], p[i + 1]) : t0;
    let mx = -(t0[1] + t1[1]), mz = t0[0] + t1[0]; const l = Math.hypot(mx, mz) || 1; mx /= l; mz /= l;
    const k = half / Math.max(0.35, mz * t0[0] - mx * t0[1]); // cos of half the bend
    left.push([p[i][0] + mx * k, p[i][1] + mz * k]); right.push([p[i][0] - mx * k, p[i][1] - mz * k]);
  }
  for (let i = 0; i + 1 < p.length; i++) rings.push([left[i], left[i + 1], right[i + 1], right[i]]);
  return rings;
}
export const discRing = (x, z, r, n, from = 0, to = 360) => Array.from({ length: n + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; });
export const PIECES = [];
{
  const strip = ccw(SLABS[0].r);
  const add = (m, r, opt) => { for (const q of m === 'c' ? lessRing(ccw(r), strip) : [ccw(r)]) PIECES.push({ m, r: q, ...opt }); };
  for (const w of WALKS) for (const r of walkRings(w)) {
    // Cut the two through sidewalks at the brickwork, keeping continuous routes for walkers.
    if (frontWalks.includes(w)) {
      for (const q of lessRing(ccw(r), square)) add(w.m, q);
    } else add(w.m, r);
  }
  for (const s of SLABS) add(s.m, s.r);
  for (const d of DISCS) {
    const out = discRing(d.x, d.z, d.r, d.n, d.from, d.to);
    if (!d.r0) { add(d.m, d.from == null ? out.slice(0, -1) : out); continue; }
    const inn = discRing(d.x, d.z, d.r0, d.n, d.from, d.to);
    for (let i = 0; i < d.n; i++) add(d.m, [out[i], out[i + 1], inn[i + 1], inn[i]]);
  }
  // the rectangle round the fountain steps down, so mall.js builds it itself
  PIECES.push({ m: 'x', plaza: true, r: ccw([xzOf(PLAZA.u0, -BAND), xzOf(PLAZA.u1, -BAND), xzOf(PLAZA.u1, BAND), xzOf(PLAZA.u0, BAND)]) });
}
// bucketed, so a lookup only meets the slabs near it (the ground builder asks ~200,000 times)
const CELL = 8, REACH = 4, grid = new Map();
function index() {
  grid.clear();
  for (const p of PIECES) {
    const xs = p.r.map((q) => q[0]), zs = p.r.map((q) => q[1]);
    p.bb = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
    for (let i = Math.floor((p.bb[0] - REACH) / CELL); i <= Math.floor((p.bb[2] + REACH) / CELL); i++)
      for (let j = Math.floor((p.bb[1] - REACH) / CELL); j <= Math.floor((p.bb[3] + REACH) / CELL); j++) { const k = i * 4096 + j, l = grid.get(k); if (l) l.push(p); else grid.set(k, [p]); }
  }
}
index();
export const piecesNear = (x, z) => grid.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) || [];

// signed distance to a convex ring (negative inside)
function ringD(x, z, r) {
  let inside = -Infinity, out = Infinity;
  for (let i = 0, n = r.length; i < n; i++) {
    const a = r[i], b = r[i + 1 === n ? 0 : i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
    if (l2 < 1e-12) continue;
    const px = x - a[0], pz = z - a[1], s = (px * dz - pz * dx) / Math.sqrt(l2); // > 0: outside this edge
    if (s > inside) inside = s;
    if (s > 0) { const t = Math.max(0, Math.min(1, (px * dx + pz * dz) / l2)), ex = px - dx * t, ez = pz - dz * t, d = ex * ex + ez * ez; if (d < out) out = d; }
  }
  return inside <= 0 ? inside : Math.sqrt(out);
}
// { d: distance to any paving (negative inside, 9 when far), brick: distance to brick paving }
export function paving(x, z) {
  let d = 9, brick = 9;
  for (const p of piecesNear(x, z)) {
    if (x < p.bb[0] - d || x > p.bb[2] + d || z < p.bb[1] - d || z > p.bb[3] + d) continue;
    const v = ringD(x, z, p.r);
    if (v < d) d = v;
    if (p.m === 'b' && v < brick) brick = v;
  }
  return { d, brick };
}
// how far the paving stands above the ground here
export function raiseAt() { return RAISE; }
// The level a flight of steps comes down to. at(s) is a point along its foot, s across from -half to half. Where the
// foot is on a walk the steps start from the top of the paving, so it never covers a tread.
export function stepFoot(height, at, half) {
  let y = height(...at(0));
  for (const s of [-half, -half / 2, 0, half / 2, half]) { const [x, z] = at(s); if (paving(x, z).d < 0) y = Math.max(y, height(x, z) + raiseAt(x, z)); }
  return y;
}

// ---- joining the mapped paths: call once, before anything is painted or built
const outsideArea = (ax, az, bx, bz) => { // the parts of a segment outside the area, as [t0, t1]
  let keep = [[0, 1]];
  for (const r of AREA) {
    let t0 = 0, t1 = 1;
    for (let i = 0; i < r.length; i++) {
      const [px, pz] = r[i], [qx, qz] = r[(i + 1) % r.length];
      const sa = (qx - px) * (az - pz) - (qz - pz) * (ax - px), sb = (qx - px) * (bz - pz) - (qz - pz) * (bx - px);
      if (sa < 0 && sb < 0) { t0 = 1; t1 = 0; break; }
      if (sa < 0) t0 = Math.max(t0, sa / (sa - sb)); else if (sb < 0) t1 = Math.min(t1, sa / (sa - sb));
    }
    if (t1 > t0) keep = keep.flatMap(([a, b]) => [[a, Math.min(b, t0)], [Math.max(a, t1), b]]).filter(([a, b]) => b - a > 1e-6);
  }
  return keep;
};
const isFoot = (w) => !w.far && !w.guided && (w.c === 'f' || w.c === 't' || w.c === 'm');
const SNAP = 6.5; // a mapped path cut off at the area's edge is joined to a walk that ends this near
const LINKS = [{ c: 'f', w: 24, p: [1554, -900, 1562, -949], clean: true }]; // a short join the map lacks, east of Regents Drive
// mapped paths that lead nowhere, known by their loose end: dropped, or carried on through the points that follow
const ENDS = [[-155.3, 131.1], [198.9, -162.7], [196, -166], [-279.9, -64.3], [-283.6, -60.6, -316.6, -59.6, -279.4, -65.8]];
const deadEnd = ({ p }) => ENDS.find((e) => [p.slice(-2), ...(e.length < 4 ? [p.slice(0, 2)] : [])].some(([x, z]) => Math.hypot(e[0] - x / 10, e[1] - z / 10) < 0.6));
export function planWays(ways, blocked = () => false) {
  const ends = WALKS.flatMap((w) => [w.pts[0], w.pts[w.pts.length - 1]]).filter(([x, z]) => Math.abs(z) > 115.9 || x < -278.9 || x > 141.9);
  const out = [];
  for (let w of ways) {
    if (!isFoot(w)) { out.push(w); continue; }
    const dead = deadEnd(w);
    if (dead) { if (dead.length < 4) continue; w = { ...w, p: [...w.p.slice(0, -2), ...dead.slice(2).map((v) => Math.round(v * 10))] }; }
    let run = null, cutA = false;
    const flush = (cutB) => {
      if (run) {
        const length = () => run.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - run[i - 1][0], p[1] - run[i - 1][1]) : 0), 0), len = length();
        let joined = true;
        for (const [cut, i] of [[cutA, 0], [cutB, run.length - 1]]) {
          if (!cut) continue;
          const e = ends.map((q) => [Math.hypot(q[0] - run[i][0], q[1] - run[i][1]), q]).sort((a, b) => a[0] - b[0])[0];
          const p = run[i], q = run[i ? i - 1 : 1], l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
          if (e && e[0] < SNAP) run[i] = e[1]; else if (!blocked(p[0] + ((p[0] - q[0]) * 3) / l, p[1] + ((p[1] - q[1]) * 3) / l)) joined = false; // (or it ends at a door)
        }
        if (length() > 0.5 && (joined || len > 12)) out.push({ ...w, p: run.flatMap(([x, z]) => [Math.round(x * 10), Math.round(z * 10)]), loose: !joined });
      }
      run = null; cutA = false;
    };
    for (let k = 0; k + 3 < w.p.length; k += 2) {
      const ax = w.p[k] / 10, az = w.p[k + 1] / 10, bx = w.p[k + 2] / 10, bz = w.p[k + 3] / 10, parts = outsideArea(ax, az, bx, bz);
      if (!parts.length) { flush(false); continue; }
      for (const [t0, t1] of parts) {
        const A = [ax + (bx - ax) * t0, az + (bz - az) * t0], B = [ax + (bx - ax) * t1, az + (bz - az) * t1];
        if (t0 > 0) { flush(true); cutA = true; }
        if (!run) run = [A];
        run.push(B);
        if (t1 < 1) flush(true);
      }
    }
    flush(false);
  }
  return [...out, ...LINKS];
}
// the walks as ways (decimetres), split where they cross each other and `extra`, so a walking graph links up
export function walkWays(extra = []) {
  const lines = [...WALKS.map((w) => ({ w: Math.round(w.w * 10), pts: w.curve ? round(w.pts) : w.pts })), ...extra.map((w) => ({ way: w, pts: Array.from({ length: w.p.length / 2 }, (_, i) => [w.p[2 * i] / 10, w.p[2 * i + 1] / 10]) }))];
  const segs = lines.flatMap((l, li) => l.pts.slice(1).map((b, i) => ({ li, i, a: l.pts[i], b, t: [] })));
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const s = segs[i], q = segs[j]; if (s.li === q.li) continue;
    const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], ex = q.b[0] - q.a[0], ez = q.b[1] - q.a[1], den = dx * ez - dz * ex;
    if (Math.abs(den) < 1e-6) continue;
    const t = ((q.a[0] - s.a[0]) * ez - (q.a[1] - s.a[1]) * ex) / den, u = ((q.a[0] - s.a[0]) * dz - (q.a[1] - s.a[1]) * dx) / den;
    const pad = (g) => 1.2 / (Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]) || 1); // ends that stop just short still join
    if (t < -pad(s) || t > 1 + pad(s) || u < -pad(q) || u > 1 + pad(q)) continue;
    const p = [Math.round((s.a[0] + dx * t) * 10) / 10, Math.round((s.a[1] + dz * t) * 10) / 10];
    s.t.push([t, p]); q.t.push([u, p]);
  }
  const ways = lines.map((l, li) => {
    const p = [];
    const put = ([x, z]) => { const X = Math.round(x * 10), Z = Math.round(z * 10); if (p[p.length - 2] !== X || p[p.length - 1] !== Z) p.push(X, Z); };
    for (const s of segs) if (s.li === li) { if (s.i === 0) put(s.a); for (const [, q] of s.t.sort((a, b) => a[0] - b[0])) put(q); put(s.b); }
    return l.way ? { ...l.way, p } : { c: 'f', w: l.w, p, mall: true };
  });
  return { walks: ways.slice(0, WALKS.length), extra: ways.slice(WALKS.length) };
}
// walks stop at the kerbs of roads and drives
let roadsCut = false;
export function cutRoads(ways) {
  if (roadsCut) return; roadsCut = true;
  for (const w of ways) {
    if (w.c !== 'r' && w.c !== 's') continue;
    const h = w.w / 20 + 0.6;
    for (let k = 0; k + 3 < w.p.length; k += 2) {
      const ax = w.p[k] / 10, az = w.p[k + 1] / 10, bx = w.p[k + 2] / 10, bz = w.p[k + 3] / 10, l = Math.hypot(bx - ax, bz - az);
      if (l < 0.05 || (!inArea(ax, az) && !inArea(bx, bz) && !inArea((ax + bx) / 2, (az + bz) / 2) && !(Math.max(ax, bx) > 135 && Math.min(ax, bx) < 155))) continue;
      const ux = (bx - ax) / l, uz = (bz - az) / l, hole = ccw([[ax - uz * h, az + ux * h], [bx - uz * h, bz + ux * h], [bx + uz * h, bz - ux * h], [ax + uz * h, az - ux * h]]);
      for (let i = PIECES.length - 1; i >= 0; i--) if (PIECES[i].m !== 'x') { const parts = lessRing(PIECES[i].r, hole); if (parts.length !== 1 || parts[0] !== PIECES[i].r) PIECES.splice(i, 1, ...parts.map((r) => ({ ...PIECES[i], r }))); }
    }
  }
  index();
}
// and open up for the curb ramps at the crossings, which walks.js draws. ramps: [x, z, dx, dz, w], from the kerb inward;
// each takes `length` up the walk and slopes of `side` metres to its left and right (tools/walks/ramps.mjs)
export function cutRamps(ramps, length, side) {
  let n = 0; const LAP = 0.012; // the ramps' outlines are kept to the centimetre: the slabs reach this far over them
  for (const [x, z, dx, dz, w] of ramps) {
    if (!w) continue; // the sloped side of another one
    const h = w / 2 + side - LAP, l = length - LAP, at = (s, v) => [x + dx * s - dz * v, z + dz * s + dx * v], hole = ccw([at(-2.5, -h), at(l, -h), at(l, h), at(-2.5, h)]), cx = x + dx * l / 2, cz = z + dz * l / 2;
    for (let i = PIECES.length - 1; i >= 0; i--) {
      const p = PIECES[i]; if (p.m === 'x' || p.plaza || cx < p.bb[0] - 4 || cx > p.bb[2] + 4 || cz < p.bb[1] - 4 || cz > p.bb[3] + 4) continue;
      const parts = lessRing(p.r, hole); if (parts.length === 1 && parts[0] === p.r) continue;
      PIECES.splice(i, 1, ...parts.map((r) => ({ ...p, r }))); n++;
    }
  }
  if (n) index();
  return n;
}
export { segD, rectD };
