// Ordinary buildings: extruded footprints, one facade shader, batched into 250 m chunks (one draw call each).
import * as THREE from 'three';
import { litMaterial, architecturalColor, lin, PAL } from './gfx.js';
import { decodeRing } from './data.js';
import { MCK_ID, MCK, mckeldinShape } from './mckeldin.js';
import { specBuilding, specExtras } from './bldg/render.js';
import { finish } from './steps.js';
import { districts, DeferredKit } from './districts.js';

// window types: 0 none (roof), 1 Georgian punched windows w/ white frames, 2 modern ribbon, 3 curtain wall, 4 house,
// 5 garage openings, 6 storefront (glass ground floor + punched above), 7 McKeldin (stone bands, tall piano nobile),
// 8 slit, 9 arched, 10 blank wall (base + cornice, no windows). aP.w packs type + 16 * groundFloorType + 256 * shutters
// (groundFloorType 15 = blank). Specs (src/bldg/) also set aF (window frame colour) and aB (base course colour);
// -1 means "use the trim / darkened wall" so generic buildings look exactly as before.
export const STYLE = {
  georgian: { wall: PAL.brick, trim: PAL.trim, roof: PAL.slate, type: 1, floor: 4.0, win: 1.25, sp: 3.8, pitch: true },
  modernBrick: { wall: '#9a5a44', trim: '#d8d2c8', roof: '#7b7d80', type: 2, floor: 4.2, win: 2.6, sp: 3.0 },
  glass: { wall: '#c3c9cc', trim: '#e9ecee', roof: '#8a8d90', type: 3, floor: 4.2, win: 1.4, sp: 1.6 },
  stone: { wall: PAL.stone, trim: '#e8e2d6', roof: '#7d7f82', type: 2, floor: 4.0, win: 1.6, sp: 3.0 },
  garage: { wall: '#b3ada2', trim: '#c9c4ba', roof: '#8d8a84', type: 5, floor: 3.2, win: 6, sp: 7 },
  shop: { wall: '#9b5640', trim: '#ebe2d2', roof: '#5b5e62', type: 6, floor: 3.6, win: 1.4, sp: 2.8 },
  house: { wall: '#e8e1d3', trim: '#ffffff', roof: '#4a4d52', type: 4, floor: 3.0, win: 1.1, sp: 3.4, pitch: true },
  mckeldin: { wall: '#a24e36', trim: '#efe8da', roof: PAL.slate, type: 7, floor: 4.1, win: 1.3, sp: 3.8, pitch: false },
  far: { wall: '#b07a62', trim: '#d9d0c0', roof: '#6a6c70', type: 1, floor: 3.6, win: 1.2, sp: 3.4 },
};
const HOUSE_WALLS = ['#e8e1d3', '#d9d2c2', '#c9d0d4', '#a5523a', '#efe9dd', '#b8b2a2', '#d6c7a8', '#9eaab0'];
const FAR_WALLS = ['#b07a62', '#a5523a', '#c9c0b0', '#d5cdbd', '#9a6a55', '#bdb3a2'];

// Per-building overrides (OSM id -> style + fields). Researched from photos; landmarks add their own detail.
export const OVERRIDES = {
  684949095: { s: 'glass', wall: '#c9ced1', h: 30 },          // Iribe Center: silver panels + glass
  363185813: { s: 'modernBrick', wall: '#a35a40' },           // A. James Clark Hall
  23937556: { s: 'modernBrick', wall: '#a0583f' },            // Kim Engineering
  981881553: { s: 'modernBrick', wall: '#a8604a', h: 17 },     // Yahentamitsi Dining Hall
  23543832: { s: 'georgian', h: 19 },                          // Stamp
  [MCK_ID]: { s: 'mckeldin', h: MCK.EAVE },                   // McKeldin: walls here, roof/portico/interior in mckeldin.js
  24006939: { s: 'georgian', pitch: false },                   // Van Munching
  23891590: { s: 'georgian', h: 15 },                          // South Campus Dining Hall
  93686233: { s: 'shop', h: 9 },                               // Cornerstone
  93686051: { s: 'shop', h: 8 },                               // Terrapin's Turf
  23544340: { s: 'stone', wall: '#b9a48c', h: 26, pitch: false }, // Xfinity Center
};

function hash(n) { n = Math.imul(n ^ 0x5bd1e995, 0x27d4eb2d); n ^= n >>> 15; return (n >>> 0) / 4294967296; }

