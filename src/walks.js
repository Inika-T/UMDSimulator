// The raised sidewalks, curbs, curb ramps, steps and sunk roads outside McKeldin Mall (the Mall has its own plan:
// mall-plan.js, mall.js). tools/walks.mjs bakes their outlines into data/walks.json.gz as 32 m tiles; here they are
// draped on the terrain and drawn, and makeSurface says how high the ground is once they are in.
//
// Every top is cut along the ground mesh's own 4 m triangles, like the Mall's slabs, so it lies exactly parallel to the
// ground and grass can't show through it. The lawn mesh is opened up under roads, curb ramps and steps, which sit lower.
import * as THREE from 'three';
import { RAISE } from './mall-plan.js';

export const VERSION = 1;
export const TILE = 32, CELL = 4;       // metres: a baked tile, a terrain cell
export const SINK = 0.1;                // roads lie this far below the lawn beside them
export const KERB = 0.24;               // width of the curb stone
export const KERB_UP = 0.035;           // and how far it stands out of the grass
export const RAMP_LEN = 1.6;            // a curb ramp comes down over this length
export const RAMP_SIDE = 0.6;           // the slab beside it slopes down to it over this width
export const FOOT = -SINK + 0.02;       // the bottom of a curb ramp
export const STALL = 2.7;               // width of a parking stall
export const stopAt = (deep) => (deep < 3 ? 0.35 : 0.75); // how far its parking block stands from its head
const CHEEK = 0.25, CHEEK_UP = 0.1;     // the low walls beside a flight of steps
export { RAISE };

// the ground mesh as a function: 4 m cells split along the diagonal from (i+1, j) to (i, j+1)
export function latticeOf(height, core) {
  const { x0, z0, step } = core, nx = core.nx, nz = core.nz, memo = new Float32Array(nx * nz).fill(NaN);
  const corner = (i, j) => { if (i < 0 || j < 0 || i >= nx || j >= nz) return height(x0 + i * step, z0 + j * step); const k = j * nx + i; let y = memo[k]; if (y !== y) { y = height(x0 + i * step, z0 + j * step); memo[k] = y; } return y; };
  const g = (x, z) => {
    const fx = (x - x0) / step, fz = (z - z0) / step, i = Math.floor(fx + 1e-7), j = Math.floor(fz + 1e-7), u = fx - i, v = fz - j;
    if (u + v <= 1) { const a = corner(i, j); return a + (corner(i + 1, j) - a) * u + (corner(i, j + 1) - a) * v; }
    const d = corner(i + 1, j + 1); return d + (corner(i, j + 1) - d) * (1 - u) + (corner(i + 1, j) - d) * (1 - v);
  };
  g.corner = corner; return g;
}

// Put the baked network in place of the mapped one: every user of world.ways (cars, buses, students, props, the map)
// then follows the walks and roads that are really there. Call after applyGrades, which needs the mapped ways.
export function installWalks(world, data) {
  if (data.v !== VERSION) throw new Error(`walks.json.gz is version ${data.v}, the game needs ${VERSION}: run node tools/walks.mjs`);
  const rest = world.ways.filter((w) => w.far || !'fmtrs'.includes(w.c));
  world.ways = [...rest, ...data.roads, ...data.walks.filter((w) => !w.guided && !w.link)];
  world.pedestrianWays = data.walks;
  world.areas = [...world.areas.filter((a) => a.far || a.t !== 'plaza'), ...data.open.map((p) => ({ t: 'plaza', p }))]; // open paving: benches and racks may stand on it
  world.slabs = data;
  return world;
}

