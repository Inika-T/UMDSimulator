// Parking: rows of stalls for every lot, each stall with a concrete parking block at its head. The lots are only outlines
// on the map, so the rows follow what is there: first along the lot's edges, then on both sides of its mapped driving
// lanes, then across what is still empty. Every stall keeps a lane free in front of it and stays off roads and walks.
import { STALL } from '../../src/walks.js';
import { simplify, pip, bbox, dist } from './geom.mjs';

const DEEP = 5.2; // how long a stall is
const CELL = 0.35, LANE = 5.6;

// lots: rings. roads: [{ pts, hw }]. asphalt(x, z), blocked(x, z): the baked ground. -> rows [x, z, ax, az, side, n, depth, width]:
// (x, z) the corner the row starts from, a along the heads, the stalls open to side * (-az, ax)
export function stallRows({ lots, roads, asphalt, blocked }) {
  const segs = new Map(), G = 12, key = (i, j) => i + ',' + j;
  const addSeg = (a, b, hw) => { const s = [a, b, hw]; for (let i = Math.floor((Math.min(a[0], b[0]) - hw - 1) / G); i <= Math.floor((Math.max(a[0], b[0]) + hw + 1) / G); i++) for (let j = Math.floor((Math.min(a[1], b[1]) - hw - 1) / G); j <= Math.floor((Math.max(a[1], b[1]) + hw + 1) / G); j++) { const k = key(i, j); if (!segs.has(k)) segs.set(k, []); segs.get(k).push(s); } };
  const ends = new Map(); for (const r of roads) for (const p of [r.pts[0], r.pts.at(-1)]) { const k = p.map((v) => v.toFixed(1)).join(); ends.set(k, (ends.get(k) || 0) + 1); }
  for (const r of roads) {
    for (let i = 1; i < r.pts.length; i++) addSeg(r.pts[i - 1], r.pts[i], r.hw + 0.15);
    for (const [p, q] of [[r.pts[0], r.pts[1]], [r.pts.at(-1), r.pts.at(-2)]]) if (ends.get(p.map((v) => v.toFixed(1)).join()) === 1) { const l = dist(p, q) || 1; addSeg(p, [p[0] + ((p[0] - q[0]) / l) * 5, p[1] + ((p[1] - q[1]) / l) * 5], r.hw + 0.15); } // a drive that ends in a lot: the way in stays open
  }
  const onRoad = (x, z) => { for (const [a, b, hw] of segs.get(key(Math.floor(x / G), Math.floor(z / G))) || []) { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < hw) return true; } return false; };

  const rows = [], bare = [];
  // stalls and the lanes they need, as tilted boxes
  const boxes = new Map(); const B = 8, put = (b) => { const r = b.hu + b.hv; for (let i = Math.floor((b.x - r) / B); i <= Math.floor((b.x + r) / B); i++) for (let j = Math.floor((b.z - r) / B); j <= Math.floor((b.z + r) / B); j++) { const k = key(i, j); if (!boxes.has(k)) boxes.set(k, []); boxes.get(k).push(b); } };
  const inBox = (x, z, lane) => (boxes.get(key(Math.floor(x / B), Math.floor(z / B))) || []).some((b) => (lane || !b.lane) && Math.abs((x - b.x) * b.ux + (z - b.z) * b.uz) < b.hu && Math.abs(-(x - b.x) * b.uz + (z - b.z) * b.ux) < b.hv);

  for (const lot of lots) {
    const [x0, z0, x1, z1] = bbox(lot).map((v, i) => v + (i < 2 ? -8 : 8)), nx = Math.ceil((x1 - x0) / CELL), nz = Math.ceil((z1 - z0) / CELL), memo = new Uint8Array(nx * nz);
    // bits: 1 known, 2 asphalt to drive on, 4 asphalt to park on, 8 the lot's asphalt, lane or not
    const look = (x, z) => { const i = Math.floor((x - x0) / CELL), j = Math.floor((z - z0) / CELL); if (i < 0 || j < 0 || i >= nx || j >= nz) return 0; let m = memo[j * nx + i]; if (!m) { const X = x0 + (i + 0.5) * CELL, Z = z0 + (j + 0.5) * CELL; m = 1; if (asphalt(X, Z) && !blocked(X, Z)) { m |= 2; if (pip(X, Z, lot)) m |= onRoad(X, Z) ? 8 : 12; } memo[j * nx + i] = m; } return m; };
    const start = rows.length, at = (o, a, m, s, t) => [o[0] + a[0] * s + m[0] * t, o[1] + a[1] * s + m[1] * t];
    // can a stall stand with its head's corner at s metres along the line from o?
    const fits = (o, a, m, s, deep, lane, wide, need) => {
      for (let u = 0.12; u < wide; u += (wide - 0.24) / Math.ceil(wide / 0.9) - 1e-9) for (let t = 0.1; t <= deep; t += (deep - 0.2) / 4 - 1e-9) { const [x, z] = at(o, a, m, s + u, t); if (!(look(x, z) & need) || inBox(x, z, true)) return false; }
      for (let t = deep + 0.4; t < deep + lane; t += 0.9) for (const u of [0.15 * wide, 0.5 * wide, 0.85 * wide]) { const [x, z] = at(o, a, m, s + u, t); if (!(look(x, z) & 2) || inBox(x, z, false)) return false; }
      return true;
    };
    const lay = (o, a, side, len, { deep = DEEP, lane = LANE, least = 2, curb = false, centre = true, wide = STALL, need = 4 } = {}) => {
      const m = [-a[1] * side, a[0] * side], n = Math.floor((len + 0.05) / wide), s0 = centre ? (len - n * wide) / 2 : 0; let run = -1, made = 0;
      for (let i = 0; i <= n; i++) {
        const s = s0 + i * wide, ok = i < n && fits(o, a, m, s, deep, lane, wide, need) && !(curb && [0.2 * wide, 0.8 * wide].some((u) => { const [x, z] = at(o, a, m, s + u, -0.9); return asphalt(x, z); }));
        if (ok && run < 0) run = i; if (ok || run < 0) continue;
        const c = i - run; if (c >= least) {
          const p = at(o, a, m, s0 + run * wide, 0), w = c * wide; rows.push([p[0], p[1], a[0], a[1], side, c, deep, wide]); made += c;
          for (const [t0, t1, lane_] of [[0, deep, false], [deep, deep + lane, true]]) { const q = at(p, a, m, w / 2, (t0 + t1) / 2); put({ x: q[0], z: q[1], ux: a[0], uz: a[1], hu: w / 2 - 0.02, hv: (t1 - t0) / 2 - 0.02, lane: lane_ }); }
        }
        run = -1;
      }
      return made;
    };
    const R = simplify([...lot, lot[0]], 0.5), edges = []; for (let i = 1; i < R.length; i++) { const l = dist(R[i - 1], R[i]); if (l > 2.6) edges.push({ a: R[i - 1], b: R[i], l, u: [(R[i][0] - R[i - 1][0]) / l, (R[i][1] - R[i - 1][1]) / l] }); }
    edges.sort((p, q) => q.l - p.l); if (!edges.length) continue;
    const inner = (e) => { const c = [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2]; return pip(c[0] - e.u[1] * 0.4, c[1] + e.u[0] * 0.4, lot) ? 1 : -1; };
    const rim = (o) => { let n = 0; for (const e of edges) { const s = inner(e); n += lay([e.a[0] - e.u[1] * s * 0.4, e.a[1] + e.u[0] * s * 0.4], e.u, s, e.l, { curb: true, ...o }); } return n; };
    rim({});
    // both sides of the lanes that are on the map
    for (const r of roads) for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i], l = dist(a, b); if (l < 5.4 || !pip((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, lot)) continue; const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      for (const side of [1, -1]) for (const [deep, off] of [[DEEP, 0.4], [DEEP, 0.9], [4.7, 0.3]]) { const t = r.hw + off + deep; if (lay([a[0] - u[1] * side * t, a[1] + u[0] * side * t], u, -side, l, { deep, lane: 4.4 })) break; }
    }
    // what is still empty: rows along the lot's main direction, as they come
    const u = edges[0].u, v = [-u[1], u[0]], U = lot.map((p) => p[0] * u[0] + p[1] * u[1]), V = lot.map((p) => p[0] * v[0] + p[1] * v[1]), u0 = Math.min(...U), len = Math.max(...U) - u0, v1 = Math.max(...V);
    for (let t = Math.min(...V) + 0.4; t < v1; t += 0.4) { const o = [u[0] * u0 + v[0] * t, u[1] * u0 + v[1] * t]; for (const side of [1, -1]) lay(o, u, side, len, { least: 3, centre: false }); }
    // small lots: shorter stalls, then places along the curb of a lane that runs through the lot
    for (const o of [{ least: 1, lane: 3.4 }, { deep: 4.4, least: 1, lane: 2.6 }, { deep: 3.4, least: 1, lane: 1.2 }, { deep: 4.4, least: 1, lane: 4, need: 8 }, { deep: 2.2, wide: 6, least: 1, lane: 3, need: 8 }, { deep: 2.2, least: 1, lane: 0.5 }, { deep: 2.2, least: 1, lane: 0, curb: false }]) { if (rows.length > start) break; rim(o); }
    if (rows.length === start) bare.push(lot);
  }
  return { rows, bare };
}