export function pickStyle(b, a) {
  const o = OVERRIDES[b.id] || {};
  let s;
  if (o.s) s = STYLE[o.s];
  else if (b.far) s = STYLE.far;
  else if (['house', 'detached', 'semidetached_house', 'residential', 'terrace'].includes(b.t) && a < 600) s = STYLE.house;
  else if (b.t === 'parking' || b.am === 'parking') s = STYLE.garage;
  else if (['retail', 'commercial', 'supermarket'].includes(b.t)) s = STYLE.shop;
  else if (['shed', 'garage', 'garages', 'service', 'roof', 'kiosk', 'hut', 'toilets'].includes(b.t)) s = { ...STYLE.stone, type: 0, wall: '#b8b0a2' };
  else if (b.m === 'glass') s = STYLE.glass;
  else if (b.m === 'concrete') s = STYLE.stone;
  else s = STYLE.georgian;
  s = { ...s };
  const hv = hash(typeof b.id === 'number' ? b.id : b.p[0] * 31 + b.p[1]);
  if (s === STYLE.house || s.type === 4) s.wall = HOUSE_WALLS[Math.floor(hv * HOUSE_WALLS.length)];
  if (b.far) s.wall = FAR_WALLS[Math.floor(hv * FAR_WALLS.length)];
  if (b.c && /^#?[0-9a-f]{6}$/i.test(b.c)) s.wall = b.c[0] === '#' ? b.c : '#' + b.c;
  if (o.wall) s.wall = o.wall;
  if (o.pitch !== undefined) s.pitch = o.pitch;
  s.jit = hv;
  return s;
}

export function pip(x, z, r) {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const xi = r[i][0], zi = r[i][1], xj = r[j][0], zj = r[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
export const signedArea = (r) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a / 2; };

// oriented bounding box via edge directions of the ring (good enough for building footprints)
export function obb(r) {
  let best = null;
  for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 2) continue;
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, z] of r) { const u = x * ux + z * uz, v = -x * uz + z * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const ar = (u1 - u0) * (v1 - v0);
    if (!best || ar < best.ar) best = { ar, ux, uz, u0, u1, v0, v1 };
  }
  return best;
}

// inward offset of a ring by d metres (miter, clamped). Returns null if the result is not a clean shrink.
export function insetRing(r, d) {
  const n = r.length, sa = signedArea(r), out = [];
  const inward = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; return sa > 0 ? [-dz / L, dx / L] : [dz / L, -dx / L]; };
  for (let i = 0; i < n; i++) {
    const p = r[i], a = r[(i + n - 1) % n], b = r[(i + 1) % n];
    const n1 = inward(a, p), n2 = inward(p, b);
    let bx = n1[0] + n2[0], bz = n1[1] + n2[1]; const bl = Math.hypot(bx, bz);
    if (bl < 1e-3) return null;
    bx /= bl; bz /= bl;
    const cos = bx * n1[0] + bz * n1[1];
    if (cos < 0.35) return null; // very sharp corner: give up
    const m = d / cos;
    out.push([p[0] + bx * m, p[1] + bz * m]);
  }
  const a2 = signedArea(out);
  if (Math.sign(a2) !== Math.sign(sa) || Math.abs(a2) < Math.abs(sa) * 0.12) return null;
  for (const q of out) if (!pip(q[0], q[1], r)) return null;
  // edges must not have flipped direction (self-intersection on concave notches)
  for (let i = 0; i < n; i++) {
    const a = r[i], b = r[(i + 1) % n], qa = out[i], qb = out[(i + 1) % n];
    if ((b[0] - a[0]) * (qb[0] - qa[0]) + (b[1] - a[1]) * (qb[1] - qa[1]) <= 0) return null;
  }
  return out;
}