// ---- rings: flat [x, z, x, z, ...] in metres, local to their tile
const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
// the part of a ring where a*x + b*z <= c
function half(r, a, b, c) {
  const out = [], n = r.length; let px = r[n - 2], pz = r[n - 1], pd = a * px + b * pz - c;
  for (let i = 0; i < n; i += 2) {
    const x = r[i], z = r[i + 1], d = a * x + b * z - c;
    if ((d < 0 && pd > 0) || (d > 0 && pd < 0)) { const t = pd / (pd - d); out.push(px + (x - px) * t, pz + (z - pz) * t); }
    if (d <= 0) out.push(x, z);
    px = x; pz = z; pd = d;
  }
  return out;
}
// cut a ring along the terrain's triangles and hand over every piece, with its cell, which half (0: the corner nearest
// the origin, 1: the far one) and the triangles that fill it
export function cells(r, out) {
  const then = (p, i, j, far) => {
    const tri = fill(p), A = Math.abs(areaOf(p)); let sum = 0;
    for (let k = 0; k < tri.length; k += 3) { const a = tri[k] * 2, b = tri[k + 1] * 2, c = tri[k + 2] * 2; sum += Math.abs((p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a])) / 2; }
    if (Math.abs(sum - A) <= 2e-4 + A * 1e-3) { if (tri.length) out(p, i, j, far, tri); }
    else for (const q of slabs(p)) { const t = fill(q); if (t.length) out(q, i, j, far, t); } // cutting a bent shape can leave edges on top of each other, which the triangulation gets wrong
  };
  let x0 = Infinity, x1 = -Infinity; for (let i = 0; i < r.length; i += 2) { if (r[i] < x0) x0 = r[i]; if (r[i] > x1) x1 = r[i]; }
  let rest = r; const iE = Math.ceil(x1 / CELL - 1e-6);
  for (let i = Math.floor(x0 / CELL + 1e-6); i < iE && rest.length > 5; i++) {
    const X = (i + 1) * CELL, col = i + 1 < iE ? half(rest, 1, 0, X) : rest; if (i + 1 < iE) rest = half(rest, -1, 0, -X);
    if (col.length < 6) continue;
    let z0 = Infinity, z1 = -Infinity; for (let k = 1; k < col.length; k += 2) { if (col[k] < z0) z0 = col[k]; if (col[k] > z1) z1 = col[k]; }
    let left = col; const jE = Math.ceil(z1 / CELL - 1e-6);
    for (let j = Math.floor(z0 / CELL + 1e-6); j < jE && left.length > 5; j++) {
      const Z = (j + 1) * CELL, q = j + 1 < jE ? half(left, 0, 1, Z) : left; if (j + 1 < jE) left = half(left, 0, -1, -Z);
      if (q.length < 6) continue;
      const D = (i + j + 1) * CELL, lo = half(q, 1, 1, D), hi = half(q, -1, -1, -D);
      if (lo.length > 5) then(lo, i, j, 0); if (hi.length > 5) then(hi, i, j, 1);
    }
  }
}
const areaOf = (r) => { let a = 0; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) a += r[j] * r[i + 1] - r[i] * r[j + 1]; return a / 2; };
// a shape in upright strips, from corner to corner
function slabs(r) {
  const xs = []; for (let i = 0; i < r.length; i += 2) xs.push(r[i]); xs.sort((a, b) => a - b);
  const out = [], at = (e, x) => e[1] + ((e[3] - e[1]) * (x - e[0])) / (e[2] - e[0]);
  for (let k = 0; k + 1 < xs.length; k++) {
    const a = xs[k], b = xs[k + 1], m = (a + b) / 2, E = []; if (b - a < 1e-5) continue;
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i] > m) !== (r[j] > m)) E.push([r[j], r[j + 1], r[i], r[i + 1]]);
    E.sort((p, q) => at(p, m) - at(q, m));
    for (let i = 0; i + 1 < E.length; i += 2) if (at(E[i + 1], m) - at(E[i], m) > 1e-5) out.push([a, at(E[i], a), b, at(E[i], b), b, at(E[i + 1], b), a, at(E[i + 1], a)]);
  }
  return out;
}
const V = (r) => { const out = []; for (let i = 0; i < r.length; i += 2) out.push(new THREE.Vector2(r[i], r[i + 1])); return out; };
// corner numbers of the triangles that fill a ring, all wound the same way (seen from above, after the z flip)
function fill(r) {
  // drop doubled points first
  const keep = []; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; if (Math.abs(r[i] - r[j]) + Math.abs(r[i + 1] - r[j + 1]) > 1e-4) keep.push(i / 2); }
  const n = keep.length, out = []; if (n < 3) return out;
  const X = (k) => r[keep[k] * 2], Z = (k) => r[keep[k] * 2 + 1], turn = (a, b, c) => (X(b) - X(a)) * (Z(c) - Z(a)) - (Z(b) - Z(a)) * (X(c) - X(a));
  let pos = 0, neg = 0; for (let k = 0; k < n; k++) { const t = turn(k, (k + 1) % n, (k + 2) % n); if (t > 1e-5) pos++; else if (t < -1e-5) neg++; }
  const put = (a, b, c) => { const t = turn(a, b, c); if (Math.abs(t) < 1e-6) return; if (t > 0) out.push(keep[a], keep[c], keep[b]); else out.push(keep[a], keep[b], keep[c]); };
  if (!pos || !neg) for (let k = 1; k + 1 < n; k++) put(0, k, k + 1);
  else for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(V(keep.flatMap((k) => [r[k * 2], r[k * 2 + 1]])), [])) put(a, b, c);
  return out;
}

