// Curb ramps. Each is the end of a walk, sloping down to the road: the same width, nothing added in the grass. Where it
// comes down through a wider slab (a sidewalk along the curb), that slab gets a short slope to the left and right of it,
// so no upright piece is left standing. Where two ramps meet, the lower one wins at every point, which keeps the surface
// in one piece. Such a side is just another ramp to the game: [x, z, direction, 0, length]; src/walks.js does the rest.
import { RAMP_LEN as R } from '../../src/walks.js';
import { ring, strip, both, minus, union, islands, area, boundsC } from './poly.mjs';

export const BACK = 2.5; // paving this far in front of a ramp (the road's edge bends away from it) lies flat at its foot
const SIDE = 0.6; // length of those side slopes
const apart = (a, b) => a[0] > b[2] || b[0] > a[2] || a[1] > b[3] || b[1] > a[3];

// turn a ramp { o: where its walk meets the asphalt, d: up the walk, w } square to the edge of the road
export function square(r, onAsphalt) {
  const { o, d, w } = r, n = [-d[1], d[0]], pts = [];
  const edge = (o, d, n, v) => { let best = null, was = null; for (let s = -2; s <= 2; s += 0.1) { const now = onAsphalt(o[0] + d[0] * s + n[0] * v, o[1] + d[1] * s + n[1] * v); if (was && !now && (best === null || Math.abs(s - 0.05) < Math.abs(best))) best = s - 0.05; was = now; } return best; };
  for (let k = -4; k <= 4; k++) { const v = (k / 8) * w, s = edge(o, d, n, v); if (s !== null) pts.push([v, s]); }
  if (pts.length < 4) return r;
  const mv = pts.reduce((a, p) => a + p[0], 0) / pts.length, ms = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  const vv = pts.reduce((a, p) => a + (p[0] - mv) ** 2, 0), b = Math.max(-1.2, Math.min(1.2, pts.reduce((a, p) => a + (p[0] - mv) * (p[1] - ms), 0) / vv)), s0 = ms - b * mv, l = Math.hypot(1, b);
  const D = [(d[0] - n[0] * b) / l, (d[1] - n[1] * b) / l], N = [-D[1], D[0]], W = w * Math.min(1.35, l), O = [o[0] + d[0] * s0, o[1] + d[1] * s0];
  let far = 0; for (let k = -4; k <= 4; k++) { const s = edge(O, D, N, (k / 8) * W); if (s !== null && s > far) far = s; } // nowhere along the road may it have risen already
  const on = Math.min(0.7, far); return { o: [O[0] + D[0] * on, O[1] + D[1] * on], d: D, w: W, walk: r };
}

export function shape(r) {
  const { o, d, walk = r } = r, n = [-d[1], d[0]], h = r.w / 2, H = h + SIDE, at = (s, v) => [o[0] + d[0] * s + n[0] * v, o[1] + d[1] * s + n[1] * v], quad = (...p) => ring(p.map(([s, v]) => at(s, v)));
  const plane = (p, u, l) => ({ p, u, l, g: [u[0] / l, u[1] / l], c: -(p[0] * u[0] + p[1] * u[1]) / l }), up = plane(o, d, R), L = plane(at(0, h), n, SIDE), M = plane(at(0, -h), [-n[0], -n[1]], SIDE), all = quad([-BACK, -H], [R, -H], [R, H], [-BACK, H]);
  return { r, all, b: boundsC(all[0]), own: strip([[o[0] - walk.d[0] * BACK, o[1] - walk.d[1] * BACK], [o[0] + walk.d[0] * 0.4, o[1] + walk.d[1] * 0.4]], walk.w), core: quad([0.02, -h * 0.6], [0.6, -h * 0.6], [0.6, h * 0.6], [0.02, h * 0.6]), parts: [
    { on: up, g: [0, 0], c: 0, p: quad([-BACK, -h], [0, -h], [0, h], [-BACK, h]) },
    { on: up, g: up.g, c: up.c, p: quad([0, -h], [R, -H], [R, H], [0, h]) },
    { on: L, g: L.g, c: L.c, p: quad([-BACK, h], [0, h], [R, H], [-BACK, H]) },
    { on: M, g: M.g, c: M.c, p: quad([-BACK, -h], [0, -h], [R, -H], [-BACK, -H]) }] };
}

// where f(p) = g . p + c is above zero, near p0
const above = (g, c, p0) => { const l = Math.hypot(g[0], g[1]); if (l < 1e-4) return c + g[0] * p0[0] + g[1] * p0[1] > 0; const u = [g[0] / l, g[1] / l], f = g[0] * p0[0] + g[1] * p0[1] + c, q = [p0[0] - (u[0] * f) / l, p0[1] - (u[1] * f) / l], at = (a, b) => [q[0] + u[0] * a - u[1] * b, q[1] + u[1] * a + u[0] * b]; return ring([at(0, -40), at(60, -40), at(60, 40), at(0, 40)]); };

// the ramps of one square: { part, shape, p: polygons } for every piece that is seen. paving: what they may cut into;
// solid: what they must keep off, also where the walk stops short of the road
export function rampPieces(shapes, { paving, asphalt, solid }) {
  const L = []; for (const s of shapes) {
    const may = minus(union(both(s.all, paving), minus(s.own, solid)), asphalt); if (!may.length) continue;
    const mine = islands(both(may, s.all)).filter((i) => area(both([i.outer, ...i.holes], s.core)) > 0.02).flatMap((i) => [i.outer, ...i.holes]); if (!mine.length) continue;
    L.push({ s, parts: s.parts.map((t) => ({ t, p: both(t.p, mine) })).filter((t) => t.p.length) });
  }
  const out = [];
  L.forEach(({ s, parts }, i) => { for (const { t, p } of parts) {
    let left = p; L.forEach((o, j) => { if (j === i || !left.length || apart(s.b, o.s.b)) return; for (const { t: u, p: q } of o.parts) {
      const lower = above([t.g[0] - u.g[0], t.g[1] - u.g[1]], t.c - u.c + (j < i ? 0.002 : -0.002), s.r.o); if (lower === false) continue; // where the other one is lower (on a tie the first keeps it)
      left = minus(left, lower === true ? q : both(q, lower)); if (!left.length) break;
    } });
    if (left.length) out.push({ shape: s, on: t.on, side: t.on !== s.parts[0].on, p: left });
  } });
  return out;
}
