// McKeldin Mall in 3D: raised concrete walks, and the things that stand along them
// (lamps, steel benches, bins, seat walls, planting beds, the brick overlook at the east end, gate piers, the steps
// beside the fountain). The layout is in mall-plan.js.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { litMaterial, architecturalColor } from './gfx.js';
import { plazaGeom } from './mckeldin.js';
import { AREA, FOUNTAIN, BAND, PLAZA, RISERS, STRIP, stepLevel, uvOf, xzOf, WALKS, PIECES, piecesNear, cutRing, raiseAt, BEDS, SEAT_WALL, EAST, GATE_PIERS, LAMPS, TALL_LAMPS, BENCHES, BINS, paving } from './mall-plan.js';

// paving: brick in a herringbone, or plain smooth concrete
function pavingMaterial(brick) {
  return litMaterial({
    noSnow: true,
    fPre: /* glsl */ `
      vec2 wp = vWorld.xz;
      float fw = length(fwidth(wp));
      float aa = 1.0 - smoothstep(0.35, 0.9, fw / ${brick ? '0.18' : '0.05'});
      ${brick ? `
      vec2 q = vec2(wp.x + wp.y, wp.y - wp.x) * (0.70710678 / 0.1);
      vec2 cell = floor(q), f = fract(q);
      float k = mod(cell.x - cell.y, 4.0);
      vec2 lo, o;
      if (k < 1.5) { float r = step(0.5, k); lo = vec2(f.x + r, f.y); o = cell - vec2(r, 0.0); }
      else { float u = step(k, 2.5); lo = vec2(f.y + u, f.x); o = cell - vec2(0.0, u); }
      float e = min(min(lo.x, 2.0 - lo.x), min(lo.y, 1.0 - lo.y));
      vec3 pav = vec3(0.64, 0.36, 0.28) * (0.8 + 0.4 * noiseT(o * 1.37 + 0.5));
      pav = mix(pav, vec3(0.47, 0.40, 0.34), 1.0 - smoothstep(0.04, 0.1, e));
      pav = mix(vec3(0.63, 0.37, 0.29), pav, aa);
      pav *= 0.94 + 0.12 * fbm2(wp * 0.7);` : `
      vec3 pav = vec3(0.812, 0.792, 0.753) * (0.96 + 0.08 * fbm2(wp * 0.45));`}
      pav = mix(pav, vec3(0.82, 0.84, 0.88), uSnow * smoothstep(0.55, 0.9, fbm2(wp * 0.6)));
      vec3 lin3 = pow(pav, vec3(2.2));`,
    albedo: 'lin3',
  });
}