// ---- steps: where each riser stands and the level after it
export function flightOf(f, lattice) {
  const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), ux = (f.b[0] - f.a[0]) / L, uz = (f.b[1] - f.a[1]) / L;
  const yA = lattice(...f.a) + RAISE, yB = lattice(...f.b) + RAISE, rise = (yB - yA) / f.n, tread = Math.min(0.36, L / f.n), g = f.g || 1, slack = L - f.n * tread;
  const risers = [], line = [[0, yA]]; let s = slack / g / 2, k = 0; // line: the slope over the nosings, for the side walls and rails
  for (let i = 0; i < g; i++) {
    const n = Math.round(((i + 1) * f.n) / g) - k; line.push([s, yA + k * rise]);
    for (let j = 0; j < n; j++) { risers.push(s); s += tread; k++; }
    line.push([s, yA + k * rise]); s += slack / g;
  }
  line.push([L, yB]);
  const level = (at) => { let n = 0; while (n < risers.length && at >= risers[n]) n++; return yA + n * rise; };
  const slope = (at) => { for (let i = 1; i < line.length; i++) if (at <= line[i][0]) { const [s0, y0] = line[i - 1], [s1, y1] = line[i]; return s1 - s0 < 1e-6 ? y1 : y0 + ((y1 - y0) * (at - s0)) / (s1 - s0); } return yB; };
  const hw = f.w / 2, pad = hw + CHEEK, cs = [[0, -pad], [L, -pad], [L, pad], [0, pad]].map(([u, v]) => [f.a[0] + ux * u - uz * v, f.a[1] + uz * u + ux * v]);
  const cheek = (at, side) => Math.max(slope(at), lattice(f.a[0] + ux * at - uz * pad * side, f.a[1] + uz * at + ux * pad * side)) + CHEEK_UP;
  return { ...f, L, ux, uz, yA, yB, rise, risers, line, level, cheek, hw, pad, bb: [Math.min(...cs.map((c) => c[0])), Math.min(...cs.map((c) => c[1])), Math.max(...cs.map((c) => c[0])), Math.max(...cs.map((c) => c[1]))] };
}

// The ground people, cars and props stand on. ground(x, z): height with the walks, roads, ramps and steps in.
// kind(x, z): 'c' concrete, 'b' brick, 'p' curb ramp, 't' steps, 'k' curb, 'r' asphalt, or null (lawn).
export function makeSurface(data, height, core) {
  const lattice = latticeOf(height, core), ox = core.x0, oz = core.z0, nx = Math.ceil(((core.nx - 1) * core.step) / TILE), nz = Math.ceil(((core.nz - 1) * core.step) / TILE);
  const tiles = new Array(nx * nz).fill(null), ORDER = 'tpacbkr';
  const ring = (kind, q, from = 0) => { const r = new Float64Array(q.length - from); let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = from; i < q.length; i += 2) { const x = q[i] / 100, z = q[i + 1] / 100; r[i - from] = x; r[i - from + 1] = z; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } return { kind, r, x0, z0, x1, z1, ramp: from ? data.ramps[q[0]] : null }; };
  for (const key in data.tiles) {
    const [i, j] = key.split(',').map(Number), t = data.tiles[key]; if (i < 0 || j < 0 || i >= nx || j >= nz) continue;
    const out = { i, j, x: ox + i * TILE, z: oz + j * TILE, cut: !!t.x, rings: [], g: (t.g || []).map((q) => ring('g', q).r), flights: null };
    for (const k of ORDER) for (const q of t[k] || []) out.rings.push(ring(k, q, k === 'p' ? 1 : 0));
    tiles[j * nx + i] = out;
  }
  const at = (i, j) => (i < 0 || j < 0 || i >= nx || j >= nz ? null : tiles[j * nx + i]);
  const flights = (data.flights || []).map((f) => flightOf(f, lattice));
  for (const f of flights) for (let i = Math.floor((f.bb[0] - ox) / TILE); i <= Math.floor((f.bb[2] - ox) / TILE); i++) for (let j = Math.floor((f.bb[1] - oz) / TILE); j <= Math.floor((f.bb[3] - oz) / TILE); j++) { if (i < 0 || j < 0 || i >= nx || j >= nz) continue; const t = (tiles[j * nx + i] ||= { i, j, x: ox + i * TILE, z: oz + j * TILE, cut: false, rings: [], g: [], flights: null }); (t.flights ||= []).push(f); }
  const onFlight = (t, x, z) => { if (t.flights) for (const f of t.flights) { if (x < f.bb[0] || x > f.bb[2] || z < f.bb[1] || z > f.bb[3]) continue; const dx = x - f.a[0], dz = z - f.a[1], s = dx * f.ux + dz * f.uz, v = -dx * f.uz + dz * f.ux; if (s < 0 || s > f.L || Math.abs(v) > f.pad) continue; return Math.abs(v) <= f.hw ? f.level(s) : f.cheek(s, Math.sign(v)); } return null; };
  const find = (t, x, z) => { const lx = x - t.x, lz = z - t.z; for (const q of t.rings) if (lx >= q.x0 && lx <= q.x1 && lz >= q.z0 && lz <= q.z1 && inside(q.r, lx, lz)) return q; return null; };
  const rampUp = ([x0, z0, dx, dz, , len = RAMP_LEN], x, z) => { const s = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / len)); return FOOT + (RAISE - FOOT) * s; };
  const LIFT = { c: RAISE, b: RAISE, k: KERB_UP, r: -SINK };
  const lift = (q, x, z) => (q.kind === 'p' ? rampUp(q.ramp, x, z) : LIFT[q.kind]);
  const tileAt = (x, z) => at(Math.floor((x - ox) / TILE), Math.floor((z - oz) / TILE));
  const SEAM = 0.012; // outlines are kept to the centimetre, which can leave a hair between two of them: nobody's foot drops in
  const ground = (x, z) => { const t = tileAt(x, z); if (!t) return height(x, z); const y = onFlight(t, x, z); if (y !== null) return y; const q = find(t, x, z) || (t.rings.length ? find(t, x + SEAM, z) || find(t, x - SEAM, z) || find(t, x, z + SEAM) || find(t, x, z - SEAM) : null); return q ? lattice(x, z) + lift(q, x, z) : height(x, z); };
  const kind = (x, z) => { const t = tileAt(x, z); if (!t) return null; if (onFlight(t, x, z) !== null) return 't'; return find(t, x, z)?.kind ?? null; };
  // is there a top of one of these kinds at (x, z)? (for the sides: what stands next to an edge)
  const has = (kinds, x, z) => { const t = tileAt(x, z); if (!t) return false; const lx = x - t.x, lz = z - t.z; return t.rings.some((q) => kinds.includes(q.kind) && lx >= q.x0 && lx <= q.x1 && lz >= q.z0 && lz <= q.z1 && inside(q.r, lx, lz)); };
  return { ground, kind, has, lattice, tiles, at, at0: [ox, oz], nx, nz, flights, lift, data, cutCell: (i, j) => !!at(Math.floor((i * core.step) / TILE), Math.floor((j * core.step) / TILE))?.cut };
}

