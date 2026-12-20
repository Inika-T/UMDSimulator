// Spec renderer: turns a building spec (docs/buildings/SPEC.md) into facade-shader blocks in the chunk batches of
// buildings.js, roofs, merged Kit features per chunk, collision (solids, walkable surfaces, circles), a sign atlas,
// and the `extra` things (pools, volleyball courts, new buildings, custom builders).
// Coordinates: x east, z south, metres. "o" = outward from a facade, "s" = rightward along it (looking at it).
import * as THREE from 'three';
import { Kit, mat, signMaterial, sweptMaterial } from '../kit.js';
import { architecturalColor, lin, PAL, litMaterial } from '../gfx.js';
import { proj, unproj, decodeRing } from '../data.js';
import { pickStyle, pip, obb, insetRing, signedArea, OVERRIDES } from '../buildings.js';
import { waterMaterial } from '../landmarks.js';
import { stepFoot } from '../mall-plan.js';

const D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hexOf = (c) => '#' + c.getHexString();
const shade = (hex, k) => hexOf(new THREE.Color(hex).multiplyScalar(k));
const luma = (hex) => { const c = new THREE.Color(hex); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; };

// ------------------------------------------------------------------ polygon helpers
export function llRing(ll) {
  const r = ll.map(([lat, lon]) => proj(lat, lon));
  if (r.length > 3 && Math.hypot(r[0][0] - r[r.length - 1][0], r[0][1] - r[r.length - 1][1]) < 0.05) r.pop();
  return r;
}
function dedupe(r) {
  const out = [];
  for (const p of r) { const q = out[out.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.01) out.push(p); }
  while (out.length > 2 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < 0.01) out.pop();
  return out;
}
export function centroid(r) {
  let a = 0, x = 0, z = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const f = r[j][0] * r[i][1] - r[i][0] * r[j][1]; a += f; x += (r[j][0] + r[i][0]) * f; z += (r[j][1] + r[i][1]) * f; }
  if (Math.abs(a) < 1e-6) { let sx = 0, sz = 0; for (const p of r) { sx += p[0]; sz += p[1]; } return [sx / r.length, sz / r.length]; }
  return [x / (3 * a), z / (3 * a)];
}
// keep the part of ring r where a*x + b*z <= c (Sutherland-Hodgman against one half-plane)
function clipHalf(r, a, b, c) {
  const out = [];
  for (let i = 0; i < r.length; i++) {
    const p = r[i], q = r[(i + 1) % r.length], dp = a * p[0] + b * p[1] - c, dq = a * q[0] + b * q[1] - c;
    if (dp <= 1e-9) out.push(p);
    if ((dp < -1e-9 && dq > 1e-9) || (dp > 1e-9 && dq < -1e-9)) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return dedupe(out);
}
// outward miter offset (rect-ish rings only; used for eave overhangs and pool decks)
function outsetRing(r, d) {
  const n = r.length, sa = signedArea(r), out = [];
  const outN = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; return sa > 0 ? [dz / L, -dx / L] : [-dz / L, dx / L]; };
  for (let i = 0; i < n; i++) {
    const p = r[i], n1 = outN(r[(i + n - 1) % n], p), n2 = outN(p, r[(i + 1) % n]);
    let bx = n1[0] + n2[0], bz = n1[1] + n2[1]; const bl = Math.hypot(bx, bz) || 1; bx /= bl; bz /= bl;
    const m = d / Math.max(0.4, bx * n1[0] + bz * n1[1]);
    out.push([p[0] + bx * m, p[1] + bz * m]);
  }
  return out;
}
function distToRing(r, x, z) {
  let best = Infinity;
  for (let i = 0; i < r.length; i++) {
    const a = r[i], c = r[(i + 1) % r.length], dx = c[0] - a[0], dz = c[1] - a[1], l = dx * dx + dz * dz;
    let t = l ? ((x - a[0]) * dx + (z - a[1]) * dz) / l : 0; t = clamp(t, 0, 1);
    best = Math.min(best, Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz));
  }
  return best;
}
function triangulate(ring, holes = []) {
  const cv = ring.map(([x, z]) => new THREE.Vector2(x, z)), hv = holes.map((h) => h.map(([x, z]) => new THREE.Vector2(x, z)));
  let faces; try { faces = THREE.ShapeUtils.triangulateShape(cv, hv); } catch { faces = []; }
  const all = [...cv, ...hv.flat()];
  return faces.map((f) => f.map((i) => [all[i].x, all[i].y]));
}
const inRing = (x, z, r, holes) => pip(x, z, r) && !(holes || []).some((h) => pip(x, z, h));

// footprint edges with outward normals; at(t): 0 = left end looking at the facade from outside
export function ringEdges(r) {
  const out = [];
  for (let i = 0; i < r.length; i++) {
    const a = r[i], c = r[(i + 1) % r.length];
    const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) continue;
    let nx = dz / L, nz = -dx / L;
    const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
    if (pip(mx + nx * 0.05, mz + nz * 0.05, r)) { nx = -nx; nz = -nz; }
    const rx = nz, rz = -nx; // rightward for a viewer facing the wall
    const aR = a[0] * rx + a[1] * rz, cR = c[0] * rx + c[1] * rz;
    const [lx, lz] = aR <= cR ? a : c;
    out.push({ i, ax: a[0], az: a[1], cx: c[0], cz: c[1], L, nx, nz, rx, rz, mx, mz, lx, lz, at: (t) => [lx + rx * t * L, lz + rz * t * L] });
  }
  return out;
}
// facade runs: consecutive footprint edges that are collinear (within ~6 deg of the run's direction and ~0.6 m of its
// line) merged into one, since OSM often splits one straight wall into several pieces. Same fields as ringEdges().
export function facadeRuns(r, edges = ringEdges(r)) {
  const n = edges.length; if (n < 3) return edges;
  const same = (a, b) => { // can b continue a's run? (a = run start edge, b follows it)
    if (a.nx * b.nx + a.nz * b.nz < 0.9945) return false;
    return Math.abs((b.cx - a.ax) * a.nx + (b.cz - a.az) * a.nz) < 0.6; // b's far end stays near a's line
  };
  // start at an edge that does not continue its predecessor, so no run wraps around the ring's start
  let s0 = 0; while (s0 < n && same(edges[(s0 + n - 1) % n], edges[s0])) s0++;
  if (s0 === n) return edges;
  const out = [];
  for (let k = 0; k < n;) {
    const first = edges[(s0 + k) % n]; let last = first, j = k + 1;
    while (j < n && same(first, edges[(s0 + j) % n])) { last = edges[(s0 + j) % n]; j++; }
    if (last === first) out.push(first);
    else {
      const ax = first.ax, az = first.az, cx = last.cx, cz = last.cz, dx = cx - ax, dz = cz - az, L = Math.hypot(dx, dz);
      let nx = dz / L, nz = -dx / L; if (nx * first.nx + nz * first.nz < 0) { nx = -nx; nz = -nz; }
      const rx = nz, rz = -nx, aR = ax * rx + az * rz, cR = cx * rx + cz * rz, [lx, lz] = aR <= cR ? [ax, az] : [cx, cz];
      out.push({ i: first.i, ax, az, cx, cz, L, nx, nz, rx, rz, mx: (ax + cx) / 2, mz: (az + cz) / 2, lx, lz, run: j - k, at: (t) => [lx + rx * t * L, lz + rz * t * L] });
    }
    k = j;
  }
  return out;
}
const DIRV = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0], NE: [0.7071, -0.7071], NW: [-0.7071, -0.7071], SE: [0.7071, 0.7071], SW: [-0.7071, 0.7071] };
export function pickEdge(r, dir, edges = facadeRuns(r)) {
  if (typeof dir === 'string' && dir.startsWith('facing:')) {
    // the nearest edge (by distance from the point to the segment) whose outward side faces the point
    const [tx, tz] = dir.slice(7).split(',').map(Number);
    let best = null, alt = null;
    for (const e of edges) {
      if (e.L < 1) continue;
      const ex = e.cx - e.ax, ez = e.cz - e.az, t = clamp(((tx - e.ax) * ex + (tz - e.az) * ez) / (e.L * e.L), 0, 1);
      const dx = tx - (e.ax + ex * t), dz = tz - (e.az + ez * t), dl = Math.hypot(dx, dz) || 1e-3;
      const face = (e.nx * dx + e.nz * dz) / dl;
      const d = dl - Math.min(e.L, 20) * 0.05;
      if (face > 0.3 && (!best || d < best.d)) best = { d, e };
      const sc = face * Math.min(e.L, 40) - dl * 0.02; if (!alt || sc > alt.sc) alt = { sc, e };
    }
    return (best || alt || { e: edges[0] }).e;
  }
  const d = DIRV[dir] || DIRV.S;
  let best = null;
  for (const e of edges) if (e.nx * d[0] + e.nz * d[1] >= 0.7 && (!best || e.L > best.L)) best = e;
  if (best) return best;
  for (const e of edges) { const s = (e.nx * d[0] + e.nz * d[1]) * Math.min(e.L, 20); if (!best || s > best.s) best = { s, e }; }
  return best ? best.e : edges[0];
}

// ------------------------------------------------------------------ styles
const WTYPE = { none: 10, georgian: 1, ribbon: 2, curtain: 3, house: 4, garage: 5, storefront: 6, slit: 8, arched: 9 };
const WDEF = { 1: [4.0, 1.25, 3.8], 2: [4.2, 2.6, 3.0], 3: [4.2, 1.4, 1.6], 4: [3.0, 1.1, 3.4], 5: [3.2, 6, 7], 6: [3.6, 1.4, 2.8], 7: [4.1, 1.3, 3.8], 8: [4.0, 0.6, 3.2], 9: [4.0, 1.5, 3.6], 10: [4.0, 1.0, 4.0] };
// windows spec + generic style -> the facade shader's per-vertex params
function windowStyle(w, gen, H) {
  w = w || {};
  let type = w.type ? WTYPE[w.type] : gen.type || 10;
  if (!type) type = 10;
  const same = !w.type || type === gen.type;
  const d = WDEF[type] || WDEF[1];
  let floor = w.floorHeight ?? (same ? gen.floor : d[0]);
  if (w.floors && !w.floorHeight) floor = Math.max(2.6, (H - 1.6) / w.floors);
  const gf = w.groundFloor ? (WTYPE[w.groundFloor] === 10 ? 15 : WTYPE[w.groundFloor] || 0) : 0;
  // Curtain walls can use the existing glass-tint slot also used by glassBox.
  const glassTint = type === WTYPE.curtain && w.glass;
  const frameOrGlass = glassTint || w.frame;
  return {
    floor, win: w.width ?? (same ? gen.win : d[1]), sp: Math.max(0.5, w.spacing ?? (same ? gen.sp : d[2])),
    code: type + 16 * gf + (glassTint || w.shutters ? 256 : 0), frame: frameOrGlass ? (gen.decodeColor || lin)(frameOrGlass) : null,
  };
}
const OSM_ROOF = { gabled: 'gable', hipped: 'hip', mansard: 'mansard', gambrel: 'gambrel', skillion: 'shed', dome: 'dome', pyramidal: 'hip', round: 'barrel', sawtooth: 'sawtooth', flat: 'flat', half_hipped: 'hip', onion: 'dome', cone: 'cone' };