const NOCOL = { r: -1, g: -1, b: -1 };
export class Batch {
  constructor() { this.pos = []; this.nrm = []; this.col = []; this.trim = []; this.uv = []; this.e = []; this.p = []; this.f = []; this.bc = []; this.F = NOCOL; this.BC = NOCOL; }
  // frame / base-course colours for the following verts (null = default look)
  extra(frame, base) { this.F = frame || NOCOL; this.BC = base || NOCOL; }
  vert(x, y, z, nx, ny, nz, col, trim, u, v, len, H, s, type) {
    this.pos.push(x, y, z); this.nrm.push(nx, ny, nz); this.col.push(col.r, col.g, col.b); this.trim.push(trim.r, trim.g, trim.b);
    this.uv.push(u, v); this.e.push(len, H); this.p.push(s.floor, s.win, s.sp, type);
    this.f.push(this.F.r, this.F.g, this.F.b); this.bc.push(this.BC.r, this.BC.g, this.BC.b);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aTrim', new THREE.Float32BufferAttribute(this.trim, 3));
    g.setAttribute('aUV', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aE', new THREE.Float32BufferAttribute(this.e, 2));
    g.setAttribute('aP', new THREE.Float32BufferAttribute(this.p, 4));
    g.setAttribute('aF', new THREE.Float32BufferAttribute(this.f, 3));
    g.setAttribute('aB', new THREE.Float32BufferAttribute(this.bc, 3));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

function addBuilding(B, b, ring, holes, s, collide, extra = null) {
  const base = b.b / 100, low = Math.min(base, b.lo / 100) - 0.6;
  const solid = top => collide?.push({ ring, holes, base, top, id: b.id, name: b.n, ...(extra?.solid || {}) });
  if (!B && b.roofY != null) return solid(b.roofY);
  let H = (b.h / 10);
  const minH = b.mh ? b.mh / 10 : 0;
  const top = base + H;
  const decode = b.id === MCK_ID ? architecturalColor : lin;
  const wallCol = decode(s.wall), trimCol = decode(s.trim);
  let roofCol = decode(s.roof);
  // slight per-building value jitter so blocks don't read as one colour
  const j = 0.92 + s.jit * 0.16; wallCol.multiplyScalar(j);
  const area = Math.abs(signedArea(ring));

  // roof shape
  let roof = 'flat', box = null, roofH = 0;
  const wantPitch = b.rs ? !['flat'].includes(b.rs) : s.pitch;
  if (wantPitch && ring.length <= 12 && H < 40) {
    box = obb(ring);
    const w = box ? box.v1 - box.v0 : 0, l = box ? box.u1 - box.u0 : 0;
    if (box && area / box.ar > 0.86 && Math.min(w, l) < 30 && Math.min(w, l) > 4) {
      roof = b.rs === 'gabled' || s.type === 4 ? 'gable' : 'hip';
      roofH = Math.min(w, l) * 0.5 * Math.tan((s.type === 4 ? 33 : 28) * Math.PI / 180);
      if (H - roofH < 3.2) roofH = Math.max(0, H - 3.2);
      if (roofH < 1.2) roof = 'flat';
    }
  }
  let inner = null;
  if (roof === 'flat' && wantPitch && !holes.length && H < 45 && area > 120) {
    const d = Math.min(4.5, Math.sqrt(area) * 0.22);
    inner = insetRing(ring, d);
    if (inner) { roof = 'mansard'; roofH = Math.min(d * Math.tan(32 * Math.PI / 180), H * 0.3); }
  }
  if (roof === 'flat') roofCol = decode(s.type === 4 ? s.roof : '#9a968e').multiplyScalar(0.9 + s.jit * 0.15); // gravel / membrane
  const eave = roof === 'flat' ? top : top - roofH;
  const wallTop = eave;
  const roofY = roof === 'flat' ? top - (H > 6 ? 0.45 : 0.05) : eave;
  solid(roof === 'flat' ? roofY : eave + roofH * 0.5);
  if (!B) return;
  const wallH = wallTop - base;

  const rings = [ring, ...holes];
  rings.forEach((r, ri) => {
    for (let i = 0; i < r.length; i++) {
      const a = r[i], c = r[(i + 1) % r.length];
      const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz);
      if (L < 0.05) continue;
      // outward normal: away from the solid (out of the outer ring, into a hole)
      let nx = dz / L, nz = -dx / L;
      const mx = (a[0] + c[0]) / 2 + nx * 0.05, mz = (a[1] + c[1]) / 2 + nz * 0.05;
      const inside = pip(mx, mz, r);
      if (ri === 0 ? inside : !inside) { nx = -nx; nz = -nz; }
      const off = (L % s.sp) / 2; // centre the window rhythm on each wall
      const from = ri === 0 && extra?.edgeY0 ? extra.edgeY0(i) : null;
      const y0 = from != null ? from : minH ? base + minH : low;
      const v0 = y0 - base;
      const P = [[a[0], y0, a[1], -off, v0], [c[0], y0, c[1], L - off, v0], [c[0], wallTop, c[1], L - off, wallH], [a[0], wallTop, a[1], -off, wallH]];
      // triangle (0,1,2) faces cross((c-a),(up)) = (-dz, 0, dx); flip the winding if that is not outward
      const ord = -dz * nx + dx * nz > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      for (const k of ord) B.vert(P[k][0], P[k][1], P[k][2], nx, 0, nz, wallCol, trimCol, P[k][3], P[k][4], L, wallH, s, s.type);
    }
  });

  // gable end triangles and roof surfaces
  const roofVert = (p, n) => B.vert(p[0], p[1], p[2], n[0], n[1], n[2], roofCol, trimCol, 0, 0, 0, 0, s, 0);
  const tri = (p0, p1, p2, col = 'roof') => {
    const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2], bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
    let n = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
    const l = Math.hypot(...n) || 1; n = n.map((v) => v / l);
    if (col === 'roof') { if (n[1] < 0) { [p1, p2] = [p2, p1]; n = n.map((v) => -v); } for (const p of [p0, p1, p2]) roofVert(p, n); }
    else for (const p of [p0, p1, p2]) B.vert(p[0], p[1], p[2], n[0], n[1], n[2], wallCol, trimCol, 0, 0, 0, 0, s, 0);
  };
  if (roof === 'flat') {
    const contour = ring.map(([x, z]) => new THREE.Vector2(x, z));
    const hv = holes.map((h) => h.map(([x, z]) => new THREE.Vector2(x, z)));
    let faces;
    try { faces = THREE.ShapeUtils.triangulateShape(contour, hv); } catch { faces = []; }
    const all = [...ring, ...holes.flat()];
    for (const [i0, i1, i2] of faces) tri([all[i0][0], roofY, all[i0][1]], [all[i1][0], roofY, all[i1][1]], [all[i2][0], roofY, all[i2][1]]);
  } else if (roof === 'mansard') {
    const ey = eave, ty = eave + roofH;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], c = ring[(i + 1) % ring.length], qa = inner[i], qc = inner[(i + 1) % ring.length];
      tri([a[0], ey, a[1]], [c[0], ey, c[1]], [qc[0], ty, qc[1]]);
      tri([a[0], ey, a[1]], [qc[0], ty, qc[1]], [qa[0], ty, qa[1]]);
    }
    let faces; try { faces = THREE.ShapeUtils.triangulateShape(inner.map(([x, z]) => new THREE.Vector2(x, z)), []); } catch { faces = []; }
    for (const [i0, i1, i2] of faces) tri([inner[i0][0], ty, inner[i0][1]], [inner[i1][0], ty, inner[i1][1]], [inner[i2][0], ty, inner[i2][1]]);
  } else {
    const { ux, uz, u0, u1, v0, v1 } = box;
    const P = (u, v, y) => [u * ux - v * uz, y, u * uz + v * ux];
    const long = u1 - u0 >= v1 - v0;
    // work in (along, across) where along is the long axis
    const A0 = long ? u0 : v0, A1 = long ? u1 : v1, C0 = long ? v0 : u0, C1 = long ? v1 : u1;
    const Q = (a, c, y) => (long ? P(a, c, y) : P(c, a, y));
    const ov = 0.5; // eave overhang
    const a0 = A0 - ov, a1 = A1 + ov, c0 = C0 - ov, c1 = C1 + ov, cm = (C0 + C1) / 2;
    const ey = eave - ov * Math.tan(28 * Math.PI / 180) * 0.6, ry = eave + roofH;
    const inset = roof === 'hip' ? (C1 - C0) / 2 : 0;
    const r0 = Q(a0 + inset, cm, ry), r1 = Q(a1 - inset, cm, ry);
    const e00 = Q(a0, c0, ey), e10 = Q(a1, c0, ey), e01 = Q(a0, c1, ey), e11 = Q(a1, c1, ey);
    tri(e00, e10, r1); tri(e00, r1, r0);
    tri(e01, r0, r1); tri(e01, r1, e11);
    if (roof === 'hip') { tri(e00, r0, e01); tri(e10, e11, r1); }
    else { // gable walls up to the ridge
      const g00 = Q(A0, C0, eave), g01 = Q(A0, C1, eave), gr0 = Q(A0, cm, ry), g10 = Q(A1, C0, eave), g11 = Q(A1, C1, eave), gr1 = Q(A1, cm, ry);
      tri(g00, gr0, g01, 'wall'); tri(g10, g11, gr1, 'wall');
      tri(e00, r0, e01); tri(e10, e11, r1); // undersides at the overhang ends (tiny)
    }
  }
}