const spot = (x, z) => (Math.round(x * 1000) + 4e7) * 1e8 + Math.round(z * 1000) + 4e7; // one number for a place, to the millimetre
export const shape = () => ({ pos: [], nor: [], idx: [] });
const push = (c, x, y, z, nx, ny, nz) => { c.pos.push(x, y, z); c.nor.push(nx, ny, nz); return c.pos.length / 3 - 1; };
export function meshOf(c, material, name) {
  if (!c.idx.length) return null;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(c.pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(c.nor, 3));
  if (c.col) geo.setAttribute('color', new THREE.Float32BufferAttribute(c.col, 3));
  geo.setIndex(c.idx); geo.computeBoundingSphere(); const mesh = new THREE.Mesh(geo, material); mesh.receiveShadow = true; mesh.name = name; return mesh;
}

// The ground comes in blocks of BLOCK x BLOCK tiles. Each function below adds the shapes of some tiles, [i0, i1) x [j0, j1),
// to what it is handed, so a block can be built in steps (terrain.js, stream.js).
export const BLOCK = 8;

// Triangles for the opened-up lawn ('g') or the road surface ('r'). normalAt(i, j): the ground mesh's normals.
export function groundPieces(S, core, normalAt, i0, j0, i1, j1, what, out = shape()) {
  const { pos, nor, idx } = out, seen = out.seen ||= new Map();
  const vert = (x, z, dy, n) => { const k = spot(x, z); let v = seen.get(k); if (v === undefined) { v = pos.length / 3; seen.set(k, v); pos.push(x, S.lattice(x, z) + dy, z); nor.push(n[0], n[1], n[2]); } return v; };
  const nA = [0, 0, 0], step = core.step, per = TILE / step;
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
    const t = S.at(i, j); if (!t?.cut) continue;
    const layer = (r, dy) => cells(r, (q, ci, cj, far, tri) => {
      const I = i * per + ci, J = j * per + cj, a = normalAt(I + far, J + far), b = normalAt(I + 1 - far, J + far), c = normalAt(I + far, J + 1 - far), ids = [];
      for (let k = 0; k < q.length; k += 2) {
        let u = q[k] / CELL - ci, v = q[k + 1] / CELL - cj; if (far) { u = 1 - u; v = 1 - v; } const w = 1 - u - v;
        for (let m = 0; m < 3; m++) nA[m] = a[m] * w + b[m] * u + c[m] * v;
        ids.push(vert(t.x + q[k], t.z + q[k + 1], dy, nA));
      }
      for (const k of tri) idx.push(ids[k]);
    });
    if (what === 'g') for (const r of t.g) layer(r, 0);
    else for (const q of t.rings) if (q.kind === 'r') layer(q.r, -SINK);
  }
  return out;
}