// ------------------------------------------------------------------ roofs
// plan: { kind: flat | field | inset | radial, rise, rel(x,z) -> height above the eave, lines (field creases), ... }
function planRoof(ring, holes, R, H) {
  const shape = R.shape || 'flat';
  const flat = () => ({ kind: 'flat', shape: 'flat', rise: 0, parapet: R.parapet ?? (H > 6 ? 0.6 : 0.15), rel: () => 0, ov: R.overhang > 0 && !holes.length ? R.overhang : 0 });
  if (shape === 'flat') return flat();
  if (shape === 'dome' || shape === 'cone') {
    const [cx, cz] = centroid(ring); let rm = 0; for (const [x, z] of ring) rm += Math.hypot(x - cx, z - cz); rm /= ring.length;
    const rise = R.rise ?? (shape === 'dome' ? rm * 0.85 : rm * Math.tan((R.pitch ?? 40) * D2R));
    const rel = (x, z) => { const f = clamp(1 - Math.hypot(x - cx, z - cz) / rm, 0, 1); return shape === 'dome' ? rise * Math.sqrt(1 - (1 - f) * (1 - f)) : rise * f; };
    return { kind: 'radial', shape, rise, rel, cx, cz, rm, ov: R.overhang ?? (shape === 'cone' ? 0.3 : 0) };
  }
  const box = obb(ring);
  const area = Math.abs(signedArea(ring));
  const rect = box && area / box.ar >= 0.8 && !holes.length;
  if (rect && ['gable', 'hip', 'gambrel', 'shed', 'barrel', 'sawtooth'].includes(shape)) {
    const { ux, uz, u0, u1, v0, v1 } = box;
    const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2, cx = uc * ux - vc * uz, cz = uc * uz + vc * ux;
    const lenU = u1 - u0, lenV = v1 - v0;
    const alongU = (R.ridge === 'short') !== (lenU >= lenV);
    const A = alongU ? [ux, uz] : [-uz, ux], C = alongU ? [-uz, ux] : [ux, uz];
    const HA = (alongU ? lenU : lenV) / 2, HC = (alongU ? lenV : lenU) / 2;
    const la = (x, z) => (x - cx) * A[0] + (z - cz) * A[1], lc = (x, z) => (x - cx) * C[0] + (z - cz) * C[1];
    const line = (a, b, k) => [a, b, k + a * cx + b * cz]; // a*x + b*z = c, with k in local coords
    const cl = (k) => line(C[0], C[1], k);
    const lines = [], t = Math.tan((R.pitch ?? { gable: 35, hip: 28, gambrel: 25, shed: 8, sawtooth: 22 }[shape] ?? 30) * D2R);
    let rel, rise, ov = R.overhang ?? { gable: 0.45, hip: 0.45, gambrel: 0.4, shed: 0.4, barrel: 0.3, sawtooth: 0 }[shape];
    if (shape === 'gable') { rel = (x, z) => t * (HC - Math.abs(lc(x, z))); rise = t * HC; lines.push(cl(0)); }
    else if (shape === 'hip') {
      const D = HA - HC;
      rel = (x, z) => t * Math.min(HC - Math.abs(lc(x, z)), HA - Math.abs(la(x, z))); rise = t * Math.min(HC, HA);
      lines.push(cl(0), line(A[0], A[1], 0));
      for (const s of [1, -1]) for (const k of [D, -D]) lines.push(line(A[0] + s * C[0], A[1] + s * C[1], k));
    } else if (shape === 'gambrel') {
      const d1 = HC * 0.35, t1 = Math.tan(Math.max(55, (R.pitch ?? 25) + 30) * D2R);
      const f = (d) => (d < d1 ? t1 * d : t1 * d1 + t * (d - d1));
      rel = (x, z) => f(HC - Math.abs(lc(x, z))); rise = f(HC); lines.push(cl(0), cl(HC - d1), cl(-(HC - d1)));
    } else if (shape === 'shed') {
      let sgn = -1; // high side toward north by default
      const hv = R.high ? DIRV[R.high] : DIRV.N; if (hv) sgn = Math.sign(C[0] * hv[0] + C[1] * hv[1]) || 1;
      rel = (x, z) => t * (HC + sgn * lc(x, z)); rise = 2 * HC * t;
    } else if (shape === 'barrel') {
      rise = R.rise ?? HC * 0.4; const Rr = (HC * HC + rise * rise) / (2 * rise);
      rel = (x, z) => { const c = lc(x, z); return Math.sqrt(Math.max(0, Rr * Rr - c * c)) - (Rr - rise); };
      for (let k = -3; k <= 3; k++) lines.push(cl((HC * k) / 4));
    } else { // sawtooth: teeth ridges along A, profile across C (steep glazed faces)
      const n = Math.max(1, Math.round((2 * HC) / (R.period ?? 7))), P = (2 * HC) / n;
      rise = R.rise ?? P * 0.85 * t;
      rel = (x, z) => { const q = (lc(x, z) + HC) / P, f = q - Math.floor(q); return q < 0 || q > n ? 0 : f < 0.85 ? (rise * f) / 0.85 : (rise * (1 - f)) / 0.15; };
      for (let k = 0; k <= n; k++) { lines.push(cl(-HC + k * P)); if (k < n) lines.push(cl(-HC + (k + 0.85) * P)); }
      ov = 0;
    }
    if (R.deck > 0 && ['gable', 'hip', 'gambrel'].includes(shape)) { // flat deck: cut the roof off R.deck m in from the ridge
      const cap = Math.max(0.5, rise - t * R.deck), r0 = rel; rel = (x, z) => Math.min(cap, r0(x, z)); rise = cap;
      const dc = HC - cap / t; if (dc > 0) lines.push(cl(dc), cl(-dc));
      const da = HA - cap / t; if (shape === 'hip' && da > 0) lines.push(line(A[0], A[1], da), line(A[0], A[1], -da));
    }
    return { kind: 'field', shape, rise, rel, lines, ov, cx, cz, A, C, HA, HC };
  }
  // non-rectangular: hipped / mansard inset roof, else flat
  if (['gable', 'hip', 'gambrel', 'mansard'].includes(shape) && !holes.length) {
    const p = R.pitch ?? (shape === 'mansard' ? 70 : 30), t = Math.tan(p * D2R);
    let d, rise;
    if (shape === 'mansard') { rise = R.rise ?? clamp(H * 0.25, 2.5, 4.2); d = rise / t; } else { d = box ? Math.min(box.v1 - box.v0, box.u1 - box.u0) * 0.5 : 4; rise = d * t; }
    let inner = null;
    for (let k = 0; k < 10 && !inner; k++) { inner = insetRing(ring, d); if (!inner) { d *= 0.75; if (shape === 'mansard') rise = d * t; else rise = d * t; } }
    if (inner && rise > 0.6) {
      if (shape !== 'mansard' && R.rise) rise = Math.min(rise, R.rise);
      return { kind: 'inset', shape, rise, inner, rel: (x, z) => Math.min(rise, t * distToRing(ring, x, z)), box };
    }
  }
  return flat();
}

// ------------------------------------------------------------------ batch emitters
const ZERO = [0, 0];
function triTo(B, p0, p1, p2, col, trim, st, up = 1, ex = ZERO) {
  const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2], bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
  let n = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
  const l = Math.hypot(n[0], n[1], n[2]); if (l < 1e-8) return;
  n = n.map((v) => v / l);
  if (n[1] * up < 0) { [p1, p2] = [p2, p1]; n = n.map((v) => -v); }
  for (const p of [p0, p1, p2]) B.vert(p[0], p[1], p[2], n[0], n[1], n[2], col, trim, 0, 0, ex[0], ex[1], st, 0);
}
// split a convex polygon by lines a*x+b*z=c
function splitByLines(poly, lines) {
  let polys = [poly];
  for (const [a, b, c] of lines) {
    const next = [];
    for (const p of polys) { const L = clipHalf(p, a, b, c), Rr = clipHalf(p, -a, -b, -c); if (L.length >= 3) next.push(L); if (Rr.length >= 3) next.push(Rr); }
    polys = next;
  }
  return polys;
}
function emitRoof(B, blk) {
  const { plan, ring, holes, eave, roofCol, trimCol, st } = blk;
  const ex = blk.slate ? [1, eave + 0.9] : ZERO;
  if (plan.kind === 'flat') {
    const y = eave - plan.parapet;
    for (const t of triangulate(ring, holes)) triTo(B, [t[0][0], y, t[0][1]], [t[1][0], y, t[1][1]], [t[2][0], y, t[2][1]], roofCol, trimCol, st);
    if (plan.ov > 0) { // projecting roof slab: top, fascia, soffit
      const o = outsetRing(ring, plan.ov), y1 = eave + 0.35, y0 = eave - 0.05;
      for (const t of triangulate(o)) triTo(B, [t[0][0], y1, t[0][1]], [t[1][0], y1, t[1][1]], [t[2][0], y1, t[2][1]], roofCol, trimCol, st);
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], c = ring[(i + 1) % ring.length], oa = o[i], oc = o[(i + 1) % ring.length];
        triTo(B, [a[0], y0, a[1]], [c[0], y0, c[1]], [oc[0], y0, oc[1]], trimCol, trimCol, st, -1); triTo(B, [a[0], y0, a[1]], [oc[0], y0, oc[1]], [oa[0], y0, oa[1]], trimCol, trimCol, st, -1);
        const dx = oc[0] - oa[0], dz = oc[1] - oa[1], L = Math.hypot(dx, dz) || 1; let nx = dz / L, nz = -dx / L;
        if (pip((oa[0] + oc[0]) / 2 + nx * 0.05, (oa[1] + oc[1]) / 2 + nz * 0.05, o)) { nx = -nx; nz = -nz; }
        const P = [[oa[0], y0, oa[1]], [oc[0], y0, oc[1]], [oc[0], y1, oc[1]], [oa[0], y1, oa[1]]], ord = -dz * nx + dx * nz > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
        for (const q of ord) B.vert(P[q][0], P[q][1], P[q][2], nx, 0, nz, trimCol, trimCol, 0, 0, 0, 0, st, 0);
      }
    }
    return;
  }
  const H = (x, z) => eave + plan.rel(x, z);
  if (plan.kind === 'inset') {
    const inner = plan.inner, ty = eave + plan.rise;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], c = ring[(i + 1) % ring.length], qa = inner[i], qc = inner[(i + 1) % ring.length];
      triTo(B, [a[0], eave, a[1]], [c[0], eave, c[1]], [qc[0], ty, qc[1]], roofCol, trimCol, st, 1, ex);
      triTo(B, [a[0], eave, a[1]], [qc[0], ty, qc[1]], [qa[0], ty, qa[1]], roofCol, trimCol, st, 1, ex);
    }
    for (const t of triangulate(inner)) triTo(B, [t[0][0], ty, t[0][1]], [t[1][0], ty, t[1][1]], [t[2][0], ty, t[2][1]], roofCol, trimCol, st);
    return;
  }
  const glass = lin('#4d5f6c');
  const ov = plan.ov || 0;
  const outer = ov > 0 ? outsetRing(ring, ov) : ring;
  if (plan.kind === 'radial') { // rings of the footprint scaled toward the centre
    const N = 5, rows = [];
    for (let k = 0; k <= N; k++) {
      const f = k / N, s = plan.shape === 'dome' ? Math.cos((f * Math.PI) / 2) : 1 - f;
      rows.push(outer.map(([x, z]) => { const px = plan.cx + (x - plan.cx) * s, pz = plan.cz + (z - plan.cz) * s; return [px, k === 0 ? eave - (ov ? ov * 0.4 : 0) : eave + plan.rel(px, pz), pz]; }));
      if (plan.shape === 'cone') { rows.push(outer.map(() => [plan.cx, eave + plan.rise, plan.cz])); break; }
    }
    for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i < outer.length; i++) {
      const j = (i + 1) % outer.length, a = rows[k][i], b = rows[k][j], c = rows[k + 1][j], d = rows[k + 1][i];
      triTo(B, a, b, c, roofCol, trimCol, st, 1, ex); triTo(B, a, c, d, roofCol, trimCol, st, 1, ex);
    }
    return;
  }
  for (const t of triangulate(outer, ov > 0 ? [] : holes)) {
    for (const p of splitByLines(t, plan.lines)) {
      const P = p.map(([x, z]) => [x, H(x, z), z]);
      for (let i = 1; i + 1 < P.length; i++) {
        let c = roofCol;
        if (plan.shape === 'sawtooth') { // steep faces are glazed
          const ax = P[i][0] - P[0][0], ay = P[i][1] - P[0][1], az = P[i][2] - P[0][2], bx = P[i + 1][0] - P[0][0], by = P[i + 1][1] - P[0][1], bz = P[i + 1][2] - P[0][2];
          const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
          if (Math.abs(ny) < 0.5 * Math.hypot(nx, ny, nz)) c = glass;
        }
        triTo(B, P[0], P[i], P[i + 1], c, trimCol, st, 1, ex);
      }
    }
  }
  if (ov > 0) for (let i = 0; i < ring.length; i++) { // soffits under the overhang
    const a = ring[i], c = ring[(i + 1) % ring.length], oa = outer[i], oc = outer[(i + 1) % ring.length];
    const q = [[a[0], H(a[0], a[1]) - 0.08, a[1]], [c[0], H(c[0], c[1]) - 0.08, c[1]], [oc[0], H(oc[0], oc[1]) - 0.08, oc[1]], [oa[0], H(oa[0], oa[1]) - 0.08, oa[1]]];
    triTo(B, q[0], q[1], q[2], trimCol, trimCol, st, -1); triTo(B, q[0], q[2], q[3], trimCol, trimCol, st, -1);
  }
}
// walls of one piece of a block (a piece is the block, or part of it split by an archway)
function emitWalls(B, blk, piece) {
  const { base, eave, plan, wallCol, trimCol, st } = blk;
  const field = plan.kind === 'field';
  const top = (x, z) => (field ? Math.max(eave, eave + plan.rel(x, z)) : eave);
  const onLine = (p, q, L) => Math.abs(L[0] * p[0] + L[1] * p[1] - L[2]) < 2e-3 && Math.abs(L[0] * q[0] + L[1] * q[1] - L[2]) < 2e-3;
  const rings = [piece.ring, ...(piece.holes || [])];
  const H = eave - base;
  rings.forEach((r, ri) => {
    for (let i = 0; i < r.length; i++) {
      const a = r[i], c = r[(i + 1) % r.length];
      const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz);
      if (L < 0.05) continue;
      let code = st.code, cut = null;
      if (ri === 0) for (const cl of piece.cuts || []) if (onLine(a, c, cl)) { cut = cl; break; }
      if (cut) { if (piece.lifted || (piece.band && cut[3] === 'm')) continue; code = 10; }
      let nx = dz / L, nz = -dx / L;
      const inside = pip((a[0] + c[0]) / 2 + nx * 0.05, (a[1] + c[1]) / 2 + nz * 0.05, r);
      if (ri === 0 ? inside : !inside) { nx = -nx; nz = -nz; }
      const off = (L % st.sp) / 2;
      const y0 = piece.y0;
      const ts = [0, 1];
      if (field && !cut) for (const [la, lb, lc] of plan.lines) {
        const da = la * a[0] + lb * a[1] - lc, dc = la * c[0] + lb * c[1] - lc;
        if ((da < 0 && dc > 0) || (da > 0 && dc < 0)) ts.push(da / (da - dc));
      }
      ts.sort((p, q) => p - q);
      const ord = -dz * nx + dx * nz > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      for (let k = 0; k + 1 < ts.length; k++) {
        const t0 = ts[k], t1 = ts[k + 1]; if (t1 - t0 < 1e-4) continue;
        const p0 = [a[0] + dx * t0, a[1] + dz * t0], p1 = [a[0] + dx * t1, a[1] + dz * t1];
        const u0 = t0 * L - off, u1 = t1 * L - off;
        const P = [[p0[0], y0, p0[1], u0, y0 - base], [p1[0], y0, p1[1], u1, y0 - base], [p1[0], eave, p1[1], u1, H], [p0[0], eave, p0[1], u0, H]];
        for (const q of ord) B.vert(P[q][0], P[q][1], P[q][2], nx, 0, nz, wallCol, trimCol, P[q][3], P[q][4], L, H, st, code);
        const h0 = cut ? eave : top(p0[0], p0[1]), h1 = cut ? eave : top(p1[0], p1[1]);
        if (h0 > eave + 0.01 || h1 > eave + 0.01) { // gable end above the eave: plain wall
          const G = [[p0[0], eave, p0[1]], [p1[0], eave, p1[1]], [p1[0], h1, p1[1]], [p0[0], h0, p0[1]]];
          for (const q of ord) B.vert(G[q][0], G[q][1], G[q][2], nx, 0, nz, wallCol, trimCol, 0, 0, 0, 0, st, 0);
        }
      }
    }
  });
  if (piece.y0 > blk.low + 0.7) { // underside of a raised block / archway span
    for (const t of triangulate(piece.ring)) triTo(B, [t[0][0], piece.y0, t[0][1]], [t[1][0], piece.y0, t[1][1]], [t[2][0], piece.y0, t[2][1]], blk.soffitCol, trimCol, st, -1);
  }
}

