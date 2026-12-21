// Cheap 2D collision: building walls as segments on a grid, tree trunks and props as circles, roofs as floors.
import { pip } from './buildings.js';

const CELL = 16;
export const CRASH_SPEED = 4.5; // m/s into the obstacle, measured along the contact normal
// on foot the bar is higher than any run (huss 7 m/s, x1.3 on caffeine): a sprint into a bench or pole just stops you
export const FOOT_CRASH_SPEED = 10;

// ground: the terrain with the raised walks and sunk roads in (walks.js); without them the two are the same
export function makeCollision(height, ground = height) {
  const segs = new Map();   // cell -> [{ax,az,bx,bz,b}]
  const solids = [];         // {ring, holes, base, top, name, id}
  const circles = new Map(); // cell -> [{x,z,r,top}]
  const surfaces = [];       // {bb:[x0,z0,x1,z1], at(x,z) -> y | null}: stands, fountain, field
  const hollows = [];        // walkable interiors: {y0, y1, contains(x,z)}; their solids are open between y0 and y1
  const surfCells = new Map(); // cell -> surfaces whose bb touches it (hundreds of spec'd steps and roofs)
  const pits = [];           // {bb, at(x,z) -> floor y | null}: ground BELOW the terrain (pools)
  const key = (gx, gz) => gx * 100003 + gz;
  function addSurface(s) {
    surfaces.push(s);
    for (let gx = Math.floor(s.bb[0] / CELL); gx <= Math.floor(s.bb[2] / CELL); gx++)
      for (let gz = Math.floor(s.bb[1] / CELL); gz <= Math.floor(s.bb[3] / CELL); gz++) {
        const k = key(gx, gz); if (!surfCells.has(k)) surfCells.set(k, []); surfCells.get(k).push(s);
      }
    return s;
  }
  function surfaceAt(x, z, maxY = Infinity, includeStairs = false) {
    let best = null;
    const list = surfCells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (list) for (const s of list) {
      if (x < s.bb[0] || x > s.bb[2] || z < s.bb[1] || z > s.bb[3]) continue;
      const y = s.at(x, z);
      if (y != null && (y <= maxY || (includeStairs && s.stairs)) && (best == null || y > best)) best = y;
    }
    return best;
  }
  function addPit(p) { pits.push(p); return p; }
  function pitAt(x, z) {
    for (const p of pits) if (x >= p.bb[0] && x <= p.bb[2] && z >= p.bb[1] && z <= p.bb[3]) { const y = p.at(x, z); if (y != null) return y; }
    return null;
  }

  function addSolid(s) {
    const bi = solids.length; solids.push(s);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    // optional per-edge hooks on the outer ring: edgeY0(i) -> wall starts at this height (an opening below it),
    // cuts: [{i, t0, t1}] remove part of edge i (doorways)
    [s.ring, ...(s.holes || [])].forEach((r, ri) => {
      for (let i = 0; i < r.length; i++) {
        const a = r[i], c = r[(i + 1) % r.length];
        x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); z0 = Math.min(z0, a[1]); z1 = Math.max(z1, a[1]);
        const y0 = ri === 0 && s.edgeY0 ? s.edgeY0(i) : null;
        let parts = [[0, 1]];
        if (ri === 0 && s.cuts) for (const ct of s.cuts) if (ct.i === i) parts = parts.flatMap(([p0, p1]) => [[p0, Math.min(p1, ct.t0)], [Math.max(p0, ct.t1), p1]]).filter(([p0, p1]) => p1 - p0 > 1e-3);
        for (const [p0, p1] of parts) {
          const ax = a[0] + (c[0] - a[0]) * p0, az = a[1] + (c[1] - a[1]) * p0, bx = a[0] + (c[0] - a[0]) * p1, bz = a[1] + (c[1] - a[1]) * p1;
          const seg = { ax, az, bx, bz, b: bi, y0 };
          for (let gx = Math.floor(Math.min(ax, bx) / CELL - 0.1); gx <= Math.floor(Math.max(ax, bx) / CELL + 0.1); gx++)
            for (let gz = Math.floor(Math.min(az, bz) / CELL - 0.1); gz <= Math.floor(Math.max(az, bz) / CELL + 0.1); gz++) {
              const k = key(gx, gz); if (!segs.has(k)) segs.set(k, []); segs.get(k).push(seg);
            }
        }
      }
    });
    s.bb = [x0, z0, x1, z1];
    // also index the solid itself for point queries (roofs)
    for (let gx = Math.floor(x0 / CELL); gx <= Math.floor(x1 / CELL); gx++)
      for (let gz = Math.floor(z0 / CELL); gz <= Math.floor(z1 / CELL); gz++) {
        const k = key(gx, gz) + 0.5; if (!segs.has(k)) segs.set(k, []); segs.get(k).push({ solid: bi });
      }
  }
  function addCircle(x, z, r, top = 1e9, bottom = -1e9) {
    const c = { x, z, r, top, bottom };
    for (let gx = Math.floor((x - r) / CELL); gx <= Math.floor((x + r) / CELL); gx++)
      for (let gz = Math.floor((z - r) / CELL); gz <= Math.floor((z + r) / CELL); gz++) {
        const k = key(gx, gz); if (!circles.has(k)) circles.set(k, []); circles.get(k).push(c);
      }
    return c;
  }
  function addCrashProp(x, z, r, bottom, top) {
    addCircle(x, z, r, top, bottom).crashable = true;
  }

  // Sweep the player's horizontal capsule against nearby props. A fast dash can
  // cross a whole lamp post between frames. Use the entry normal for the rebound.
  function propImpact(x, y, z, end, r, dt, minSpeed = CRASH_SPEED) {
    const dx = end.x - x, dz = end.z - z, length = Math.hypot(dx, dz);
    if (dt <= 0 || length <= minSpeed * dt) return null;
    const ux = dx / length, uz = dz / length;
    const gx0 = Math.floor((Math.min(x, end.x) - r) / CELL), gx1 = Math.floor((Math.max(x, end.x) + r) / CELL);
    const gz0 = Math.floor((Math.min(z, end.z) - r) / CELL), gz1 = Math.floor((Math.max(z, end.z) + r) / CELL);
    let hit = null;
    for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
      const list = circles.get(key(gx, gz));
      if (!list) continue;
      for (const c of list) {
        if (!c.crashable || c.off) continue;
        const ox = c.x - x, oz = c.z - z, ahead = ox * ux + oz * uz, side = ox * uz - oz * ux;
        const radius = c.r + r;
        if (ahead <= 0 || Math.abs(side) >= radius) continue;
        const distance = Math.max(0, ahead - Math.sqrt(radius * radius - side * side));
        const t = distance / length;
        if (t > 1 || (hit && t >= hit.t)) continue;
        const feet = y + t * (end.y - y);
        if (feet >= c.top || feet + 1.75 <= c.bottom) continue;
        const cx = distance * ux - ox, cz = distance * uz - oz, d = Math.hypot(cx, cz);
        const nx = cx / d, nz = cz / d, into = -(dx * nx + dz * nz) / dt;
        if (into > minSpeed) hit = { t, nx, nz, into };
      }
    }
    return hit;
  }

  // with y given, a hollow solid (a walkable interior) does not count between its floor and ceiling
  const inHollow = (s, y) => s.hollow && y !== undefined && y >= s.hollow.y0 - 0.75 && y < s.hollow.y1;
  function solidAt(x, z, y) {
    const list = segs.get(key(Math.floor(x / CELL), Math.floor(z / CELL)) + 0.5);
    if (!list) return null;
    for (const { solid } of list) {
      const s = solids[solid];
      if (x < s.bb[0] || x > s.bb[2] || z < s.bb[1] || z > s.bb[3]) continue;
      if (inHollow(s, y)) continue;
      if (pip(x, z, s.ring) && !(s.holes || []).some((h) => pip(x, z, h))) return s;
    }
    return null;
  }

  // floor under (x,z) for something at height y: terrain, or a roof/deck we are above
  function groundAt(x, z, y = 1e9, includeStairs = false) {
    let g = ground(x, z);
    if (pits.length) { const pt = pitAt(x, z); if (pt != null) g = pt; }
    const sf = surfaceAt(x, z, y + 0.75, includeStairs);
    if (sf != null) g = Math.max(g, sf);
    const s = solidAt(x, z, y);
    if (s && y >= s.top - 0.7) g = Math.max(g, s.top);
    const cl = circles.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (cl) for (const c of cl) if (!c.off && c.top < 1e8 && y >= c.top - 0.5 && (x - c.x) ** 2 + (z - c.z) ** 2 < c.r * c.r) g = Math.max(g, c.top);
    return g;
  }

  // push a vertical capsule (x,z radius r, feet y, height h) out of walls and circles. Mutates pos.
  function resolve(pos, r, h = 1.75) {
    for (let iter = 0; iter < 3; iter++) {
      let moved = false;
      const gx0 = Math.floor((pos.x - r) / CELL), gx1 = Math.floor((pos.x + r) / CELL);
      const gz0 = Math.floor((pos.z - r) / CELL), gz1 = Math.floor((pos.z + r) / CELL);
      for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
        const list = segs.get(key(gx, gz));
        if (list) for (const sg of list) {
          const s = solids[sg.b];
          if (pos.y >= s.top - 0.4 || pos.y + h <= s.bottomY || (sg.y0 != null && pos.y + h <= sg.y0)) continue;
          const dx = sg.bx - sg.ax, dz = sg.bz - sg.az, l = dx * dx + dz * dz;
          let t = l ? ((pos.x - sg.ax) * dx + (pos.z - sg.az) * dz) / l : 0;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const cx = sg.ax + t * dx, cz = sg.az + t * dz;
          let ox = pos.x - cx, oz = pos.z - cz;
          const d2 = ox * ox + oz * oz;
          if (d2 < r * r) {
            const d = Math.sqrt(d2) || 1e-4;
            if (d2 < 1e-8) { ox = -dz; oz = dx; }
            const push = (r - d) / d;
            pos.x += ox * push; pos.z += oz * push; moved = true;
          }
        }
        const cl = circles.get(key(gx, gz));
        if (cl) for (const c of cl) {
          if (c.off || pos.y >= c.top - 0.4 || pos.y + h <= c.bottom) continue;
          const ox = pos.x - c.x, oz = pos.z - c.z, rr = r + c.r, d2 = ox * ox + oz * oz;
          if (d2 < rr * rr && d2 > 1e-8) { const d = Math.sqrt(d2), push = (rr - d) / d; pos.x += ox * push; pos.z += oz * push; moved = true; }
        }
      }
      if (!moved) break;
    }
  }

  // is the segment from a to b (3D) blocked by a building? (camera pull-in)
  // a camera that starts inside an interior stays inside it; one that starts outside cannot see in through walls
  function hollowAt(x, z, y) { for (const H of hollows) if (y >= H.y0 - 0.75 && y < H.y1 && H.contains(x, z)) return H; return null; }
  // how far (0..1) along a->b before it hits something. The first hit is refined by bisection, so the answer moves
  // smoothly as the ray turns (a camera pulled in by it doesn't jump between sample steps). terrain: false ignores the
  // ground (the camera handles that by riding up over it instead).
  function blocked(ax, ay, az, bx, by, bz, steps = 10, terrain = true) {
    const H = hollowAt(ax, az, ay);
    const hit = (t) => {
      const x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t;
      if (terrain && y < height(x, z) + 0.3) return true;
      if (H && (!H.contains(x, z) || y > H.y1 - 0.25)) return true;
      const s = solidAt(x, z, H ? y : undefined);
      return !!(s && y < s.top + 0.2 && y > s.bottomY);
    };
    for (let i = 1; i <= steps; i++) {
      if (!hit(i / steps)) continue;
      let lo = (i - 1) / steps, hi = i / steps;
      for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2; if (hit(m)) hi = m; else lo = m; }
      return lo;
    }
    return 1;
  }
  function addHollow(H) { hollows.push(H); return H; }
  // ceiling over (x,z) for something standing at y inside an interior, or null
  function ceilingAt(x, z, y) { const H = hollowAt(x, z, y); return H ? H.y1 : null; }

  return { addSolid, addCircle, addCrashProp, propImpact, addSurface, addHollow, addPit, surfaceAt, pitAt, solidAt, groundAt, ceilingAt, hollowAt, resolve, blocked, solids };
}

export function loadBuildingSolids(col, list) {
  for (const s of list) { if (s.bottomY == null) s.bottomY = s.base - 3; col.addSolid(s); } // spec'd archway spans keep theirs
}