// Crossing bars, stop lines, stall lines and lane dashes, as thin shapes laid on the road: sharp from any distance.
// Returns a function that lays the ones of block (bi, bj).
const WHITE = [0.79, 0.79, 0.74], YELLOW = [0.8, 0.55, 0.08];
export function roadPaint(S, world) {
  const SPAN = TILE * BLOCK, [ox, oz] = S.at0, bins = new Map();
  const bin = (x, z, draw) => { const key = Math.floor((x - ox) / SPAN) + ',' + Math.floor((z - oz) / SPAN); if (!bins.has(key)) bins.set(key, []); bins.get(key).push(draw); };
  let c = null;
  const lay = (pts, col) => { // a convex shape, cut along the terrain's triangles
    const r = []; for (const [x, z] of pts) r.push(x - ox, z - oz);
    cells(r, (p, i, j, far, tri) => { const at = c.pos.length / 3; for (let k = 0; k < p.length; k += 2) { const x = p[k] + ox, z = p[k + 1] + oz; c.pos.push(x, S.lattice(x, z) - SINK + 0.008, z); c.nor.push(0, 1, 0); c.col.push(...col); } for (const k of tri) c.idx.push(at + k); });
  };
  const road = (x, z) => S.kind(x, z) === 'r';
  const crossing = (c) => {
    const dx = c.dirx, dz = c.dirz, nx = -dz, nz = dx, k = c.crx * nx + c.crz * nz, fx = c.crx / k, fz = c.crz / k, A = c.width / 2 / k, L = c.length / 2; // f: one metre across the road, along the walk
    const quad = (a0, a1, b0, b1, skew) => { const px = skew ? fx : nx, pz = skew ? fz : nz, pts = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([a, b]) => [c.x + dx * a + px * b, c.z + dz * a + pz * b]); if (pts.every(([x, z]) => road(x, z))) lay(pts, WHITE); };
    const n = Math.floor((c.length + 0.6) / 1.2 - 0.3), b0 = -(n * 1.2 - 0.6) / 2; for (let i = 0; i < n; i++) quad(-A, A, b0 + i * 1.2, b0 + i * 1.2 + 0.6, true);
    if (c.road === 'r' && c.length >= 6) { const ks = (fx * dx + fz * dz) * L, a0 = -A + Math.min(0, ks) - 1.2, a1 = A + Math.max(0, -ks) + 1.2; quad(a0 - 0.45, a0, 0.3, L - 0.35, false); quad(a1, a1 + 0.45, -L + 0.35, -0.3, false); } // traffic keeps right
  };
  for (const c of S.data.crossings) bin(c.x, c.z, () => crossing(c));
  // the lines between parking stalls
  for (const [x, z, ax, az, side, n, deep, wide = STALL] of S.data.stalls || []) bin(x, z, () => { for (let i = 0; i <= n; i++) {
    const mx = -az * side, mz = ax * side, X = x + ax * i * wide, Z = z + az * i * wide, at = (a, b) => [X + ax * a + mx * b, Z + az * a + mz * b]; lay([at(-0.05, 0.1), at(0.05, 0.1), at(0.05, deep - 0.1), at(-0.05, deep - 0.1)], WHITE);
  } });
  // yellow dashes down the middle of two-lane roads, but not through crossings or junctions
  const deg = new Map(), ways = world.ways.filter((w) => !w.far && w.c === 'r'), key = (p, k) => p[k] + ',' + p[k + 1];
  for (const w of world.ways) if (!w.far && (w.c === 'r' || w.c === 's')) for (let k = 0; k < w.p.length; k += 2) deg.set(key(w.p, k), (deg.get(key(w.p, k)) || 0) + (k && k + 2 < w.p.length ? 2 : 1) * (w.c === 'r' ? 1 : 0.5));
  const busy = []; for (const [k, d] of deg) if (d > 2) { const [x, z] = k.split(',').map((v) => v / 10); busy.push([x, z, d >= 3 ? 8 : 4.5]); } for (const c of S.data.crossings) busy.push([c.x, c.z, c.width / 2 + 3.4]);
  const near = new Map(); for (const b of busy) { const k = Math.floor(b[0] / 24) + ',' + Math.floor(b[1] / 24); if (!near.has(k)) near.set(k, []); near.get(k).push(b); }
  const clear = (x, z) => { const i = Math.floor(x / 24), j = Math.floor(z / 24); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const [bx, bz, r] of near.get(a + ',' + b) || []) if ((x - bx) ** 2 + (z - bz) ** 2 < r * r) return false; return road(x, z); };
  for (const w of ways) {
    if (w.w < 80) continue; const p = w.p; let next = 2, s = 0;
    for (let k = 0; k + 3 < p.length; k += 2) {
      const ax = p[k] / 10, az = p[k + 1] / 10, bx = p[k + 2] / 10, bz = p[k + 3] / 10, l = Math.hypot(bx - ax, bz - az); if (l < 1e-6) continue; const ux = (bx - ax) / l, uz = (bz - az) / l, h = 0.08;
      for (;;) { // a dash that meets a bend is laid in two parts
        const on = next % 7 < 3, end = Math.floor(next / 7) * 7 + (on ? 3 : 7), t0 = next - s, t1 = Math.min(l, end - s); if (t0 >= l) break;
        if (on && t1 - t0 > 0.05) { const x0 = ax + ux * t0, z0 = az + uz * t0, x1 = ax + ux * t1, z1 = az + uz * t1; bin(x0, z0, () => clear(x0, z0) && clear(x1, z1) && lay([[x0 - uz * h, z0 + ux * h], [x1 - uz * h, z1 + ux * h], [x1 + uz * h, z1 - ux * h], [x0 + uz * h, z0 - ux * h]], YELLOW)); }
        next = t1 + s + 1e-6; if (end - s > l) break;
      }
      s += l;
    }
  }
  return (bi, bj) => { c = { ...shape(), col: [] }; for (const draw of bins.get(bi + ',' + bj) || []) draw(); return c; };
}