// The walks: flat-topped slabs with square sides, standing RAISE proud of the lawn. Their tops are cut along the
// ground mesh's own triangles, so every slab is exactly parallel to the lawn under it and overlapping slabs are one
// surface. A side is drawn for every stretch of edge that no other slab covers, so no joint is left open.
function buildPaving({ height, col, scene }) {
  const chunks = new Map(), SIDE = 0.5;
  const bucket = (x, z, brick) => {
    const k = `${Math.floor(x / 60)},${Math.floor(z / 60)},${brick}`;
    let c = chunks.get(k); if (!c) chunks.set(k, (c = { brick, pos: [], nor: [] }));
    return c;
  };
  const tri = (c, a, b, d, n) => { for (const p of [a, b, d]) { c.pos.push(...p); c.nor.push(...n); } };
  // a convex face over points in order round it, turned to face n
  const face = (brick, pts, n) => {
    const c = bucket(pts[0][0], pts[0][2], brick);
    for (let i = 1; i + 1 < pts.length; i++) {
      const [a, b, d] = [pts[0], pts[i], pts[i + 1]];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      if ((uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0) tri(c, a, d, b, n); else tri(c, a, b, d, n);
    }
  };
  // a vertical side from p to q, outward along (nx, nz)
  const side = (brick, p, q, nx, nz, yp, yq, down = SIDE) => face(brick, [[p[0], yp, p[1]], [q[0], yq, q[1]], [q[0], yq - down, q[1]], [p[0], yp - down, p[1]]], [nx, 0, nz]);
  const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];

  // the ground mesh: 4 m cells, or half-metre ones where the plaza steps (terrain.js lawnPatch)
  const { x0: GX, z0: GZ, step: G } = height.lattice, FINE = 0.5, patch = height.lawnPatches[0];
  const inPatch = (x, z) => x > patch[0] && x < patch[2] && z > patch[1] && z < patch[3];
  const corner = new Map();
  const corn = (i, j, g) => { const k = (g === G ? 0 : 1) + 2 * (i * 65536 + j); let y = corner.get(k); if (y === undefined) corner.set(k, (y = height(GX + i * g, GZ + j * g))); return y; };
  const ground = (x, z, g = inPatch(x, z) ? FINE : G) => {
    const fx = (x - GX) / g, fz = (z - GZ) / g, i = Math.floor(fx + 1e-7), j = Math.floor(fz + 1e-7), u = fx - i, v = fz - j;
    if (u + v <= 1) { const a = corn(i, j, g); return a + (corn(i + 1, j, g) - a) * u + (corn(i, j + 1, g) - a) * v; }
    const d = corn(i + 1, j + 1, g); return d + (corn(i, j + 1, g) - d) * (1 - u) + (corn(i + 1, j, g) - d) * (1 - v);
  };
  const topAt = (x, z, g) => ground(x, z, g) + raiseAt(x, z);
  const topOf = (brick, r) => {
    const cells = (ring, g, then) => {
      const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
      for (let i = Math.floor((Math.min(...xs) - GX) / g); i * g + GX < Math.max(...xs); i++) for (let j = Math.floor((Math.min(...zs) - GZ) / g); j * g + GZ < Math.max(...zs); j++) {
        const x = GX + i * g, z = GZ + j * g;
        let q = cutRing(ring, [x, z], [x, z + g], true); q = cutRing(q, [x + g, z + g], [x + g, z], true);
        q = cutRing(q, [x, z], [x + g, z]); q = cutRing(q, [x + g, z + g], [x, z + g]);
        if (q.length > 2) then(q, x, z, g);
      }
    };
    const halves = (ring, x, z, g) => { for (const flip of [false, true]) { const q = cutRing(ring, [x + g, z], [x, z + g], flip); if (q.length > 2) face(brick, q.map(([px, pz]) => [px, topAt(px, pz, g), pz]), [0, 1, 0]); } };
    cells(r, G, (q, x, z) => (inPatch(x + G / 2, z + G / 2) ? cells(q, FINE, halves) : halves(q, x, z, G)));
  };
  // where a straight edge crosses the mesh's lines, as fractions along it
  const crossings = (a, b, g) => {
    const t = [0, 1];
    for (const f of [([x]) => (x - GX) / g, ([, z]) => (z - GZ) / g, ([x, z]) => (x - GX + z - GZ) / g]) {
      const p = f(a), q = f(b); if (Math.abs(q - p) < 1e-9) continue;
      for (let k = Math.ceil(Math.min(p, q)); k <= Math.max(p, q); k++) { const s = (k - p) / (q - p); if (s > 1e-6 && s < 1 - 1e-6) t.push(s); }
    }
    return t.sort((x, y) => x - y);
  };
  // the stretches of an edge a -> b (outward along n) that no other slab covers at the same level
  const bare = (self, a, b, nx, nz, level) => {
    let left = [[0, 1]];
    const ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez), seen = new Set([self]);
    for (let s = 0; s <= 1; s += Math.min(1, 4 / L)) for (const q of piecesNear(a[0] + ex * s, a[1] + ez * s)) {
      if (seen.has(q)) continue; seen.add(q);
      let t0 = 0, t1 = 1;
      const px = a[0] + nx * 0.012, pz = a[1] + nz * 0.012;
      for (let i = 0; i < q.r.length && t1 > t0; i++) {
        const [cx, cz] = q.r[i], [dx, dz] = q.r[(i + 1) % q.r.length];
        const c0 = (dx - cx) * (pz - cz) - (dz - cz) * (px - cx), c1 = c0 + (dx - cx) * ez - (dz - cz) * ex;
        if (c0 < 0 && c1 < 0) t1 = -1; else if (c0 < 0) t0 = Math.max(t0, c0 / (c0 - c1)); else if (c1 < 0) t1 = Math.min(t1, c0 / (c0 - c1));
      }
      if (t1 - t0 < 1e-5) continue;
      if (q.plaza || self.plaza) { const [x, z] = mix(a, b, (t0 + t1) / 2); if (Math.abs(stepLevel(uvOf(x, z)[0]) - (self.plaza ? topAt(x, z) : level(x, z))) > 0.02) continue; }
      left = left.flatMap(([p, r]) => [[p, Math.min(r, t0)], [Math.max(p, t1), r]]).filter(([p, r]) => r - p > 1e-4);
    }
    return left.map(([p, r]) => [mix(a, b, p), mix(a, b, r)]);
  };
  for (const p of PIECES) {
    if (p.m === 'x') continue;
    const brick = p.m === 'b';
    topOf(brick, p.r);
    p.r.forEach((a, i) => {
      const b = p.r[(i + 1) % p.r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-4) return;
      const nx = (b[1] - a[1]) / l, nz = (a[0] - b[0]) / l;
      for (const [s, e] of bare(p, a, b, nx, nz, (x, z) => topAt(x, z))) {
        const cut = crossings(s, e, G);
        for (let k = 0; k + 1 < cut.length; k++) {
          const c0 = mix(s, e, cut[k]), c1 = mix(s, e, cut[k + 1]), g = inPatch((c0[0] + c1[0]) / 2, (c0[1] + c1[1]) / 2) ? FINE : G;
          const fine = g === G ? [0, 1] : crossings(c0, c1, g);
          for (let f = 0; f + 1 < fine.length; f++) { const q0 = mix(c0, c1, fine[f]), q1 = mix(c0, c1, fine[f + 1]); side(brick, q0, q1, nx, nz, topAt(...q0, g), topAt(...q1, g)); }
        }
      }
    });
  }

  // round the fountain: one rectangle, dead level beside each basin, stepping down three risers at each drop
  {
    const self = PIECES.find((p) => p.plaza), L = FOUNTAIN.len / 2 + 0.55, rim = FOUNTAIN.wid / 2 + 0.55; // just inside the basins' walls
    const cutsU = [...new Set([PLAZA.u0, ...RISERS, -L, L, STRIP.u0, STRIP.u1, PLAZA.u1])].sort((a, b) => a - b);
    for (let i = 0; i + 1 < cutsU.length; i++) {
      const u0 = cutsU[i], u1 = cutsU[i + 1], um = (u0 + u1) / 2;
      if (u1 - u0 < 0.01) continue;
      const hole = Math.abs(um) < L ? rim : um > STRIP.u0 && um < STRIP.u1 ? STRIP.v : 0;
      const y = stepLevel(um), below = stepLevel(u1 + 0.01);
      for (const [v0, v1] of hole ? [[-BAND, -hole], [hole, BAND]] : [[-BAND, BAND]]) {
        face(false, [xzOf(u0, v0), xzOf(u1, v0), xzOf(u1, v1), xzOf(u0, v1)].map(([x, z]) => [x, y, z]), [0, 1, 0]);
        for (const [edge, s] of [[v0, -1], [v1, 1]]) {
          if (Math.abs(edge) !== BAND) continue;
          const nx = -FOUNTAIN.lz * s, nz = FOUNTAIN.lx * s;
          for (const [p, q] of bare(self, xzOf(u0, edge), xzOf(u1, edge), nx, nz)) side(false, p, q, nx, nz, y, y, 0.7);
        }
        if (below < y - 0.01) side(false, xzOf(u1, v0), xzOf(u1, v1), FOUNTAIN.lx, FOUNTAIN.lz, y, y, y - below + 0.02); // the riser at the downhill end
      }
    }
  }

  // steps where the library's two front walks come up to its brick plaza
  const P = plazaGeom(height), flights = [];
  if (P) for (const w of WALKS) for (const [x, z] of [w.pts[0], w.pts[w.pts.length - 1]]) {
    const out = Math.sign(z - P.zC), edge = P.zC + out * P.hw;
    if (Math.abs(z - edge) > 0.3 || x < P.x0 - 1 || x > P.x1 + 1) continue;
    const tread = 0.34; let n = 0, foot = 0;
    for (let k = 0; k < 4; k++) { foot = topAt(x, edge + out * n * tread); n = Math.max(0, Math.ceil((P.Pz - foot) / 0.18) - 1); }
    const rise = (P.Pz - foot) / (n + 1), x0 = x - w.w / 2, x1 = x + w.w / 2;
    for (let k = 0; k < n; k++) {
      const y = P.Pz - rise * (k + 1), a = edge + out * k * tread, b = edge + out * (k + 1) * tread, down = y - foot + SIDE;
      face(false, [[x0, y, a], [x1, y, a], [x1, y, b], [x0, y, b]], [0, 1, 0]);
      side(false, [x0, b], [x1, b], 0, out, y, y, down);
      side(false, [x0, a], [x0, b], -1, 0, y, y, down); side(false, [x1, a], [x1, b], 1, 0, y, y, down);
      col.addSurface({ stairs: true, bb: [x0, Math.min(a, b), x1, Math.max(a, b)], at: () => y });
    }
    flights.push([x, edge, n, rise]);
  }

  const mats = [pavingMaterial(false), pavingMaterial(true)];
  // the lawn is only centimetres under the walks: bias them forward so it never shows through from high up
  for (const m of mats) { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -4; }
  const group = new THREE.Group(); group.name = 'mall-walks';
  for (const c of chunks.values()) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(c.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(c.nor, 3)); geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, mats[c.brick ? 1 : 0]); mesh.receiveShadow = true; mesh.name = c.brick ? 'mall-brick' : 'mall-concrete';
    group.add(mesh);
  }
  scene.add(group);
  // you walk on top of them
  const all = AREA.flat(), xs = all.map((p) => p[0]), zs = all.map((p) => p[1]);
  col.addSurface({ bb: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], at: (x, z) => {
    if (paving(x, z).d > 0) return null;
    const [u, v] = uvOf(x, z);
    if (Math.abs(v) <= BAND && u > PLAZA.u0 && u < PLAZA.u1) return stepLevel(u);
    return topAt(x, z);
  } });
  return { group, topAt, flights };
}

