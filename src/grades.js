import { secuBowl, SECU_DROP } from './landmarks.js';
import { GRADE, mallGrade, RAISE, LIBRARY, TERRACE, BEDS, planWays, walkWays, cutRoads, inArea } from './mall-plan.js';
import { decodeRing } from './data.js';
import { cleanFootways } from './pathclean.js';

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
  facade: -34.5, southEdge: -120.6, padWest: -66,
  // Looking east across the plaza, the guard ends against the rightmost pier.
  portalWidth: 8.2, pier: 0.55,
  get portalNorth() { return this.southEdge - this.portalWidth; },
  upper: 7.8, lower: 3.85, stairWidth: 3.2, wallWidth: 0.4,
  stairInset: 3, stairTread: 0.36, stairDown1: 11, stairDown2: 12,
  // Snap the outside edges of the paving to terrain vertices in applyGrades.
  west: -64, east: -32, north: -158, courtEnd: -86, wallX: -60, wallEnd: -78,
  returnWidth: 3, apronWidth: 4, returnAngle: Math.atan(0.32), apronDepth: 2.5,
};

// Campus Drive footway and the recessed ground-floor entrance between the two brick wings.
export const ESJ_NORTH = {
  x: 26.35, width: 7.6, walk: 1.93, drop: 0.8, steps: 5, head: -161.4, foot: -159.2, edge: -162.57,
};
// Esri World Imagery z20, tiles 300180–1 / 400791–2. The short service
// drive opens into this court between ESJ and Symons.
const west = 56.1, east = 81.8, north = -138.8, south = -115.4;
export const ESJ_LOT = {
  west, east, north, south, t: 'parking', coverWays: true,
  p: [west, north, east, north, east, south, west, south].map(v => Math.round(v * 10)),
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

// Keep the painted ways intact. Replace the survey's stair centerlines
// in the walking graph with routes through the actual modeled landings.
function esjPedestrianWays(ways, e) {
  if (!ways.some(({ p }) => p[0] === -607 && p[1] === -1227)) return ways;
  const routes = ways.filter(({ c, p }) => {
    if (c !== 'f' && c !== 't') return true;
    const [x, z] = p;
    if (x === -620 && z === -1673) return false; // splice in the west junction
    if (x === -607 && (z === -1227 || z === -1207) && p[2] > x) return false;
    if (x === -613 && z === -738 && p[2] === -582) return false;
    return !(x > -600 && x < -340 && z >= -1220 && z < -770);
  });
  const turn = e.wallX + e.stairInset + e.stairWidth / 2;
  const exit = e.southEdge + e.stairDown1 * e.stairTread + e.stairWidth / 2;
  const hx = e.wallX + e.apronWidth / 2, hz = e.wallEnd - e.apronDepth;
  const along = z => hx + (hz - z) * Math.tan(e.returnAngle);
  const south = hz + 1.15;
  const crossing = e.courtEnd - 5.5; // clear both rail extensions at the bottom
  const route = (...points) => routes.push({ c: 'f', guided: true, w: 20, p: points.map(v => Math.round(v * 10)) });
  route(-62, -167.3, -60.7, -122.7, -61.3, -73.8, -61.8, -58.2, -61, -45.4);
  route(-60.7, -122.7, turn, -122.7, turn, exit, along(exit), exit,
    along(crossing), crossing, along(south), south, -61.3, -73.8);
  route(turn, -122.7, -37.5, -122.7, -38.2, -156.6);
  route(along(exit), exit, -37.6, exit, -37.6, crossing, along(crossing), crossing);
  return routes;
}

const FRONT_FOOT = 3.73; // the front walk's level where it reaches ESJ's south side
const hasMall = (world) => !!world?.areas?.some((a) => a.n === 'McKeldin Mall');
function esjGrade(height, terrain, world) {
  const e = ESJ_WEST, grid = terrain.core;
  const gridX = x => grid.x0 + Math.round((x - grid.x0) / grid.step) * grid.step;
  const gridZ = z => grid.z0 + Math.round((z - grid.z0) / grid.step) * grid.step;
  e.west = gridX(-64);
  e.east = gridX(e.facade + grid.step);
  e.wallX = e.west + grid.step;
  e.north = gridZ(-158);
  e.courtEnd = gridZ(-87);
  e.wallEnd = e.courtEnd + 2 * grid.step;
  // The diagonal stair replaces this baked uphill footway. Remove it before
  // the ground painter and pedestrian graph pick up the obsolete slope.
  if (world?.ways) world.ways = world.ways.filter(({ c, p }) =>
    !(c === 'f' && p.length === 4 && p[0] === -532 && p[1] === -924 && p[2] === -464 && p[3] === -1120));
  if (world?.ways) world.pedestrianWays = esjPedestrianWays(world.ways, e);
  // The concrete replaces whole terrain cells. No triangle can slope from the
  // high sidewalk into the court, or show through a tread. The narrow strip
  // continues past the court until the lawn rises to meet the walk again.
  height.cutouts = [
    [e.west, e.north, e.east, e.courtEnd],
    [e.west, e.courtEnd, e.wallX, e.wallEnd],
  ];
  // The Campus Drive walk descends along the north wing. Taper the
  // plaza's lift across the facade, ending at the east walk in the lawn.
  const road = gridZ(-175), eastWalk = gridX(26), mall = hasMall(world);
  // Walks stand RAISE above the lawn, so the lawn round the plaza lies that much lower than its paving: they meet level.
  const sunk = mall ? RAISE : 0;
  const clamp = t => Math.max(0, Math.min(1, t));
  const ease = t => t * t * (3 - 2 * t);
  height.grades.push({
    bb: [e.padWest - 24, road, eastWalk, e.wallEnd + (mall ? 24 : 16)],
    at(x, z, h) {
      if (z < e.north + 16) {
        const t = clamp((x - e.east) / (eastWalk - e.east));
        const along = (1 - t) ** 2 * (1 + t);
        const across = ease(clamp((z - road) / (e.north - road)));
        const west = clamp((x - e.padWest + 24) / 12);
        // Return to the existing grade under the building.
        const inside = ease(clamp((z - e.north - 4) / 12));
        const pad = clamp((e.east + 8 - x) / 4);
        const weight = west * across * (along + (pad - along) * inside);
        const level = e.upper - sunk; return weight === 1 ? level : h + (level - h) * weight;
      }
      // The southern path meets the full width of the new upper landing.
      const rise = clamp((z - e.courtEnd - grid.step) / grid.step);
      // With the Mall's walks in, the front walk comes down from that landing at one even slope, to the lawn's own level.
      const out = x - e.wallX - e.apronWidth;
      const low = e.lower + (mall ? e.upper - (e.upper - FRONT_FOOT) * clamp(out / 20) - e.lower : (e.upper - e.lower) * clamp(1 - out / 16)) * rise;
      const level = (x < e.wallX || z < e.southEdge ? e.upper : low) - sunk;
      // Only blend back into campus outside the level approaches.
      const weight = clamp(Math.min((x - e.padWest + 24) / 12, (e.east + 8 - x) / 4,
        mall ? (e.wallEnd + 24 - z) / 20 : (e.wallEnd + 16 - z) / 12,
        Math.max((e.wallX + 16 - x) / 12, (e.courtEnd + 16 - z) / 12, mall ? rise * clamp((24 - out) / 4) : 0)));
      return weight === 1 ? level : h + (level - h) * weight;
    },
  });
}

function campusDriveGrade(height, grid, world) {
  const n = ESJ_NORTH;
  n.edge = grid.z0 + Math.round((-162.6 - grid.z0) / grid.step) * grid.step;
  const clamp = t => Math.min(1, Math.max(0, t));
  const sunk = hasMall(world) ? RAISE : 0; // the walk to the door stands that far above the lawn: they meet level
  // Keep both rows bracketing the sidewalk level. Drop the next row
  // below the treads so even the bottom riser clears the terrain mesh.
  height.grades.push({
    bb: [14, -172, 39, -148],
    at(x, z, h) {
      const weight = clamp(Math.min((x - 14) / 6, (39 - x) / 6, (z + 172) / 5, (-148 - z) / 6));
      const bed = n.walk - sunk - (n.drop + 0.23 - sunk) * clamp((z - n.edge) / grid.step);
      return h + (bed - h) * weight;
    },
  });
  // A single gentle crossfall keeps the stalls, wheels and painted lines on
  // the same plane. Blend into the existing drive and the perimeter walks.
  height.grades.push({
    bb: [48, -149, 92, -105],
    at(x, z, h) {
      const weight = clamp(Math.min((x - 48) / 6, (92 - x) / 7, (z + 149) / 6, (-105 - z) / 6));
      return h + (-0.06 * (x - ESJ_LOT.west) - h) * weight;
    },
  });
  if (world?.areas && !world.areas.includes(ESJ_LOT)) world.areas.push(ESJ_LOT);
}

// McKeldin Mall's sundial plaza and the stepped landings beside the fountain. The 4 m terrain mesh can't step, so
// those cells are cut out and terrain.js lays a fine patch of lawn there instead (height.lawnPatches).
function mallPlazaGrade(height, grid) {
  const snapX = (x, f) => grid.x0 + f((x - grid.x0) / grid.step) * grid.step, snapZ = (z, f) => grid.z0 + f((z - grid.z0) / grid.step) * grid.step;
  height.grades.push({ bb: GRADE.bb, at: mallGrade });
  // The two library walks share the plaza's level all the way to the corner
  // crossings. Include the terrain vertices bracketing both walks: the slabs
  // follow the 4 m mesh. Keep the drop to the lower terrace behind its wall.
  const clamp = t => Math.max(0, Math.min(1, t)), edge = snapX(LIBRARY.x1, Math.ceil);
  const zN = snapZ(BEDS[0].z0, Math.floor), zS = snapZ(BEDS.at(-1).z1, Math.ceil);
  height.grades.push({
    bb: [-260, -66, -205, 69],
    at(x, z, h) {
      const eastRun = 4 + 12 * clamp((Math.abs(z - 2.5) - 13) / 15);
      const across = clamp(Math.min((x + 260) / 8, 1 - (x - edge) / eastRun));
      const north = Math.max(0, zN - z), south = Math.max(0, z - zS);
      const target = LIBRARY.level - RAISE + 0.125 * north + 0.08 * south;
      const level = h + (target - h) * across * clamp(Math.min(z + 66, 69 - z) / 4);
      // Cut the bank behind the retaining walls. Leave a full mesh cell of
      // flat turf at the foot of both flights before blending into the Mall.
      if (x <= edge) return level;
      const bank = Math.max(TERRACE.lawn - 0.035, LIBRARY.level - RAISE - 0.4 * (x - edge));
      const acrossBank = clamp((TERRACE.outer + 10 - Math.abs(z - 2.5)) / 7);
      return level + (bank - level) * acrossBank * clamp((TERRACE.foot + 9 - x) / 5);
    },
  });
  const patch = [snapX(-76, Math.floor), snapZ(-18, Math.floor), snapX(64, Math.ceil), snapZ(18, Math.ceil)];
  height.cutouts = [...(height.cutouts || []), patch];
  height.lawnPatches = [patch];
  height.lattice = { x0: grid.x0, z0: grid.z0, step: grid.step }; // the ground mesh, for the walks on it (mall.js)
}

function joinPaths(world) {
  const rings = world.buildings.map((b) => { const r = decodeRing(b.p), xs = r.map((p) => p[0]), zs = r.map((p) => p[1]); return { r, bb: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] }; })
    .filter(({ bb }) => bb[2] > -310 && bb[0] < 200 && bb[3] > -140 && bb[1] < 140);
  const blocked = (x, z) => rings.some(({ r, bb }) => {
    if (x < bb[0] || x > bb[2] || z < bb[1] || z > bb[3]) return false;
    let inside = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) inside = !inside;
    return inside;
  });
  // straighten the mapped footways round the Mall (the ESJ approach's surveyed nodes stay put: esjPedestrianWays
  // finds them by position)
  const keep = (x, z) => x > -650 && x < -300 && z > -1720 && z < -700;
  const raw = world.pedestrianWays ?? world.ways;
  world.ways = [...planWays(cleanFootways(world.ways, blocked, keep), blocked), ...walkWays().walks];
  // Split both through walks at the doors and the route to the lower terrace.
  // The old mapped connectors cut diagonally through the new planting beds.
  const { landing, face, foot, wing, outer } = TERRACE, turn = (landing + face) / 2;
  const links = [[-242.8, 2.5, LIBRARY.west, 2.5], [LIBRARY.east, 2.5, turn, 2.5],
    ...[-1, 1].map(side => {
      const z = 2.5 + side * (wing + outer) / 2;
      return [turn, 2.5, turn, z, foot + 0.5, z];
    })]
    .map(p => ({ c: 'f', w: 24, guided: true, p: p.map(v => Math.round(v * 10)) }));
  const { walks, extra } = walkWays([...raw.filter(w => w.guided), ...links]);
  world.pedestrianWays = [...planWays(cleanFootways(raw, blocked, keep), blocked).filter((w) => !w.guided), ...walks, ...extra];
}