const SAME = { c: 'cb', b: 'cb', k: 'kcb', p: 'p' }, DEEP = { c: 0.45, b: 0.45, k: 0.3, p: 0.3 };
// The tops of the slabs and curb ramps of some tiles, and the steps that start there, with their side walls. out: what it
// adds to: stone, brick (shapes) and rails (a Kit).
export function walkTops(S, i0, j0, i1, j1, { stone, brick, rails: kit }) {
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) for (const q of S.at(i, j)?.rings || []) if ('cbp'.includes(q.kind)) top(S, S.at(i, j), q, q.kind === 'b' ? brick : stone);
  const IRON = '#2a2d30', inside = (x, z) => { const i = Math.floor((x - S.at0[0]) / TILE), j = Math.floor((z - S.at0[1]) / TILE); return i >= i0 && i < i1 && j >= j0 && j < j1; };
  for (const f of S.flights) {
    if (!inside(...f.a)) continue;
    const c = f.brick ? brick : stone, P = (s, v) => [f.a[0] + f.ux * s - f.uz * v, f.a[1] + f.uz * s + f.ux * v], flat = (d, pts, n) => { const ids = pts.map(([x, y, z]) => push(d, x, y, z, ...n)); const [a, b, e] = pts, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2], s = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2]; for (let i = 1; i + 1 < ids.length; i++) s > 0 ? d.idx.push(ids[0], ids[i], ids[i + 1]) : d.idx.push(ids[0], ids[i + 1], ids[i]); };
    const stops = [0, ...f.risers, f.L];
    for (let i = 0; i + 1 < stops.length; i++) {
      const s0 = stops[i], s1 = stops[i + 1], y = f.yA + i * f.rise;
      if (s1 - s0 > 1e-3) flat(c, [[s0, -f.hw], [s1, -f.hw], [s1, f.hw], [s0, f.hw]].map(([s, v]) => { const [x, z] = P(s, v); return [x, y, z]; }), [0, 1, 0]);
      if (i + 2 < stops.length) { const y1 = y + f.rise, hi = Math.max(y, y1), lo = Math.min(y, y1) - 0.01, dn = f.rise > 0 ? -1 : 1; flat(c, [[-f.hw, hi], [f.hw, hi], [f.hw, lo], [-f.hw, lo]].map(([v, yy]) => { const [x, z] = P(s1, v); return [x, yy, z]; }), [f.ux * dn, 0, f.uz * dn]); }
    }
    const g = stone, at = [...new Set([...f.line.map((l) => l[0]), ...Array.from({ length: Math.ceil(f.L / 1.5) }, (_, i) => (i * f.L) / Math.ceil(f.L / 1.5))])].sort((a, b) => a - b);
    for (const sd of [-1, 1]) {
      const v0 = f.hw * sd, v1 = f.pad * sd, n = [-f.uz * sd, 0, f.ux * sd];
      for (let i = 0; i + 1 < at.length; i++) {
        const s0 = at[i], s1 = at[i + 1]; if (s1 - s0 < 1e-3) continue; const y0 = f.cheek(s0, sd), y1 = f.cheek(s1, sd), q = (s, v, y) => { const [x, z] = P(s, v); return [x, y, z]; };
        flat(g, [q(s0, v0, y0), q(s1, v0, y1), q(s1, v1, y1), q(s0, v1, y0)], [0, 1, 0]);
        flat(g, [q(s0, v0, y0), q(s1, v0, y1), q(s1, v0, y1 - 0.75), q(s0, v0, y0 - 0.75)], [-n[0], 0, -n[2]]);
        flat(g, [q(s0, v1, y0), q(s1, v1, y1), q(s1, v1, y1 - 0.75), q(s0, v1, y0 - 0.75)], n);
      }
      for (const [s, dn] of [[0, -1], [f.L, 1]]) { const y = f.cheek(s, sd), q = (v, yy) => { const [x, z] = P(s, v); return [x, yy, z]; }; flat(g, [q(v0, y), q(v1, y), q(v1, y - 0.75), q(v0, y - 0.75)], [f.ux * dn, 0, f.uz * dn]); }
      if (f.rail) { // a handrail on the wall
        const vm = (v0 + v1) / 2, ry = Math.atan2(f.ux, f.uz);
        for (let i = 0; i + 1 < f.line.length; i++) {
          const [s0] = f.line[i], [s1] = f.line[i + 1], len = s1 - s0; if (len < 0.15) continue; const a = f.cheek(s0, sd) + 0.82, b = f.cheek(s1, sd) + 0.82, [x, z] = P((s0 + s1) / 2, vm);
          kit.box(0.05, 0.05, Math.hypot(len, b - a) + 0.03, IRON, x, (a + b) / 2, z, ry, -Math.atan2(b - a, len));
          const posts = Math.max(1, Math.round(len / 1.8)); for (let k = i ? 1 : 0; k <= posts; k++) { const s = s0 + (len * k) / posts, y = f.cheek(s, sd), [qx, qz] = P(s, vm); kit.box(0.045, 0.84, 0.045, IRON, qx, y + 0.4, qz, ry); }
        }
      }
    }
  }
}
function top(S, t, q, tops) {
  const r = q.r, seen = new Map(), top = (x, z) => S.lattice(x, z) + S.lift(q, x, z);
  let nrm = [0, 1, 0];
  cells(r, (p, i, j, far, tri) => { const ids = []; if (q.kind === 'p') { const [, , dx, dz, , len = RAMP_LEN] = q.ramp, s = (S.lift({ kind: 'c' }) - FOOT) / len, l = Math.hypot(s, 1); nrm = [(-dx * s) / l, 1 / l, (-dz * s) / l]; let flat = true; for (let k = 0; k < r.length; k += 2) if (S.lift(q, t.x + r[k], t.z + r[k + 1]) > FOOT + 0.004) flat = false; if (flat) nrm = [0, 1, 0]; } for (let k = 0; k < p.length; k += 2) { const x = t.x + p[k], z = t.z + p[k + 1], at = spot(x, z); let v = seen.get(at); if (v === undefined) seen.set(at, (v = push(tops, x, top(x, z), z, ...nrm))); ids.push(v); } for (const k of tri) tops.idx.push(ids[k]); });
}