// split a ring by archway strips -> pieces { ring, holes, cuts: [[a,b,c,'m'|'s']], lifted, band }
function splitPieces(ring, holes, strips) {
  let pieces = [{ ring, holes, cuts: [], lifted: null, band: false }];
  for (const s of strips) {
    const next = [];
    const [m0, m1] = s.m, [d0, d1] = s.d, c0 = s.mc - s.w / 2, c1 = s.mc + s.w / 2, e0 = s.s0, e1 = s.s1;
    for (const p of pieces) {
      if (p.lifted) { next.push(p); continue; }
      const band = clipHalf(clipHalf(p.ring, -m0, -m1, -c0), m0, m1, c1);
      const mid = clipHalf(clipHalf(band, -d0, -d1, -e0), d0, d1, e1);
      if (mid.length < 3 || Math.abs(signedArea(mid)) < 0.5) { next.push(p); continue; }
      const L0 = [m0, m1, c0, 'm'], L1 = [m0, m1, c1, 'm'], S0 = [d0, d1, e0, 's'], S1 = [d0, d1, e1, 's'];
      const add = (r, cuts, extra) => { if (r.length >= 3 && Math.abs(signedArea(r)) > 0.3) next.push({ ring: r, holes: [], cuts: [...p.cuts, ...cuts], lifted: null, band: false, ...extra }); };
      add(clipHalf(p.ring, m0, m1, c0), [L0]);
      add(clipHalf(p.ring, -m0, -m1, -c1), [L1]);
      add(clipHalf(band, d0, d1, e0), [L0, L1, S0], { band: true });
      add(clipHalf(band, -d0, -d1, -e1), [L0, L1, S1], { band: true });
      add(mid, [L0, L1, S0, S1], { lifted: s });
    }
    pieces = next;
  }
  return pieces;
}

// ------------------------------------------------------------------ blocks
// o: { ring, holes, base, low, height (eave above base, or null), osmH, minHeight, wall, trim, roofHex, baseHex, windows,
//      roof (spec object), gen (generic style), strips, id, name, slate }
export function addBlock(S, key, o) {
  const B = S.batches.get(key);
  const ring = dedupe(o.ring), holes = (o.holes || []).map(dedupe);
  const R = o.roof || { shape: 'flat' };
  const H0 = o.height ?? o.osmH ?? 10;
  const plan = planRoof(ring, holes, R, H0);
  const eaveRel = o.height ?? Math.max(2.5, (o.osmH ?? 10) - (plan.kind === 'flat' ? 0 : plan.rise));
  const base = o.base, eave = base + eaveRel;
  const decode = o.gen.decodeColor || lin;
  const st = windowStyle(o.windows, o.gen, eaveRel);
  const roofHex = R.color || o.roofHex || (plan.kind === 'flat' ? '#9a968e' : o.gen.roof);
  const blk = {
    ring, holes, base, eave, plan, st, low: o.low, wallCol: decode(o.wall), trimCol: decode(o.trim), roofCol: decode(roofHex), roofHex,
    soffitCol: decode(o.trim).multiplyScalar(0.8), slate: !!R.slateBands, wall: o.wall, trim: o.trim,
    top: eave + (plan.kind === 'flat' ? (plan.ov ? 0.35 : 0) : plan.rise), y0: o.minHeight ? base + o.minHeight : o.low,
  };
  blk.roofAt = (x, z) => (inRing(x, z, ring, holes) ? (plan.kind === 'flat' ? eave - plan.parapet : eave + Math.max(0, plan.rel(x, z))) : null);
  B.extra(st.frame, o.baseHex ? decode(o.baseHex) : null);
  const y0 = o.minHeight ? base + o.minHeight : o.low;
  const pieces = (o.strips && o.strips.length ? splitPieces(ring, holes, o.strips) : [{ ring, holes, cuts: [], lifted: null }]);
  for (const p of pieces) {
    p.y0 = p.lifted ? Math.max(y0, base + p.lifted.h) : y0;
    emitWalls(B, blk, p);
    S.collide.push({ ring: p.ring, holes: p.holes || [], base, top: plan.kind === 'flat' ? (plan.ov ? eave + 0.35 : eave - plan.parapet) : eave, id: o.id, name: o.name, bottomY: p.y0 > o.low + 0.7 ? p.y0 : undefined });
  }
  emitRoof(B, blk);
  B.extra(null, null);
  blk.pieces = pieces;
  if (plan.kind !== 'flat') { // walk on pitched roofs
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    S.col.addSurface({ bb: [x0, z0, x1, z1], at: (x, z) => (pip(x, z, ring) ? eave + Math.max(0, plan.rel(x, z)) : null) });
  }
  if (plan.kind === 'flat' && R.rooftopUnits > 0) rooftopUnits(S.kitFor(key), blk, Math.min(12, R.rooftopUnits | 0), o.id);
  return blk;
}
function rooftopUnits(kit, blk, n, seed) {
  let s = (typeof seed === 'number' ? seed : 7) >>> 0; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const box = obb(blk.ring); if (!box) return;
  const y = blk.eave - blk.plan.parapet;
  const ry = Math.atan2(box.ux, box.uz);
  for (let k = 0, tries = 0; k < n && tries < n * 12; tries++) {
    const u = box.u0 + 3 + rnd() * (box.u1 - box.u0 - 6), v = box.v0 + 3 + rnd() * (box.v1 - box.v0 - 6);
    const x = u * box.ux - v * box.uz, z = u * box.uz + v * box.ux;
    const w = 2 + rnd() * 2.5, d = 1.6 + rnd() * 2, h = 1.2 + rnd() * 1.3;
    if (!pip(x, z, blk.ring) || distToRing(blk.ring, x, z) < Math.max(w, d) * 0.6 + 1) continue;
    kit.box(d, h, w, rnd() < 0.5 ? '#b9b6ae' : '#a7aaa8', x, y + h / 2, z, ry);
    kit.box(d * 0.6, 0.12, w * 0.6, '#6f7274', x, y + h + 0.06, z, ry);
    k++;
  }
}

