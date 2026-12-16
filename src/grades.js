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
  streetEase: 10, // m north of zS over which the walk eases out of the street's slope
  zCover: -571, // set by applyGrades: first terrain grid row at or north of the stair head (landing/blocks cover to it)
};

// ESJ's west plaza reaches the upper doors. The retaining wall along its south edge
// separates it from the lower atrium court. The model and terrain share these levels.
export const ESJ_WEST = {
  facade: -34.5, west: -56, north: -157, portalNorth: -143, southEdge: -130.4,
  courtEnd: -117, upper: 7.8, lower: 3.85, stairWidth: 4.4,
  // The walk from the west is level at the plaza height. The stair leaves its south edge at the west end going south
  // (stairDown1 treads), turns on a square landing, then runs west (stairDown2 treads) to a paved apron in a cut.
  stairTread: 0.32, stairDown1: 11, stairDown2: 12, padWest: -66, apronWest: -64.5,
};

// SECU Stadium: the elevation data is coarse, so the ground ran above the seats on the hillside and a little above and
// below the field. Inside the bowl the ground is levelled just under the field (SECU_DROP), then eases back up to the
// natural slope over FEATHER metres outside the back wall. Where a road passes closer than that (Stadium Drive behind
// the south stands), the ground instead eases back up under the top rows, inside the back wall (which runs from below
// the field to the top row and hides the step), so outside the wall the road and its shoulders keep their real height.
const SECU_FEATHER = 16, ROAD_KEEP = 1.5; // m of shoulder beside a road that must stay at its own height
const UNDER_ROWS = 8; // m inside the back wall over which the ground climbs back to the hillside, where a road is near
const UNDER_CLEAR = 6; // m the top row must stand above the hillside there
function roadSegs(world, bb, name) {
  const segs = [];
  for (const w of world.ways || []) {
    if (w.c !== 'r' || !name.test(w.n || '')) continue;
    const p = w.p, hw = (w.w || 20) / 20;
    for (let k = 0; k + 3 < p.length; k += 2) {
      const ax = p[k] / 10, az = p[k + 1] / 10, bx = p[k + 2] / 10, bz = p[k + 3] / 10;
      if (Math.max(ax, bx) < bb[0] || Math.min(ax, bx) > bb[2] || Math.max(az, bz) < bb[1] || Math.min(az, bz) > bb[3]) continue;
      segs.push([ax, az, bx, bz, hw]);
    }
  }
  return segs;
}
// how far (x, z) is from the nearest road's edge (negative: on the road)
function roadGap(segs, x, z) {
  let m = Infinity;
  for (const [ax, az, bx, bz, hw] of segs) {
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t) - hw);
  }
  return m;
}
function secuGrade(height, world) {
  const b = world && secuBowl(world); if (!b) return;
  const level = height(b.fx, b.fz) - SECU_DROP, N = 180;
  const R = Array.from({ length: N + 1 }, (_, i) => Math.max(b.outerR((i / N) * Math.PI * 2), 20) + 6.5); // the back wall ring and a little beyond
  const reach = Math.max(...R) + SECU_FEATHER;
  const bb = [b.fx - reach, b.fz - reach, b.fx + reach, b.fz + reach];
  // per direction: does a road come within the usual ease? Those directions (widened a little, then softened so
  // there is no seam) ease up under the seats instead: S..E is where the ground goes from level back to the hillside
  const segs = roadSegs(world, bb, /^Stadium Drive$/);
  const near = R.map((r, i) => {
    const th = (i / N) * Math.PI * 2, cx = Math.cos(th), cz = Math.sin(th);
    for (let s = 0; s <= SECU_FEATHER; s += 0.5) if (roadGap(segs, b.fx + cx * (r + s), b.fz + cz * (r + s)) < ROAD_KEEP) return 1;
    return 0;
  });
  // only where the stands are tall enough for the hillside to fit under their top rows
  const tall = R.map((r, i) => {
    const th = (i / N) * Math.PI * 2, hill = height(b.fx + Math.cos(th) * (r - 6.5), b.fz + Math.sin(th) * (r - 6.5)) - level;
    return b.rake(th) >= hill + UNDER_CLEAR ? 1 : 0;
  });
  const at_ = (a, i) => a[((i % N) + N) % N];
  const wide = near.map((_, i) => { let m = 0; for (let k = -8; k <= 8; k++) m = Math.max(m, at_(near, i + k)); return m; });
  const q = wide.map((_, i) => { let t = 0; for (let k = -8; k <= 8; k++) t += at_(wide, i + k); return t / 17; }); // 1 wherever a road is near
  // fade out before the stands get too low: 0 on any low stretch, 1 four samples inside a tall one
  const tallIn = tall.map((_, i) => { let m = 1; for (let k = -4; k <= 4; k++) m = Math.min(m, at_(tall, i + k)); return m; });
  for (let i = 0; i <= N; i++) { let t = 0; for (let k = -4; k <= 4; k++) t += at_(tallIn, i + k); q[i] *= Math.min(at_(tall, i), t / 9); }
  // two shapes: the usual one (level to the ring, then a FEATHER ramp) and the road one (ramp under the top rows, done
  // just outside the back wall). Blending the heights by q keeps every slope no steeper than one of the two.
  const ease = (d, a, e, h) => { if (d <= a) return level; if (d >= e) return h; const k = (d - a) / (e - a); return level + (h - level) * k * k * (3 - 2 * k); };
  height.grades.push({
    bb,
    at(x, z, h) {
      const dx = x - b.fx, dz = z - b.fz, d = Math.hypot(dx, dz);
      let th = Math.atan2(dz, dx); if (th < 0) th += Math.PI * 2;
      const f = (th / (Math.PI * 2)) * N, i = Math.floor(f), t = f - i, j = Math.min(N, i + 1);
      const r = R[i] + (R[j] - R[i]) * t, qq = q[i] + (q[j] - q[i]) * t;
      const usual = ease(d, r, r + SECU_FEATHER, h);
      if (qq <= 0) return usual;
      const wall = r - 6.5;
      return usual + (ease(d, wall - UNDER_ROWS, wall + 0.5, h) - usual) * qq;
    },
  });
}

export function applyGrades(height, terrain, world = null) {
  secuGrade(height, world);
  const e = ESJ_WEST;
  height.grades.push({
    bb: [e.west - 34, e.north - 8, e.facade + 6, e.courtEnd + 9],
    at(x, z, h) {
      const walk = e.upper - 0.05, dip = walk - (e.lower - 0.36); // the walk meets the plaza paving almost flush; low ground stays under the deck
      let south;
      if (x >= e.west) south = Math.min(1, Math.max(0, (z - e.southEdge + 8) / 4));
      else {
        // west of the plaza the walk stays level; the ground past the stair's railing falls to the lower court
        const bank = Math.min(1, Math.max(0, (z - e.southEdge) / 4.5));
        south = bank * Math.min(1, Math.max(0, (x - (e.padWest - 12)) / 12));
      }
      const level = walk - south * dip;
      const weight = Math.max(0, Math.min(1, (x - (e.west - 34)) / 12, (e.facade + 6 - x) / 3, (z - e.north + 8) / 7, (e.courtEnd + 9 - z) / 7));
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
      let lv = level(z);
      if (lv == null) return h;
      // Stadium Drive crosses the walk's south end: ease the walk into the street's own slope there, so the road
      // has no flat shelf with a step at each end
      const e = Math.min(1, (H.zS - z) / H.streetEase); lv = h + (lv - h) * e * e * (3 - 2 * e);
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