// Sides, curbs and parking blocks: thinner than a pixel past SEEN metres, so they are drawn only up to there, in squares
// of FINE x FINE tiles, and built when the camera first comes near. mats: { concrete, brick } from mall.js.
const FINE = 2, SEEN = 220;
export function buildWalks({ S, scene, mats, stream }) {
  const group = new THREE.Group(); group.name = 'walks'; scene.add(group);
  const rows = new Map(), key = (x, z) => Math.floor((x - S.at0[0]) / (TILE * FINE)) + ',' + Math.floor((z - S.at0[1]) / (TILE * FINE));
  for (const r of S.data.stalls || []) { const k = key(r[0] + r[2] * r[5] * 1.35, r[1] + r[3] * r[5] * 1.35); if (!rows.has(k)) rows.set(k, []); rows.get(k).push(r); }
  for (let j = 0; j < S.nz; j += FINE) for (let i = 0; i < S.nx; i += FINE) {
    const tiles = []; for (let b = j; b < j + FINE; b++) for (let a = i; a < i + FINE; a++) { const t = S.at(a, b); if (t?.rings.length) tiles.push(t); }
    const stalls = rows.get(i / FINE + ',' + j / FINE) || []; if (!tiles.length && !stalls.length) continue;
    const x0 = S.at0[0] + i * TILE, z0 = S.at0[1] + j * TILE, meshes = [];
    stream.add({ x0, z0, x1: x0 + TILE * FINE, z1: z0 + TILE * FINE, reach: SEEN, show(on) { for (const m of meshes) m.visible = on; }, jobs: [() => {
      const stone = shape(), brick = shape(); for (const t of tiles) sides(S, t, stone, brick); for (const r of stalls) blocks(S, r, stone);
      for (const m of [meshOf(stone, mats.concrete, 'walks-concrete'), meshOf(brick, mats.brick, 'walks-brick')]) if (m) { m.visible = false; meshes.push(m); group.add(m); }
    }] });
  }
  return group;
}
// an upright face from p to q, top at yp / yq, `down` deep, facing (nx, nz)
const wall = (c, px, pz, qx, qz, yp, yq, bp, bq, nx, nz) => { const a = push(c, px, yp, pz, nx, 0, nz), b = push(c, qx, yq, qz, nx, 0, nz), d = push(c, qx, bq, qz, nx, 0, nz), e = push(c, px, bp, pz, nx, 0, nz); if ((qx - px) * nz - (qz - pz) * nx > 0) c.idx.push(a, e, b, b, e, d); else c.idx.push(a, b, e, b, d, e); };
function sides(S, t, stone, brick) {
    for (const q of t.rings) {
      if (q.kind === 'r') continue; if (q.kind === 'k') top(S, t, q, stone);
      const c = q.kind === 'b' ? brick : stone, r = q.r, top_ = (x, z) => S.lattice(x, z) + S.lift(q, x, z);
      // sides, wherever nothing at the same level carries on
      let A = 0; for (let i = 0; i < r.length; i += 2) { const m = (i + 2) % r.length; A += r[i] * r[m + 1] - r[m] * r[i + 1]; }
      for (let i = 0; i < r.length; i += 2) {
        const m = (i + 2) % r.length, ax = r[i], az = r[i + 1], bx = r[m], bz = r[m + 1], L = Math.hypot(bx - ax, bz - az); if (L < 0.004) continue;
        const sg = A > 0 ? 1 : -1, ox = ((bz - az) / L) * sg, oz = (-(bx - ax) / L) * sg, ts = [0, 1];
        for (const [f0, f1] of [[ax, bx], [az, bz], [ax + az, bx + bz]]) { if (Math.abs(f1 - f0) < 1e-6) continue; const lo = Math.min(f0, f1) / CELL, hi = Math.max(f0, f1) / CELL; for (let k = Math.ceil(lo); k <= hi; k++) { const s = (k * CELL - f0) / (f1 - f0); if (s > 1e-4 && s < 1 - 1e-4) ts.push(s); } }
        ts.sort((a, b) => a - b);
        for (let k = 0; k + 1 < ts.length; k++) {
          if (ts[k + 1] - ts[k] < 1e-4) continue;
          const px = t.x + ax + (bx - ax) * ts[k], pz = t.z + az + (bz - az) * ts[k], qx = t.x + ax + (bx - ax) * ts[k + 1], qz = t.z + az + (bz - az) * ts[k + 1], mx = (px + qx) / 2 + ox * 0.02, mz = (pz + qz) / 2 + oz * 0.02;
          if (S.has(SAME[q.kind], mx, mz)) continue;
          if (q.kind === 'k' && S.kind(mx, mz) === null) continue; // the back of a curb stands in the grass, which runs on under it
          if (RAISE - S.lift(q, mx, mz) < 1e-6 && S.kind(mx, mz) === 'p' && S.ground(mx, mz) > S.lattice(mx, mz) + RAISE - 0.02) continue; // the head of a ramp is level with the walk
          const yp = top_(px, pz), yq = top_(qx, qz), d = DEEP[q.kind]; wall(c, px, pz, qx, qz, yp, yq, yp - d, yq - d, ox, oz);
          if (q.kind === 'p') { const gp = S.lattice(px, pz) + 0.01, gq = S.lattice(qx, qz) + 0.01; if ((gp > yp + 0.005 || gq > yq + 0.005) && S.kind(mx, mz) === null) wall(c, px, pz, qx, qz, Math.max(gp, yp), Math.max(gq, yq), yp, yq, -ox, -oz); } // the cut in the lawn beside the foot of a ramp
        }
      }
    }
}
// a concrete parking block at the head of every stall, lying on the lot however it slopes
function blocks(S, r, c) {
    const [x, z, ax, az, side, n, deep, wide = STALL] = r, mx = -az * side, mz = ax * side, stop = stopAt(deep); // m: into the stall
    for (let i = 0; i < n; i++) {
      const cx = x + ax * (i + 0.5) * wide + mx * stop, cz = z + az * (i + 0.5) * wide + mz * stop, P = (a, b, y) => { const X = cx + ax * a + mx * b, Z = cz + az * a + mz * b; return [X, S.lattice(X, Z) - SINK + y, Z]; };
      const face = (nx, ny, nz, ...p) => { const id = p.map((v) => push(c, v[0], v[1], v[2], nx, ny, nz)), [u, v, w] = p, e = [v[0] - u[0], v[1] - u[1], v[2] - u[2]], f = [w[0] - u[0], w[1] - u[1], w[2] - u[2]], s = (e[1] * f[2] - e[2] * f[1]) * nx + (e[2] * f[0] - e[0] * f[2]) * ny + (e[0] * f[1] - e[1] * f[0]) * nz; for (let k = 1; k < 3; k++) s > 0 ? c.idx.push(id[0], id[k], id[k + 1]) : c.idx.push(id[0], id[k + 1], id[k]); };
      const L = 0.88, l = 0.83, B = 0.12, b = 0.075, h = 0.13, o = -0.03;
      face(0, 1, 0, P(-l, -b, h), P(l, -b, h), P(l, b, h), P(-l, b, h));
      for (const g of [-1, 1]) { face(mx * g * 0.94, 0.33, mz * g * 0.94, P(-L, B * g, o), P(L, B * g, o), P(l, b * g, h), P(-l, b * g, h)); face(ax * g * 0.94, 0.33, az * g * 0.94, P(L * g, -B, o), P(L * g, B, o), P(l * g, b, h), P(l * g, -b, h)); }
    }
}