// McKeldin Mall and the buildings round it have their own walks (mall-plan.js). The mapped footways there make way for
// them, and the paths that reach the edge of that area are joined to the walk that meets them.
// baked: the baked walks come next (walks.js), so the mapped footways, which they replace, are left as they are.
function joinMallPaths(world, baked) {
  if (!baked) joinPaths(world);
  cutRoads(world.ways);
  // the map's plaza areas there are walks now
  world.areas = world.areas.filter((a) => !(a.t === 'plaza' && inArea(a.p[0] / 10, a.p[1] / 10)));
  // the lot beside Library Lane is mapped right over the verge and its sidewalk: it stops at the lane's kerb
  for (const a of world.areas) {
    const r = a.t === 'parking' ? decodeRing(a.p) : [], i = r.findIndex(([x, z]) => Math.abs(x + 284) < 1 && Math.abs(z - 70) < 1);
    if (i < 0 || !r.some(([x, z]) => x < -313 && Math.abs(z - 34) < 1)) continue;
    const bend = [[-290.1, r[i][1]], [-290.1, 51.9], [r[i][0], 51.9]], next = r[(i + 1) % r.length];
    if (next[1] > r[i][1] - 1) bend.reverse();
    r.splice(i, 1, ...bend); a.p = r.flat().map((v) => Math.round(v * 10));
  }
}

