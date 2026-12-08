import { secuBowl, SECU_DROP } from './landmarks.js';

// Local regrading where the elevation data (about 10 m) is too coarse for a real level change. Each grade reshapes
// height() inside a box, so the terrain mesh, collision, buildings and props all see the same ground.
//
// Heritage Community stair: the walk between Yahentamitsi Dining Hall (east) and Johnson-Whittle Hall (west) is at
// Stadium Drive level; at its north end one standard flight (OSM steps way 1056440490, x -273.6) climbs to the Heritage
// plaza. The data has the whole slope as a gentle ramp south of the buildings, so the walk is cut down to street level
// between the buildings, eased into the open lawns at the Stadium Drive end, and the plaza starts at the stair head.
export const HERITAGE = {
  x0: -284, x1: -266.6, // between Johnson-Whittle's east wall and Yahentamitsi's west wall (walls hide the cut)
  zS: -505, // Stadium Drive end of the walk
  zFoot: -561.6, zHead: -567, // the flight: 17 risers of 0.17 m on 0.32 m treads (5.4 m)
  stairX: -273.6, stairW: 5,
  L0: 3.9, L1: 4.15, U: 7.05, // street at the south end, walk at the stair foot, plaza
  openW: -520.5, openE: -516.9, // the walk's sides are open lawn south of these (Johnson-Whittle / Yahentamitsi ends)
  feather: 6,
  zCover: -571, // set by applyGrades: first terrain grid row at or north of the stair head (landing/blocks cover to it)
};

// ESJ's west plaza reaches the upper doors. The retaining wall along its south edge
// separates it from the lower atrium court. The model and terrain share these levels.
export const ESJ_WEST = {
  facade: -34.5, west: -56, north: -157, portalNorth: -143, southEdge: -130.4,
  courtEnd: -117, upper: 7.8, lower: 3.85, stairWidth: 4.4, stairRun: 7.68,
};

// SECU Stadium: the elevation data is coarse, so the ground ran above the seats on the hillside and a little above and
// below the field. Inside the bowl the ground is levelled just under the field (SECU_DROP), then eases back up to the
// natural slope over FEATHER metres outside the back wall.
const SECU_FEATHER = 16;
function secuGrade(height, world) {
  const b = world && secuBowl(world); if (!b) return;
  const level = height(b.fx, b.fz) - SECU_DROP, N = 180;
  const R = Array.from({ length: N + 1 }, (_, i) => Math.max(b.outerR((i / N) * Math.PI * 2), 20) + 6.5); // the back wall ring and a little beyond
  const reach = Math.max(...R) + SECU_FEATHER;
  height.grades.push({
    bb: [b.fx - reach, b.fz - reach, b.fx + reach, b.fz + reach],
    at(x, z, h) {
      const dx = x - b.fx, dz = z - b.fz, d = Math.hypot(dx, dz);
      let th = Math.atan2(dz, dx); if (th < 0) th += Math.PI * 2;
      const f = (th / (Math.PI * 2)) * N, i = Math.floor(f), t = f - i, r = R[i] + (R[Math.min(N, i + 1)] - R[i]) * t;
      if (d <= r) return level;
      if (d >= r + SECU_FEATHER) return h;
      const k = (d - r) / SECU_FEATHER, w = k * k * (3 - 2 * k);
      return level + (h - level) * w;
    },
  });
}

export function applyGrades(height, terrain, world = null) {
  secuGrade(height, world);
  const e = ESJ_WEST;
  height.grades.push({
    bb: [e.west - 13, e.north - 8, e.facade + 6, e.courtEnd + 9],
    at(x, z, h) {
      // Keep one mesh cell of low ground under the deck so even its last
      // terrain triangle stays below the lower paving at the retaining wall.
      const cut = Math.min(1, Math.max(0, (z - e.southEdge + 8) / 4));
      const bank = Math.min(1, Math.max(0, (z - e.southEdge + 0.25) / e.stairRun));
      const underDeck = Math.min(1, Math.max(0, (x - e.west) / 2.5));
      const south = bank + (cut - bank) * underDeck;
      const level = e.upper - 0.14 - south * (e.upper - e.lower + 0.22);
      const weight = Math.max(0, Math.min(1, (x - e.west + 13) / 12,
        (e.facade + 6 - x) / 3, (z - e.north + 8) / 7, (e.courtEnd + 9 - z) / 7));
      return h + (level - h) * weight;
    },
  });
  const H = HERITAGE, g = terrain.core;
  // the 4 m terrain mesh can't step: keep the ground low until the first grid row past the stair head, and cover
  // the strip between the head and that row with the stair landing and the retaining blocks
  H.zCover = g.z0 + Math.floor((H.zHead - g.z0) / g.step) * g.step;
  if (H.zCover > H.zHead - 0.5) H.zCover -= g.step;
  const level = (z) => (z >= H.zS ? null : z > H.zFoot ? H.L0 + ((H.L1 - H.L0) * (H.zS - z)) / (H.zS - H.zFoot) : z > H.zCover ? H.L1 : null);
  height.grades.push({
    bb: [H.x0 - H.feather, H.zCover - 0.01, H.x1 + H.feather, H.zS + 0.01],
    at(x, z, h) {
      const lv = level(z);
      if (lv == null) return h;
      if (x >= H.x0 && x <= H.x1) return lv;
      // open sides near Stadium Drive: ease the cut into the lawn
      const d = x < H.x0 ? H.x0 - x : x - H.x1, open = x < H.x0 ? z > H.openW : z > H.openE;
      if (!open || d > H.feather) return h;
      return h + (lv - h) * (1 - d / H.feather);
    },
  });
}

// the stair, its landing and the retaining blocks (students don't use it: their path graph can't climb a stair)
export function inHeritageStair(x, z) {
  const H = HERITAGE;
  return x > H.x0 && x < H.x1 && z < H.zFoot + 0.5 && z > H.zCover - 0.5;
}