// specs (src/bldg/index.js loadSpecs) + col + height are optional: without them every building is generic
export const buildBuildings = (...a) => finish(buildingSteps(...a));
export function* buildingSteps(world, scene, skipIds, { specs = null, col = null, height = null, lawnMaterial = null, jobs, bake } = {}) {
  const CH = 160;
  const batches = new Map();
  const collide = [];
  const mat = facadeMaterial();
  const group = new THREE.Group(); group.name = 'buildings';
  const stream = (jobs || bake) && districts(group, mat, jobs, world.models, bake);
  const ordinary = new Map();
  const keyOf = (ring, far) => {
    let cx = 0, cz = 0; for (const [x, z] of ring) { cx += x; cz += z; } cx /= ring.length; cz /= ring.length;
    return Math.floor(cx / CH) + ',' + Math.floor(cz / CH) + (far ? 'f' : '');
  };
  const chunkOf = (ring, far) => {
    const key = keyOf(ring, far);
    if (!batches.has(key)) batches.set(key, new Batch());
    return key;
  };
  const dupParts = duplicateParts(world, specs);
  const S = specs && col && height ? { specs, col, height, lawnMaterial, scene, world, batches, chunkOf, collide, kits: new Map() } : null;
  if (S && stream) {
    S.baking = !!bake;
    S.kitFor = key => {
      if (!S.kits.has(key)) S.kits.set(key, new DeferredKit());
      return S.kits.get(key);
    };
    S.deferKit = (key, kit) => {
      const [x,z] = key.split(',').map(n => parseInt(n) * CH);
      stream.add('d'+key, [x-40,z-40,x+CH+40,z+CH+40], () => kit.build());
    };
  }
  for (const b of world.buildings) {
    if (skipIds.has(b.id) || dupParts.has(b.id)) continue;
    yield;
    if (S && b.id !== MCK_ID && specs.byId.has(b.id)) { try { specBuilding(S, b, specs.byId.get(b.id)); continue; } catch (e) { console.error('[bldg] spec for', b.id, 'failed, generic fallback:', e); } }
    let ring = decodeRing(b.p);
    const holes = (b.hl || []).map(decodeRing);
    const a = Math.abs(signedArea(ring));
    const s = pickStyle(b, a);
    const o = OVERRIDES[b.id];
    if (o?.h) b.h = o.h * 10;
    let extra = null;
    if (b.id === MCK_ID) { extra = mckeldinShape(ring, b.b / 100); ring = extra.main; }
    // McKeldin's facade meets its walkable interior and must stay with it.
    if (!stream || extra) {
      addBuilding(batches.get(chunkOf(ring, b.far)), b, ring, holes, s, collide, extra);
      continue;
    }
    addBuilding(null, b, ring, holes, s, collide);
    if (bake) b.roofY = collide.at(-1).top;
    const key = keyOf(ring, false);
    if (!ordinary.has(key)) ordinary.set(key, []);
    ordinary.get(key).push({ b, ring, holes, s, top: collide.at(-1).top });
  }
  const detail = S ? yield* specExtras(S) : null; // extra buildings, pools, courts, features' kits, signs
  for (const [key, list] of ordinary) {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    const instances = [];
    for (const { ring, b, s, top } of list) {
      for (const [x,z] of ring) { x0 = Math.min(x0,x); z0 = Math.min(z0,z); x1 = Math.max(x1,x); z1 = Math.max(z1,z); }
      if (bake) continue;
      const box = obb(ring);
      if (!box) continue;
      const { ux, uz, u0, u1, v0, v1 } = box, u = (u0+u1)/2, v = (v0+v1)/2;
      const y0 = b.mh ? (b.b/100 + b.mh/10) : Math.min(b.b,b.lo ?? b.b)/100 - 0.6;
      const matrix = new THREE.Matrix4().makeRotationY(-Math.atan2(uz, ux));
      matrix.scale(new THREE.Vector3(u1-u0, Math.max(0.1, top-y0), v1-v0));
      matrix.setPosition(ux*u-uz*v, (top+y0)/2, uz*u+ux*v);
      instances.push({ matrix, color: lin(s.wall).multiplyScalar(0.92 + s.jit * 0.16) });
    }
    stream.add('g'+key, [x0,z0,x1,z1], function* () {
      const batch = new Batch();
      for (const { b, ring, holes, s } of list) { addBuilding(batch, b, ring, holes, s, null); yield; }
      return { geometry: batch.geometry() };
    }, instances);
    yield;
  }
  let tris = 0;
  for (const [key, B] of batches) {
    const m = new THREE.Mesh(B.geometry(), mat);
    m.castShadow = !key.endsWith('f'); m.receiveShadow = true;
    m.name = 'bchunk ' + key;
    tris += B.pos.length / 9;
    group.add(m);
    yield;
  }
  scene.add(group);
  const detailChunks = detail?.chunks || [];
  const shells = group.children.filter(m => !m.isInstancedMesh);
  for (const mesh of [...shells, ...detailChunks]) mesh.geometry.computeBoundingBox();
  let lastX = Infinity, lastZ = Infinity, lastDistance = 0;
  function updateVisibility(x, z, distance, ahead, budget) {
    stream?.update(x, z, distance, ahead, budget);
    if (lastDistance === distance && Math.hypot(x - lastX, z - lastZ) < 20) return;
    lastX = x; lastZ = z; lastDistance = distance;
    // Test actual extents so a long wing is visible as soon as its nearest wall comes into range.
    function update(meshes, range) {
      for (const mesh of meshes) {
        const { min, max } = mesh.geometry.boundingBox;
        const dx = Math.max(min.x - x, x - max.x, 0), dz = Math.max(min.z - z, z - max.z, 0);
        const limit = range + (mesh.visible ? 60 : 0);
        mesh.visible = dx * dx + dz * dz <= limit * limit;
      }
    }
    update(shells, distance);
    update(detailChunks, distance * 0.55);
  }
  return { group, collide, get tris() { return tris + (stream?.cells.reduce((n,c) => n + (c.mesh?.geometry.attributes.position.count || 0) / 3, 0) || 0); }, material: mat, detail, stream, updateVisibility };
}

