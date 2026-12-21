// Small 2D helpers for the sidewalk bake. Points are [x, z] in metres (x east, z south).
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const dir = (a, b) => { const l = dist(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
export const length = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += dist(p[i - 1], p[i]); return s; };
// the turn from direction u to direction v, degrees (0: straight on)
export const turn = (u, v) => Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])) * 180 / Math.PI;

export function segNear(p, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  const q = [a[0] + dx * t, a[1] + dz * t];
  return { d: dist(p, q), t, q };
}
// nearest point of a polyline: { d, q, i (segment), t, s (distance along) }
export function lineNear(p, line) {
  let best = null, s = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const n = segNear(p, line[i], line[i + 1]), l = dist(line[i], line[i + 1]);
    if (!best || n.d < best.d) best = { ...n, i, s: s + l * n.t };
    s += l;
  }
  return best;
}
export function pointAt(line, s) {
  if (s <= 0) return line[0].slice();
  for (let i = 0; i + 1 < line.length; i++) { const l = dist(line[i], line[i + 1]); if (s <= l) return lerp(line[i], line[i + 1], l ? s / l : 0); s -= l; }
  return line[line.length - 1].slice();
}
export function dirAt(line, s) {
  for (let i = 0; i + 1 < line.length; i++) { const l = dist(line[i], line[i + 1]); if (s <= l && l > 1e-6) return dir(line[i], line[i + 1]); s -= l; }
  return dir(line[line.length - 2], line[line.length - 1]);
}
// the part of a polyline from s0 to s1
export function slice(line, s0, s1) {
  const out = [pointAt(line, s0)]; let s = 0;
  for (let i = 1; i < line.length; i++) { s += dist(line[i - 1], line[i]); if (s > s0 + 1e-6 && s < s1 - 1e-6) out.push(line[i]); }
  out.push(pointAt(line, s1));
  return dedupe(out);
}
export const dedupe = (p, e = 1e-4) => p.filter((q, i) => !i || dist(q, p[i - 1]) > e);

// where the lines a-b and c-d meet: { t (along a-b), u (along c-d), p }, or null when parallel
export function cross(a, b, c, d) {
  const rx = b[0] - a[0], rz = b[1] - a[1], sx = d[0] - c[0], sz = d[1] - c[1], den = rx * sz - rz * sx;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * sz - (c[1] - a[1]) * sx) / den, u = ((c[0] - a[0]) * rz - (c[1] - a[1]) * rx) / den;
  return { t, u, p: [a[0] + rx * t, a[1] + rz * t] };
}

// Douglas-Peucker; clear(a, b) may veto a chord (through a building)
export function simplify(pts, tol, clear = () => true) {
  if (pts.length < 3) return pts.slice();
  const a = pts[0], b = pts[pts.length - 1]; let far = 0, at = 0;
  for (let i = 1; i + 1 < pts.length; i++) { const d = segNear(pts[i], a, b).d; if (d > far) { far = d; at = i; } }
  if (far <= tol && clear(a, b)) return [a, b];
  at ||= pts.length >> 1;
  return [...simplify(pts.slice(0, at + 1), tol, clear), ...simplify(pts.slice(at), tol, clear).slice(1)];
}

// Round the bends of a polyline with arcs. dev: how far the arc may cut inside the corner; maxT: longest tangent;
// hold(i): vertices that stay put
export function fillet(p, { dev = 0.6, maxT = 25, lo = 1.5, hi = 180, hold = () => false, step = 6 } = {}) {
  const out = [p[0]];
  for (let i = 1; i + 1 < p.length; i++) {
    const u = dir(p[i - 1], p[i]), v = dir(p[i], p[i + 1]), a = turn(u, v) * Math.PI / 180;
    if (hold(i) || a < lo * Math.PI / 180 || a > hi * Math.PI / 180) { out.push(p[i]); continue; }
    const T = Math.min(dist(p[i - 1], p[i]) * 0.49, dist(p[i], p[i + 1]) * 0.49, maxT, dev / Math.tan(a / 4));
    if (T < 0.15) { out.push(p[i]); continue; }
    const A = [p[i][0] - u[0] * T, p[i][1] - u[1] * T], B = [p[i][0] + v[0] * T, p[i][1] + v[1] * T];
    const R = T / Math.tan(a / 2), s = Math.sign(u[0] * v[1] - u[1] * v[0]), C = [A[0] - u[1] * R * s, A[1] + u[0] * R * s];
    const n = Math.max(2, Math.ceil((a * 180) / Math.PI / step)), a0 = Math.atan2(A[1] - C[1], A[0] - C[0]);
    for (let k = 0; k <= n; k++) { const th = a0 + s * a * (k / n); out.push(k === n ? B : [C[0] + Math.cos(th) * R, C[1] + Math.sin(th) * R]); }
  }
  out.push(p[p.length - 1]);
  return dedupe(out, 0.02);
}

export const pip = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
export const area = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
export const bbox = (p) => { const b = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, z] of p) { if (x < b[0]) b[0] = x; if (z < b[1]) b[1] = z; if (x > b[2]) b[2] = x; if (z > b[3]) b[3] = z; } return b; };

// things with a bounding box, bucketed for neighbour queries
export class Grid {
  constructor(cell = 20) { this.cell = cell; this.map = new Map(); }
  *keys(b, pad = 0) { const c = this.cell; for (let i = Math.floor((b[0] - pad) / c); i <= Math.floor((b[2] + pad) / c); i++) for (let j = Math.floor((b[1] - pad) / c); j <= Math.floor((b[3] + pad) / c); j++) yield i * 100003 + j; }
  add(item, b) { for (const k of this.keys(b)) { const l = this.map.get(k); if (l) l.push(item); else this.map.set(k, [item]); } }
  near(x, z, r = 0) { const out = new Set(); for (const k of this.keys([x, z, x, z], r)) for (const i of this.map.get(k) || []) out.add(i); return out; }
  hits(b, pad = 0) { const out = new Set(); for (const k of this.keys(b, pad)) for (const i of this.map.get(k) || []) out.add(i); return out; }
}