// ------------------------------------------------------------------ features
const STONE = '#ddd5c6';
function column(kit, x, z, y0, y1, r, order, hex) {
  const h = y1 - y0;
  if (order === 'square') { kit.box(r * 2, h, r * 2, hex, x, y0 + h / 2, z); return; }
  kit.box(r * 2.5, 0.28, r * 2.5, hex, x, y0 + 0.14, z);
  kit.cyl(r * 0.86, r, h - 0.65, 10, hex, x, y0 + 0.28 + (h - 0.65) / 2, z);
  kit.cyl(r * 1.15, r * 0.86, 0.17, 10, hex, x, y1 - 0.29, z);
  kit.box(r * 2.5, 0.2, r * 2.5, hex, x, y1 - 0.1, z);
  if (order === 'corinthian') {
    kit.cyl(r * 1.23, r * 0.86, r * 1.1, 12, hex, x, y1 - 0.2 - r * 0.55, z);
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      kit.sphere(r * 0.27, hex, x + r * Math.sin(angle), y1 - 0.2 - r * 0.6, z + r * Math.cos(angle), 0.85, 1.8, 0.85, 6, 4);
    }
  }
  if (order === 'ionic') kit.box(r * 3.1, 0.22, r * 1.6, hex, x, y1 - 0.31, z);
}
// world point from a facade frame (edge e, origin P): s rightward, o outward
const W = (e, P, s, o) => [P[0] + e.rx * s + e.nx * o, P[1] + e.rz * s + e.nz * o];
function rectRing(e, P, s0, s1, o0, o1) { return [W(e, P, s0, o0), W(e, P, s1, o0), W(e, P, s1, o1), W(e, P, s0, o1)]; }
function bbOf(r) { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const [x, z] of r) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return [x0 - 0.2, z0 - 0.2, x1 + 0.2, z1 + 0.2]; }
// walkable levels in a facade frame: [{ o0, o1, y }] across |s| <= hw
function frameSurface(col, e, P, hw, levels) {
  const o0 = Math.min(...levels.map((l) => l.o0)), o1 = Math.max(...levels.map((l) => l.o1));
  col.addSurface({ stairs: true, bb: bbOf(rectRing(e, P, -hw, hw, o0, o1)), at: (x, z) => {
    const dx = x - P[0], dz = z - P[1], s = dx * e.rx + dz * e.rz, o = dx * e.nx + dz * e.nz;
    if (Math.abs(s) > hw) return null;
    for (const l of levels) if (o >= l.o0 && o <= l.o1) return l.y;
    return null;
  } });
}
// podium + steps in front of a facade; returns the floor y
function podium(E, e, P, w, depth, steps, hex, landing = 0) {
  const { kit } = E, ry = Math.atan2(e.nx, e.nz);
  const run = 0.34, gF = stepFoot(E.S.height, (s) => W(e, P, s, depth + steps * run + landing + 0.6), w / 2), gW = E.g(W(e, P, 0, 0.4));
  const floorY = Math.max(E.base, gW, gF) + (steps ? steps * 0.17 : 0.05);
  const n = steps ? Math.max(steps, Math.ceil((floorY - gF) / 0.2)) : 0, rise = n ? (floorY - gF) / n : 0;
  const yLow = Math.min(gF, gW, E.base) - 0.6;
  const bx = (sw, h, d, c, s, y, o) => { const [x, z] = W(e, P, s, o); kit.box(sw, h, d, c, x, y, z, ry); };
  bx(w, floorY - yLow, depth, hex, 0, (yLow + floorY) / 2, depth / 2);
  const levels = [{ o0: -0.3, o1: depth, y: floorY }];
  let out = depth;
  for (let k = 0; k < n; k++) {
    const y = floorY - rise * (k + 1);
    const tread = run + (k === Math.floor(n / 2) ? landing : 0);
    const color = tread > run ? PAL.brickPave : k % 2 ? hex : shade(hex, 0.94);
    bx(w, y - yLow, tread, color, 0, (yLow + y) / 2, out + tread / 2);
    levels.push({ o0: out, o1: out + tread, y });
    out += tread;
  }
  frameSurface(E.col, e, P, w / 2, levels);
  return floorY;
}
// every door a spec draws is noted, so the game can put its "go in" spots at real doors (src/doors.js)
function noteDoor(E, e, P, y, w, kind, interiorFloor) { (E.S.doors ||= []).push({ id: E.id, name: E.name, x: P[0], z: P[1], nx: e.nx, nz: e.nz, y, w, kind, interiorFloor }); }
const FEAT = {
  portico(E, f) {
    const e = E.edge(f.edge, f.part), P = e.at(f.at ?? 0.5), { kit } = E, ry = Math.atan2(e.nx, e.nz);
    const n = clamp(Math.round(f.columns ?? 4), 2, 10), w = Math.min(f.width ?? Math.max(n * 2.4, 6), e.L + 2), dep = f.depth ?? 3.6;
    const floorY = podium(E, e, P, w + 0.8, dep, f.steps ?? 3, STONE, f.landing);
    const colTop = f.height ? floorY + f.height : Math.max(floorY + 3.5, Math.min(E.blkOf(e).eave - 1.0, floorY + 11));
    const r = clamp((colTop - floorY) * 0.055, 0.22, 0.6), hex = f.color || E.trim;
    const bx = (sw, h, d, c, s, y, o, rz = 0) => { const [x, z] = W(e, P, s, o); kit.box(sw, h, d, c, x, y, z, ry, 0, rz); };
    for (let i = 0; i < n; i++) {
      const s = -w / 2 + r + 0.3 + (i * (w - 2 * r - 0.6)) / (n - 1), [x, z] = W(e, P, s, dep - r - 0.3);
      column(kit, x, z, floorY, colTop, r, f.order || 'doric', hex);
      E.col.addCircle(x, z, r + 0.05, colTop, floorY - 0.3);
    }
    bx(1.8, Math.min(3.2, colTop - floorY - 0.3), 0.12, '#4a3a2c', 0, floorY + Math.min(3.2, colTop - floorY - 0.3) / 2, 0.06); // door
    noteDoor(E, e, P, floorY, 1.8, 'portico');
    bx(w + 0.4, 0.9, dep + 0.2, hex, 0, colTop + 0.45, (dep + 0.2) / 2);
    let topY = colTop + 0.9;
    if (f.pediment !== false) {
      const hw = w / 2 + 0.2, ph = hw * Math.tan(20 * D2R);
      const sh = new THREE.Shape(); sh.moveTo(-hw, 0); sh.lineTo(hw, 0); sh.lineTo(0, ph); sh.closePath();
      kit.add(new THREE.ExtrudeGeometry(sh, { depth: dep + 0.25, bevelEnabled: false }), hex, mat(P[0], colTop + 0.9, P[1], ry));
      const len = Math.hypot(hw + 0.35, ph + 0.13), ang = Math.atan2(ph, hw);
      for (const sd of [-1, 1]) bx(len, 0.18, dep + 0.5, E.roofHex, sd * (hw / 2 + 0.1), colTop + 0.9 + ph / 2 + 0.1, (dep + 0.25) / 2, -sd * ang);
      topY += ph * 0.5;
    } else bx(w + 0.7, 0.3, dep + 0.5, hex, 0, colTop + 1.05, (dep + 0.2) / 2);
    E.col.addSolid({ ring: rectRing(e, P, -w / 2 - 0.2, w / 2 + 0.2, 0, dep + 0.2), holes: [], base: colTop, top: topY, bottomY: colTop - 0.05, name: E.name, id: E.id });
  },
  entrance(E, f) {
    const e = E.edge(f.edge, f.part), P = e.at(f.at ?? 0.5), { kit } = E, ry = Math.atan2(e.nx, e.nz);
    const w = f.width ?? 2.4, h = f.height ?? 3.2, steps = f.steps ?? 0, hex = f.color || E.trim;
    // ground: true = a lower-level door on a sloped site, at the local ground in front of it (no podium)
    const floorY = f.floorY ?? (f.ground ? E.g(W(e, P, 0, 0.5)) : steps ? podium(E, e, P, w + 1.4, 1.8, steps, STONE) : Math.max(E.base, E.g(W(e, P, 0, 0.5))));
    const bx = (sw, hh, d, c, s, y, o) => { const [x, z] = W(e, P, s, o); kit.box(sw, hh, d, c, x, y, z, ry); };
    noteDoor(E, e, P, floorY, w, 'entrance', f.interiorFloor);
    bx(w, h, 0.12, '#3b3530', 0, floorY + h / 2, 0.06);
    bx(w * 0.86, h * 0.55, 0.06, '#4e5f6a', 0, floorY + h * 0.62, 0.13); // glazing
    for (const sd of [-1, 1]) bx(0.35, h + 0.45, 0.26, hex, sd * (w / 2 + 0.17), floorY + (h + 0.45) / 2, 0.13);
    bx(w + 1.0, 0.45, 0.32, hex, 0, floorY + h + 0.22, 0.16);
    if (f.canopy) {
      const cy = floorY + h + 0.75;
      bx(w + 1.8, 0.22, 2.0, '#3d4247', 0, cy, 1.0);
      E.col.addSolid({ ring: rectRing(e, P, -w / 2 - 0.9, w / 2 + 0.9, 0, 2.0), holes: [], base: cy - 0.11, top: cy + 0.11, bottomY: cy - 0.12 });
    }
  },
  stairs(E, f) {
    const { kit } = E;
    let e, P, topY, run, landing0, landing1;
    const w = f.width ?? 3;
    if (f.from && f.to) {
      const dx = f.from[0] - f.to[0], dz = f.from[1] - f.to[1], L = Math.hypot(dx, dz) || 1;
      e = { nx: dx / L, nz: dz / L, rx: dz / L, rz: -dx / L }; P = f.to;
      const gBot = E.S.height(f.from[0], f.from[1]);
      const [ux, uz] = [P[0] - e.nx * 0.8, P[1] - e.nz * 0.8], sf = E.col.surfaceAt(ux, uz), so = E.col.solidAt(ux, uz);
      topY = f.rise != null ? gBot + f.rise : Math.max(E.S.height(ux, uz), sf ?? -Infinity, so && so.top - so.base < 2.5 ? so.top : -Infinity);
      run = L; landing0 = -(f.landing ?? 1.2); landing1 = 0;
    } else {
      e = E.edge(f.edge, f.part); P = e.at(f.at ?? 0.5);
      topY = E.g(W(e, P, 0, 0.5)) + (f.rise ?? 1.5); landing0 = 0; landing1 = f.landing ?? 1.5;
      run = f.run ?? Math.max(2, Math.round((f.rise ?? 1.5) / 0.17)) * 0.32;
    }
    const gBot = E.S.height(...W(e, P, 0, landing1 + run));
    const n = Math.max(2, Math.round(Math.abs(topY - gBot) / 0.17)), rise = (topY - gBot) / n, tread = run / n;
    const yLow = Math.min(gBot, topY) - 0.8, ry = Math.atan2(e.nx, e.nz);
    const bx = (sw, h, d, c, s, y, o, rx = 0) => { const [x, z] = W(e, P, s, o); kit.box(sw, h, d, c, x, y, z, ry, rx); };
    if (landing1 - landing0 > 0.05) bx(w, topY - yLow, landing1 - landing0, STONE, 0, (topY + yLow) / 2, (landing0 + landing1) / 2);
    for (let k = 0; k < n; k++) { const t = topY - rise * k; const lo = Math.min(yLow, t - 0.5); bx(w, t - lo, tread, k % 2 ? STONE : '#d2cabb', 0, (t + lo) / 2, landing1 + tread * (k + 0.5)); }
    const ang = Math.atan2(topY - gBot, run), hyp = Math.hypot(run, topY - gBot);
    for (const sd of [-1, 1]) { // handrails
      bx(0.06, 0.06, hyp, '#2b2b2b', sd * (w / 2 - 0.1), (topY + gBot) / 2 + 0.95, landing1 + run / 2, ang);
      for (const o of [landing1, landing1 + run]) { const y = o === landing1 ? topY : gBot; bx(0.06, 0.95, 0.06, '#2b2b2b', sd * (w / 2 - 0.1), y + 0.47, o); }
    }
    const levels = [];
    if (landing1 - landing0 > 0.05) levels.push({ o0: landing0, o1: landing1, y: topY });
    for (let k = 0; k < n; k++) levels.push({ o0: landing1 + tread * k, o1: landing1 + tread * (k + 1), y: topY - rise * k });
    frameSurface(E.col, e, P, w / 2, levels);
  },
  cupola(E, f) {
    const { kit } = E;
    const [x, z] = Array.isArray(f.at) ? f.at : f.edge ? W(E.edge(f.edge, f.part), E.edge(f.edge, f.part).at(0.5), 0, -3) : E.center;
    const y = E.roofAt(x, z), sz = f.size ?? 3, s = sz / 3.2, hh = f.height ?? sz * 2.2, v = hh / (6.6 * s);
    const c = f.color || E.trim;
    kit.box(3.2 * s, 1.6 * v + 1.2, 3.2 * s, c, x, y - 0.6 + (1.6 * v) / 2, z);
    kit.box(3.5 * s, 0.25 * v, 3.5 * s, c, x, y + 1.6 * v, z);
    if (f.clock) for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2, nx = Math.sin(a), nz = Math.cos(a), px = x + nx * 1.62 * s, pz = z + nz * 1.62 * s, cy = y + 0.85 * v;
      kit.add(new THREE.CircleGeometry(0.62 * s, 16), '#f4f1e8', mat(px, cy, pz, a));
      kit.add(new THREE.TorusGeometry(0.62 * s, 0.06 * s, 4, 16), '#2b2b2b', mat(px, cy, pz, a));
      kit.box(0.05 * s, 0.45 * s, 0.03, '#1d1d1d', px + nx * 0.02, cy + 0.18 * s, pz + nz * 0.02, a);
      kit.box(0.32 * s, 0.05 * s, 0.03, '#1d1d1d', px + nx * 0.02 + Math.cos(a) * 0.14 * s, cy, pz + nz * 0.02 - Math.sin(a) * 0.14 * s, a);
    }
    const y1 = y + 1.75 * v;
    kit.cyl(1.25 * s, 1.35 * s, 2.4 * v, 8, c, x, y1 + 1.2 * v, z);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; kit.box(0.5 * s, 1.4 * v, 0.08 * s, '#3c4650', x + Math.cos(a) * 1.28 * s, y1 + 1.2 * v, z + Math.sin(a) * 1.28 * s, -a + Math.PI / 2); }
    kit.cyl(1.45 * s, 1.45 * s, 0.25 * v, 8, c, x, y1 + 2.5 * v, z);
    if (f.spire) { kit.cone(1.3 * s, 3.6 * v, 8, E.roofHex === '#9a968e' ? '#4f5761' : E.roofHex, x, y1 + 2.6 * v + 1.8 * v, z); kit.cyl(0.04 * s, 0.08 * s, 1.2 * v, 6, '#c9a64a', x, y1 + 6.2 * v + 0.6 * v, z); }
    else { kit.add(new THREE.SphereGeometry(1.25 * s, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), '#5f7f74', mat(x, y1 + 2.6 * v, z)); kit.cyl(0.05 * s, 0.12 * s, 2.0 * v, 6, '#c9a64a', x, y1 + 2.6 * v + 1.25 * s + 1.0 * v, z); }
    E.col.addCircle(x, z, 1.7 * s, y1 + 3.8 * v, y - 1);
  },
  dormers(E, f) {
    const { kit } = E, blk0 = E.blocks[f.part ?? 0] || E.blocks[0];
    let edges = (f.edges || []).map((d) => E.edge(d, f.part));
    if (!edges.length) edges = facadeRuns(blk0.ring).filter((e) => e.L > 6 && (!blk0.plan.A || Math.abs(e.nx * blk0.plan.A[0] + e.nz * blk0.plan.A[1]) < 0.35));
    const sp = f.spacing ?? 4, dw = f.width ?? 1.4, dh = 1.7;
    for (const e of edges) {
      const blk = f.part != null ? blk0 : E.blkOf(e);
      if (blk.plan.kind === 'flat') { console.warn(`[bldg] ${E.id}: dormers need a pitched roof`); continue; }
      const n = Math.floor((e.L - 3) / sp); if (n < 1) continue;
      const ry = Math.atan2(e.nx, e.nz);
      for (let i = 0; i < n; i++) {
        const P = e.at((e.L - (n - 1) * sp) / 2 / e.L + (i * sp) / e.L);
        const yF = blk.roofAt(...W(e, P, 0, -0.9)); if (yF == null || yF < blk.eave + 0.2) continue;
        const y0 = yF - 0.25;
        const bx = (sw, h, d, c, s, y, o, rz = 0) => { const [x, z] = W(e, P, s, o); kit.box(sw, h, d, c, x, y, z, ry, 0, rz); };
        if (f.head === 'round') {
          const spring = dh * 0.67;
          const arch = (radius, depth, out, color) => {
            const profile = new THREE.Shape();
            profile.moveTo(-radius, 0); profile.lineTo(radius, 0);
            profile.lineTo(radius, spring); profile.absarc(0, spring, radius, 0, Math.PI);
            profile.closePath();
            const [x, z] = W(e, P, 0, out);
            kit.add(new THREE.ExtrudeGeometry(profile, { depth, bevelEnabled: false, curveSegments: 6 }), color, mat(x, y0, z, ry));
          };
          arch(dw / 2 + 0.14, 2.6, -3.5, E.trim);
          arch(dw / 2 - 0.04, 0.04, -0.90, '#50616b');
          bx(0.07, spring + dw / 2 - 0.05, 0.05, E.trim, 0, y0 + (spring + dw / 2 - 0.05) / 2, -0.83);
          bx(dw - 0.09, 0.07, 0.05, E.trim, 0, y0 + spring, -0.83);
          continue;
        }
        bx(dw + 0.3, dh, 2.6, E.trim, 0, y0 + dh / 2, -0.9 - 1.3);
        bx(dw * 0.72, dh * 0.66, 0.06, '#3d4a52', 0, y0 + dh * 0.5, -0.88);
        const ang = 40 * D2R, half = dw / 2 + 0.35, len = half / Math.cos(ang);
        for (const sd of [-1, 1]) bx(len, 0.12, 2.9, blk.roofHex, sd * half / 2, y0 + dh + Math.tan(ang) * half / 2, -0.9 - 1.3 + 0.15, -sd * ang);
      }
    }
  },
  chimneys(E, f) {
    const { kit } = E, blk = E.blocks[f.part ?? 0] || E.blocks[0], n = clamp(f.count ?? 2, 1, 8), c = f.color || '#8a3f2c';
    const p = blk.plan; let pts = [];
    if (p.kind === 'field') { const ha = p.shape === 'hip' ? Math.max(0.5, p.HA - p.HC) : p.HA * 0.8; for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : -1 + (2 * i) / (n - 1); pts.push([p.cx + p.A[0] * ha * t, p.cz + p.A[1] * ha * t]); } }
    else { const b = obb(blk.ring); if (!b) return; const [cx, cz] = centroid(blk.ring); const ha = (b.u1 - b.u0) * 0.3; for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : -1 + (2 * i) / (n - 1); pts.push([cx + b.ux * ha * t, cz + b.uz * ha * t]); } }
    const ry = p.A ? Math.atan2(p.A[0], p.A[1]) : 0;
    for (const [x, z] of pts) {
      const y = blk.roofAt(x, z); if (y == null) continue;
      const top = blk.top + 1.3;
      kit.box(0.9, top - y + 1, 1.5, c, x, (top + y - 1) / 2, z, ry);
      kit.box(1.1, 0.16, 1.7, '#5a4a42', x, top + 0.08, z, ry);
    }
  },
  colonnade(E, f) {
    const e = E.edge(f.edge, f.part), P = e.at(f.at ?? 0.5), { kit } = E, ry = Math.atan2(e.nx, e.nz);
    const w = f.width ?? Math.max(3, e.L - 1), dep = f.depth ?? 2.5, n = clamp(Math.round(f.columns ?? Math.max(2, Math.round(w / 3) + 1)), 2, 60);
    const g = Math.max(E.base, E.g(W(e, P, 0, dep))), yTop = g + (f.height ?? Math.min(E.blkOf(e).eave - E.base, 4.5));
    const r = clamp((yTop - g) * 0.05, 0.18, 0.5), hex = f.color || E.trim;
    for (let i = 0; i < n; i++) { const [x, z] = W(e, P, -w / 2 + r + (i * (w - 2 * r)) / (n - 1), dep - r); column(kit, x, z, g, yTop, r, f.order || 'doric', hex); E.col.addCircle(x, z, r + 0.05, yTop, g - 0.5); }
    const [x, z] = W(e, P, 0, (dep + 0.2) / 2); kit.box(w + 0.4, 0.6, dep + 0.2, hex, x, yTop + 0.3, z, ry);
    kit.box(w, 0.08, dep, STONE, ...((q) => [q[0], g + 0.04, q[1]])(W(e, P, 0, dep / 2)), ry);
    E.col.addSolid({ ring: rectRing(e, P, -w / 2 - 0.2, w / 2 + 0.2, 0, dep + 0.2), holes: [], base: yTop, top: yTop + 0.6, bottomY: yTop - 0.05 });
  },
  arcade(E, f) {
    const e = E.edge(f.edge, f.part), P = e.at(f.at ?? 0.5), { kit } = E, ry = Math.atan2(e.nx, e.nz);
    const w = f.width ?? Math.max(4, e.L - 1), dep = f.depth ?? 3, n = clamp(Math.round(f.arches ?? Math.max(2, Math.round(w / 3.6))), 1, 40);
    const h = f.height ?? 4.5, bw = w / n, hh = h + 0.9, g = Math.max(E.base, E.g(W(e, P, 0, dep)));
    let ow = bw * 0.68; const spring = Math.max(2.3, h - ow / 2); ow = Math.min(ow, 2 * (h - spring)) || ow;
    const sh = new THREE.Shape(); sh.moveTo(-w / 2, -0.8); sh.lineTo(w / 2, -0.8); sh.lineTo(w / 2, hh); sh.lineTo(-w / 2, hh); sh.closePath();
    for (let i = 0; i < n; i++) {
      const c = -w / 2 + bw * (i + 0.5), ho = new THREE.Path();
      ho.moveTo(c - ow / 2, -0.5); ho.lineTo(c + ow / 2, -0.5); ho.lineTo(c + ow / 2, spring); ho.absellipse(c, spring, ow / 2, h - spring, 0, Math.PI, false); ho.lineTo(c - ow / 2, -0.5);
      sh.holes.push(ho);
      const pr = (bw - ow) / 2; // piers
      E.col.addSolid({ ring: rectRing(e, P, c - bw / 2, c - bw / 2 + pr, dep - 0.6, dep), holes: [], base: g, top: g + hh + 0.35, bottomY: g - 1 });
      if (i === n - 1) E.col.addSolid({ ring: rectRing(e, P, w / 2 - pr, w / 2, dep - 0.6, dep), holes: [], base: g, top: g + hh + 0.35, bottomY: g - 1 });
    }
    const [x0, z0] = W(e, P, 0, dep - 0.6);
    kit.add(new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: false, curveSegments: 8 }), f.color || E.wall, mat(x0, g, z0, ry));
    const [x, z] = W(e, P, 0, dep / 2); kit.box(w + 0.2, 0.35, dep + 0.1, E.trim, x, g + hh + 0.17, z, ry);
    kit.box(w, 0.08, dep - 0.6, STONE, ...((q) => [q[0], g + 0.04, q[1]])(W(e, P, 0, (dep - 0.6) / 2)), ry);
    E.col.addSolid({ ring: rectRing(e, P, -w / 2, w / 2, 0, dep), holes: [], base: g + hh, top: g + hh + 0.35, bottomY: g + hh - 0.05 });
  },
  tower(E, f) {
    const w = f.width ?? 5;
    let cx, cz, ax = 1, az = 0;
    if (f.edge) { const e = E.edge(f.edge, f.part); [cx, cz] = e.at(f.at ?? 0.5); ax = e.rx; az = e.rz; }
    else { [cx, cz] = Array.isArray(f.at) ? f.at : E.center; const b = obb(E.ring); if (b) { ax = b.ux; az = b.uz; } }
    const h = w / 2, ring = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([u, v]) => [cx + u * ax - v * az, cz + u * az + v * ax]);
    const H = f.height ?? E.eave - E.base + 8;
    const blk = addBlock(E.S, E.key, {
      ring, base: E.base, low: E.low, height: H, wall: f.wall || E.wall, trim: E.trim, roofHex: E.roofHex, gen: E.gen, id: E.id, name: E.name,
      windows: f.windows || { type: 'slit', floorHeight: 4 }, roof: f.roof === 'pyramid' ? { shape: 'hip', pitch: 50, overhang: 0.3, color: E.roofHex } : f.roof === 'mansard' ? { shape: 'mansard', rise: Math.min(3.5, w * 0.6), color: E.roofHex } : f.roof === 'dome' ? { shape: 'dome', color: '#5f7f74' } : { shape: 'flat', parapet: 0.5 },
    });
    if (f.roof === 'spire') { E.kit.cone(w * 0.66, w * 2.4, 8, E.roofHex === '#9a968e' ? '#4f5761' : E.roofHex, cx, blk.eave - 0.4 + w * 1.2, cz, Math.PI / 8); E.kit.cyl(0.05, 0.1, 1.6, 6, '#c9a64a', cx, blk.eave - 0.4 + w * 2.4 + 0.8, cz); }
    E.blocks.push(blk); E.top = Math.max(E.top, blk.top);
  },
  glassBox(E, f) {
    const e = E.edge(f.edge, f.part), P = e.at(f.at ?? 0.5), w = f.width ?? 8, dep = f.depth ?? 4.5;
    const ring = rectRing(e, P, -w / 2, w / 2, -0.3, dep);
    if (signedArea(ring) < 0) ring.reverse();
    const blk = addBlock(E.S, E.key, {
      ring, base: E.base, low: E.low, height: f.height ?? Math.min(E.blkOf(e).eave - E.base, 10), wall: '#d7dbdd', trim: '#eceeef', gen: E.gen, id: E.id, name: E.name,
      windows: { type: 'curtain', floorHeight: 4.2, spacing: 1.6, width: 1.4, frame: f.color || null, shutters: !!f.color }, roof: { shape: 'flat', parapet: 0.3, color: '#b8bcbf' },
    });
    E.blocks.push(blk);
  },
  canopy(E, f) {
    const e = E.edge(f.edge, f.part), P = e.at(f.at ?? 0.5), { kit } = E, ry = Math.atan2(e.nx, e.nz);
    const w = f.width ?? 6, dep = f.depth ?? 3, g = Math.max(E.base, E.g(W(e, P, 0, 0.5))), y = g + (f.height ?? 3.5);
    const [x, z] = W(e, P, 0, dep / 2); kit.box(w, 0.25, dep, f.color || '#d9d6cf', x, y, z, ry);
    if (dep > 2.2) for (const sd of [-1, 1]) { const [px, pz] = W(e, P, sd * (w / 2 - 0.3), dep - 0.3); kit.cyl(0.09, 0.09, y - g, 6, '#3d4247', px, (y + g) / 2, pz); E.col.addCircle(px, pz, 0.15, y, g - 0.5); }
    E.col.addSolid({ ring: rectRing(e, P, -w / 2, w / 2, 0, dep), holes: [], base: y - 0.12, top: y + 0.12, bottomY: y - 0.13 });
  },
  band(E, f) {
    for (const [i, blk] of E.blocks.entries()) {
      if (blk.noBands || (f.parts && !f.parts.includes(i))) continue; // per-part opt-out / band only on listed parts
      const y = blk.base + (f.y ?? 1 + blk.st.floor), h = f.height ?? 0.35; if (y > blk.eave - 0.2 || y - h / 2 < blk.y0 - 0.01 && blk.y0 > blk.low + 0.7) continue;
      for (const e of ringEdges(blk.ring)) E.kit.box(e.L + 0.14, h, 0.16, f.color || E.trim, e.mx + e.nx * 0.05, y, e.mz + e.nz * 0.05, Math.atan2(e.nx, e.nz));
    }
  },
  quoins(E, f) {
    const c = f.color || E.trim;
    for (const blk of E.blocks) {
      const es = ringEdges(blk.ring);
      for (let k = 0; k < es.length; k++) {
        const e1 = es[k], e2 = es[(k + 1) % es.length];
        if (e1.L < 2 || e2.L < 2 || e1.nx * e2.nx + e1.nz * e2.nz > 0.8) continue;
        const v = [e1.cx, e1.cz];
        let bx = e1.nx + e2.nx, bz = e1.nz + e2.nz; const bl = Math.hypot(bx, bz) || 1;
        if (pip(v[0] + (bx / bl) * 0.3, v[1] + (bz / bl) * 0.3, blk.ring)) continue; // concave
        const d1 = [(e1.ax - e1.cx) / e1.L, (e1.az - e1.cz) / e1.L], d2 = [(e2.cx - e2.ax) / e2.L, (e2.cz - e2.az) / e2.L];
        for (let y = Math.max(blk.base, blk.y0) + 0.4, i = 0; y < blk.eave - 0.6; y += 0.72, i++) {
          for (const [d, e, long] of [[d1, e1, i % 2 === 0], [d2, e2, i % 2 === 1]]) {
            const l = long ? 0.95 : 0.55;
            E.kit.box(l, 0.5, 0.1, c, v[0] + d[0] * l / 2 + e.nx * 0.04, y + 0.25, v[1] + d[1] * l / 2 + e.nz * 0.04, Math.atan2(e.nx, e.nz));
          }
        }
      }
    }
  },
  balconies(E, f) {
    for (const d of f.edges || ['S']) {
      const e = E.edge(d, f.part), blk = f.part != null ? E.blocks[f.part] || E.blocks[0] : E.blkOf(e);
      const fl = blk.st.floor, nfl = Math.max(1, Math.floor((blk.eave - blk.base - 1) / fl));
      const floors = Array.isArray(f.floors) ? f.floors : Array.from({ length: Math.min((f.floors ?? nfl) | 0, nfl) }, (_, i) => i).filter((i) => i >= 1);
      const sp = f.spacing ?? blk.st.sp * 2, n = Math.floor((e.L - 2) / sp); if (n < 1) continue;
      const ry = Math.atan2(e.nx, e.nz);
      for (let i = 0; i < n; i++) {
        const P = e.at((e.L - (n - 1) * sp) / 2 / e.L + (i * sp) / e.L);
        for (const fi of floors) {
          const y = blk.base + 1 + fi * fl;
          const bx = (sw, h, dd, c, s, yy, o) => { const [x, z] = W(e, P, s, o); E.kit.box(sw, h, dd, c, x, yy, z, ry); };
          bx(1.9, 0.16, 1.1, E.trim, 0, y - 0.08, 0.55); bx(1.9, 0.9, 0.05, '#2e2e2e', 0, y + 0.45, 1.08);
          for (const sd of [-1, 1]) bx(0.05, 0.9, 1.1, '#2e2e2e', sd * 0.93, y + 0.45, 0.55);
        }
      }
    }
  },
  sign(E, f) {
    const e = E.edge(f.edge, f.part), P = e.at(f.at ?? 0.5), text = String(f.text);
    const wl = luma(E.wall) > 0.45;
    const y = E.base + (f.y ?? Math.min(4.4, E.blkOf(e).eave - E.base - 1.2));
    const off = 0.09 + (f.offset ?? 0); // offset: lettering on something standing proud of the wall (an attic, a portal)
    E.S.signs.push({ text, x: P[0] + e.nx * off, z: P[1] + e.nz * off, nx: e.nx, nz: e.nz, rx: e.rx, rz: e.rz, y, w: f.width ?? Math.min(e.L * 0.8, 0.42 * text.length + 0.8), color: f.color || (wl ? '#2a2623' : '#f2ede2'), font: f.font || 'serif', panel: f.panel || null });
  },
  pediment(E, f) { // a gable pediment on the facade at the eave, no columns
    const e = E.edge(f.edge, f.part), P = e.at(f.at ?? 0.5), blk = E.blkOf(e), hex = f.color || E.trim, ry = Math.atan2(e.nx, e.nz);
    const hw = (f.width ?? Math.min(e.L * 0.5, 12)) / 2, ph = f.height ?? hw * Math.tan(20 * D2R), y = blk.eave - 0.05, dep = f.depth ?? 0.6;
    const sh = new THREE.Shape(); sh.moveTo(-hw, 0); sh.lineTo(hw, 0); sh.lineTo(0, ph); sh.closePath();
    const [x, z] = W(e, P, 0, -0.3); E.kit.add(new THREE.ExtrudeGeometry(sh, { depth: dep + 0.3, bevelEnabled: false }), hex, mat(x, y, z, ry));
    const len = Math.hypot(hw + 0.3, ph + 0.1), ang = Math.atan2(ph, hw);
    for (const sd of [-1, 1]) { const [cx, cz] = W(e, P, sd * (hw / 2 + 0.05), dep / 2); E.kit.box(len, 0.2, dep + 0.3, blk.roofHex, cx, y + ph / 2 + 0.12, cz, ry, 0, -sd * ang); }
    const [bx, bz] = W(e, P, 0, dep / 2); E.kit.box(hw * 2 + 0.5, 0.3, dep + 0.3, hex, bx, y, bz, ry);
  },
  terrace(E, f) { // walkable raised plinth: along a facade (edge, at, width, depth) or a lat/lon ring; steps on the front
    const h = f.height ?? 1.0, hex = f.color || STONE;
    if (f.ring) {
      let r = llRing(f.ring); if (signedArea(r) < 0) r.reverse();
      let gmin = Infinity, gmax = -Infinity; for (const [x, z] of r) { const g = E.S.height(x, z); gmin = Math.min(gmin, g); gmax = Math.max(gmax, g); }
      const top = (f.absolute ? E.base : gmax) + h, sh = new THREE.Shape(r.map(([x, z]) => new THREE.Vector2(x, -z)));
      E.kit.add(new THREE.ExtrudeGeometry(sh, { depth: top - gmin + 0.5, bevelEnabled: false }), hex, new THREE.Matrix4().makeRotationX(-Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(0, gmin - 0.5, 0)));
      E.col.addSurface({ bb: bbOf(r), at: (x, z) => (pip(x, z, r) ? top : null) });
      if (f.steps !== 0 && f.edge) {
        const e = pickEdge(r, f.edge), P = e.at(f.at ?? 0.5), w = f.width ?? Math.min(e.L * 0.6, 8), g = E.S.height(...W(e, P, 0, 1.5));
        const n = Math.max(2, Math.ceil((top - g) / 0.17)), rise = (top - g) / n, run = 0.34, ry = Math.atan2(e.nx, e.nz), levels = [];
        for (let k = 0; k < n; k++) { const t = top - rise * (k + 1), [x, z] = W(e, P, 0, run * (k + 0.5)); E.kit.box(w, t - g + 0.4, run, k % 2 ? hex : shade(hex, 0.94), x, (t + g - 0.4) / 2, z, ry); levels.push({ o0: run * k, o1: run * (k + 1), y: t }); }
        frameSurface(E.col, e, P, w / 2, levels);
      }
      return;
    }
    const e = E.edge(f.edge, f.part), P = e.at(f.at ?? 0.5);
    podium(E, e, P, f.width ?? Math.min(e.L, 20), f.depth ?? 4, f.steps ?? Math.max(1, Math.round(h / 0.17)), hex);
  },
  archway() {}, // handled in specBuilding (splits the mass); see archFaces
  custom(E, f) { callCustom(E.S, E.zone, f.name, makeCtx(E, f)); },
};
function callCustom(S, zone, name, ctx) {
  const fn = S.specs.customs?.[zone]?.[name] || Object.values(S.specs.customs || {}).map((c) => c[name]).find(Boolean);
  if (!fn) return console.warn(`[bldg] custom builder '${name}' not found in custom/${zone}.js`);
  try { fn(ctx); } catch (e) { console.error(`[bldg] custom builder '${name}' (${zone}) failed:`, e); }
}
export function makeCtx(E, feature) {
  const S = E.S;
  return {
    THREE, Kit, mat, lin, PAL, signMaterial: S.baking ? () => undefined : signMaterial, waterMaterial, kit: E.kit, scene: S.scene, col: S.col, height: S.height,
    get lawnKit() { return S.lawnMaterial ? (S.lawnKit ||= new Kit()) : E.kit; },
    get pavedKit() { return (S.pavedKit ||= new Kit(E.kit.decodeColor)); }, // paving kept clear of snow
    addDoor: (x, z, nx, nz, y, w, interiorFloor) => noteDoor(E, { nx, nz }, [x, z], y, w, 'entrance', interiorFloor),
    addSolid: (s) => S.col.addSolid({ holes: [], bottomY: (s.base ?? 0) - 3, ...s }), addSurface: (s) => S.col.addSurface(s), addCircle: (...a) => S.col.addCircle(...a),
    block: (ring, o = {}) => { const blk = addBlock(S, E.key, { ring, base: o.base ?? E.base, low: o.low ?? (o.base ?? E.base) - 0.6, height: o.height ?? 6, minHeight: o.minHeight, wall: o.wall || E.wall, trim: o.trim || E.trim, roofHex: E.roofHex, windows: o.windows, roof: o.roof, gen: E.gen, id: E.id, name: E.name }); E.blocks.push(blk); return blk; },
    sign: (text, edge, o = {}) => FEAT.sign(E, { ...o, text, edge }),
    b: E.b, spec: E.spec, feature, zone: E.zone, name: E.name, ring: E.ring, ringLatLon: E.ring.map(([x, z]) => unproj(x, z)),
    base: E.base, eave: E.eave, top: E.top, roofAt: E.roofAt, edge: E.edge,
    toXZ: (lat, lon) => proj(lat, lon), toLatLon: (x, z) => unproj(x, z), wall: E.wall, trim: E.trim, roofColor: E.roofHex,
    note: (k, v) => { (S.notes ||= {})[k] = v; }, // something the game needs to know about what was built (specExtras().notes)
  };
}
// arch faces on both facades of an archway span: spandrels (round arch), lintel, keystone
function archFaces(E, blk, piece) {
  const s = piece.lifted, y0 = blk.base, h = s.h, w = s.w;
  for (const e of ringEdges(piece.ring)) {
    if ((piece.cuts || []).some((L) => Math.abs(L[0] * e.mx + L[1] * e.mz - L[2]) < 2e-3)) continue;
    if (e.L < w * 0.5) continue;
    const ry = Math.atan2(e.nx, e.nz), P = [e.mx, e.mz];
    if (s.arched !== false) {
      const spring = Math.max(2.3, h - w / 2), sh = new THREE.Shape();
      sh.moveTo(-e.L / 2, spring); sh.lineTo(-e.L / 2, h + 0.01); sh.lineTo(e.L / 2, h + 0.01); sh.lineTo(e.L / 2, spring);
      sh.absellipse(0, spring, e.L / 2, h - spring, 0, Math.PI, false);
      const [x, z] = W(e, P, 0, -0.35);
      E.kit.add(new THREE.ExtrudeGeometry(sh, { depth: 0.38, bevelEnabled: false, curveSegments: 10 }), E.wall, mat(x, y0, z, ry));
      const [kx, kz] = W(e, P, 0, 0.06); E.kit.box(0.6, 0.8, 0.14, E.trim, kx, y0 + h - 0.1, kz, ry);
      // lintel band over the arch, exactly the opening's width, its face flush with the wall plane
      const [lx, lz] = W(e, P, 0, -0.06); E.kit.box(e.L, 0.35, 0.14, E.trim, lx, y0 + h + 0.18, lz, ry);
    }
    // flat-topped openings (arched: false) are a clean rectangular cut: no frame, the facade above runs on flush
  }
}