export function applyGrades(height, terrain, world = null, specs = null, baked = false) {
  secuGrade(height, world);
  // Leave the terrain intact if the custom buildings are disabled or failed to load.
  const esj = specs?.byId.get(476961971);
  if (!specs || (esj?.spec.features?.some(f => f.name === 'esjWest') && specs.customs[esj.zone]?.esjWest)) {
    esjGrade(height, terrain, world);
  }
  if (!specs || (esj?.spec.features?.some(f => f.name === 'esjNorth') && specs.customs[esj.zone]?.esjNorth)) {
    campusDriveGrade(height, terrain.core, world);
  }
  if (hasMall(world)) { mallPlazaGrade(height, terrain.core); joinMallPaths(world, baked); }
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
  // The Stadium Drive floor of Yahentamitsi is one level. The coarse
  // terrain previously rose through its glazing and the lower entrance.
  // Blend the level back to the street and to the walk beside the west wall.
  height.grades.push({
    bb: [-267, -549, -201, -509],
    at(x, z, h) {
      const clamp = v => Math.max(0, Math.min(1, v));
      const weight = Math.min(clamp((x + 267) / 4), clamp((-201 - x) / 8),
        clamp((z + 549) / 8), clamp((-509 - z) / 8));
      return h + (H.L1 - h) * weight;
    },
  });
}