// Furniture stands on the grass: a footprint that touches a walk is slid straight off it, or left out if there's no
// room. half-extents hx (across the seat) and hz
function offWalks(x, z, ry, hx, hz, col) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const worst = (px, pz) => { let m = 9; for (const a of [-1, -0.5, 0, 0.5, 1]) for (const b of [-1, 0, 1]) m = Math.min(m, paving(px + c * hx * a + s * hz * b, pz - s * hx * a + c * hz * b).d); return m; };
  for (let r = 0; r <= 1.8; r += 0.15) for (let k = 0; k < (r ? 12 : 1); k++) {
    const a = ry + Math.PI + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 6), px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; // backwards first
    if (worst(px, pz) > 0.08 && !col.solidAt(px, pz)) return [px, pz];
  }
  return null;
}

export function buildMall({ height, col, scene }) {
  const walks = buildPaving({ height, col, scene });
  const k = new Kit(architecturalColor), glow = new Kit();
  const IRON = '#1f2326', STONE = '#d8d2c5', BRICK = '#9b4a34', CAP = '#e4ded0', MULCH = '#6b4634', SHRUB = '#5d7d43';
  const on = (x, z) => (paving(x, z).d < 0 ? walks.topAt(x, z) : height(x, z)), left = []; // left: furniture with no room
  const stand = (list, hx, hz) => list.flatMap(([x, z, ry = 0]) => { const p = offWalks(x, z, ry, hx, hz, col); if (!p) left.push([x, z]); return p ? [[...p, ry]] : []; });
  const rot = (x, z, ry, lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];

  // lamps: tall black post, flat square head
  for (const [x, z] of stand(LAMPS, 0.2, 0.2)) {
    const y = on(x, z);
    k.cyl(0.15, 0.19, 0.45, 8, IRON, x, y + 0.22, z);
    k.cyl(0.065, 0.1, 4.7, 8, IRON, x, y + 2.75, z);
    k.box(0.52, 0.22, 0.52, IRON, x, y + 5.2, z);
    k.box(0.62, 0.05, 0.62, IRON, x, y + 5.33, z);
    glow.box(0.44, 0.16, 0.44, '#ffffff', x, y + 5.01, z);
    col.addCrashProp(x, z, 0.18, y, y + 5.35);
  }
  // the eight tall floodlight poles that went up along the two edges of the lawn in 2025 (40 ft, LED heads)
  for (const [x, z] of stand(TALL_LAMPS, 0.35, 0.35)) {
    const y = height(x, z), toward = Math.sign(-z);
    k.cyl(0.3, 0.34, 0.5, 10, '#b9b4a8', x, y + 0.25, z);
    k.cyl(0.09, 0.19, 11.9, 8, IRON, x, y + 6.2, z);
    k.box(1.7, 0.09, 0.09, IRON, x, y + 12.1, z);
    for (const o of [-0.65, 0, 0.65]) {
      k.box(0.42, 0.18, 0.5, IRON, x + o, y + 12.25, z + toward * 0.18, 0, toward * 0.45);
      glow.box(0.34, 0.04, 0.4, '#ffffff', x + o, y + 12.14, z + toward * 0.23, 0, toward * 0.45);
    }
    col.addCrashProp(x, z, 0.3, y, y + 12.3);
  }
  // benches: black steel slats, arms at both ends
  for (const [x, z, ry] of stand(BENCHES, 0.95, 0.36)) {
    const y = on(x, z);
    const part = (w, h, d, lx, ly, lz, tilt = 0) => { const [px, pz] = rot(x, z, ry, lx, lz); k.box(w, h, d, IRON, px, y + ly, pz, ry, tilt); };
    for (let i = 0; i < 6; i++) part(1.75, 0.025, 0.06, 0, 0.45, -0.19 + i * 0.08);
    for (let i = 0; i < 4; i++) part(1.75, 0.065, 0.025, 0, 0.56 + i * 0.1, -0.25 - i * 0.022, -0.2);
    for (const s of [-0.88, 0, 0.88]) { part(0.05, 0.45, 0.05, s, 0.22, 0.2); part(0.05, 0.9, 0.05, s, 0.45, -0.25, -0.1); part(0.05, 0.04, 0.48, s, 0.42, -0.02); }
    for (const s of [-0.9, 0.9]) { part(0.07, 0.04, 0.5, s, 0.66, -0.01); part(0.05, 0.22, 0.05, s, 0.55, 0.2); }
    for (const o of [-0.55, 0, 0.55]) { const [px, pz] = rot(x, z, ry, o, 0); col.addCrashProp(px, pz, 0.3, y, y + 0.9); }
  }
  for (const [x, z] of stand(BINS, 0.35, 0.35)) {
    const y = on(x, z);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; k.box(0.07, 0.86, 0.03, IRON, x + Math.cos(a) * 0.29, y + 0.45, z + Math.sin(a) * 0.29, -a + Math.PI / 2); }
    k.cyl(0.25, 0.25, 0.8, 10, '#14171a', x, y + 0.41, z); k.cyl(0.34, 0.34, 0.06, 12, IRON, x, y + 0.92, z);
    col.addCircle(x, z, 0.34, y + 0.95);
  }

  // a wall from a to b that follows the ground: short level lengths, each a solid
  const wall = (x0, z0, x1, z1, h, t, body, cap) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / 1.6)), ry = Math.atan2(x1 - x0, z1 - z0);
    for (let i = 0; i < n; i++) {
      const ax = x0 + ((x1 - x0) * i) / n, az = z0 + ((z1 - z0) * i) / n, bx = x0 + ((x1 - x0) * (i + 1)) / n, bz = z0 + ((z1 - z0) * (i + 1)) / n;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2, len = L / n + 0.02, lo = Math.min(height(ax, az), height(bx, bz)) - 0.15, top = Math.max(height(ax, az), height(bx, bz)) + h;
      k.box(t, top - lo, len, body, mx, (lo + top) / 2, mz, ry);
      k.box(t + 0.12, 0.09, len, cap, mx, top + 0.045, mz, ry);
      for (const [cx, cz] of [[(ax + mx) / 2, (az + mz) / 2], [(bx + mx) / 2, (bz + mz) / 2]]) col.addCircle(cx, cz, Math.max(t / 2 + 0.08, len / 4), top + 0.09);
    }
  };
  for (const [from, to] of SEAT_WALL.arcs) {
    const n = Math.max(1, Math.round((to - from) / 8));
    const at = (i) => { const a = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [SEAT_WALL.x + Math.cos(a) * SEAT_WALL.r, SEAT_WALL.z + Math.sin(a) * SEAT_WALL.r]; };
    for (let i = 0; i < n; i++) wall(...at(i), ...at(i + 1), 0.48, 0.42, '#cbc5b8', '#dcd6c9');
  }

  // planting beds: mulch and a row of clipped shrubs
  for (const r of BEDS) {
    const x = (r.x0 + r.x1) / 2, z0 = (r.z0 + r.z1) / 2, w = r.x1 - r.x0, len = r.z1 - r.z0;
    const g = new THREE.PlaneGeometry(w + 0.04, len + 0.04, 4, Math.ceil(len)).rotateX(-Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, height(x + p.getX(i), z0 + p.getZ(i)) + 0.06); // one smooth sheet over the lawn
    g.computeVertexNormals();
    k.geo(g, MULCH, x, 0, z0);
    for (let z = r.z0 + 0.7; z < r.z1 - 0.4; z += 1.25) k.sphere(0.55, SHRUB, x, height(x, z) + 0.28, z, 1, 0.75, 1, 8, 6);
  }

  // east end: low brick walls round the overlook (its paving is in the plan), and bollards at the Regents Drive crossing
  {
    for (const [x0, z0, x1, z1] of EAST.walls) wall(x0, z0, x1, z1, 0.85, 0.5, BRICK, CAP);
    const B = EAST.bollardsZ;
    for (const bx of B.x) for (let bz = B.z0; bz <= B.z1; bz += B.step) {
      const y = height(bx, bz);
      k.cyl(0.14, 0.16, 0.9, 10, STONE, bx, y + 0.45, bz); k.cyl(0.18, 0.18, 0.08, 10, CAP, bx, y + 0.93, bz);
      col.addCircle(bx, bz, 0.18, y + 1);
    }
  }

  // brick gate piers where the two long walks start
  for (const [x, z] of GATE_PIERS) {
    const y = on(x, z);
    k.box(0.85, 2.1, 0.85, BRICK, x, y + 1.0, z); k.box(1.05, 0.16, 1.05, CAP, x, y + 2.13, z); k.cone(0.55, 0.3, 4, CAP, x, y + 2.36, z, Math.PI / 4);
    col.addSolid({ ring: [[x - 0.45, z - 0.45], [x + 0.45, z - 0.45], [x + 0.45, z + 0.45], [x - 0.45, z + 0.45]], holes: [], base: y - 0.2, top: y + 2.21, bottomY: y - 2 });
  }

  const props = k.mesh('mall-furniture'); scene.add(props);
  const lit = glow.mesh('mall-lamp-glow', false);
  lit.material = litMaterial({ unlit: true, noShadow: true, albedo: 'mix(vec3(0.8, 0.8, 0.76), vec3(1.7, 1.35, 0.8), uNight)' });
  scene.add(lit);
  return { walks: walks.group, flights: walks.flights, topAt: walks.topAt, left };
}
