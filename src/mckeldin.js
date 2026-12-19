// McKeldin Library: the Mall facade (stone entrance pavilion, two-storey portico, pediment with oculus, slate roof,
// brick terrace) and a walkable first floor laid out from the library's own floor-1 map
// (lib.umd.edu/visit/libraries/mckeldin/navigate). Upper floors are not built yet.
//
// The interior is placed in the map's pixel coordinates (map up = west, map right = north), converted to world
// metres by fitting the map's outline to the OSM footprint: the two agree to within about a metre.
import * as THREE from 'three';
import { Kit, mat, signMaterial } from './kit.js';
import { architecturalColor, litMaterial, PAL } from './gfx.js';
import { pip } from './buildings.js';

export const MCK_ID = 23408799;
// heights in metres above the footprint's base: floor 1 sits UP above it; walls stop at EAVE; CEIL is floor 1's
// ceiling above the floor; PAV is the top of the entrance pavilion (the portico stands on it)
export const MCK = { UP: 0.58, EAVE: 19.2, CEIL: 4.4, PAV: 5.3, shape: null };

// Split the footprint: the projecting block facing the Mall is the entrance pavilion. Its back edge on the main
// block is open on floor 1 (the vestibule leads into the hall) and solid above (the facade behind the columns).
export function mckeldinShape(ring, base) {
  let fi = -1, best = -Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length];
    if (Math.hypot(c[0] - a[0], c[1] - a[1]) < 8 || Math.abs(c[0] - a[0]) > 1) continue;
    const mx = (a[0] + c[0]) / 2; if (mx > best) { best = mx; fi = i; }
  }
  const n = ring.length, at = (i) => ring[(i + n) % n];
  const A = at(fi - 1), B = at(fi), C = at(fi + 1), D = at(fi + 2);
  const main = ring.filter((_, i) => i !== fi && i !== (fi + 1) % n);
  const openEdge = main.indexOf(A);
  const F = base + MCK.UP;
  const pav = [A, B, C, D];
  const H = { y0: F, y1: F + MCK.CEIL, contains: (x, z) => pip(x, z, main) || pip(x, z, pav) };
  const edgeY0 = (i) => (i === openEdge ? F + MCK.PAV - 0.2 : null);
  MCK.shape = { ring, main, pav, openEdge, base, F, H, edgeY0 };
  return { main, solid: { hollow: H, edgeY0 }, edgeY0 };
}

// The brick plaza in front of the pavilion (UMD Facilities photo, Commons photos): three low steps down from the doors,
// a brick-paved plaza with the Testudo on it, and a wide flight down to the Mall where the ground falls away.
// Returns null until the footprint has been split (MCK.shape). Pz is the paving level, above the highest ground under it.
export function plazaGeom(height) {
  const S = MCK.shape; if (!S) return null;
  const pav = S.pav, xE = (pav[1][0] + pav[2][0]) / 2, zC = ((pav[0][1] + pav[1][1]) / 2 + (pav[2][1] + pav[3][1]) / 2) / 2;
  const land = xE + 1.6, steps = 3, sd = 0.45, x0 = land + steps * sd, x1 = x0 + 12.4, hw = 19, sw = 6; // plaza x0..x1, half-width hw; stairs half-width sw
  let g = -Infinity;
  for (let x = x0; x <= x1 + 0.1; x += 1.5) for (let z = zC - hw; z <= zC + hw + 0.1; z += 3) g = Math.max(g, height(x, z));
  return { xE, zC, land, steps, sd, x0, x1, hw, sw, Pz: Math.round((g + 0.06) * 100) / 100 };
}

// The raised brick terrace at the foot of the plaza's flight (Kerry, 2026-12-18; UMD Facilities photo of the Mall front):
// centred on the Testudo, level with the foot of the flight, a short stem widening to a cross walk with brick retaining
// walls, a flight down to the lawn at each end of its Mall face, piers between, and two benches facing the library.
export function mckTerrace(height) {
  const PG = plazaGeom(height); if (!PG) return null;
  const { x1, zC: zc, sw } = PG, xf = x1 + 5 * 0.42; // the foot of the plaza flight (buildPlaza)
  // level: just clear of the highest ground under its inner end, so no grass shows through
  let T = -Infinity;
  for (let x = xf - 0.9; x <= xf + 3.6; x += 0.45) for (let z = zc - sw - 0.6; z <= zc + sw + 0.6; z += 1.2) T = Math.max(T, height(x, z) + 0.04);
  return { zc, xf, xm: xf + 3.6, xb: xf + 8.2, T, stem: 6.6, hw: 13.7, front: 9.2 };
}

// pull any vertex that lies outside every ring back to just inside the nearest edge, so nothing shows through a facade
function keepInside(geo, rings) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    if (rings.some((r) => pip(x, z, r))) continue;
    let qx = x, qz = z, best = Infinity;
    for (const r of rings) for (let j = 0; j < r.length; j++) {
      const a = r[j], c = r[(j + 1) % r.length], dx = c[0] - a[0], dz = c[1] - a[1];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
      if (d < best) { best = d; qx = a[0] + dx * t; qz = a[1] + dz * t; }
    }
    if (best < 0.01) continue; // on the edge itself
    p.setX(i, qx + ((qx - x) / best) * 0.03); p.setZ(i, qz + ((qz - z) / best) * 0.03);
  }
  p.needsUpdate = true; geo.computeBoundingSphere();
}

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

const PAVSTONE = '#cdc7ba', STONE = '#e3dccd', BRICK = '#9b4a34', WOOD = '#7b5a3c', WALL = '#e9e3d7', BLOCK = '#ddd5c6', DOOR = '#5a4330';
const BOOKS = ['#7d1b1b', '#2d4a6a', '#3f5e3a', '#c9a64a', '#5a3f6a', '#a5523a', '#1f2f3a', '#d8cfbf', '#8a3a2a', '#406a7a', '#b8862e'];


// red brick pavers laid in a herringbone, one canvas tile = 4 m square (repeats)
function pavingTexture() {
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), u = S / 4; // px per metre
  g.fillStyle = '#7b6a5e'; g.fillRect(0, 0, S, S); // mortar
  let sd = 5; const rnd = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
  const B = 0.2 * u, nb = Math.round(S / B); // 200 x 100 mm pavers in 200 mm blocks: pairs laid across, then along
  const brick = (x, y, w, h) => { const v = 0.82 + rnd() * 0.36; g.fillStyle = `rgb(${(160 * v) | 0},${(84 * v) | 0},${(66 * v) | 0})`; g.fillRect(x + 0.7, y + 0.7, w - 1.4, h - 1.4); };
  for (let j = 0; j < nb; j++) for (let i = 0; i < nb; i++) {
    const x = i * B, y = j * B;
    if ((i + j) % 2 === 0) { brick(x, y, B, B / 2); brick(x, y + B / 2, B, B / 2); } else { brick(x, y, B / 2, B); brick(x + B / 2, y, B / 2, B); }
  }
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 4; tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

