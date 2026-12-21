// Polygon work for the sidewalk bake, on clipper-lib. Regions are arrays of clipper paths in millimetres; outer rings and
// holes wind opposite ways. Metres outside this file.
import fs from 'node:fs';
import ClipperLib from 'clipper-lib';
import { dist, dir, turn, lerp, length, pointAt, dirAt, slice } from './geom.mjs';

const S = 1000, { Clipper, ClipperOffset, PolyType, ClipType, PolyFillType, JoinType, EndType, PolyTree } = ClipperLib;
const NZ = PolyFillType.pftNonZero;
export const toC = (r) => r.map(([x, z]) => ({ X: Math.round(x * S), Y: Math.round(z * S) }));
export const fromC = (r) => r.map((p) => [p.X / S, p.Y / S]);
const TRACE = process.env.WALKS_TRACE, size = (a) => a.reduce((s, p) => s + p.length, 0);
const traced = (name, f) => (TRACE ? (...a) => { const t = performance.now(), n = a.map((x) => (Array.isArray(x) ? x.length + '/' + size(x) : x)).join(' '); fs.writeSync(1, `  > ${name} ${n}\n`); const r = f(...a); fs.writeSync(1, `  < ${name} ${(performance.now() - t).toFixed(0)} ms -> ${r.length}/${size(r)}\n`); return r; } : f);
const op = traced('clip', (type, a, b) => { const c = new Clipper(), out = []; if (a.length) c.AddPaths(a, PolyType.ptSubject, true); if (b.length) c.AddPaths(b, PolyType.ptClip, true); c.Execute(type, out, NZ, NZ); return out; });
const ccw = (r) => (Clipper.Orientation(r) ? r : r.slice().reverse());
export const ring = (r) => [ccw(toC(r))];
export const union = (...l) => op(ClipType.ctUnion, l.flat(), []);
export const minus = (a, b) => op(ClipType.ctDifference, a, b);
export const both = (a, b) => op(ClipType.ctIntersection, a, b);
export const grow = traced('grow', (a, d, join = 'round', miter = 4) => { if (!a.length) return []; const o = new ClipperOffset(miter, 0.022 * S), out = []; o.AddPaths(a, join === 'round' ? JoinType.jtRound : JoinType.jtMiter, EndType.etClosedPolygon); o.Execute(out, d * S); return out; });
export const strip = (line, w, { join = 'miter', end = 'butt' } = {}) => { const o = new ClipperOffset(2.2, 0.022 * S), out = []; o.AddPath(toC(line), join === 'round' ? JoinType.jtRound : JoinType.jtMiter, end === 'round' ? EndType.etOpenRound : end === 'square' ? EndType.etOpenSquare : EndType.etOpenButt); o.Execute(out, (w / 2) * S); return out; };
// fill narrow gaps and round inside corners / shave slivers thinner than 2d
export const close = (a, d, join) => grow(grow(a, d, join), -d, join);
export const open = (a, d, join, limit) => grow(grow(a, -d, join), d, join, limit); // a low miter limit blunts needle tips instead of drawing them out again
const pathArea = (p) => Clipper.Area(p) / (S * S);
export const area = (a) => a.reduce((s, p) => s + pathArea(p), 0);
export const clean = (a, d = 0.025) => Clipper.CleanPolygons(a, d * S).filter((p) => p.length > 2);
// separate outer rings with their holes: [{ outer, holes, area }]
export function islands(a) {
  const c = new Clipper(), tree = new PolyTree(), out = []; if (!a.length) return out; c.AddPaths(a, PolyType.ptSubject, true); c.Execute(ClipType.ctUnion, tree, NZ, NZ);
  const visit = (n) => { for (const k of n.Childs()) { const holes = k.Childs().map((h) => h.Contour()); out.push({ outer: k.Contour(), holes, area: Math.abs(pathArea(k.Contour())) - holes.reduce((s, h) => s + Math.abs(pathArea(h)), 0) }); for (const h of k.Childs()) visit(h); } };
  visit(tree); return out;
}
// drop islands under `min` m2 and fill holes under `hole` m2
export const tidy = (a, min, hole, win) => islands(a).filter((i) => i.area >= min || (win && touches(i.outer, win))).flatMap((i) => [i.outer, ...i.holes.filter((h) => Math.abs(pathArea(h)) >= hole)]);
const touches = (p, w) => p.some((q) => q.X <= w[0] * S + 2 || q.Y <= w[1] * S + 2 || q.X >= w[2] * S - 2 || q.Y >= w[3] * S - 2);
export const boundsC = (p) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const q of p) { if (q.X < a) a = q.X; if (q.Y < b) b = q.Y; if (q.X > c) c = q.X; if (q.Y > d) d = q.Y; } return [a / S, b / S, c / S, d / S]; };
const inC = (pt, p) => Clipper.PointInPolygon(pt, p);