// OSM building:part ways (b.part) that sit inside another building's outline and are no taller: drawn twice they
// z-fight (the Iribe inner-entrance glitch). Parts that rise above their host (towers) and spec'd ones are kept.
function duplicateParts(world, specs) {
  const out = new Set(), parts = world.buildings.filter((b) => b.part && !b.far && !specs?.byId.has(b.id));
  if (!parts.length) return out;
  const near = (r, x, z) => { for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length], dx = c[0] - a[0], dz = c[1] - a[1], l = dx * dx + dz * dz; let t = l ? ((x - a[0]) * dx + (z - a[1]) * dz) / l : 0; t = Math.max(0, Math.min(1, t)); if (Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz) < 0.6) return true; } return false; };
  for (const p of parts) {
    const pr = decodeRing(p.p), top = p.b / 100 + p.h / 10;
    for (const h of world.buildings) {
      if (h === p || h.far || h.part || Math.abs(h.p[0] / 10 - pr[0][0]) > 400 || Math.abs(h.p[1] / 10 - pr[0][1]) > 400) continue;
      const hr = decodeRing(h.p);
      if (!pr.every(([x, z]) => pip(x, z, hr) || near(hr, x, z))) continue;
      if (top <= h.b / 100 + h.h / 10 + 0.5) { out.add(p.id); break; }
    }
  }
  return out;
}