// ------------------------------------------------------------------ one building
const tick = (S, k, t0) => { (S.T ||= {})[k] = (S.T[k] || 0) + performance.now() - t0; };
export function specBuilding(S, b, entry, ringOverride = null) {
  const tm = performance.now();
  const { spec, zone } = entry;
  if (spec.hide) return;
  S.signs ||= []; S.kitFor ||= (key) => { if (!S.kits.has(key)) S.kits.set(key, new Kit()); return S.kits.get(key); };
  let ring = dedupe(ringOverride || (spec.footprint ? llRing(spec.footprint) : decodeRing(b.p)));
  const holes = ringOverride || spec.footprint ? [] : (b.hl || []).map(decodeRing);
  if (signedArea(ring) < 0) ring = ring.slice().reverse();
  const gen = pickStyle(b, Math.abs(signedArea(ring)));
  const roofObj = spec.roof && typeof spec.roof === 'object' ? spec.roof : spec.roofSpec || {};
  // roof colour: roof.color, or roofColor (a string `roof` next to a `roof: { shape }` object would be dropped by JS)
  const roofHex = typeof spec.roof === 'string' ? spec.roof : roofObj.color || spec.roofColor || null;
  const R = { ...roofObj };
  if (!R.shape) R.shape = b.rs ? OSM_ROOF[b.rs] || 'hip' : gen.pitch ? 'hip' : 'flat';
  const wall = spec.wall || gen.wall, trim = spec.trim || gen.trim;
  const osmH = OVERRIDES[b.id]?.h ?? b.h / 10;
  let low = Math.min(b.b / 100, (b.lo ?? b.b) / 100);
  for (const [x, z] of ring) low = Math.min(low, S.height(x, z));
  // baseLevel: 'lowest' = start the facade (window grid, height) at the lowest ground under the footprint (a hall
  // whose lower storey opens onto a lower street); a number = metres added to the OSM base level
  const base = spec.baseLevel === 'lowest' ? low : b.b / 100 + (typeof spec.baseLevel === 'number' ? spec.baseLevel : 0);
  low = Math.min(low, base) - 0.6;
  const key = S.chunkOf(ring, b.far);
  const chunkKit = S.kitFor(key);
  // Photo-referenced Mall materials share the chunk mesh with the existing campus palette.
  if (zone === 'mckeldin-mall') gen.decodeColor = architecturalColor;
  const kit = gen.decodeColor ? new chunkKit.constructor(gen.decodeColor, chunkKit.parts) : chunkKit;
  const edges = facadeRuns(ring); // feature edges: collinear OSM pieces merged into whole facade runs
  const name = spec.name || b.n, id = b.id;
  const E = { S, col: S.col, kit, key, b, spec, zone, ring, base, low, wall, trim, gen, id, name, blocks: [], g: (p) => S.height(p[0], p[1]) };
  const partRings = (spec.parts || []).map((p) => dedupe(llRing(p.ring)));
  E.edge = (dir, part) => (part != null && partRings[part] ? pickEdge(partRings[part], dir || 'S') : pickEdge(ring, dir || 'S', edges));
  // archways -> strips (passage centre line A->B, width, height)
  const strips = [];
  for (const f of spec.features || []) {
    if (f.type !== 'archway') continue;
    let A, Bp;
    if (f.from && f.to) { A = f.from; Bp = f.to; }
    else {
      const e1 = E.edge(f.edge), e2 = E.edge(f.toEdge); A = e1.at(f.at ?? 0.5);
      // straight through along -n1 to e2's line, else to e2's point
      const den = -e1.nx * e2.nx - e1.nz * e2.nz;
      const tt = Math.abs(den) > 0.2 ? ((e2.mx - A[0]) * e2.nx + (e2.mz - A[1]) * e2.nz) / den : -1;
      Bp = f.toAt == null && tt > 0 ? [A[0] - e1.nx * tt, A[1] - e1.nz * tt] : e2.at(f.toAt ?? 0.5);
    }
    const dx = Bp[0] - A[0], dz = Bp[1] - A[1], L = Math.hypot(dx, dz) || 1, d = [dx / L, dz / L], m = [-d[1], d[0]];
    const sA = d[0] * A[0] + d[1] * A[1];
    strips.push({ d, m, mc: m[0] * A[0] + m[1] * A[1], w: f.width ?? 4, h: f.height ?? 4.5, s0: sA - 3, s1: sA + L + 3, arched: f.arched });
    (S.arches ||= []).push({ id, a: A, b: Bp }); // where each walk-through passage starts and ends (map stars)
  }
  const blockOpts = { base, low, gen, id, name, wall, trim, roofHex, strips, baseHex: spec.base };
  if (partRings.length) spec.parts.forEach((p, i) => {
    const pr = p.roof && typeof p.roof === 'object' ? { ...p.roof } : { ...R };
    if (!pr.color && (p.roofColor || typeof p.roof === 'string')) pr.color = p.roofColor || p.roof;
    if (!pr.shape) pr.shape = R.shape;
    E.blocks.push(addBlock(S, key, { ...blockOpts, ring: partRings[i], height: p.height ?? spec.height, osmH, minHeight: p.minHeight, windows: p.windows || spec.windows, roof: pr, wall: p.wall || wall, trim: p.trim || trim, baseHex: p.base || spec.base }));
    if (p.noBands) E.blocks[E.blocks.length - 1].noBands = true;
  });
  else E.blocks.push(addBlock(S, key, { ...blockOpts, ring, holes, height: spec.height, osmH, minHeight: spec.minHeight, windows: spec.windows, roof: R }));
  tick(S, 'mass', tm);
  const main = E.blocks[0];
  E.eave = Math.max(...E.blocks.map((k) => k.eave)); E.top = Math.max(...E.blocks.map((k) => k.top));
  E.roofHex = main.roofHex; E.center = centroid(ring);
  const nb = E.blocks.length; // tower/glassBox blocks pushed later don't count as roofs for features
  E.blkOf = (e) => { for (let i = 0; i < nb; i++) if (pip(e.mx - e.nx * 0.6, e.mz - e.nz * 0.6, E.blocks[i].ring)) return E.blocks[i]; return main; };
  E.roofAt = (x, z) => { let y = null; for (let i = 0; i < nb; i++) { const v = E.blocks[i].roofAt(x, z); if (v != null && (y == null || v > y)) y = v; } return y ?? E.eave; };
  for (const blk of E.blocks.slice(0, nb)) for (const p of blk.pieces) if (p.lifted) archFaces(E, blk, p);
  for (const f of spec.features || []) {
    const fn = FEAT[f && f.type];
    if (!fn) { console.warn(`[bldg] ${id}: unknown feature`, f && f.type); continue; }
    const t0 = performance.now();
    try { fn(E, f); } catch (e) { console.error(`[bldg] ${id} ${name}: feature ${f.type} failed:`, e); }
    tick(S, f.type, t0);
  }
  return E;
}