// a region cut into square tiles (size m, origin o), worked down by halves so each cut is small: Map 'i,j' -> paths
export function tiles(a, o, size, nx, nz, i0 = 0, j0 = 0) {
  const out = new Map(), X = (i) => Math.round((o[0] + i * size) * S), Z = (j) => Math.round((o[1] + j * size) * S);
  const rec = (p, i0, j0, i1, j1) => {
    if (!p.length) return;
    if (i1 - i0 === 1 && j1 - j0 === 1) { out.set(i0 + ',' + j0, p); return; }
    const alongX = i1 - i0 >= j1 - j0, m = alongX ? (i0 + i1) >> 1 : (j0 + j1) >> 1;
    for (const [a0, b0, a1, b1] of alongX ? [[i0, j0, m, j1], [m, j0, i1, j1]] : [[i0, j0, i1, m], [i0, m, i1, j1]])
      rec(both(p, [[{ X: X(a0), Y: Z(b0) }, { X: X(a1), Y: Z(b0) }, { X: X(a1), Y: Z(b1) }, { X: X(a0), Y: Z(b1) }]]), a0, b0, a1, b1);
  };
  rec(a, i0, j0, i0 + nx, j0 + nz); return out;
}
// one tile's region as simple rings without holes: a ring with a hole is cut along the terrain's 4 m lines, where the
// game cuts it anyway
export function rings(p, box, cell, depth = 0) {
  const out = [];
  for (const k of islands(p)) {
    if (!k.holes.length) { out.push(fromC(k.outer)); continue; }
    const xs = k.outer.map((q) => q.X), zs = k.outer.map((q) => q.Y), snap = (v, o) => Math.round(((v / S - o) / cell)) * cell + o, h = k.holes[0], mid = [(Math.min(...h.map((q) => q.X)) + Math.max(...h.map((q) => q.X))) / 2, (Math.min(...h.map((q) => q.Y)) + Math.max(...h.map((q) => q.Y))) / 2];
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), g = 1000;
    let cx = snap(mid[0], box[0]) * S, cz = snap(mid[1], box[1]) * S; cx = Math.round(cx); cz = Math.round(cz);
    const okX = cx > x0 + 1 && cx < x1 - 1, okZ = cz > z0 + 1 && cz < z1 - 1, hx = cx > Math.min(...h.map((q) => q.X)) && cx < Math.max(...h.map((q) => q.X)), hz = cz > Math.min(...h.map((q) => q.Y)) && cz < Math.max(...h.map((q) => q.Y));
    const useX = okX && (hx || !okZ || !hz), self = [k.outer, ...k.holes];
    if (depth > 8 || (!okX && !okZ)) { // a tiny hole inside one 4 m cell: cut straight through its middle
      const c = Math.round(mid[0]); for (const b of [[x0 - g, c], [c, x1 + g]]) { const part = both(self, [[{ X: b[0], Y: z0 - g }, { X: b[1], Y: z0 - g }, { X: b[1], Y: z1 + g }, { X: b[0], Y: z1 + g }]]); out.push(...(depth < 40 ? rings(part, box, cell, depth + 1) : islands(part).map((q) => fromC(q.outer)))); } continue;
    }
    const halves = useX ? [[x0 - g, z0 - g, cx, z1 + g], [cx, z0 - g, x1 + g, z1 + g]] : [[x0 - g, z0 - g, x1 + g, cz], [x0 - g, cz, x1 + g, z1 + g]];
    for (const [a, b, c, d] of halves) out.push(...rings(both(self, [[{ X: a, Y: b }, { X: c, Y: b }, { X: c, Y: d }, { X: a, Y: d }]]), box, cell, depth + 1));
  }
  return out;
}