export function buildMcKeldin({ scene, col, height, testudo }) {
  const S = MCK.shape; if (!S) return null;
  const { main, pav, F, H, base } = S;
  const CEIL = F + MCK.CEIL, PAVTOP = F + MCK.PAV;
  const xs = S.ring.map((p) => p[0]), zs = S.ring.map((p) => p[1]);
  const xBack = Math.min(...xs), zS = Math.max(...zs), zN = Math.min(...zs);
  const xW = (pav[0][0] + pav[3][0]) / 2, xE = (pav[1][0] + pav[2][0]) / 2; // pavilion back (main facade) and front
  const zPN = (pav[0][1] + pav[1][1]) / 2, zPS = (pav[2][1] + pav[3][1]) / 2;   // pavilion north / south sides
  const zC = (zPN + zPS) / 2, pW = zPS - zPN;

  // floor-plan pixels -> world (map: x 370..1030 spans the front wing south->north, y 670..65 runs east->west)
  const PX = (mx) => zS - (mx - 370) / 660 * (zS - zN);
  const PY = (my) => xW - (670 - my) / 605 * (xW - xBack);
  const R = (mx0, my0, mx1, my1) => ({ x0: PY(my0), x1: PY(my1), z0: PX(mx1), z1: PX(mx0) });

  const ext = new Kit(architecturalColor);   // outside: lit, casts shadows
  const k = new Kit();     // inside: evenly lit
  const panes = new Kit(); // window glass seen from inside
  const box = (K, r, y0, y1, hex) => K.box(r.x1 - r.x0, y1 - y0, r.z1 - r.z0, hex, (r.x0 + r.x1) / 2, (y0 + y1) / 2, (r.z0 + r.z1) / 2);
  const solid = (r, top, name) => col.addSolid({ ring: [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]], holes: [], base: F, top, bottomY: F - 1, name });
  const signs = [];
  // text panel facing (nx,nz)
  function sign(text, x, y, z, nx, nz, w, opts = {}) {
    const { h: hh, lit, hpx, ...rest } = opts; void hpx;
    const h = hh || w * 0.16;
    const px = Math.max(40, Math.round(1024 * h / w));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMaterial(text, { bg: '#f4f0e8', fg: '#2a2a2a', font: '600 64px Georgia, serif', unlit: !lit, ...rest, w: 1024, h: px }));
    m.position.set(x + nx * 0.03, y, z + nz * 0.03); m.rotation.y = Math.atan2(nx, nz); m.name = 'mck sign ' + text;
    signs.push(m);
    return m;
  }
  const rand = rng(1923);
  let plazaMesh = null;

  // brick plaza between the doors' steps and the Mall: paved slab, front wall with a wide flight down to the lawn,
  // and a brick-bordered octagonal planter with bushes on each side of the Testudo
  function buildPlaza(PG, yLow) {
    const { x0, x1, zC: pz, hw, sw, Pz } = PG, WALL_C = '#a4523c', CAP = '#e5dfd2';
    const gMin = Math.min(...[x0, x1, x1 + 2.2].flatMap((x) => [-hw, 0, hw].map((v) => height(x, pz + v)))) - 0.4;
    // slab: brick sides, textured paving on top
    ext.box(x1 - x0, Pz - gMin, 2 * hw, WALL_C, (x0 + x1) / 2, (Pz + gMin) / 2, pz);
    const top = new THREE.PlaneGeometry(x1 - x0, 2 * hw); top.rotateX(-Math.PI / 2);
    const uv = top.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / 4, uv.getY(i) * 2 * hw / 4);
    const pm = litMaterial({ uniforms: { uMap: { value: pavingTexture() } }, fPars: 'uniform sampler2D uMap; varying vec2 vUv;', vPars: 'varying vec2 vUv;', vMain: 'vUv = uv;', albedo: 'pow(texture2D(uMap, vUv).rgb, vec3(2.2))' });
    const paving = new THREE.Mesh(top, pm); paving.position.set((x0 + x1) / 2, Pz + 0.01, pz); paving.receiveShadow = true; paving.name = 'mckeldin-plaza';
    plazaMesh = paving;
    buildTerrace(mckTerrace(height), pm);
    // a pale concrete strip along the building end of the plaza, like the walk in the photos
    ext.box(0.9, 0.02, 2 * hw, '#cfc8ba', x0 + 0.45, Pz + 0.015, pz);
    col.addSurface({ bb: [x0 - 0.05, pz - hw, x1 + 0.05, pz + hw], at: (x, z) => (x < x0 - 0.05 || x > x1 + 0.05 || Math.abs(z - pz) > hw ? null : Pz) });
    // flight down to the Mall: ground at its foot sets the riser height
    const n = 5, td = 0.42, xf = x1 + n * td;
    const gF = mckTerrace(height).T, rs = (Pz - gF) / n;
    for (let i = 0; i < n; i++) {
      const t = Pz - rs * (i + 1);
      ext.box(td, t - gMin, 2 * sw, '#d2cabb', x1 + td * (i + 0.5), (t + gMin) / 2, pz);
    }
    col.addSurface({ stairs: true, bb: [x1, pz - sw, xf, pz + sw], at: (x, z) => {
      if (x < x1 || Math.abs(z - pz) > sw) return null;
      const i = Math.floor((x - x1) / td); return i >= n ? null : Pz - rs * (i + 1);
    } });
    // brick cheek walls beside the flight with a granite cap and a rail, stepping down with it
    for (const sd of [-1, 1]) {
      const z = pz + sd * (sw + 0.3);
      for (let i = 0; i < n; i++) { const t = Pz - rs * (i + 1) + 0.5; ext.box(td, t - gMin, 0.6, WALL_C, x1 + td * (i + 0.5), (t + gMin) / 2, z); ext.box(td + 0.02, 0.07, 0.72, CAP, x1 + td * (i + 0.5), t + 0.035, z); }
      const run = n * td, drop = rs * n, ang = Math.atan2(drop, run);
      ext.box(Math.hypot(run, drop), 0.05, 0.05, '#23272b', x1 + run / 2, Pz - drop / 2 + 1.05 - rs * 0.5 + rs * 0.5, pz + sd * (sw - 0.05), 0, 0, -ang);
      for (let i = 0; i <= n; i += 1) ext.box(0.04, 0.95, 0.04, '#23272b', x1 + i * td * (n - 0.2) / n, Pz - rs * i + 0.5, pz + sd * (sw - 0.05));
      // low brick wall along the plaza's Mall edge on each side of the flight, ending in a granite-capped pier
      const wz0 = sd > 0 ? pz + sw + 0.6 : pz - hw, wz1 = sd > 0 ? pz + hw : pz - sw - 0.6;
      // upper tier (as tall as the cheek-wall piers' shoulders) and a lower tier stepping down toward the Mall
      ext.box(0.6, 1.0, wz1 - wz0, WALL_C, x1 - 0.3, Pz + 0.5, (wz0 + wz1) / 2);
      ext.box(0.78, 0.07, wz1 - wz0, CAP, x1 - 0.3, Pz + 1.035, (wz0 + wz1) / 2);
      ext.box(0.6, Pz + 0.45 - gMin, wz1 - wz0, WALL_C, x1 + 0.3, (Pz + 0.45 + gMin) / 2, (wz0 + wz1) / 2);
      ext.box(0.78, 0.07, wz1 - wz0, CAP, x1 + 0.3, Pz + 0.485, (wz0 + wz1) / 2);
      col.addSolid({ ring: [[x1 - 0.6, wz0], [x1, wz0], [x1, wz1], [x1 - 0.6, wz1]], holes: [], base: Pz - 1, top: Pz + 1.05, bottomY: gMin });
      col.addSolid({ ring: [[x1, wz0], [x1 + 0.6, wz0], [x1 + 0.6, wz1], [x1, wz1]], holes: [], base: gMin, top: Pz + 0.5, bottomY: gMin - 1 });
      col.addSolid({ ring: [[x1 - 0.1, z - 0.3], [xf, z - 0.3], [xf, z + 0.3], [x1 - 0.1, z + 0.3]], holes: [], base: gMin, top: Pz + 1.1, bottomY: gMin - 1 });
      const pzp = pz + sd * (sw + 0.3);
      ext.box(0.85, 1.25, 0.85, WALL_C, x1 - 0.3, Pz + 0.62, pzp); ext.box(1.0, 0.1, 1.0, CAP, x1 - 0.3, Pz + 1.3, pzp);
      // a long granite bench at the plaza edge, as in the photo
      ext.box(0.45, 0.07, 2.2, '#cfc9bd', x1 - 1.2, Pz + 0.44, pz + sd * (sw + 3.3));
      for (const dz of [-0.8, 0.8]) ext.box(0.35, 0.4, 0.14, '#b9b3a6', x1 - 1.2, Pz + 0.2, pz + sd * (sw + 3.3) + dz);
      col.addSolid({ ring: [[x1 - 1.45, pz + sd * (sw + 3.3) - 1.1], [x1 - 0.95, pz + sd * (sw + 3.3) - 1.1], [x1 - 0.95, pz + sd * (sw + 3.3) + 1.1], [x1 - 1.45, pz + sd * (sw + 3.3) + 1.1]], holes: [], base: Pz - 0.2, top: Pz + 0.45, bottomY: Pz - 1 });
    }
    // octagonal brick planters with granite caps and bushes, one each side of the Testudo
    const tz = pz, tx = testudo ? testudo.x : (x0 + x1) / 2;
    for (const sd of [-1, 1]) {
      const px = tx, pzz = tz + sd * 7.2, R = 1.75, H = 0.55;
      ext.cyl(R, R, H, 8, WALL_C, px, Pz + H / 2, pzz, Math.PI / 8);
      ext.cyl(R + 0.08, R + 0.08, 0.07, 8, CAP, px, Pz + H + 0.035, pzz, Math.PI / 8);
      ext.cyl(R - 0.38, R - 0.38, 0.04, 8, '#4a3a2c', px, Pz + H + 0.03, pzz, Math.PI / 8);
      const bushes = [[0, 0, 0.8, '#3f6a38'], [-0.55, 0.35, 0.6, '#4a7a40'], [0.5, -0.4, 0.62, '#365e32'], [0.35, 0.6, 0.45, '#527f44'], [-0.45, -0.55, 0.45, '#3b6535']];
      for (const [dx, dz, r, hx] of bushes) ext.sphere(r, hx, px + dx, Pz + H + 0.1 + r * 0.7, pzz + dz, 1, 0.8, 1, 7, 5);
      col.addCircle(px, pzz, R + 0.05, Pz + H + 0.3);
    }
  }

  function buildTerrace(M, pm) {
    const { zc, xf, xm, xb, T, stem, hw, front } = M, WALL_C = '#a4523c', CAP = '#e5dfd2', PAVE = '#cfc8ba';
    const gMin = Math.min(...[xf, xm, xb, xb + 6].flatMap((x) => [-hw, 0, hw].map((v) => height(x, zc + v)))) - 0.4;
    const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    const wallSolid = (x0, x1, z0, z1, top) => col.addSolid({ ring: rect(x0, x1, z0, z1), holes: [], base: top, top, bottomY: gMin - 1 });
    const block = (x0, x1, z0, z1, top, color) => ext.box(x1 - x0, top - gMin, z1 - z0, color, (x0 + x1) / 2, (top + gMin) / 2, (z0 + z1) / 2);
    // deck: brick walls, concrete top with a brick field set into it
    for (const [x0, x1, w] of [[xf, xm, stem], [xm, xb, hw]]) {
      block(x0, x1, zc - w, zc + w, T - 0.04, WALL_C);
      ext.box(x1 - x0, 0.05, 2 * w, PAVE, (x0 + x1) / 2, T - 0.02, zc);
      col.addSurface({ stairs: true, bb: [x0, zc - w, x1, zc + w], at: (x, z) => (x >= x0 && x <= x1 && Math.abs(z - zc) <= w ? T : null) });
    }
    for (const [x0, x1, w] of [[xf, xm + 0.8, stem - 0.8], [xm + 0.8, xb - 1.0, hw - 0.8]]) {
      const top = new THREE.PlaneGeometry(x1 - x0, 2 * w); top.rotateX(-Math.PI / 2);
      const uv = top.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / 4, uv.getY(i) * w / 2);
      const m = new THREE.Mesh(top, pm); m.position.set((x0 + x1) / 2, T + 0.015, zc); m.receiveShadow = true; m.name = 'mckeldin-terrace'; scene.add(m);
    }
    // low front wall between the flights, granite capped
    ext.box(0.45, 0.4, 2 * front, WALL_C, xb - 0.22, T + 0.2, zc);
    ext.box(0.6, 0.08, 2 * front, CAP, xb - 0.22, T + 0.44, zc);
    wallSolid(xb - 0.45, xb, zc - front, zc + front, T + 0.45);
    for (const sd of [-1, 1]) {
      const za = zc + sd * front, zb = zc + sd * hw, lo = Math.min(za, zb), hi = Math.max(za, zb);
      // the end wall of the cross walk
      ext.box(xb - xm, 0.08, 0.5, CAP, (xm + xb) / 2, T + 0.04, zb - sd * 0.25);
      // flight down to the lawn, facing the Mall
      const td = 0.36; let n = 4;
      while (n < 20 && (T - height(xb + n * td, (za + zb) / 2)) / n > 0.17) n++;
      const rs = (T - height(xb + n * td, (za + zb) / 2)) / n;
      for (let i = 0; i < n; i++) {
        const t = T - rs * (i + 1);
        block(xb + td * i, xb + td * (i + 1), lo + 0.5, hi - 0.5, t, '#d2cabb');
        for (const z of [lo + 0.25, hi - 0.25]) { // brick cheek walls stepping down with it
          block(xb + td * i, xb + td * (i + 1), z - 0.25, z + 0.25, t + 0.4, WALL_C);
          ext.box(td + 0.02, 0.07, 0.62, CAP, xb + td * (i + 0.5), t + 0.435, z);
          wallSolid(xb + td * i, xb + td * (i + 1), z - 0.25, z + 0.25, t + 0.47);
        }
      }
      col.addSurface({ stairs: true, bb: [xb, lo + 0.5, xb + n * td, hi - 0.5], at: (x, z) => {
        if (x < xb || z < lo + 0.5 || z > hi - 0.5) return null;
        const i = Math.floor((x - xb) / td); return i >= n ? null : T - rs * (i + 1);
      } });
      // square brick piers either side of the flight, proud of the wall as in the photo
      for (const z of [za, zb - sd * 0.1]) {
        block(xb - 0.6, xb + 0.6, z - 0.6, z + 0.6, T + 0.75, WALL_C);
        ext.box(1.4, 0.12, 1.4, CAP, xb, T + 0.81, z);
        wallSolid(xb - 0.6, xb + 0.6, z - 0.6, z + 0.6, T + 0.87);
      }
    }
  }

  // ================================================================== EXTERIOR
  {
    // ---- entrance pavilion: rusticated stone with three arched doorways
    const yLow = Math.min(height(xE + 1, zC), base) - 1.2;
    const t = 0.6;
    ext.box(xE - xW, PAVTOP - yLow, t, PAVSTONE, (xW + xE) / 2, (yLow + PAVTOP) / 2, zPN + t / 2);
    ext.box(xE - xW, PAVTOP - yLow, t, PAVSTONE, (xW + xE) / 2, (yLow + PAVTOP) / 2, zPS - t / 2);
    const shape = new THREE.Shape();
    shape.moveTo(-zPS, yLow); shape.lineTo(-zPN, yLow); shape.lineTo(-zPN, PAVTOP - 0.35); shape.lineTo(-zPS, PAVTOP - 0.35); shape.closePath();
    const doors = [-3.6, 0, 3.6], dHalf = 1.1, spring = F + 3.0;
    for (const o of doors) {
      const h = new THREE.Path(), c = -(zC + o);
      h.moveTo(c - dHalf, F); h.lineTo(c + dHalf, F); h.lineTo(c + dHalf, spring); h.absarc(c, spring, dHalf, 0, Math.PI, false); h.lineTo(c - dHalf, F);
      shape.holes.push(h);
    }
    const front = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 10 });
    ext.add(front, PAVSTONE, mat(xE - t, 0, 0, Math.PI / 2));
    // rustication grooves, keystones, fanlights, open door leaves
    for (let y = F + 0.9; y < PAVTOP - 0.6; y += 0.9) {
      for (const [z0, z1] of [[zPN, zC - 4.75], [zC - 2.45, zC - 1.15], [zC + 1.15, zC + 2.45], [zC + 4.75, zPS]]) {
        if (y < spring + dHalf + 0.2 && !(z1 - z0 > 2)) continue;
        ext.box(0.04, 0.06, z1 - z0, '#a9a396', xE + 0.01, y, (z0 + z1) / 2);
      }
      if (y > spring + dHalf + 0.2) ext.box(0.04, 0.06, pW, '#a9a396', xE + 0.01, y, zC);
    }
    for (const o of doors) {
      const z = zC + o;
      ext.box(0.3, 0.75, 0.55, '#f1ebdf', xE + 0.02, spring + dHalf + 0.1, z);
      ext.add(new THREE.CircleGeometry(dHalf - 0.05, 14, 0, Math.PI), '#2f3a40', mat(xE - t / 2, spring, z, Math.PI / 2));
      for (const a of [Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) ext.box(0.06, dHalf - 0.1, 0.05, '#e9e2d4', xE - t / 2 + 0.03, spring + Math.sin(a) * (dHalf - 0.1) / 2, z - Math.cos(a) * (dHalf - 0.1) / 2, 0, a - Math.PI / 2);
      ext.box(0.12, 0.12, dHalf * 2, '#2b2b2b', xE - t / 2, spring, z);
      for (const sd of [-1, 1]) ext.box(1.0, 2.9, 0.06, '#2a2f33', xE - t - 0.5, F + 1.45, z + sd * (dHalf - 0.05));
    }
    // blind arched recesses on the pavilion's two side walls (three each, as in the photos), a pale surround round a dark panel
    const archShape = (r, h) => { const a = new THREE.Shape(); a.moveTo(-r, 0); a.lineTo(r, 0); a.lineTo(r, h); a.absarc(0, h, r, 0, Math.PI, false); a.lineTo(-r, 0); return a; };
    for (const [zf, ry] of [[zPN - 0.005, Math.PI], [zPS + 0.005, 0]]) {
      for (let i = 0; i < 3; i++) {
        const ax = xW + 1.7 + i * (xE - xW - 3.4) / 2;
        ext.add(new THREE.ShapeGeometry(archShape(1.0, 2.5), 10), '#cfc7b6', mat(ax, F + 0.55, zf, ry));
        ext.add(new THREE.ShapeGeometry(archShape(0.82, 2.4), 10), '#2c3338', mat(ax, F + 0.6, zf + (ry ? -0.01 : 0.01), ry));
      }
    }
    // deck on top of the pavilion with an iron railing between the columns
    ext.box(xE - xW + 0.4, 0.4, pW + 0.6, '#efe8da', (xW + xE + 0.4) / 2, PAVTOP - 0.2, zC);
    ext.box(0.08, 0.08, pW - 0.6, '#262626', xE - 0.35, PAVTOP + 1.0, zC);
    ext.box(0.08, 0.06, pW - 0.6, '#262626', xE - 0.35, PAVTOP + 0.12, zC);
    for (let z = zPN + 0.4; z <= zPS - 0.4; z += 0.16) ext.box(0.03, 0.9, 0.03, '#262626', xE - 0.35, PAVTOP + 0.55, z);
    // six columns (Corinthian-ish) carrying the entablature at the band between the 3rd floor and the attic
    const colBase = PAVTOP, colTop = base + 14.0, xc = xE - 1.05;
    for (let i = 0; i < 6; i++) {
      const z = zPN + 0.85 + i * (pW - 1.7) / 5;
      ext.box(1.0, 0.35, 1.0, '#efe8da', xc, colBase + 0.175, z);
      ext.cyl(0.46, 0.48, 0.18, 16, '#efe8da', xc, colBase + 0.44, z);
      ext.cyl(0.36, 0.42, colTop - colBase - 1.3, 16, '#f3eee4', xc, (colBase + 0.53 + colTop - 0.77) / 2, z);
      ext.cyl(0.55, 0.38, 0.6, 16, '#f3eee4', xc, colTop - 0.47, z);
      for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) ext.sphere(0.13, '#f3eee4', xc + Math.cos(a) * 0.47, colTop - 0.3, z + Math.sin(a) * 0.47);
      ext.box(1.15, 0.17, 1.15, '#efe8da', xc, colTop - 0.085, z);
      ext.box(0.8, colTop - colBase - 0.5, 0.18, '#efe8da', xW + 0.08, (colBase + colTop) / 2, z); // pilaster on the wall behind
      col.addCircle(xc, z, 0.45, 1e9, colBase - 0.3);
    }
    // entablature, frieze with the name, cornice
    const eX0 = xW, eX1 = xc + 0.62;
    ext.box(eX1 - eX0, 0.45, pW + 0.4, '#efe8da', (eX0 + eX1) / 2, colTop + 0.225, zC);
    ext.box(eX1 - eX0, 0.75, pW + 0.4, '#f3eee4', (eX0 + eX1) / 2, colTop + 0.825, zC);
    ext.box(eX1 - eX0 + 0.35, 0.3, pW + 1.0, '#ece5d6', (eX0 + eX1 + 0.35) / 2, colTop + 1.35, zC);
    sign('McKELDIN LIBRARY', eX1, colTop + 0.82, zC, 1, 0, 7.4, { h: 0.6, bg: '#f3eee4', fg: '#55504a', font: '500 88px Georgia, serif', lit: true, w: 1024, hpx: 0 });
    // pediment with a round window
    const pedY = colTop + 1.5, pedH = 3.1, pedHalf = pW / 2 + 0.5;
    const tri = new THREE.Shape(); tri.moveTo(-(zC + pedHalf), 0); tri.lineTo(-(zC - pedHalf), 0); tri.lineTo(-zC, pedH); tri.closePath();
    ext.add(new THREE.ExtrudeGeometry(tri, { depth: eX1 + 0.2 - eX0, bevelEnabled: false }), '#f1ebdf', mat(eX0, pedY, 0, Math.PI / 2));
    for (const sd of [-1, 1]) { // raking cornices
      const len = Math.hypot(pedHalf, pedH), ang = Math.atan2(pedH, pedHalf);
      ext.box(0.5, 0.28, len + 0.3, '#e8e0cf', eX1 + 0.1, pedY + pedH / 2 + 0.1, zC + sd * pedHalf / 2, 0, sd * ang);
    }
    ext.add(new THREE.TorusGeometry(0.6, 0.1, 6, 20), '#e8e0cf', mat(eX1 + 0.22, pedY + 1.25, zC, Math.PI / 2));
    ext.add(new THREE.CircleGeometry(0.6, 20), '#2f3a40', mat(eX1 + 0.2, pedY + 1.25, zC, Math.PI / 2));
    for (let i = 0; i < 4; i++) ext.box(0.05, 1.15, 0.05, '#e8e0cf', eX1 + 0.23, pedY + 1.25, zC, 0, i * Math.PI / 4);

    // ---- slate roof: low hips over the front block and the back wing
    const eaveY = base + MCK.EAVE;
    const hip = (x0, x1, z0, z1) => {
      const ov = 0.45, d = 4.2, rise = 2.5;
      const a = [[x0 - ov, z0 - ov], [x1 + ov, z0 - ov], [x1 + ov, z1 + ov], [x0 - ov, z1 + ov]];
      const b = [[x0 + d, z0 + d], [x1 - d, z0 + d], [x1 - d, z1 - d], [x0 + d, z1 - d]];
      const y0 = eaveY - 0.15, y1 = eaveY + rise, pos = [];
      for (let i = 0; i < 4; i++) {
        const p = a[i], q = a[(i + 1) % 4], r = b[(i + 1) % 4], s = b[i];
        pos.push(p[0], y0, p[1], r[0], y1, r[1], q[0], y0, q[1], p[0], y0, p[1], s[0], y1, s[1], r[0], y1, r[1]);
      }
      pos.push(b[0][0], y1, b[0][1], b[2][0], y1, b[2][1], b[1][0], y1, b[1][1], b[0][0], y1, b[0][1], b[3][0], y1, b[3][1], b[2][0], y1, b[2][1]);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      // make every face point up/out
      const P = g.attributes.position.array;
      for (let i = 0; i < P.length; i += 9) {
        const ux = P[i + 3] - P[i], uy = P[i + 4] - P[i + 1], uz = P[i + 5] - P[i + 2], vx = P[i + 6] - P[i], vy = P[i + 7] - P[i + 1], vz = P[i + 8] - P[i + 2];
        if (uz * vx - ux * vz < 0) for (let j = 0; j < 3; j++) { const t3 = P[i + 3 + j]; P[i + 3 + j] = P[i + 6 + j]; P[i + 6 + j] = t3; }
      }
      g.computeVertexNormals();
      ext.add(g, '#4f5761');
      ext.box(x1 - x0 + 0.5, 0.35, z1 - z0 + 0.5, '#efe8da', (x0 + x1) / 2, eaveY - 0.1, (z0 + z1) / 2);
    };
    const fx0 = PY(372) + 0.4;
    hip(fx0, Math.max(...main.map((q) => q[0])), zN, zS);
    hip(xBack, fx0 + 1, PX(940), PX(460));
    // rooftop mechanical box (seen in photos) and white quoin pilasters at the front corners and wing jogs
    ext.box(5, 2.4, 7, '#c8c3ba', PY(250), eaveY + 3.4, PX(870));
    for (const [x, z] of main) if (x > xW - 2 && Math.abs(z - zC) > pW / 2 + 1) ext.box(0.25, 14.4, 0.9, '#efe8da', x + 0.1, base + 7.0, z - Math.sign(z - zC) * 0.45);

    // ---- terrace: landing and three steps down from the doors to the brick plaza, brick cheek walls with piers
    const PG = plazaGeom(height), { land, steps, sd, Pz } = PG, rise = (F - Pz) / steps;
    const tz0 = zPN - 1.2, tz1 = zPS + 1.2;
    ext.box(land - xE, F - yLow, tz1 - tz0, '#d9d1c2', (xE + land) / 2, (yLow + F) / 2, zC);
    for (let s = 0; s < steps; s++) { const top = F - rise * (s + 1); ext.box(sd, top - yLow, tz1 - tz0, '#d2cabb', land + sd * (s + 0.5), (yLow + top) / 2, zC); }
    const stepEnd = PG.x0;
    col.addSurface({ stairs: true, bb: [xE - 0.1, tz0, stepEnd + 0.1, tz1], at: (x, z) => {
      if (z < tz0 || z > tz1 || x < xE - 0.1) return null;
      if (x <= land) return F;
      const s = Math.floor((x - land) / sd); if (s >= steps) return null;
      return F - rise * (s + 1);
    } });
    for (const zw of [tz0 - 0.3, tz1 + 0.3]) {
      const g = Pz;
      ext.box(stepEnd + 0.5 - xW, F + 1.1 - yLow, 0.55, BRICK, (xW + stepEnd + 0.5) / 2, (yLow + F + 1.1) / 2, zw);
      ext.box(stepEnd + 0.6 - xW, 0.12, 0.7, '#e5dfd2', (xW + stepEnd + 0.6) / 2, F + 1.16, zw);
      ext.box(0.95, F + 1.5 - g + 0.4, 0.95, BRICK, stepEnd + 0.3, (g - 0.4 + F + 1.5) / 2, zw);
      ext.box(1.1, 0.14, 1.1, '#e5dfd2', stepEnd + 0.3, F + 1.57, zw);
      col.addSolid({ ring: [[xW, zw - 0.3], [stepEnd + 0.8, zw - 0.3], [stepEnd + 0.8, zw + 0.3], [xW, zw + 0.3]], holes: [], base: yLow, top: F + 1.15, bottomY: yLow - 2 });
    }
    buildPlaza(PG, yLow);
    for (const [z0, z1] of [[zN + 1.5, tz0 - 0.7], [tz1 + 0.7, zS - 1.5]]) {
      const g = height(xW + 2.2, (z0 + z1) / 2);
      ext.box(1.6, 1.25 + (F - g), z1 - z0, '#3f5e2c', xW + 2.5, g + (1.25 + F - g) / 2 - 0.2, (z0 + z1) / 2);
      for (let z = z0 + 0.6; z < z1; z += 1.3) ext.sphere(0.75, Math.abs(z) % 2.6 < 1.3 ? '#476a33' : '#3b5a2a', xW + 2.5, F + 0.95, z, 1, 0.6, 1, 7, 5);
      col.addSolid({ ring: [[xW + 1.7, z0], [xW + 3.3, z0], [xW + 3.3, z1], [xW + 1.7, z1]], holes: [], base: g, top: F + 1.05, bottomY: g - 2 });
    }
    void testudo;
  }

  // ================================================================== INTERIOR (floor 1)
  // floor and ceiling over the whole footprint (main block + vestibule)
  for (const r of [main, pav]) {
    const sh = new THREE.Shape(r.map(([x, z]) => new THREE.Vector2(x, -z)));
    const fl = new THREE.ShapeGeometry(sh); fl.rotateX(-Math.PI / 2); fl.translate(0, F, 0);
    k.add(fl, '#8b8d90');
    const sh2 = new THREE.Shape(r.map(([x, z]) => new THREE.Vector2(x, z)));
    const ce = new THREE.ShapeGeometry(sh2); ce.rotateX(Math.PI / 2); ce.translate(0, CEIL, 0);
    k.add(ce, '#f1eee8');
  }
  k.box(0.6, 0.3, 0.6, '#8b8d90', xE - 0.3, F - 0.155, zC); // tidy the sill under the doors
  col.addHollow(H);
  col.addSurface({ bb: [xBack - 1, zN - 1, xE + 1, zS + 1], at: (x, z) => (H.contains(x, z) ? F : null) });
  // the vestibule: its own solid so the doorways can be cut out of its front wall
  {
    const L = Math.hypot(pav[2][0] - pav[1][0], pav[2][1] - pav[1][1]);
    const cuts = [-3.6, 0, 3.6].map((o) => { const t = (zC + o - pav[1][1]) / (pav[2][1] - pav[1][1]); return { i: 1, t0: t - 1.0 / L, t1: t + 1.0 / L }; });
    cuts.push({ i: 3, t0: 0, t1: 1 });
    col.addSolid({ ring: pav, holes: [], base: F, top: PAVTOP, bottomY: F - 3, name: 'Theodore R. McKeldin Library', id: MCK_ID, hollow: H, cuts });
  }
  // floor finishes: dark grey carpet in the vestibule, tiles in the cafe, a lighter carpet in the back wing
  box(k, { x0: xW + 0.05, x1: xE - 0.6, z0: zPN + 0.6, z1: zPS - 0.6 }, F, F + 0.012, '#6a6c70');
  box(k, R(755, 590, 920, 668), F, F + 0.012, '#d6cfc2');
  box(k, R(460, 65, 940, 372), F, F + 0.008, '#868a90');
  // walk-off mat inside the doors
  box(k, { x0: xE - 3.2, x1: xE - 0.6, z0: zPN + 1.2, z1: zPS - 1.2 }, F, F + 0.02, '#3f4144');

  // lining on the inside of every outer wall, with the floor-1 windows cut as bright panes
  const lining = (r, skip) => {
    for (let i = 0; i < r.length; i++) {
      if (skip(i)) continue;
      const a = r[i], c = r[(i + 1) % r.length];
      const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.3) continue;
      let nx = dz / L, nz = -dx / L;
      const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
      if (!pip(mx + nx * 0.2, mz + nz * 0.2, r)) { nx = -nx; nz = -nz; } // inward
      const ry = Math.atan2(dx, dz);
      // ends run past an inside corner to close it, but stop short of an outside one or they poke through the facade
      const turn = (p, q) => ((q[0] - p[0]) * nx + (q[1] - p[1]) * nz > 0.01 ? -0.02 : 0.15);
      const e0 = turn(a, r[(i + r.length - 1) % r.length]), e1 = turn(c, r[(i + 2) % r.length]);
      const len = L + e0 + e1, wx = mx + (dx / L) * (e1 - e0) / 2, wz = mz + (dz / L) * (e1 - e0) / 2;
      k.box(0.3, MCK.CEIL, len, WALL, wx + nx * 0.17, F + MCK.CEIL / 2, wz + nz * 0.17, ry);
      k.box(0.32, 0.12, len, '#cfc6b4', wx + nx * 0.18, F + 0.06, wz + nz * 0.18, ry); // skirting
      const sp = 3.8, off = (L % sp) / 2;
      const tx = dx / L, tz = dz / L;
      for (let u = sp / 2; u + 0.65 <= Math.min(L - 0.8, L - off); u += sp) {
        if (u - 0.65 < 0.8) continue;
        const d = u + off, px = a[0] + tx * d + nx * 0.33, pz = a[1] + tz * d + nz * 0.33;
        const y = base + 3.0;
        panes.box(0.04, 2.3, 1.3, '#ffffff', px, y, pz, ry);
        for (const sd of [-1, 1]) k.box(0.08, 2.5, 0.1, '#f6f2ea', px + tx * 0.7 * sd, y, pz + tz * 0.7 * sd, ry);
        k.box(0.08, 0.1, 1.5, '#f6f2ea', px, y + 1.2, pz, ry); k.box(0.14, 0.1, 1.6, '#f6f2ea', px + nx * 0.03, y - 1.2, pz + nz * 0.03, ry);
        k.box(0.06, 2.3, 0.05, '#f6f2ea', px, y, pz, ry); k.box(0.06, 0.05, 1.3, '#f6f2ea', px, y + 0.38, pz, ry); k.box(0.06, 0.05, 1.3, '#f6f2ea', px, y - 0.38, pz, ry);
      }
    }
  };
  lining(main, (i) => i === S.openEdge); // the vestibule needs none: the pavilion's stone walls are its inner faces
  const vz0 = zPN + 0.6, vz1 = zPS - 0.6; // everything across the vestibule stays between those walls
  // vestibule front wall from inside: piers between the doorways and the header over them
  for (const [z0, z1] of [[vz0, zC - 4.7], [zC - 2.5, zC - 1.1], [zC + 1.1, zC + 2.5], [zC + 4.7, vz1]]) box(k, { x0: xE - 0.95, x1: xE - 0.6, z0, z1 }, F, CEIL, WALL);
  box(k, { x0: xE - 0.95, x1: xE - 0.6, z0: vz0, z1: vz1 }, F + 3.0, CEIL, WALL);
  // header where the vestibule opens into the hall, with stub walls each side
  box(k, { x0: xW - 0.2, x1: xW + 0.2, z0: vz0, z1: vz1 }, F + 3.3, CEIL, WALL);

  // ---- walls and rooms from the floor plan (pixel coords)
  const T = 0.2;
  // wall along the map's x (world z) at map y=my, from mx0 to mx1, with door gaps [[a,b]] in map px
  function hWall(my, mx0, mx1, gaps = [], hex = WALL) {
    const x = PY(my); let cur = mx0;
    const pieces = [];
    for (const [g0, g1] of [...gaps, [mx1, mx1]]) { if (g0 > cur) pieces.push([cur, g0]); if (g1 > g0) box(k, { x0: x - T / 2, x1: x + T / 2, z0: PX(g1), z1: PX(g0) }, F + 2.4, CEIL, hex); cur = g1; }
    for (const [a, b] of pieces) { const r = { x0: x - T / 2, x1: x + T / 2, z0: PX(b), z1: PX(a) }; box(k, r, F, CEIL, hex); solid(r, CEIL); }
  }
  function vWall(mx, my0, my1, gaps = [], hex = WALL) {
    const z = PX(mx); let cur = my0;
    const pieces = [];
    for (const [g0, g1] of [...gaps, [my1, my1]]) { if (g0 > cur) pieces.push([cur, g0]); if (g1 > g0) box(k, { x0: PY(g0), x1: PY(g1), z0: z - T / 2, z1: z + T / 2 }, F + 2.4, CEIL, hex); cur = g1; }
    for (const [a, b] of pieces) { const r = { x0: PY(a), x1: PY(b), z0: z - T / 2, z1: z + T / 2 }; box(k, r, F, CEIL, hex); solid(r, CEIL); }
  }
  // a closed block of rooms (staff space, restrooms, stair cores) seen from the hall
  const FACE = { down: [1, 0], up: [-1, 0], right: [0, -1], left: [0, 1] };
  function block(mx0, my0, mx1, my1, hex = BLOCK) { const r = R(mx0, my0, mx1, my1); box(k, r, F, CEIL, hex); solid(r, CEIL); return r; }
  // a door on a block's face: face in FACE, at map position along that face
  function door(r, face, along, label, opts = {}) {
    const [nx, nz] = FACE[face];
    const x = nx > 0 ? r.x1 : nx < 0 ? r.x0 : PY(along), z = nz > 0 ? r.z1 : nz < 0 ? r.z0 : PX(along);
    const w = opts.w || 1.0, ry = Math.atan2(nx, nz);
    k.box(w + 0.16, 2.3, 0.06, '#f4f0e8', x + nx * 0.02, F + 1.15, z + nz * 0.02, ry);
    if (opts.lift) { // elevator: brushed steel doors
      k.box(w, 2.15, 0.07, '#a9adb1', x + nx * 0.04, F + 1.08, z + nz * 0.04, ry);
      k.box(0.02, 2.15, 0.08, '#6d7276', x + nx * 0.05, F + 1.08, z + nz * 0.05, ry);
      k.box(0.12, 0.2, 0.05, '#d9d4c8', x + nx * 0.05 + nz * (w / 2 + 0.25), F + 1.1, z + nz * 0.05 - nx * (w / 2 + 0.25), ry);
    } else {
      k.box(w, 2.15, 0.07, opts.hex || DOOR, x + nx * 0.04, F + 1.08, z + nz * 0.04, ry);
      k.box(0.05, 0.05, 0.12, '#c9a64a', x + nx * 0.08 + nz * (w * 0.35), F + 1.05, z + nz * 0.08 - nx * (w * 0.35), ry);
      if (opts.glass) k.box(w * 0.3, 0.9, 0.08, '#9fb4bf', x + nx * 0.05, F + 1.5, z + nz * 0.05, ry);
    }
    if (label) (sign(label, x + nx * 0.05, F + 2.62, z + nz * 0.05, nx, nz, opts.sw || 2.0, { h: 0.3, bg: opts.bg || '#2f3b45', fg: '#ffffff', font: '600 58px Helvetica, Arial, sans-serif', w: 1024, hpx: 0 }));
    return { x: x + nx * 1.2, z: z + nz * 1.2 };
  }

  // -- front wing, south side (map left): quiet study, One Button Studio, a stair, staff space, Adaptive Tech Lab
  hWall(432, 372, 462, [[382, 402], [428, 448]]);
  vWall(418, 375, 432); vWall(462, 375, 432);
  const qs = R(372, 375, 418, 432), obs = R(418, 375, 462, 432);
  sign('QUIET STUDY', PY(432) + 0.12, F + 2.7, PX(395), 1, 0, 1.9, { h: 0.3, bg: '#2f3b45', fg: '#ffffff', font: '600 58px Helvetica, Arial, sans-serif' });
  sign('ONE BUTTON STUDIO', PY(432) + 0.12, F + 2.7, PX(440), 1, 0, 2.2, { h: 0.3, bg: '#2f3b45', fg: '#ffffff', font: '600 58px Helvetica, Arial, sans-serif' });
  for (const t of [0.3, 0.7]) { // carrels
    const z = qs.z0 + (qs.z1 - qs.z0) * t;
    k.box(1.4, 0.05, 0.75, '#b89a72', qs.x0 + 1.0, F + 0.75, z); k.box(1.4, 0.75, 0.05, '#8a6d4c', qs.x0 + 1.0, F + 0.375, z - 0.35);
    k.box(0.05, 0.5, 0.75, '#8a6d4c', qs.x0 + 0.3, F + 1.0, z); k.cyl(0.05, 0.08, 0.35, 8, '#2b2b2b', qs.x0 + 1.4, F + 0.95, z + 0.2);
    k.box(0.5, 0.45, 0.5, '#3b4a5a', qs.x0 + 1.9, F + 0.45, z);
    solid({ x0: qs.x0 + 0.3, x1: qs.x0 + 1.7, z0: z - 0.4, z1: z + 0.4 }, F + 0.78);
  }
  { // One Button Studio: white backdrop, light, camera on a tripod
    k.box(0.05, 3, (obs.z1 - obs.z0) - 0.6, '#fbfbf8', obs.x0 + 0.4, F + 1.5, (obs.z0 + obs.z1) / 2);
    const cx = obs.x0 + 3.2, cz = (obs.z0 + obs.z1) / 2;
    for (let i = 0; i < 3; i++) { const a = i * 2.1; k.cyl(0.015, 0.02, 1.4, 4, '#2b2b2b', cx + Math.cos(a) * 0.2, F + 0.68, cz + Math.sin(a) * 0.2, 0, Math.cos(a) * 0.15, 0); }
    k.box(0.25, 0.18, 0.15, '#1c1c1c', cx, F + 1.45, cz); k.cyl(0.05, 0.05, 0.12, 10, '#1c1c1c', cx - 0.15, F + 1.45, cz, 0, 0, Math.PI / 2);
    k.cyl(0.02, 0.03, 1.8, 5, '#2b2b2b', cx - 0.6, F + 0.9, cz + 1.4); k.box(0.12, 0.45, 0.45, '#fff6d8', cx - 0.6, F + 1.9, cz + 1.4);
    solid({ x0: cx - 0.3, x1: cx + 0.3, z0: cz - 0.3, z1: cz + 0.3 }, F + 1.6);
  }
  const st1 = block(480, 385, 514, 425, '#d8d0c0'); door(st1, 'down', 497, 'STAIRS', { sw: 1.3 });
  const staffSW = block(372, 588, 458, 668); door(staffSW, 'right', 640, 'STAFF ONLY', { sw: 1.7 });
  { const r = R(400, 567, 458, 588); box(k, r, F, F + 1.9, '#6f6a8f'); solid(r, F + 1.9); for (let mx = 405; mx < 458; mx += 6) k.box(0.02, 1.7, 0.02, '#4e4a6a', r.x1 + 0.01, F + 0.95, PX(mx)); }
  hWall(615, 458, 550, [[468, 492]]); vWall(550, 615, 668);
  sign('1103 · ADAPTIVE TECHNOLOGY LAB', PY(615) - 0.12, F + 2.7, PX(518), -1, 0, 3.2, { h: 0.3, bg: '#2f3b45', fg: '#ffffff', font: '600 54px Helvetica, Arial, sans-serif' });
  { const r = R(458, 615, 550, 668); for (const t of [0.25, 0.6]) { const z = r.z0 + (r.z1 - r.z0) * t; k.box(1.6, 0.05, 0.8, '#d9d3c7', r.x1 - 1.2, F + 0.75, z); k.box(0.05, 0.4, 0.55, '#1f2328', r.x1 - 0.6, F + 1.0, z); solid({ x0: r.x1 - 2, x1: r.x1 - 0.4, z0: z - 0.4, z1: z + 0.4 }, F + 0.78); } }
  block(550, 615, 592, 668);
  const st2 = block(595, 592, 630, 668, '#d8d0c0'); const st2d = door(st2, 'up', 612, 'STAIRS', { sw: 1.3 });
  // stubs beside the vestibule opening
  hWall(670, 630, 652); hWall(670, 748, 760);

  // -- the hall: security gates, popular reading, computers, printers, elevator
  const gateX = PY(656);
  const gateZ = [650, 674, 700, 726, 750].map(PX);
  for (const z of gateZ) {
    k.box(0.7, 1.45, 0.14, '#b7bcc0', gateX, F + 0.725, z); k.box(0.66, 0.9, 0.04, '#d7e2e6', gateX, F + 0.85, z + 0.09); k.box(0.66, 0.9, 0.04, '#d7e2e6', gateX, F + 0.85, z - 0.09);
    k.box(0.72, 0.06, 0.16, '#5b6166', gateX, F + 1.48, z); k.box(0.12, 0.04, 0.12, '#46c35a', gateX + 0.2, F + 1.52, z);
    col.addCircle(gateX - 0.2, z, 0.12, F + 1.45); col.addCircle(gateX + 0.2, z, 0.12, F + 1.45);
  }
  function shelf(r, h = 2.1, hex = WOOD, double = true) {
    const alongX = r.x1 - r.x0 > r.z1 - r.z0;
    box(k, r, F, F + h, hex); solid(r, F + h);
    const len = alongX ? r.x1 - r.x0 : r.z1 - r.z0, thick = alongX ? r.z1 - r.z0 : r.x1 - r.x0;
    for (const side of double ? [-1, 1] : [1]) for (let lv = 0; lv < 4; lv++) {
      const y = F + 0.12 + lv * (h - 0.2) / 4; let p = 0.05;
      while (p < len - 0.1) {
        const w = Math.min(len - 0.05 - p, 0.2 + rand() * 0.5), bh = 0.28 + rand() * 0.14, c = BOOKS[Math.floor(rand() * BOOKS.length)];
        if (rand() > 0.12) {
          if (alongX) k.box(w - 0.02, bh, 0.06, c, r.x0 + p + w / 2, y + bh / 2, (r.z0 + r.z1) / 2 + side * (thick / 2 + 0.02));
          else k.box(0.06, bh, w - 0.02, c, (r.x0 + r.x1) / 2 + side * (thick / 2 + 0.02), y + bh / 2, r.z0 + p + w / 2);
        }
        p += w;
      }
    }
  }
  shelf(R(604, 505, 616, 562), 1.6);
  shelf(R(604, 571, 645, 583), 1.6);
  sign('POPULAR READING & NEW BOOKS', PY(500), F + 2.55, PX(620), 1, 0, 3.6, { h: 0.34, bg: '#7d1b1b', fg: '#fff4d6', font: '600 54px Georgia, serif' });
  // new-books display table and a couple of armchairs
  function table(x, z, w, d, hex = '#b89a72', h = 0.75) { k.box(w, 0.06, d, hex, x, F + h, z); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box(0.06, h, 0.06, '#5a4330', x + a * (w / 2 - 0.1), F + h / 2, z + b * (d / 2 - 0.1)); solid({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }, F + h + 0.03); }
  function chair(x, z, ry, hex = '#2d4a6a') { k.box(0.5, 0.08, 0.5, hex, x, F + 0.45, z, ry); k.box(0.5, 0.5, 0.08, hex, x - Math.sin(ry) * 0.22, F + 0.72, z - Math.cos(ry) * 0.22, ry); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box(0.04, 0.45, 0.04, '#333', x + a * 0.2, F + 0.22, z + b * 0.2); }
  function armchair(x, z, ry, hex = '#8a3a2a') { k.box(0.9, 0.45, 0.85, hex, x, F + 0.225, z, ry); k.box(0.9, 0.5, 0.2, hex, x - Math.sin(ry) * 0.33, F + 0.7, z - Math.cos(ry) * 0.33, ry); for (const s of [-1, 1]) k.box(0.15, 0.25, 0.85, hex, x + Math.cos(ry) * s * 0.38, F + 0.55, z - Math.sin(ry) * s * 0.38, ry); col.addCircle(x, z, 0.45, F + 0.45); }
  function sofa(x, z, ry, len = 2.0, hex = '#3f5e6a') { const c = Math.cos(ry), s = Math.sin(ry); k.box(len, 0.45, 0.9, hex, x, F + 0.225, z, ry); k.box(len, 0.5, 0.22, hex, x - s * 0.34, F + 0.7, z - c * 0.34, ry); for (const sd of [-1, 1]) k.box(0.2, 0.25, 0.9, hex, x + c * sd * (len / 2 - 0.1), F + 0.55, z - s * sd * (len / 2 - 0.1), ry); const r = Math.max(len, 0.9) / 2; col.addCircle(x + c * (len / 4), z - s * (len / 4), 0.5, F + 0.45); col.addCircle(x - c * (len / 4), z + s * (len / 4), 0.5, F + 0.45); void r; }
  function person(x, z, ry, shirt, seated = false) {
    const y = F + (seated ? 0.45 : 0);
    if (!seated) for (const s of [-1, 1]) k.box(0.13, 0.85, 0.15, '#2b3440', x + Math.cos(ry) * s * 0.1, F + 0.425, z - Math.sin(ry) * s * 0.1, ry);
    else for (const s of [-1, 1]) k.box(0.13, 0.13, 0.45, '#2b3440', x + Math.cos(ry) * s * 0.1 + Math.sin(ry) * 0.2, y + 0.05, z - Math.sin(ry) * s * 0.1 + Math.cos(ry) * 0.2, ry);
    const by = seated ? y + 0.1 : F + 0.85;
    k.box(0.4, 0.6, 0.24, shirt, x, by + 0.3, z, ry);
    k.sphere(0.13, ['#e0b48c', '#8d5a3b', '#c68e62', '#f1c9a5', '#5b3a26'][Math.floor(rand() * 5)], x, by + 0.75, z);
    k.sphere(0.135, ['#2b1d14', '#1a1a1a', '#6b4a2a', '#c9a064'][Math.floor(rand() * 4)], x - Math.sin(ry) * 0.02, by + 0.8, z - Math.cos(ry) * 0.02, 1, 0.75, 1);
    if (!seated) col.addCircle(x, z, 0.3, F + 1.7);
  }
  table(PY(600), PX(672), 1.6, 1.0, '#c4a57c', 0.8);
  for (let i = 0; i < 6; i++) k.box(0.22, 0.04, 0.3, BOOKS[i * 2 % BOOKS.length], PY(600) - 0.5 + (i % 3) * 0.5, F + 0.86 + Math.floor(i / 3) * 0.04, PX(672) - 0.2 + Math.floor(i / 3) * 0.4, 0.2 * i);
  armchair(PY(545), PX(690), Math.PI / 2, '#8a3a2a'); armchair(PY(545), PX(720), Math.PI / 2, '#3f5e6a');
  // twelve round computer tables (the yellow dots on the map)
  for (const [mx, my] of [[543, 435], [571, 435], [600, 435], [628, 435], [543, 463], [571, 463], [600, 463], [628, 463], [543, 495], [571, 495], [543, 523], [571, 523]]) {
    const x = PY(my), z = PX(mx);
    k.cyl(0.95, 0.95, 0.05, 20, '#e8e2d6', x, F + 0.75, z); k.cyl(0.12, 0.2, 0.72, 8, '#5b6166', x, F + 0.36, z);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.4, mxp = x + Math.cos(a) * 0.45, mzp = z + Math.sin(a) * 0.45, ry = Math.atan2(Math.cos(a), Math.sin(a));
      k.box(0.55, 0.36, 0.04, '#1f2328', mxp, F + 1.05, mzp, ry); k.box(0.5, 0.31, 0.02, '#3a6a8a', mxp + Math.cos(a) * 0.025, F + 1.05, mzp + Math.sin(a) * 0.025, ry);
      k.box(0.05, 0.25, 0.05, '#5b6166', mxp - Math.cos(a) * 0.04, F + 0.86, mzp - Math.sin(a) * 0.04);
      const cx = x + Math.cos(a) * 1.35, cz = z + Math.sin(a) * 1.35;
      if (rand() < 0.35) person(cx, cz, Math.atan2(x - cx, z - cz), ['#e21833', '#ffd200', '#2d4a6a', '#f4f1ea', '#3f5e3a', '#111111'][Math.floor(rand() * 6)], true);
      chair(cx, cz, Math.atan2(x - cx, z - cz), '#3b4a5a');
    }
    col.addCircle(x, z, 0.95, F + 0.78);
  }
  // printers and the scanner
  const printers = [[590, 392], [682, 478]].map(([mx, my]) => { const x = PY(my), z = PX(mx); k.box(0.7, 1.05, 0.65, '#d9dbdc', x, F + 0.525, z); k.box(0.6, 0.12, 0.5, '#4a4f54', x, F + 1.1, z); k.box(0.3, 0.02, 0.4, '#ffffff', x + 0.2, F + 1.17, z); col.addCircle(x, z, 0.45, F + 1.1); return { x, z }; });
  { const x = PY(482), z = PX(706); k.box(0.6, 0.95, 0.6, '#cfd2d4', x, F + 0.475, z); k.box(0.55, 0.06, 0.5, '#1f2328', x, F + 0.98, z); col.addCircle(x, z, 0.4, F + 1.0); sign('SCAN', x + 0.31, F + 0.7, z, 1, 0, 0.45, { h: 0.18, bg: '#ffd200', fg: '#111' }); }
  const lift1 = block(648, 503, 682, 527, '#d8d0c0'); const lift1d = door(lift1, 'down', 665, 'ELEVATOR', { lift: true, sw: 1.4, w: 1.1 });

  // -- the hall, north side (map right): service desk, restrooms, Footnotes Cafe, nap pods, study lounge
  const staffN = block(795, 375, 1030, 548); door(staffN, 'left', 530, 'STAFF ONLY', { sw: 1.7 });
  { // L-shaped Library Services Desk in front of the staff wall
    const r1 = R(763, 380, 781, 500), r2 = R(763, 486, 795, 500);
    for (const r of [r1, r2]) { box(k, r, F, F + 1.02, '#8a6d4c'); box(k, { x0: r.x0 - 0.04, x1: r.x1 + 0.04, z0: r.z0 - 0.04, z1: r.z1 + 0.04 }, F + 1.02, F + 1.08, '#ece6da'); solid(r, F + 1.08); }
    box(k, { x0: r1.x0, x1: r1.x1, z0: r1.z1 - 0.01, z1: r1.z1 + 0.02 }, F + 0.1, F + 0.95, '#ffd200');
    for (const t of [0.3, 0.7]) { const x = r1.x0 + (r1.x1 - r1.x0) * t; k.box(0.5, 0.36, 0.05, '#1f2328', x, F + 1.3, r1.z0 + 0.3, 0); person(x, PX(789), 0, t < 0.5 ? '#7d1b1b' : '#2d4a6a'); }
    (sign('LIBRARY SERVICES DESK', PY(440), F + 3.3, PX(795) + 0.02, 0, 1, 4.6, { h: 0.5, bg: '#ffd200', fg: '#111111', font: '700 60px Helvetica, Arial, sans-serif' }));
  }
  const wc = block(770, 518, 880, 590);
  door(wc, 'up', 790, 'RESTROOMS', { sw: 1.6 }); door(wc, 'up', 850, 'ALL GENDER', { sw: 1.6, bg: '#2d5a8a' });
  const lift2 = block(768, 563, 796, 590, '#d8d0c0'); const lift2d = door(lift2, 'left', 576, 'ELEVATOR', { lift: true, sw: 1.4, w: 1.1 });
  // cafe
  hWall(590, 880, 920); vWall(920, 550, 668, [[600, 622]]); vWall(755, 590, 612);
  const cafe = R(755, 590, 920, 668);
  { // counter, espresso machine, pastry case, menu board, a green wall of live plants
    const r = { x0: cafe.x0 + 0.4, x1: cafe.x0 + 1.15, z0: PX(905), z1: PX(800) };
    box(k, r, F, F + 1.05, '#3b2f26'); box(k, { x0: r.x0 - 0.05, x1: r.x1 + 0.05, z0: r.z0, z1: r.z1 }, F + 1.05, F + 1.1, '#d8d1c4'); solid(r, F + 1.1);
    k.box(0.45, 0.45, 0.55, '#b7bcc0', r.x0 + 0.35, F + 1.33, PX(880)); k.box(0.5, 0.45, 1.3, '#e8eef0', r.x0 + 0.35, F + 1.33, PX(840));
    for (let i = 0; i < 6; i++) k.sphere(0.07, ['#c9884a', '#e0b070', '#7b4a2a'][i % 3], r.x0 + 0.3 + (i % 2) * 0.15, F + 1.2, PX(840) - 0.45 + i * 0.18);
    person(cafe.x0 + 0.2, PX(860), Math.PI / 2, '#14361f');
    (sign('FOOTNOTES CAFÉ', cafe.x0 + 0.17, F + 3.0, PX(852), 1, 0, 3.6, { h: 0.5, bg: '#14361f', fg: '#f6e7b0', font: '600 66px Georgia, serif' }));
    (sign('LATTE 4.25 · COLD BREW 3.95 · BAGEL 2.75 · OLD BAY FRIES ??', cafe.x0 + 0.17, F + 2.4, PX(852), 1, 0, 3.6, { h: 0.28, bg: '#1f1f1f', fg: '#f4f0e8', font: '500 40px Helvetica, Arial, sans-serif' }));
    const gz = PX(920) + 0.12; box(k, { x0: PY(626), x1: PY(668) - 0.4, z0: gz, z1: gz + 0.06 }, F + 0.4, F + 3.6, '#3f6a34');
    for (let i = 0; i < 50; i++) k.sphere(0.16 + rand() * 0.12, ['#3f7a34', '#5c9a3e', '#2f5a2a', '#76a84a'][Math.floor(rand() * 4)], PY(628) + rand() * (PY(666) - PY(628)), F + 0.5 + rand() * 3.0, gz + 0.1, 1, 1, 0.5, 6, 4);
    for (const [mx, my] of [[790, 630], [830, 645], [870, 625], [890, 655]]) { const x = PY(my), z = PX(mx); k.cyl(0.4, 0.4, 0.04, 14, '#ece6da', x, F + 0.74, z); k.cyl(0.04, 0.05, 0.72, 6, '#2b2b2b', x, F + 0.36, z); chair(x - 0.7, z, Math.PI / 2, '#14361f'); chair(x + 0.7, z, -Math.PI / 2, '#14361f'); col.addCircle(x, z, 0.42, F + 0.76); }
  }
  // nap pods and the study lounge
  sign('NAPPING PODS', PY(548) + 0.02, F + 2.7, PX(975), 1, 0, 2.2, { h: 0.3, bg: '#2f3b45', fg: '#ffffff', font: '600 58px Helvetica, Arial, sans-serif' });
  const pods = [];
  for (const mx of [950, 1005]) {
    const x = PY(575), z = PX(mx);
    k.box(2.2, 0.5, 1.1, '#e9eef0', x, F + 0.25, z);
    k.sphere(0.58, '#f4f7f8', x - 0.1, F + 0.65, z, 1.85, 0.9, 1.0, 14, 8);
    k.sphere(0.5, '#1f2328', x + 0.55, F + 0.72, z, 0.6, 0.65, 0.88, 10, 6);
    k.box(0.8, 0.12, 0.7, '#5a7fa0', x + 0.3, F + 0.55, z);
    solid({ x0: x - 1.1, x1: x + 1.1, z0: z - 0.6, z1: z + 0.6 }, F + 1.2);
    pods.push({ x: x + 1.5, z });
  }
  hWall(608, 960, 1030);
  sign('STUDY LOUNGE', PY(608) + 0.12, F + 2.7, PX(995), 1, 0, 2.2, { h: 0.3, bg: '#2f3b45', fg: '#ffffff', font: '600 58px Helvetica, Arial, sans-serif' });
  sofa(PY(660), PX(975), -Math.PI / 2, 2.2, '#3f5e6a'); armchair(PY(632), PX(1012), 0, '#8a3a2a'); armchair(PY(632), PX(940), Math.PI, '#c9a64a');
  table(PY(632), PX(975), 1.0, 1.0, '#8a6d4c', 0.45);

  // -- back wing: restrooms + elevators + stair, staff, Idea Forum, Financial Wellness Hub, study lounge,
  //    media viewing, newspapers and current periodicals, microforms
  hWall(375, 460, 640);
  const wc2 = block(512, 316, 630, 372);
  door(wc2, 'up', 532, 'WOMEN', { sw: 1.2 }); door(wc2, 'up', 576, 'MEN', { sw: 1.2 });
  const lift3d = door(wc2, 'right', 345, 'ELEVATORS', { lift: true, sw: 1.5, w: 1.1 });
  { const x = PY(316) - 0.15, z = PX(600); k.box(0.3, 0.9, 0.5, '#b7bcc0', x, F + 0.6, z); k.cyl(0.04, 0.04, 0.05, 6, '#5b6166', x - 0.1, F + 1.07, z); col.addCircle(x, z, 0.3, F + 1.05); }
  const staffB = block(462, 98, 650, 294); door(staffB, 'down', 600, 'STAFF ONLY', { sw: 1.7 });
  const r1221a = block(650, 142, 722, 182, '#e3ddd0'); door(r1221a, 'right', 162, null, { glass: true });
  sign('1221A · FINANCIAL WELLNESS HUB', r1221a.x0 + (r1221a.x1 - r1221a.x0) / 2, F + 2.7, r1221a.z0 - 0.02, 0, -1, 3.2, { h: 0.3, bg: '#2f3b45', fg: '#ffffff', font: '600 50px Helvetica, Arial, sans-serif' });
  const r1221 = block(650, 182, 722, 294, '#e3ddd0'); door(r1221, 'right', 250, null, { glass: true });
  for (let i = 0; i < 3; i++) k.box(1.6, 1.6, 0.06, '#a9bcc6', PY(200) + i * 2.6, F + 1.5, r1221.z0 - 0.04);
  sign('1221 · IDEA FORUM', r1221.x0 + (r1221.x1 - r1221.x0) / 2, F + 2.7, r1221.z0 - 0.02, 0, -1, 2.6, { h: 0.3, bg: '#e21833', fg: '#ffffff', font: '600 56px Helvetica, Arial, sans-serif' });
  const stB1 = block(462, 65, 516, 100, '#d8d0c0'); door(stB1, 'down', 490, 'STAIRS', { sw: 1.3 });
  const stB2 = block(885, 65, 940, 100, '#d8d0c0'); door(stB2, 'down', 912, 'STAIRS', { sw: 1.3 });
  // study lounge (back)
  for (const [mx, my, ry, hex] of [[745, 180, 0, '#3f5e6a'], [805, 180, 0, '#8a3a2a'], [745, 250, Math.PI, '#c9a64a'], [805, 250, Math.PI, '#3f5e6a']]) sofa(PY(my), PX(mx), ry + Math.PI / 2, 2.0, hex);
  for (const [mx, my] of [[775, 215], [775, 280]]) table(PY(my), PX(mx), 1.8, 1.0);
  person(PY(280) - 0.9, PX(775), Math.PI / 2, '#ffd200', true); chair(PY(280) - 0.9, PX(775), Math.PI / 2, '#3b4a5a');
  // media viewing: two big screens with sofas
  for (const mx of [770, 830]) { const z = PX(mx); k.box(0.12, 1.1, 1.9, '#141619', PY(306), F + 1.6, z); k.box(0.05, 0.95, 1.75, '#2c4a66', PY(306) + 0.07, F + 1.6, z); k.box(0.5, 0.6, 1.2, '#3b2f26', PY(306), F + 0.3, z); solid({ x0: PY(306) - 0.3, x1: PY(306) + 0.3, z0: z - 0.95, z1: z + 0.95 }, F + 2.2); sofa(PY(340), z, -Math.PI / 2, 2.0, '#2d4a6a'); }
  sign('MEDIA VIEWING', PY(372) - 0.3, F + 3.4, PX(800), -1, 0, 2.4, { h: 0.32, bg: '#2f3b45', fg: '#ffffff', font: '600 58px Helvetica, Arial, sans-serif' });
  // newspapers & current periodicals: slanted display shelving along the north wall
  for (const mx of [868, 900]) shelf(R(mx, 150, mx + 10, 292), 1.5, '#9aa0a6');
  sign('NEWSPAPERS · CURRENT PERIODICALS', PY(148), F + 2.5, PX(895), 1, 0, 3.4, { h: 0.3, bg: '#2f3b45', fg: '#ffffff', font: '600 48px Helvetica, Arial, sans-serif' });
  { const x = PY(300), z = PX(880); k.box(0.5, 1.2, 1.4, '#9aa0a6', x, F + 0.6, z); for (let i = 0; i < 5; i++) k.box(0.04, 0.5, 1.2, '#efeae0', x + 0.27, F + 0.5 + i * 0.12, z, 0, 0, -0.3); col.addCircle(x, z, 0.5, F + 1.2); }
  // microforms: reader desks along the west wall, cabinets, periodical shelves
  const readers = [];
  for (let mx = 535; mx < 700; mx += 34) { const x = PY(72) + 0.9, z = PX(mx); k.box(0.9, 0.05, 1.4, '#d9d3c7', x, F + 0.75, z); k.box(0.6, 0.6, 0.6, '#c8ccc8', x - 0.15, F + 1.08, z); k.box(0.04, 0.45, 0.5, '#2a3a44', x + 0.16, F + 1.12, z); chair(x + 0.75, z, -Math.PI / 2, '#5a3f6a'); solid({ x0: x - 0.45, x1: x + 0.45, z0: z - 0.7, z1: z + 0.7 }, F + 0.78); readers.push({ x: x + 1.2, z }); }
  for (const mx of [656, 688]) { const r = R(mx, 104, mx + 28, 116); box(k, r, F, F + 1.3, '#a9adb1'); solid(r, F + 1.3); for (let i = 0; i < 4; i++) k.box(0.02, 0.05, (r.z1 - r.z0) * 0.8, '#5b6166', r.x1 + 0.01, F + 0.25 + i * 0.3, (r.z0 + r.z1) / 2); }
  for (const my of [108, 128]) shelf(R(720, my, 860, my + 9), 1.7, '#9aa0a6');
  sign('MICROFORMS', PY(68), F + 3.0, PX(620), 1, 0, 2.2, { h: 0.32, bg: '#2f3b45', fg: '#ffffff', font: '600 58px Helvetica, Arial, sans-serif' });
  sign('CURRENT PERIODICALS', PY(68), F + 3.0, PX(790), 1, 0, 2.8, { h: 0.32, bg: '#2f3b45', fg: '#ffffff', font: '600 58px Helvetica, Arial, sans-serif' });

  // -- the vestibule: free shelf, flyer board, campus phone
  const vN = zPN + 0.6, vS = zPS - 0.6;
  const freeX = xW + 2.3;
  { // free shelf against the north wall (open shelving with whatever people left)
    const z = vN + 0.3;
    k.box(2.4, 0.05, 0.5, '#c4a57c', freeX, F + 0.05, z);
    for (let lv = 0; lv < 5; lv++) k.box(2.4, 0.04, 0.5, '#c4a57c', freeX, F + 0.1 + lv * 0.42, z);
    for (const sd of [-1, 1]) k.box(0.05, 1.85, 0.5, '#a88a62', freeX + sd * 1.2, F + 0.92, z);
    k.box(2.4, 1.85, 0.03, '#a88a62', freeX, F + 0.92, z - 0.24);
    for (let lv = 0; lv < 4; lv++) for (let i = 0; i < 5; i++) {
      if (rand() < 0.3) continue;
      const x = freeX - 1.0 + i * 0.48 + rand() * 0.1, y = F + 0.12 + lv * 0.42, kind = rand();
      if (kind < 0.4) k.box(0.32, 0.06 + rand() * 0.08, 0.24, BOOKS[Math.floor(rand() * BOOKS.length)], x, y + 0.06, z);
      else if (kind < 0.6) { k.cyl(0.05, 0.045, 0.12, 8, ['#f4f1ea', '#e21833', '#2d4a6a'][Math.floor(rand() * 3)], x, y + 0.06, z); }
      else if (kind < 0.8) k.box(0.28, 0.2, 0.2, '#b8956a', x, y + 0.1, z);
      else k.box(0.06, 0.3, 0.22, BOOKS[Math.floor(rand() * BOOKS.length)], x, y + 0.15, z, 0, 0, 0.25);
    }
    col.addSolid({ ring: [[freeX - 1.2, vN], [freeX + 1.2, vN], [freeX + 1.2, vN + 0.55], [freeX - 1.2, vN + 0.55]], holes: [], base: F, top: F + 1.85, bottomY: F - 1 });
    (sign('FREE SHELF · TAKE WHAT YOU NEED, LEAVE WHAT YOU DON\'T', freeX, F + 2.15, vN + 0.06, 0, 1, 2.6, { h: 0.26, bg: '#ffd200', fg: '#1a1a1a', font: '700 40px Helvetica, Arial, sans-serif' }));
  }
  { // flyer board on the south wall
    const z = zPS - 0.34, x = xW + 3.0;
    k.box(2.2, 1.3, 0.04, '#b08a5a', x, F + 1.55, z);
    for (let i = 0; i < 9; i++) k.box(0.32, 0.42, 0.01, ['#f4f1ea', '#ffd200', '#e21833', '#9fd0e0', '#c8e6a0'][i % 5], x - 0.8 + (i % 4) * 0.52 + rand() * 0.1, F + 1.85 - Math.floor(i / 4) * 0.5, z - 0.03, rand() * 0.2 - 0.1);
  }
  { const z = zPN + 0.36, x = xE - 1.6; k.box(0.3, 0.45, 0.12, '#2a2a2a', x, F + 1.35, z); k.box(0.08, 0.2, 0.06, '#1a1a1a', x - 0.06, F + 1.42, z + 0.08); }
  sign('McKELDIN LIBRARY · FLOOR 1', xW + 0.21, F + 3.75, zC, -1, 0, 4.2, { h: 0.42, bg: '#1f2f3a', fg: '#f4f0e8', font: '600 56px Georgia, serif' });
  sign('WELCOME TO McKELDIN LIBRARY', xW + 0.21, F + 3.75, zC, 1, 0, 4.4, { h: 0.42, bg: '#e21833', fg: '#ffffff', font: '700 54px Georgia, serif' });

  // ceiling light panels
  for (let x = xBack + 3; x < xE - 1; x += 6) for (let z = zN + 3; z < zS - 1; z += 6) if (H.contains(x, z)) k.box(1.2, 0.04, 1.2, '#fffdf3', x, CEIL - 0.03, z);

  // ---- meshes
  const extMesh = ext.mesh('mckeldin-exterior');
  const inMat = litMaterial({
    vertexColors: true, unlit: true, noShadow: true,
    albedo: 'vCol * (0.84 + 0.16 * max(n.y, 0.0) + 0.05 * n.x - 0.03 * n.z) * (0.97 + 0.05 * noiseT(vWorld.xz * 3.0))',
  });
  const inMesh = k.mesh('mckeldin-interior', false); inMesh.material = inMat; inMesh.receiveShadow = false;
  keepInside(inMesh.geometry, [main, pav]); // the floor plan only fits the footprint to about a metre
  const paneMat = litMaterial({ unlit: true, noShadow: true, albedo: 'mix(vec3(0.62, 0.74, 0.84), vec3(0.03, 0.05, 0.1), uNight)' });
  const paneMesh = panes.mesh('mckeldin-panes', false); paneMesh.material = paneMat; paneMesh.receiveShadow = false;
  const group = new THREE.Group(); group.name = 'mckeldin';
  group.add(extMesh, inMesh, paneMesh, ...signs);
  if (plazaMesh) group.add(plazaMesh);
  scene.add(group);

  // ---- things to do inside
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const FREE = ['a 2016 edition of an orgo textbook (someone highlighted every line)', 'a single, mysteriously clean sock', 'a stack of old Diamondbacks', 'a half-finished crossword', 'a Terps lanyard', 'a tote bag from a career fair', 'a box of 200 paper clips', 'a VHS tape with no label', 'a can of Old Bay', 'a calculus study guide from 2009', 'a phone charger that fits nothing you own', 'a mug that says WORLD\'S OKAYEST TA', 'a novel with someone\'s notes in the margins', 'a laminated map of campus from before Iribe existed', 'a plant cutting in a yogurt cup'];
  const FLYERS = ['A flyer for an a cappella audition. The tear-off tabs are all gone.', 'Lost: one AirPod. Reward: gratitude.', 'Free therapy dog visit Thursday in the lobby.', 'Quidditch club practice on the Mall. No brooms provided.', 'Tutoring: "I got an A in this class (eventually)."', 'A flyer for a flyer-making workshop.'];
  const spots = [];
  const spot = (x, z, label, use, r = 2.2, role) => spots.push({ x, z, y: F, r, label, use, role });
  spot(freeX, vN + 1.2, 'Check the free shelf', () => {
    if (Math.random() < 0.06) return { title: 'Free shelf', text: 'A tiny bronze Testudo figurine. Rare find. You feel luckier already.', bless: true };
    const item = pick(['note', 'pen', 'oldbay', 'candle', 'diamondback', 'apple', 'textbook', 'textbook']);
    return { title: 'Free shelf', text: `You grab ${pick(FREE)}. There's something useful underneath.`, item };
  }, 2.2, 'shelf');
  spot(xW + 3.0, vS - 1.0, 'Read the flyer board', () => ({ title: 'Flyer board', text: pick(FLYERS) }));
  spot(PY(440), PX(755), 'Check out a book', () => ({ title: 'Library Services Desk', text: pick(['The librarian scans your book: due in four weeks.', 'You check out three books. You will read one.', 'The librarian recommends a book you actually like.']), q: ['f-book', 'c-library'] }), 3);
  spot((qs.x0 + qs.x1) / 2, (qs.z0 + qs.z1) / 2, 'Lock in at a quiet carrel', () => ({ title: 'Quiet Study', text: pick(['Phone face down. You finally lock in.', 'Six hours pass. It is somehow 3 AM.', 'Total silence. You can hear the lights hum.']), q: ['s-night', 'c-library'] }), 3);
  spot((obs.x0 + obs.x1) / 2, (obs.z0 + obs.z1) / 2, 'Press the one button', () => ({ title: 'One Button Studio', text: pick(['You record a perfect take of your class presentation.', 'You hit the button. You forget everything you meant to say.']) }), 3);
  spot(PY(480), PX(585), 'Use a library computer', () => ({ title: 'Computers', text: pick(['You submit the assignment at 11:58 PM. Clutch.', 'You check ELMS. Three new announcements.', 'You print 40 pages of reading you will skim.']), q: ['c-library'] }), 4);
  for (const p of printers) spot(p.x, p.z, 'Print something', () => ({ title: 'Printer', text: pick(['Printer says PAPER JAM in tray 2. There is no tray 2.', 'Your essay prints perfectly. Suspicious.', 'You print it single-sided by accident.']) }), 1.8);
  spot(PY(545), PX(612), 'Browse Popular Reading', () => ({ title: 'Popular Reading & New Books', text: pick(['You find a new thriller and read the first chapter standing up.', 'A new cookbook: Old Bay is in every recipe.']), q: ['c-library'] }), 3);
  spot(cafe.x0 + 1.9, PX(852), 'Order at Footnotes', () => ({ title: 'Footnotes Café', text: pick(['Iced latte acquired. You can feel your GPA rising.', 'They spelled your name wrong on the cup. Iconic.', 'You buy a bagel and a cold brew. Breakfast of champions.']) + ' You get a second coffee to go.', boost: true, item: 'coffee' }), 2.6);
  for (const p of pods) spot(p.x, p.z, 'Take a nap', () => ({ title: 'Napping Pod', text: pick(['20-minute power nap. You wake up a new person.', 'You meant to nap for 20 minutes. It was 2 hours.', 'Someone\'s alarm goes off in the next pod. Not yours.']) }), 1.8);
  spot(PY(640), PX(975), 'Study in the lounge', () => ({ title: 'Study Lounge', text: pick(['You and your group take over the couches.', 'Pull an all-nighter on the lounge couch. The sun rises over the Mall.']), q: ['s-night', 'c-library'] }), 3);
  spot(PY(230), PX(775), 'Study in the back lounge', () => ({ title: 'Study Lounge', text: pick(['Quiet but not too quiet. Perfect.', 'You finish the reading. All of it.']), q: ['s-night', 'c-library'] }), 4);
  spot(PY(330), PX(800), 'Watch something in Media Viewing', () => ({ title: 'Media Viewing', text: pick(['You watch a film for class. You take zero notes.', 'You find a 1987 Terps basketball tape.']) }), 3);
  spot(PY(220), PX(880), 'Read The Diamondback', () => ({ title: 'Newspapers', text: pick(['The Diamondback: "Students report seeing a turtle on a jetpack over McKeldin."', 'The crossword is half done. You finish it.']) + ' You take a copy.', item: 'diamondback' }), 3, 'paper');
  for (const r of readers.slice(0, 3)) spot(r.x, r.z, 'Scroll through microfilm', () => ({ title: 'Microforms', text: pick(['A 1954 Diamondback: "New library to open on the Mall next year."', 'You scroll too fast and get seasick.', 'Old football scores. Maryland won that one.']) }), 1.6);
  spot(PY(230), r1221.z0 - 1.2, 'Peek into the Idea Forum', () => ({ title: '1221 Idea Forum', text: 'Someone is pitching a startup that is just Uber for Testudo offerings.' }), 2.5);
  spot(PY(162), r1221a.z0 - 1.2, 'Visit the Financial Wellness Hub', () => ({ title: 'Financial Wellness Hub', text: 'You learn what a Roth IRA is. You still don\'t have money for one.' }), 2.5);
  spot(PY(640), PX(505), 'Visit the Adaptive Technology Lab', () => ({ title: 'Adaptive Technology Lab', text: 'Screen readers, magnifiers and quiet workstations, open to everyone who needs them.' }), 3);
  const upstairs = () => ({ title: 'Upper floors', text: pick(['Floors 2 to 7 are not open yet. Coming soon.', 'The elevator dings, thinks about it, and stays on floor 1. (Upper floors coming soon.)']) });
  for (const d of [lift1d, lift2d, lift3d]) spot(d.x, d.z, 'Take the elevator up', upstairs, 1.8);
  spot(st2d.x, st2d.z, 'Take the stairs up', upstairs, 1.8);

  // ---- per-frame: welcome on entering, the security gates sometimes go off
  let wasIn = false, lastX = null, welcomed = false, beepCool = 0;
  const BEEPS = ['The gate goes off. Everyone looks up. It was your water bottle.', 'BEEP. You did not check out that book. You put it back, embarrassed.', 'BEEP BEEP. A librarian waves you through: "It does that sometimes."'];
  function tick(p, dt, ui) {
    const inside = !!col.hollowAt(p.x, p.z, p.y);
    if (inside && !wasIn && !welcomed) { welcomed = true; ui.toast('McKeldin Library', 'Floor 1. The free shelf is on your right. Upper floors are not open yet.'); }
    wasIn = inside;
    beepCool -= dt;
    if (inside && lastX != null && (lastX - gateX) * (p.x - gateX) < 0 && p.z > gateZ[4] - 1 && p.z < gateZ[0] + 1 && beepCool <= 0 && p.x < lastX) {
      beepCool = 8;
      if (Math.random() < 0.18) ui.toast('Security gate', pick(BEEPS));
    }
    lastX = inside ? p.x : null;
  }

  return { group, spots, tick, door: { x: xE + 1.5, z: zC }, inside: (p) => !!col.hollowAt(p.x, p.z, p.y), F };
}