export function facadeMaterial() {
  return litMaterial({
    vertexColors: true,
    uniforms: { uGlass: { value: lin(PAL.glass) } },
    vPars: /* glsl */ `attribute vec3 aTrim; attribute vec2 aUV; attribute vec2 aE; attribute vec4 aP; attribute vec3 aF; attribute vec3 aB;
      varying vec3 vTrim; varying vec2 vUV; varying vec2 vE; varying vec4 vP; varying vec3 vF; varying vec3 vB;`,
    vMain: /* glsl */ `vTrim = aTrim; vUV = aUV; vE = aE; vP = aP; vF = aF; vB = aB;`,
    fPars: /* glsl */ `uniform vec3 uGlass; varying vec3 vTrim; varying vec2 vUV; varying vec2 vE; varying vec4 vP; varying vec3 vF; varying vec3 vB;
      float boxm(vec2 p, vec2 h) { vec2 d = abs(p) - h; return step(max(d.x, d.y), 0.0); }`,
    fPre: /* glsl */ `
      vec3 wall = vCol;
      vec3 em = vec3(0.0);
      float code = vP.w + 0.01;
      float shut = step(256.0, code); code -= shut * 256.0;
      float gft = floor(code / 16.0); float type = floor(code - gft * 16.0);
      float isWall = 1.0 - step(0.5, abs(n.y));
      vec3 fr = vF.r < -0.5 ? vTrim : vF;
      if (type < 0.5 && gft < 0.5 && vE.x > 0.5 && vWorld.y < vE.y) wall *= 0.74; // roof: darker slate band at the eave
      if ((type > 0.5 || gft > 0.5) && isWall > 0.5) {
        float u = vUV.x, v = vUV.y, L = vE.x, H = vE.y;
        float fl = vP.x, ww = vP.y, sp = vP.z;
        // painterly brick/value break-up in world space
        wall *= 0.94 + 0.1 * fbm2(vec2(u * 0.9 + vWorld.x * 0.05, v * 1.6));
        // base course and cornice
        float baseC = step(v, 0.85);
        float corn = step(H - 0.75, v) * step(3.0, H);
        float cell = u / sp;
        float fx = fract(cell) - 0.5;
        float floorI = floor((v - 1.0) / fl);
        float fy = fract((v - 1.0) / fl);
        float inBody = step(1.0, v) * step(v, H - 1.1) * step(0.8, u) * step(u, L - 0.8);
        vec3 glass = uGlass * (0.85 + 0.3 * noiseT(vec2(floor(cell) * 7.0 + floorI * 13.0, floorI * 3.0)));
        float lightOn = step(0.45, noiseT(vec2(floor(cell) * 5.0 + vWorld.x * 0.01, floorI * 11.0 + vWorld.z * 0.01)));
        vec3 warm = vec3(1.0, 0.72, 0.38) * 0.9;
        if (gft > 0.5 && v < 1.0 + fl) type = gft > 14.5 ? 10.0 : gft; // a different ground floor
        float hwm = ww * 0.5; vec2 cm = vec2(fx * sp, fy * fl); // window cell in metres (spec types)
        if (type > 9.5) { // blank wall
        } else if (type > 8.5) { // arched: round-headed openings
          float top = fl * 0.82, bot = fl * 0.18, sprg = top - hwm;
          float rect = step(abs(cm.x), hwm) * step(bot, cm.y) * step(cm.y, sprg);
          float arc = step(length(vec2(cm.x, cm.y - sprg)), hwm) * step(sprg, cm.y);
          float win = max(rect, arc) * inBody;
          float frm = max(step(abs(cm.x), hwm + 0.12) * step(bot - 0.1, cm.y) * step(cm.y, sprg), step(length(vec2(cm.x, cm.y - sprg)), hwm + 0.12) * step(sprg, cm.y)) * inBody;
          float mull = (step(abs(cm.x), 0.04) + step(abs(cm.y - sprg), 0.04)) * win;
          wall = mix(wall, fr, frm - win);
          wall = mix(wall, mix(glass, fr, min(mull, 1.0)), win);
          em += warm * win * (1.0 - min(mull, 1.0)) * lightOn;
        } else if (type > 7.5) { // slit: tall narrow windows
          float win = boxm(vec2(cm.x, cm.y - fl * 0.5), vec2(hwm, fl * 0.38)) * inBody;
          float frm = boxm(vec2(cm.x, cm.y - fl * 0.5), vec2(hwm + 0.08, fl * 0.38 + 0.08)) * inBody;
          wall = mix(wall, fr, frm - win);
          wall = mix(wall, glass, win);
          em += warm * win * lightOn * 0.8;
        } else if (type > 6.5) { // McKeldin: stone plinth, string course, two tall floors, entablature band, attic, cornice
          float hw = ww * 0.5 / sp;
          float wy = 0.0, wh = 0.0;
          if (v > 0.9 && v < 5.3) { wy = 3.0; wh = 1.15; }
          else if (v > 5.75 && v < 9.85) { wy = 7.75; wh = 1.35; }
          else if (v > 9.85 && v < 14.0) { wy = 11.85; wh = 1.35; }
          else if (v > 15.2 && v < 18.4) { wy = 16.75; wh = 0.75; }
          float body = step(0.8, u) * step(u, L - 0.8) * step(0.5, wh);
          float py = (v - wy) / (2.0 * wh);
          float win = step(abs(fx), hw) * step(abs(py), 0.5) * body;
          float frame = step(abs(fx), hw + 0.08 / sp) * step(abs(py), 0.5 + 0.08 / wh) * body;
          float mull = (step(abs(fx), 0.012) + step(abs(fract(py * 3.0 + 0.5) - 0.5), 0.05)) * win;
          float sill = step(abs(fx), hw + 0.14 / sp) * step(abs(v - (wy - wh - 0.08)), 0.08) * body;
          float lintel = step(abs(fx), hw + 0.12 / sp) * step(abs(v - (wy + wh + 0.18)), 0.16) * body * step(v, 14.0);
          wall = mix(wall, vTrim, max(max(frame - win, sill), lintel));
          wall = mix(wall, mix(glass, vTrim, min(mull, 1.0)), win);
          em += warm * win * (1.0 - min(mull, 1.0)) * lightOn;
          float stone = step(v, 0.9) + step(5.3, v) * step(v, 5.75) + step(14.0, v) * step(v, 15.2) + step(H - 0.8, v);
          wall = mix(wall, vTrim * (0.93 - 0.06 * step(abs(v - 14.35), 0.07)), min(stone, 1.0));
        } else if (type < 1.5) { // Georgian: white-framed punched windows, 6-over-6 mullions
          float hw = ww * 0.5 / sp;
          float win = boxm(vec2(fx, fy - 0.52), vec2(hw, 0.3)) * inBody;
          float frame = boxm(vec2(fx, fy - 0.52), vec2(hw + 0.07 / sp, 0.34)) * inBody;
          float mull = (step(abs(fx), 0.012) + step(abs(fract((fy - 0.22) / 0.2) - 0.5), 0.035)) * win;
          float sill = boxm(vec2(fx, fy - 0.17), vec2(hw + 0.12 / sp, 0.025)) * inBody;
          if (shut > 0.5) wall = mix(wall, vec3(0.05, 0.09, 0.07), boxm(vec2(abs(cm.x) - hwm - 0.36, cm.y - 0.52 * fl), vec2(0.26, 0.3 * fl)) * inBody);
          wall = mix(wall, fr, max(frame - win, sill));
          wall = mix(wall, mix(glass, fr, min(mull, 1.0)), win);
          em += warm * win * (1.0 - min(mull, 1.0)) * lightOn;
        } else if (type < 2.5) { // modern ribbon windows
          float win = step(abs(fy - 0.5), 0.27) * step(abs(fx), (ww * 0.5) / sp) * inBody;
          float mull = step(abs(fx), 0.02) * win;
          wall = mix(wall, mix(glass, vTrim, mull), win);
          em += warm * win * lightOn * 0.9;
        } else if (type < 3.5) { // curtain wall: panels with thin spandrels
          float spand = step(abs(fy - 0.06), 0.06);
          float mull = step(0.47, abs(fx));
          float g = (1.0 - spand) * (1.0 - mull) * step(0.3, v) * step(v, H - 0.4);
          // spec: frame colours the mullions; the shutters bit (unused here) means "frame is a glass tint" (glassBox color)
          if (vF.r > -0.5 && shut < 0.5) wall = mix(wall, vF, (1.0 - g) * step(0.3, v) * step(v, H - 0.4));
          wall = mix(wall, shut > 0.5 ? vF * (0.9 + 0.2 * noiseT(vec2(floor(cell) * 7.0, floorI * 3.0))) : glass * 1.15, g);
          em += warm * g * lightOn * 0.7;
        } else if (type < 4.5) { // house: siding lines, shuttered windows
          wall *= 0.96 + 0.04 * step(0.5, fract(v * 4.0));
          float win = boxm(vec2(fx, fy - 0.5), vec2(0.5 * ww / sp, 0.26)) * step(0.6, v) * step(1.2, u) * step(u, L - 1.2) * step(v, H - 0.4);
          float frame = boxm(vec2(fx, fy - 0.5), vec2(0.5 * ww / sp + 0.03, 0.3)) * step(0.6, v) * step(1.2, u) * step(u, L - 1.2) * step(v, H - 0.4);
          if (shut > 0.5) wall = mix(wall, vec3(0.05, 0.09, 0.07), boxm(vec2(abs(cm.x) - hwm - 0.3, cm.y - 0.5 * fl), vec2(0.22, 0.26 * fl)) * step(0.6, v) * step(v, H - 0.4));
          wall = mix(wall, fr, frame - win);
          wall = mix(wall, glass, win);
          em += warm * win * lightOn;
        } else if (type < 5.5) { // parking garage: open slots
          float open = step(abs(fy - 0.55), 0.3) * step(0.05, abs(fx)) * inBody;
          wall = mix(wall, vec3(0.06, 0.065, 0.07), open);
        } else { // storefront: glass ground floor, punched windows above
          float shop = step(0.35, v) * step(v, 3.2) * step(abs(fx), 0.42) * step(0.6, u) * step(u, L - 0.6);
          float hw = ww * 0.5 / sp;
          float upper = boxm(vec2(fx, fy - 0.52), vec2(hw, 0.28)) * step(4.0, v) * inBody;
          wall = mix(wall, vTrim, step(3.2, v) * step(v, 3.6));
          wall = mix(wall, glass * 1.2, max(shop, upper));
          em += warm * (shop * 1.2 + upper * lightOn);
        }
        if (type < 6.5 || type > 7.5) { wall = mix(wall, vB.r < -0.5 ? wall * 0.78 : vB, baseC); wall = mix(wall, vTrim, corn); }
      }
      em *= uNight;`,
    albedo: 'wall',
    emission: 'em',
  });
}