// ------------------------------------------------------------------ extras, kits, signs (after every building)
export function* specExtras(S) {
  S.signs ||= []; S.kitFor ||= (key) => { if (!S.kits.has(key)) S.kits.set(key, new Kit()); return S.kits.get(key); };
  const out = { pools: [], courts: [], doors: (S.doors ||= []), arches: (S.arches ||= []), notes: (S.notes ||= {}), chunks: [], tick: null };
  for (const [i, x] of S.specs.extras.entries()) {
    yield;
    try {
      if (x.kind === 'building') {
        const ring = llRing(x.ring); let g = Infinity; for (const [px, pz] of ring) g = Math.min(g, S.height(px, pz));
        const b = { id: 9e9 + i, n: x.name, p: [0, 0], h: (x.spec.height ?? 6) * 10, b: g * 100, lo: g * 100, t: 'shed' };
        specBuilding(S, b, { spec: { name: x.name, sources: x.sources, ...x.spec }, zone: x.zone }, ring);
      } else if (x.kind === 'pool') out.pools.push(pool(S, x));
      else if (x.kind === 'volleyball') out.courts.push(volleyball(S, x));
      else if (x.kind === 'custom') {
        const ring = x.ring ? llRing(x.ring) : x.center ? [proj(...x.center)] : [[0, 0]];
        const c = centroid(ring), key = S.chunkOf(ring.length > 2 ? ring : [c], false), base = S.height(c[0], c[1]);
        const E = { S, col: S.col, kit: S.kitFor(key), key, b: null, spec: x, zone: x.zone, ring, base, low: base - 0.6, wall: PAL.brick, trim: PAL.trim, gen: { wall: PAL.brick, trim: PAL.trim, roof: PAL.slate, type: 1, floor: 4, win: 1.25, sp: 3.8 }, id: 'extra:' + x.name, name: x.name, blocks: [], eave: base, top: base, roofHex: PAL.slate, center: c, g: (p) => S.height(p[0], p[1]) };
        E.edge = (dir) => pickEdge(ring.length > 2 ? ring : [[c[0] - 1, c[1] - 1], [c[0] + 1, c[1] - 1], [c[0] + 1, c[1] + 1], [c[0] - 1, c[1] + 1]], dir || 'S');
        E.roofAt = () => base;
        callCustom(S, x.zone, x.fn || x.name, makeCtx(E, x));
      }
    } catch (e) { console.error(`[bldg] extra ${x.name} (${x.kind}) failed:`, e); }
  }
  let t0 = performance.now();
  for (const [key, kit] of S.kits) {
    if (S.deferKit) { if (kit.parts.length) S.deferKit(key, kit); continue; }
    const m = kit.mesh('bkit ' + key, !key.endsWith('f'));
    if (m) { S.scene.add(m); out.chunks.push(m); }
    yield;
  }
  const paved = S.pavedKit?.mesh('raised-paving');
  if (paved) { paved.material = sweptMaterial(); S.scene.add(paved); out.chunks.push(paved); }
  const lawns = S.lawnKit?.mesh('raised-lawns', false);
  if (lawns) {
    lawns.geometry.computeBoundingBox();
    lawns.material = S.lawnMaterial(lawns.geometry.boundingBox);
    lawns.renderOrder = 1;
    S.scene.add(lawns);
    out.chunks.push(lawns);
  }
  tick(S, 'merge', t0); t0 = performance.now();
  if (!S.baking) yield* buildSigns(S);
  tick(S, 'signs', t0);
  console.info('[bldg] ' + S.specs.byId.size + ' specs; ms ' + Object.entries(S.T || {}).map(([k, v]) => k + ' ' + v.toFixed(0)).join(', '));
  const toast = new Set();
  out.tick = (player, ui) => {
    const p = player.st.pos;
    for (const pl of out.pools) {
      const inside = p.x > pl.bb[0] && p.x < pl.bb[2] && p.z > pl.bb[1] && p.z < pl.bb[3] && pip(p.x, p.z, pl.ring) && p.y < pl.waterY + 0.4;
      if (inside && !pl.inside) { ui.splash?.({ x: p.x, y: pl.waterY, z: p.z, area: pl.area }); if (!toast.has(pl)) { toast.add(pl); ui.toast?.('SPLASH', `You jumped in the ${pl.name}.`); } }
      pl.inside = inside;
      if (inside) player.st.inWater = true;
    }
  };
  return out;
}