// ---- the road surface in parts: every carriageway as wide as its lanes, tapered where they change, corners rounded where
// roads meet
export function roadParts(roads, test = () => true) {
  const parts = [];
  for (const ch of roads.chains) {
    if (!test(ch)) continue;
    if (!ch.varies) parts.push(...strip(ch.pts, ch.half(0) * 2, { join: 'round', end: 'butt' }));
    else { let s = 0; const L = ch.len, cuts = new Set([0, L]); for (const p of ch.pts) { if (s) cuts.add(s); s = 0; } // even steps keep the taper smooth
      const at = []; let d = 0; for (let i = 0; i < ch.pts.length; i++) { if (i) d += dist(ch.pts[i - 1], ch.pts[i]); at.push(d); } for (let k = 0; k < L; k += 4) at.push(k); at.push(L); at.sort((a, b) => a - b);
      const left = [], right = []; let last = -1; for (const a of at) { if (a - last < 0.05) continue; last = a; const p = pointAt(ch.pts, a), u = dir(pointAt(ch.pts, Math.max(0, a - 0.6)), pointAt(ch.pts, Math.min(L, a + 0.6))), h = ch.half(a); left.push([p[0] - u[1] * h, p[1] + u[0] * h]); right.push([p[0] + u[1] * h, p[1] - u[0] * h]); }
      for (let i = 0; i + 1 < left.length; i++) parts.push(...ring([left[i], left[i + 1], right[i + 1], right[i]]));
      let q = 0; for (let i = 1; i + 1 < ch.pts.length; i++) { q += dist(ch.pts[i - 1], ch.pts[i]); parts.push(...strip([ch.pts[i], [ch.pts[i][0] + 0.01, ch.pts[i][1]]], ch.half(q) * 2, { end: 'round' })); } }
  }
  for (const n of roads.nodes) {
    const arms = n.arms.slice().sort((a, b) => Math.atan2(a.dir[1], a.dir[0]) - Math.atan2(b.dir[1], b.dir[0]));
    // the middle of the junction, so no wedge is left between the arms
    parts.push(...strip([n.p, [n.p[0] + 0.01, n.p[1]]], Math.min(...arms.map((a) => a.half)) * 2, { end: 'round' }));
    arms.forEach((A, i) => {
      const B = arms[(i + 1) % arms.length]; if (arms.length < 2 || A === B) return;
      let phi = Math.atan2(B.dir[1], B.dir[0]) - Math.atan2(A.dir[1], A.dir[0]); if (phi <= 0) phi += Math.PI * 2;
      const deg = phi * 180 / Math.PI; if (deg < 24 || deg > 158) return;
      // the two curbs that face each other, and where they cross
      const a0 = [n.p[0] - A.dir[1] * A.half, n.p[1] + A.dir[0] * A.half], b0 = [n.p[0] + B.dir[1] * B.half, n.p[1] - B.dir[0] * B.half], den = A.dir[0] * B.dir[1] - A.dir[1] * B.dir[0];
      const t = ((b0[0] - a0[0]) * B.dir[1] - (b0[1] - a0[1]) * B.dir[0]) / den, u = ((b0[0] - a0[0]) * A.dir[1] - (b0[1] - a0[1]) * A.dir[0]) / den, P = [a0[0] + A.dir[0] * t, a0[1] + A.dir[1] * t];
      const big = (A.c === 'r') + (B.c === 'r'); let r = big === 2 ? 7 : big === 1 ? 4.5 : 3, T = r / Math.tan(phi / 2);
      const room = Math.min(A.len - t, B.len - u, big === 2 ? 14 : 8) * 0.9; if (room < 0.6) return; if (T > room) { T = room; r = T * Math.tan(phi / 2); }
      const E = [P[0] + A.dir[0] * T, P[1] + A.dir[1] * T], F = [P[0] + B.dir[0] * T, P[1] + B.dir[1] * T], mid = dir([0, 0], [A.dir[0] + B.dir[0], A.dir[1] + B.dir[1]]), C = [P[0] + mid[0] * (r / Math.sin(phi / 2)), P[1] + mid[1] * (r / Math.sin(phi / 2))];
      const a1 = Math.atan2(E[1] - C[1], E[0] - C[0]); let sw = Math.atan2(F[1] - C[1], F[0] - C[0]) - a1; sw = Math.atan2(Math.sin(sw), Math.cos(sw)); const arc = [], k = Math.max(4, Math.ceil(Math.abs(sw) * 180 / Math.PI / 8)); for (let j = 0; j <= k; j++) arc.push([C[0] + Math.cos(a1 + (sw * j) / k) * r, C[1] + Math.sin(a1 + (sw * j) / k) * r]);
      const back = (p, d, w) => [p[0] - d[0] * w, p[1] - d[1] * w], inA = [P[0] + A.dir[1] * 0.3, P[1] - A.dir[0] * 0.3]; void back; void inA;
      parts.push(...ring([lerp(P, n.p, Math.min(0.5, 0.4)), ...arc]));
    });
  }
  return parts;
}
export { inC, dirAt, slice, length };