// sunk pool: the deck is a slab over the terrain; basin + water draw first (renderOrder -3), then an invisible depth-only
// lid at the rim (-2) so the terrain (renderOrder 0) fails the depth test inside the pool and the basin stays visible.
// (A depth-reset mask writing gl_FragDepth = 1 never worked: the depth test compares the written 1.0, so it always failed.)
let _mask = null;
function maskMaterial() {
  if (!_mask) _mask = new THREE.ShaderMaterial({ vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'void main() { gl_FragColor = vec4(0.0); }', colorWrite: false });
  return _mask;
}
function pool(S, x) {
  let ring = llRing(x.ring); if (signedArea(ring) < 0) ring.reverse();
  const dw = x.deckWidth ?? 2.5, deck = outsetRing(ring, dw), cop = outsetRing(ring, 0.45), depth = x.depth ?? 1.6;
  let gmax = -Infinity, gmin = Infinity; for (const [px, pz] of [...deck, ...ring]) { const g = S.height(px, pz); gmax = Math.max(gmax, g); gmin = Math.min(gmin, g); }
  const yd = gmax + 0.1, waterY = yd - 0.28, floorY = yd - depth;
  const k = new Kit(), basin = new Kit();
  const flat = (r, holes, y, hex, K = k) => { // horizontal polygon (with holes) facing up
    const sh = new THREE.Shape(r.map(([px, pz]) => new THREE.Vector2(px, -pz)));
    for (const h of holes) sh.holes.push(new THREE.Path(h.map(([px, pz]) => new THREE.Vector2(px, -pz))));
    const geo = new THREE.ShapeGeometry(sh); geo.rotateX(-Math.PI / 2); geo.translate(0, y, 0); K.add(geo, hex);
  };
  flat(deck, [cop], yd, x.deck || '#d8d2c6');
  flat(cop, [ring], yd + 0.04, x.coping || '#efe9dd');
  for (const e of ringEdges(deck)) k.box(e.L, yd - gmin + 0.4, 0.2, x.deck || '#d8d2c6', e.mx - e.nx * 0.1, (yd + gmin - 0.4) / 2, e.mz - e.nz * 0.1, Math.atan2(e.nx, e.nz));
  for (const e of ringEdges(cop)) k.box(e.L, 0.06, 0.06, '#c9c2b4', e.mx, yd + 0.04, e.mz, Math.atan2(e.nx, e.nz));
  // basin: inner walls (facing in), floor with lane lines, ladders
  for (const e of ringEdges(ring)) {
    const ry = Math.atan2(e.nx, e.nz);
    basin.box(e.L, depth, 0.1, '#e8eef0', e.mx + e.nx * 0.05, yd - depth / 2, e.mz + e.nz * 0.05, ry);
    basin.box(e.L, 0.25, 0.12, '#2f6f8f', e.mx + e.nx * 0.03, waterY - 0.05, e.mz + e.nz * 0.03, ry); // tile band
  }
  flat(ring, [], floorY, '#8cc4d2', basin);
  const box = obb(ring);
  if (box) {
    const ry = Math.atan2(box.ux, box.uz), lanes = Math.max(1, Math.floor((box.v1 - box.v0) / 2.5));
    for (let i = 1; i < lanes; i++) { const v = box.v0 + ((box.v1 - box.v0) * i) / lanes, u = (box.u0 + box.u1) / 2; basin.box(0.25, 0.02, (box.u1 - box.u0) - 2, '#2a4f7a', u * box.ux - v * box.uz, floorY + 0.02, u * box.uz + v * box.ux, ry); }
    for (const sd of [0.25, 0.75]) { // ladders on the long sides
      const u = box.u0 + (box.u1 - box.u0) * sd, v = box.v0, px = u * box.ux - v * box.uz, pz = u * box.uz + v * box.ux;
      for (const o of [-0.3, 0.3]) k.add(new THREE.TorusGeometry(0.35, 0.03, 4, 8, Math.PI), '#d0d4d6', mat(px + box.ux * o, yd + 0.1, pz + box.uz * o, ry + Math.PI / 2));
    }
  }
  const mk = k.mesh('pool-deck'); S.scene.add(mk);
  const bm = basin.mesh('pool-basin', false); bm.renderOrder = -3; S.scene.add(bm);
  const mgeo = new THREE.ShapeGeometry(new THREE.Shape(ring.map(([px, pz]) => new THREE.Vector2(px, -pz)))); mgeo.rotateX(-Math.PI / 2); mgeo.translate(0, yd + 0.01, 0);
  const mask = new THREE.Mesh(mgeo, maskMaterial()); mask.renderOrder = -2; mask.name = 'pool-mask'; S.scene.add(mask);
  const wgeo = new THREE.ShapeGeometry(new THREE.Shape(ring.map(([px, pz]) => new THREE.Vector2(px, -pz)))); wgeo.rotateX(-Math.PI / 2); wgeo.translate(0, waterY, 0);
  const water = new THREE.Mesh(wgeo, waterMaterial()); water.renderOrder = -3; water.name = 'pool-water'; S.scene.add(water);
  const bb = bbOf(deck);
  S.col.addPit({ bb, at: (px, pz) => (pip(px, pz, ring) ? waterY - 0.85 : null) });
  S.col.addSurface({ bb, at: (px, pz) => (pip(px, pz, deck) && !pip(px, pz, ring) ? yd + (pip(px, pz, cop) ? 0.04 : 0) : null) });
  const area = box && { x: (box.u0 + box.u1) / 2 * box.ux - (box.v0 + box.v1) / 2 * box.uz, z: (box.u0 + box.u1) / 2 * box.uz + (box.v0 + box.v1) / 2 * box.ux, ax: box.ux, az: box.uz, hu: (box.u1 - box.u0) / 2, hv: (box.v1 - box.v0) / 2 };
  return { name: x.name || 'pool', ring, bb, waterY, yd, area, inside: false };
}
function volleyball(S, x) {
  const [cx, cz] = proj(...x.center), th = (x.rotation ?? 0) * D2R;
  const ry = Math.PI - th, lx = [Math.cos(ry), -Math.sin(ry)], lz = [Math.sin(ry), Math.cos(ry)];
  const L = (a, c) => [cx + a * lx[0] + c * lz[0], cz + a * lx[1] + c * lz[1]];
  const SW = 14, SL = 24; // sand: court 8 x 16 + margins
  let gmax = -Infinity, gmin = Infinity; for (const sa of [-1, 1]) for (const sc of [-1, 1]) { const [px, pz] = L(sa * SW / 2, sc * SL / 2); const g = S.height(px, pz); gmax = Math.max(gmax, g); gmin = Math.min(gmin, g); }
  const top = gmax + 0.06, k = S.kitFor(S.chunkOf([[cx, cz]], false));
  k.box(SW, top - gmin + 0.3, SL, x.sand || '#dcc8a0', cx, (top + gmin - 0.3) / 2, cz, ry);
  for (const sa of [-4, 4]) { const [px, pz] = L(sa, 0); k.box(0.06, 0.02, 16, '#f4f4f0', px, top + 0.01, pz, ry); }
  for (const sc of [-8, 8]) { const [px, pz] = L(0, sc); k.box(8.06, 0.02, 0.06, '#f4f4f0', px, top + 0.01, pz, ry); }
  for (const sa of [-5, 5]) { const [px, pz] = L(sa, 0); k.cyl(0.06, 0.07, 2.6, 8, '#c9ccce', px, top + 1.3, pz); S.col.addCircle(px, pz, 0.12, top + 2.6, top - 1); }
  k.box(10, 0.95, 0.03, '#202020', cx, top + 1.95, cz, ry);
  k.box(10, 0.07, 0.05, '#f4f4f0', cx, top + 2.46, cz, ry);
  const ring = [L(-SW / 2, -SL / 2), L(SW / 2, -SL / 2), L(SW / 2, SL / 2), L(-SW / 2, SL / 2)];
  S.col.addSurface({ bb: bbOf(ring), at: (px, pz) => (pip(px, pz, ring) ? top : null) });
  return { name: x.name, cx, cz, top };
}

// all facade signs in canvas atlases (32 per 2048 page): one draw call per page
function* buildSigns(S) {
  const list = S.signs; if (!list.length) return;
  const PW = 2048, SWd = 1024, SH = 128, PER = 32;
  for (let p0 = 0; p0 < list.length; p0 += PER) {
    yield;
    const page = list.slice(p0, p0 + PER);
    const cv = document.createElement('canvas'); cv.width = PW; cv.height = PW;
    const g = cv.getContext('2d');
    const pos = [], nrm = [], uv = [], idx = [];
    page.forEach((s, i) => {
      const col = i % 2, row = Math.floor(i / 2), x0 = col * SWd, y0 = row * SH;
      let size = 92; const fam = s.font === 'sans' ? 'Helvetica, Arial, sans-serif' : 'Georgia, "Times New Roman", serif';
      g.font = `700 ${size}px ${fam}`;
      // Estimate the next size from the measured width. Measuring at every
      // four-pixel step creates dozens of font layouts for long names.
      let width = g.measureText(s.text).width;
      while (width > SWd - 40 && size > 20) {
        size = Math.max(20, Math.min(size - 4, 4 * Math.ceil(size * (SWd - 40) / (4 * width))));
        g.font = `700 ${size}px ${fam}`;
        width = g.measureText(s.text).width;
      }
      const tw = Math.min(SWd, width + 40);
      if (s.panel) { g.fillStyle = s.panel; g.fillRect(x0 + (SWd - tw) / 2, y0 + 4, tw, SH - 8); }
      g.fillStyle = s.color; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(s.text, x0 + SWd / 2, y0 + SH / 2 + 4);
      const hgt = (s.w * SH) / tw, u0 = (x0 + (SWd - tw) / 2) / PW, u1 = (x0 + (SWd + tw) / 2) / PW, v1 = 1 - y0 / PW, v0 = 1 - (y0 + SH) / PW;
      const b = pos.length / 3;
      for (const [a, c, u, v] of [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) {
        pos.push(s.x + s.rx * a * s.w / 2, s.y + c * hgt / 2, s.z + s.rz * a * s.w / 2); nrm.push(s.nx, 0, s.nz); uv.push(u, v);
      }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    // winding: quads are built counter-clockwise seen from +n when r = (nz, -nx)
    const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
    const m = litMaterial({
      uniforms: { uMap: { value: tex } }, vPars: 'varying vec2 vUv;', vMain: 'vUv = uv;', fPars: 'uniform sampler2D uMap; varying vec2 vUv;',
      albedo: 'pow(texture2D(uMap, vUv).rgb, vec3(2.2))', alpha: 'texture2D(uMap, vUv).a', alphaTest: 0.5, noSnow: true,
    });
    const mesh = new THREE.Mesh(geo, m); mesh.name = 'bldg signs'; mesh.receiveShadow = true;
    S.scene.add(mesh);
  }
}
