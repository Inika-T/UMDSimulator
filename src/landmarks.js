// Hand-built landmark detail on top of the extruded map: Testudos, the Mall fountain, McKeldin (see mckeldin.js), cupolas,
// SECU Stadium's bowl, Ludwig Field's bleachers, the Circle of Failure, signs for buildings, bars and Greek houses.
import { stepLevel, DROP } from './mall-plan.js';
import * as THREE from 'three';
import { Kit, mat, signMaterial } from './kit.js';
import { decodeRing } from './data.js';
import { pip } from './buildings.js';
import { litMaterial, lin, PAL, U } from './gfx.js';
import { buildMcKeldin, plazaGeom } from './mckeldin.js';
import { buildSundial } from './sundial.js';

// SECU Stadium stands mapped as one solid block (980371045): replaced by the bowl. Three small unnamed outbuildings (980371039,
// 980371040, 1183444263) are mapped right on the stands' back wall, 7 to 10 m inside the bowl, so they are dropped too.
export const SKIP_IDS = new Set([980371045, 980371039, 980371040, 1183444263]);

const BRONZE = '#8a6a40', PATINA = '#6f9a80', GRANITE = '#a19c95', NOSE = '#cfa863', NOSE_EDGE = '#ad8a52'; // worn brass, fading into the bronze

function centroid(r) { let x = 0, z = 0; for (const p of r) { x += p[0]; z += p[1]; } return [x / r.length, z / r.length]; }
// the footprint edge whose outward normal faces (tx,tz) best, weighted by length
export function facingEdge(r, tx, tz) { return edgesByFacing(r, tx, tz)[0] || null; }
// every footprint edge (3 m or longer), best-facing first
function edgesByFacing(r, tx, tz) {
  const out = [];
  const [cx, cz] = centroid(r);
  for (let i = 0; i < r.length; i++) {
    const a = r[i], c = r[(i + 1) % r.length];
    const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz); if (L < 3) continue;
    let nx = dz / L, nz = -dx / L;
    const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
    if (pip(mx + nx * 0.1, mz + nz * 0.1, r)) { nx = -nx; nz = -nz; }
    const tdx = tx - mx, tdz = tz - mz, tl = Math.hypot(tdx, tdz) || 1;
    const score = (nx * tdx + nz * tdz) / tl * Math.min(L, 40) - Math.hypot(mx - tx, mz - tz) * 0.02;
    out.push({ score, mx, mz, nx, nz, L, ax: a[0], az: a[1], cx, cz });
  }
  return out.sort((a, b) => b.score - a.score);
}

function testudoKit(k, tan = false) {
  if (tan) { // the McKeldin Testudo: tan stone pedestal, stepped (wide footing, narrower die), as in the photos
    k.box(2.0, 0.2, 2.6, '#b8a88a', 0, 0.1, 0);
    k.box(1.5, 0.62, 2.1, '#c2b293', 0, 0.51, 0);
    k.box(1.62, 0.08, 2.22, '#b3a384', 0, 0.86, 0);
  } else {
  // granite plinth
  k.box(1.5, 0.9, 2.1, GRANITE, 0, 0.45, 0);
  k.box(1.7, 0.12, 2.3, '#7a7672', 0, 0.06, 0);
  }
  // shell with scute ridges
  k.sphere(0.72, BRONZE, 0, 1.0, 0, 1, 0.5, 1.28, 14, 10);
  k.sphere(0.5, PATINA, 0, 1.18, -0.05, 1, 0.42, 1.25, 10, 8);
  // scutes: a ring of raised plates around a centre row
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.sphere(0.22, i % 2 ? BRONZE : '#9c7a4a', Math.cos(a) * 0.48, 1.1, Math.sin(a) * 0.6, 1, 0.35, 1.1, 8, 5); }
  for (const z of [-0.35, 0, 0.35]) k.sphere(0.2, '#a5824f', 0, 1.33, z, 1, 0.3, 1, 8, 5);
  k.cyl(0.74, 0.76, 0.1, 16, '#4a3b26', 0, 0.95, 0, 0, 0, 0);
  // head and shiny nose (rubbed for luck)
  k.sphere(0.2, BRONZE, 0, 1.08, 0.98, 0.9, 0.8, 1.3, 10, 8);
  k.sphere(0.1, NOSE_EDGE, 0, 1.1, 1.19, 1, 0.9, 1, 10, 8); // rubbed halo between bronze and the shiny tip
  k.sphere(0.07, NOSE, 0, 1.1, 1.225, 1, 0.9, 1, 10, 8);
  // legs
  for (const [x, z] of [[-0.55, 0.55], [0.55, 0.55], [-0.55, -0.6], [0.55, -0.6]]) k.sphere(0.17, BRONZE, x, 0.95, z, 1.3, 0.6, 1);
  k.cone(0.1, 0.3, 6, BRONZE, 0, 0.95, -0.95, 0, -Math.PI / 2);
  return k;
}

function cupola(k, x, y, z, s = 1) {
  k.box(3.2 * s, 0.5 * s, 3.2 * s, PAL.trim, x, y + 0.25 * s, z);
  k.cyl(1.25 * s, 1.35 * s, 2.6 * s, 8, PAL.trim, x, y + 1.8 * s, z);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; k.box(0.5 * s, 1.5 * s, 0.08 * s, '#3c4650', x + Math.cos(a) * 1.28 * s, y + 1.9 * s, z + Math.sin(a) * 1.28 * s, -a + Math.PI / 2); }
  k.cyl(1.45 * s, 1.45 * s, 0.25 * s, 8, PAL.trim, x, y + 3.2 * s, z);
  k.add(new THREE.SphereGeometry(1.25 * s, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#5f7f74', mat(x, y + 3.3 * s, z));
  k.cyl(0.05 * s, 0.12 * s, 2.2 * s, 6, '#c9a64a', x, y + 5.4 * s, z);
}

const GREEK = { alpha: 'Α', beta: 'Β', gamma: 'Γ', delta: 'Δ', epsilon: 'Ε', zeta: 'Ζ', eta: 'Η', theta: 'Θ', iota: 'Ι', kappa: 'Κ', lambda: 'Λ', mu: 'Μ', nu: 'Ν', xi: 'Ξ', omicron: 'Ο', pi: 'Π', rho: 'Ρ', sigma: 'Σ', tau: 'Τ', upsilon: 'Υ', phi: 'Φ', chi: 'Χ', psi: 'Ψ', omega: 'Ω' };
export function greekLetters(name) {
  const words = name.toLowerCase().replace(/(fraternity|sorority) house/, '').trim().split(/\s+/);
  const letters = words.map((w) => GREEK[w]).filter(Boolean);
  return letters.length >= 2 ? letters.join('') : null;
}

function wallSign(scene, text, e, y, w, opts) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * (opts?.h || 160) / (opts?.w || 1024)), signMaterial(text, opts));
  m.position.set(e.mx + e.nx * 0.12, y, e.mz + e.nz * 0.12);
  m.rotation.y = Math.atan2(e.nx, e.nz);
  m.name = 'sign ' + text;
  scene.add(m);
  return m;
}
function monumentSign(k, scene, text, x, z, y, ry) {
  k.box(4.6, 1.1, 0.7, PAL.brick, x, y + 0.55, z, ry);
  k.box(4.9, 0.12, 0.85, PAL.trim, x, y + 1.15, z, ry);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.66), signMaterial(text, { bg: '#f4efe4', fg: '#2a2a2a', font: '600 70px Georgia, serif' }));
  m.position.set(x + Math.sin(ry) * 0.36, y + 0.58, z + Math.cos(ry) * 0.36); m.rotation.y = ry;
  scene.add(m);
}

// stepped bowl/bleacher surface shared by geometry and collision
function makeStands({ cx, cz, ax, az, halfL, halfW, outerR, base, heightAt, rows: rowsFn, seatColor, k, rise = 0.45 }) {
  // ax,az = unit long axis. Polar around (cx,cz). inner = rect (halfL x halfW), outer = outerR(theta)
  const N = 128;
  const innerR = (th) => {
    const dx = Math.cos(th), dz = Math.sin(th);
    const u = Math.abs(dx * ax + dz * az), v = Math.abs(-dx * az + dz * ax);
    return Math.min(u > 1e-4 ? halfL / u : 1e9, v > 1e-4 ? halfW / v : 1e9);
  };
  const prof = [];
  for (let i = 0; i <= N; i++) {
    const th = (i / N) * Math.PI * 2;
    const ri = innerR(th), ro = Math.max(ri + 6, outerR(th));
    const H = heightAt(th);
    const rows = Math.max(1, Math.floor(H / rise));
    prof.push({ th, ri, ro, rows });
  }
  if (k) {
    const pos = [], colA = [];
    const seat = seatColor.map(lin), concrete = lin('#b9b2a6'), aisle = lin('#9d968b');
    // quad a-b-c-d with an explicit wanted normal direction (wx, wy, wz): flip the winding when needed
    const pushQ = (a, b, c, d, col, w) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const q = nx * w[0] + ny * w[1] + nz * w[2] >= 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c];
      for (const p of q) { pos.push(...p); colA.push(col.r, col.g, col.b); }
    };
    for (let i = 0; i < N; i++) {
      const A = prof[i], B = prof[i + 1];
      const rows = Math.min(A.rows, B.rows);
      const isAisle = i % 8 === 0;
      const sect = Math.floor(i / 8) % seat.length;
      for (let r = 0; r < rows; r++) {
        const t0 = r / rows, t1 = (r + 1) / rows;
        const pa0 = A.ri + (A.ro - A.ri) * t0, pa1 = A.ri + (A.ro - A.ri) * t1, pb0 = B.ri + (B.ro - B.ri) * t0, pb1 = B.ri + (B.ro - B.ri) * t1;
        const y0 = base + r * rise, y1 = base + (r + 1) * rise;
        const P = (th, rr, y) => [cx + Math.cos(th) * rr, y, cz + Math.sin(th) * rr];
        const col = isAisle ? aisle : (r % 2 ? seat[sect] : seat[sect].clone().multiplyScalar(0.85));
        const inward = [-Math.cos(A.th), 0, -Math.sin(A.th)];
        // riser (faces the field) then tread
        pushQ(P(A.th, pa0, y0), P(A.th, pa0, y1), P(B.th, pb0, y1), P(B.th, pb0, y0), isAisle ? concrete : col.clone().multiplyScalar(0.72), inward);
        pushQ(P(A.th, pa0, y1), P(A.th, pa1, y1), P(B.th, pb1, y1), P(B.th, pb0, y1), col, [0, 1, 0]);
      }
      // back wall down to the ground outside
      const yt = base + rows * rise;
      const P = (th, rr, y) => [cx + Math.cos(th) * rr, y, cz + Math.sin(th) * rr];
      const outward = [Math.cos(A.th), 0, Math.sin(A.th)], inw = [-outward[0], 0, -outward[2]];
      pushQ(P(A.th, A.ro, yt), P(A.th, A.ro, base - 6), P(B.th, B.ro, base - 6), P(B.th, B.ro, yt), lin('#a39c90'), outward);
      pushQ(P(A.th, A.ro, yt + 1.1), P(A.th, A.ro, yt), P(B.th, B.ro, yt), P(B.th, B.ro, yt + 1.1), lin('#c8c1b4'), outward);
      pushQ(P(A.th, A.ro - 0.3, yt), P(A.th, A.ro - 0.3, yt + 1.1), P(B.th, B.ro - 0.3, yt + 1.1), P(B.th, B.ro - 0.3, yt), lin('#c8c1b4'), inw);
      pushQ(P(A.th, A.ro - 0.3, yt + 1.1), P(A.th, A.ro, yt + 1.1), P(B.th, B.ro, yt + 1.1), P(B.th, B.ro - 0.3, yt + 1.1), lin('#d2cbbe'), [0, 1, 0]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3));
    g.computeVertexNormals();
    k.parts.push(g);
  }
  // surface query: y of the stand under (x,z), or null
  function at(x, z) {
    const dx = x - cx, dz = z - cz, r = Math.hypot(dx, dz);
    let th = Math.atan2(dz, dx); if (th < 0) th += Math.PI * 2;
    const f = (th / (Math.PI * 2)) * N, i = Math.floor(f) % N, A = prof[i];
    if (r < A.ri || r > A.ro + 0.3) return null;
    const t = (r - A.ri) / (A.ro - A.ri);
    const row = Math.min(A.rows - 1, Math.floor(t * A.rows));
    return base + (row + 1) * rise;
  }
  function seats(n, rand) {
    const out = [];
    for (let s = 0; s < n * 3 && out.length < n; s++) {
      const i = Math.floor(rand() * N), A = prof[i];
      if (i % 8 === 0) continue;
      const row = Math.floor(rand() * A.rows * 0.85);
      const th = A.th + rand() * (Math.PI * 2 / N);
      const rr = A.ri + (A.ro - A.ri) * ((row + 0.55) / A.rows);
      out.push([cx + Math.cos(th) * rr, base + (row + 1) * rise, cz + Math.sin(th) * rr, th]);
    }
    return out;
  }
  return { at, seats, prof, maxR: Math.max(...prof.map((p) => p.ro)) };
}
// SECU Stadium: the field's centre and long axis, its size, and how far the bowl reaches in each direction (the stadium
// outline, less 5 m). Shared by the bowl here and the regrade under it (grades.js).
export function secuBowl(world) {
  const sec = world.stadiums.find((s) => /SECU/.test(s.n));
  const field = world.areas.find((a) => a.n === 'Capital One Field');
  if (!sec || !field) return null;
  const fr = decodeRing(field.p), [fx, fz] = centroid(fr);
  let lx = 1, lz = 0, len = 0;
  for (let i = 0; i < fr.length; i++) { const a = fr[i], c = fr[(i + 1) % fr.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l > len) { len = l; lx = (c[0] - a[0]) / l; lz = (c[1] - a[1]) / l; } }
  let wid = 0; for (const [x, z] of fr) wid = Math.max(wid, Math.abs(-(x - fx) * lz + (z - fz) * lx) * 2);
  const outline = decodeRing(sec.p);
  // Tyser Tower (west sideline) and the Football Team House (south end) are mapped over the outline: the stands stop at
  // their field-side walls instead of running through them
  const rings = [outline, ...[25215513, 23579497].map((id) => world.buildings.find((b) => b.id === id)).filter(Boolean).map((b) => decodeRing(b.p))];
  const outerR = (th) => { // ray from field centre to the outline (or a building in the way, if that comes first)
    const dx = Math.cos(th), dz = Math.sin(th); let best = 140;
    for (const ring of rings) for (let i = 0; i < ring.length; i++) {
      const a = ring[i], c = ring[(i + 1) % ring.length];
      const ex = c[0] - a[0], ez = c[1] - a[1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-6) continue;
      const t = ((a[0] - fx) * ez - (a[1] - fz) * ex) / den, u = ((a[0] - fx) * dz - (a[1] - fz) * dx) / den;
      if (t > 0 && u >= 0 && u <= 1) best = Math.min(best, t);
    }
    return best - 5;
  };
  // how high the stands rise at each direction (m above the field): tall along the sidelines, low at the south end
  // zone, and just a low rail at the open north end toward the team house
  const rake = (th) => {
    const along = Math.abs(Math.cos(th) * lx + Math.sin(th) * lz); // 1 at the end zones
    const northEnd = (Math.cos(th) * lx + Math.sin(th) * lz) * (lz < 0 ? 1 : -1) > 0.7;
    if (northEnd) return 2.0;
    return 6 + 20 * Math.pow(1 - along, 0.8);
  };
  return { fx, fz, lx, lz, len, wid, outerR, rake };
}
export const SECU_DROP = 0.12; // m: the ground under the field and stands sits this far below the field surface
export function buildLandmarks({ world, height, col, scene, buildingsById, specs = null }) {
  const k = new Kit();
  const out = { testudos: [], interact: [], stands: {} };
  const L = world.landmarks;
  const ring = (id) => { const b = buildingsById.get(id); return b ? decodeRing(b.p) : null; };
  const topOf = (id) => { const b = buildingsById.get(id); return b ? b.b / 100 + b.h / 10 : 0; };
  const baseOf = (id) => { const b = buildingsById.get(id); return b ? b.b / 100 : 0; };

  // ---- Testudos
  const tMesh = testudoKit(new Kit()).mesh('testudo'), tMeshTan = testudoKit(new Kit(), true).mesh('testudo');
  for (const t of world.testudos) {
    const plaza = /McKeldin/.test(t.n) ? plazaGeom(height) : null; // the McKeldin Testudo stands on the brick plaza
    const x = t.x / 10, z = plaza ? plaza.zC : t.z / 10;
    const y = plaza && x > plaza.x0 && x < plaza.x1 && Math.abs(z - plaza.zC) < plaza.hw ? plaza.Pz : height(x, z);
    const ry = plaza ? Math.PI / 2 : Math.atan2(-x, -z); // face the Mall
    const tm = /McKeldin/.test(t.n) ? tMeshTan : tMesh;
    const m = new THREE.Mesh(tm.geometry, tm.material);
    m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; m.name = t.n;
    scene.add(m);
    col.addCircle(x, z, 1.1, y + 0.9);
    const off = new THREE.Group(); off.position.set(x, y, z); off.rotation.y = ry; scene.add(off);
    const name = t.n.replace(/^Testudo \((.*)\)$/, '$1');
    const nose = new THREE.Vector3(Math.sin(ry) * 1.22, 1.1, Math.cos(ry) * 1.22).add(new THREE.Vector3(x, y, z));
    out.testudos.push({ name, x, z, y, ry, offerings: off, nose });
  }

  // ---- McKeldin Mall fountain (the ODK Fountain, 1997): five granite basins stepping down the Mall's slope from the
  // hedge planter by the sundial (west, uphill) to the brick plaza (east). Water spills over a dark tiled weir
  // between basins, with a granite pier on each side of every drop. Five tiers = ODK's five pillars.
  const fountainArea = world.areas.find((a) => /McKeldin Mall fountain/i.test(a.n || ''));
  if (fountainArea) {
    const r = decodeRing(fountainArea.p);
    const [cx, cz] = centroid(r);
    let lx = 0, lz = 0, len = 0;
    for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l > len) { len = l; lx = (c[0] - a[0]) / l; lz = (c[1] - a[1]) / l; } }
    // run the long axis downhill, so tier 0 is the top basin
    if (height(cx + lx * len / 2, cz + lz * len / 2) > height(cx - lx * len / 2, cz - lz * len / 2)) { lx = -lx; lz = -lz; }
    const ry = Math.atan2(lx, lz);
    const at = (u, v = 0) => [cx + lx * u - lz * v, cz + lz * u + lx * v]; // u along (downhill), v across
    const N = 5, wid = 4.0, rim = 0.6, tl = len / N, GR = '#cfc9be', TILE = '#1c2836';
    const box = (w, h, d, hex, u, y, v = 0) => { const [x, z] = at(u, v); k.box(w, h, d, hex, x, y, z, ry); };
    const tiers = [];
    for (let i = 0; i < N; i++) {
      const u0 = -len / 2 + i * tl, u1 = u0 + tl;
      // level water just above the highest ground in the basin so the lawn never shows through it
      // each basin sits against its own level landing (mall-plan.js)
      const top = stepLevel((u0 + u1) / 2), low = top - DROP;
      tiers.push({ u0, u1, waterY: top + 0.05, copeY: top + 0.35, floorY: top - 0.4, low: low - 0.15 });
    }
    // an uphill tier's water can't sit below the next one down
    for (let i = 1; i < N; i++) if (tiers[i].waterY > tiers[i - 1].waterY - 0.25) { const d = tiers[i].waterY - (tiers[i - 1].waterY - 0.25); for (const key of ['waterY', 'copeY', 'floorY']) tiers[i][key] -= d; }
    const waterMat = fountainWater(), fallMat = new THREE.MeshBasicMaterial({ color: 0xe6f2f4, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
    const falls = new THREE.Group(); falls.name = 'jets'; // main.js animates these
    tiers.forEach((t, i) => {
      const mid = (t.u0 + t.u1) / 2, wallH = t.copeY - t.low;
      // granite side walls with a coping on top, down to the ground on the low end
      for (const s of [-1, 1]) box(rim, wallH, tl, GR, mid, t.low + wallH / 2, s * (wid / 2 + rim / 2));
      box(wid, 0.4, tl, TILE, mid, t.floorY - 0.2); // dark tiled floor
      // the water's edges run a little way into the walls and over the lip, so no two faces share a plane (z-fighting)
      const w0 = t.u0 + (i === 0 ? -0.02 : 0.02), w1 = t.u1 + (i === N - 1 ? 0.02 : 0.05);
      const water = new THREE.Mesh(new THREE.BoxGeometry(wid + 0.04, 0.08, w1 - w0), waterMat);
      const [wx, wz] = at((w0 + w1) / 2); water.position.set(wx, t.waterY - 0.04, wz); water.rotation.y = ry; water.name = 'fountain-water'; scene.add(water);
      if (i === 0) box(wid + rim * 2, t.copeY - t.floorY + 0.4, rim, GR, t.u0 - rim / 2, (t.copeY + t.floorY - 0.4) / 2); // top end wall
      if (i === N - 1) box(wid + rim * 2, t.copeY - t.low, rim, GR, t.u1 + rim / 2, (t.copeY + t.low) / 2); // bottom end wall
      if (i < N - 1) {
        // weir: this basin's lip at its water level, a dark tiled drop face, and a sheet of water spilling over it
        const n = tiers[i + 1], drop = t.waterY - n.waterY;
        box(wid + 0.02, t.waterY - 0.04 - n.floorY, 0.35, GR, t.u1 - 0.18, (t.waterY - 0.04 + n.floorY) / 2); // just under the water
        box(wid - 0.1, drop - 0.05, 0.04, TILE, t.u1 + 0.02, n.waterY + (drop - 0.05) / 2);
        const sheet = new THREE.PlaneGeometry(wid - 0.2, drop + 0.05).translate(0, -(drop + 0.05) / 2, 0); // pivot on the lip
        const f = new THREE.Mesh(sheet, fallMat); const [fx, fz] = at(t.u1 + 0.1);
        f.position.set(fx, t.waterY + 0.02, fz); f.rotation.y = ry; falls.add(f);
        scene.add(fallFoam(at, t.u1 + 0.1, n.waterY, wid - 0.2, ry));
        // a square granite pier each side of the drop, with a cap
        for (const s of [-1, 1]) {
          const pTop = t.copeY + 0.75;
          box(0.75, pTop - n.low, 0.75, GR, t.u1, (pTop + n.low) / 2, s * (wid / 2 + rim / 2));
          box(0.9, 0.1, 0.9, '#e2ddd3', t.u1, pTop + 0.05, s * (wid / 2 + rim / 2));
          const [px, pz] = at(t.u1, s * (wid / 2 + rim / 2)); col.addCircle(px, pz, 0.45, pTop);
        }
      }
    });
    scene.add(falls);
    // hedge planter at the top, beside the sundial
    { const u = -len / 2 - 8.6, g = Math.min(...[-1, 1].map((s) => height(...at(u, s * 2.5)))), gt = Math.max(...[-4, 4].map((d) => height(...at(u + d)))) + 0.45;
      box(wid + 0.6, gt - g + 0.15, 8.4, GR, u, (gt + g - 0.15) / 2);
      box(wid, 0.9, 7.8, '#3f6a38', u, gt + 0.45);
      const [hx, hz] = at(u); col.addSolid({ ring: [at(u - 4.2, -2.6), at(u + 4.2, -2.6), at(u + 4.2, 2.6), at(u - 4.2, 2.6)], holes: [], base: g - 0.2, top: gt + 0.9, bottomY: g - 2 }); void hx; void hz; }
    const tierAt = (u) => tiers.find((t) => u >= t.u0 && u < t.u1) || null;
    // water surface over (x,z): the basin you're over, or null outside the fountain (the quests use this)
    const waterAt = (x, z) => { const dx = x - cx, dz = z - cz, u = dx * lx + dz * lz, v = -dx * lz + dz * lx; const t = Math.abs(u) < len / 2 && Math.abs(v) < wid / 2 ? tierAt(u) : null; return t ? t.waterY : null; };
    out.fountain = { cx, cz, lx, lz, len, wid, tiers, tierAt, waterAt, y: tiers[N - 1].floorY, waterY: tiers[N - 1].waterY, jets: falls };
    // walkable: rims and pier-side ledges at coping height, basin floors below the water (you can hop in)
    col.addSurface({ bb: [cx - len, cz - len, cx + len, cz + len], at: (x, z) => {
      const dx = x - cx, dz = z - cz, u = dx * lx + dz * lz, v = -dx * lz + dz * lx;
      if (Math.abs(u) > len / 2 + rim || Math.abs(v) > wid / 2 + rim) return null;
      const t = tierAt(Math.max(-len / 2, Math.min(len / 2 - 0.001, u)));
      if (Math.abs(u) > len / 2 || Math.abs(v) > wid / 2) return t.copeY;
      if (t !== tiers[N - 1] && u > t.u1 - 0.35) return t.waterY; // standing on a weir lip
      return t.floorY;
    } });
  }

  // ---- McKeldin Library: facade, portico, terrace and the walkable first floor
  out.mck = buildMcKeldin({ scene, col, height, testudo: out.testudos.find((t) => t.name === 'McKeldin') });
  if (out.mck) out.mckeldinDoor = out.mck.door;
  // ---- cupolas on Georgian landmarks
  for (const [key, s] of [['south', 1.1], ['vanmunching', 1.2], ['stamp', 0.9]]) {
    const id = L[key]?.id; const r = ring(id); if (!r) continue;
    if (specs?.byId.has(id)) continue; // a spec'd building gets its cupola from its spec (feature 'cupola')
    const [cx, cz] = centroid(r);
    cupola(k, cx, topOf(id) - 0.4, cz, s);
  }

  // ---- monument signs for the named landmarks (facing the nearest street or the Mall)
  const roads = world.ways.filter((w) => !w.far && (w.c === 'r' || w.c === 's' || w.c === 'm'));
  const nearestRoad = (x, z) => {
    let best = [x, z + 30], bd = Infinity;
    for (const w of roads) for (let i = 0; i + 3 < w.p.length; i += 2) {
      const ax = w.p[i] / 10, az = w.p[i + 1] / 10, bx = w.p[i + 2] / 10, bz = w.p[i + 3] / 10;
      const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; let t = l ? ((x - ax) * dx + (z - az) * dz) / l : 0; t = Math.max(0, Math.min(1, t));
      const px = ax + t * dx, pz = az + t * dz, d = (px - x) ** 2 + (pz - z) ** 2;
      if (d < bd) { bd = d; best = [px, pz]; }
    }
    return best;
  };
  const SIGNS = { stamp: 'Adele H. Stamp Student Union', y: 'Yahentamitsi Dining Hall', iribe: 'Iribe Center', clark: 'A. James Clark Hall', vanmunching: 'Van Munching Hall', south: 'South Campus Dining Hall', clarice: 'The Clarice', xfinity: 'Xfinity Center', y251: '251 North' };
  // where each sign looks for its front: Stamp's main entrance is the south front on Campus Drive (the portico),
  // South Campus Dining faces the Mall side; the rest face their nearest street
  const SIGN_TOWARD = { stamp: (cx) => [cx, -120], south: () => [0, 0], xfinity: (cx, cz) => [cx + 20, cz + 200] }; // Xfinity: the south front (its portico), not the blank side wall
  for (const [key, text] of Object.entries(SIGNS)) {
    const id = L[key]?.id; const r = ring(id); if (!r) continue;
    const [cx, cz] = centroid(r);
    const [tx, tz] = SIGN_TOWARD[key] ? SIGN_TOWARD[key](cx, cz) : nearestRoad(cx, cz);
    // best-facing edge first; if the spot in front of it is inside a wall (another building, a portico or stairs),
    // step further out, then try the next edge. A sign is only skipped if no edge has room.
    let spot = null;
    for (const e of edgesByFacing(r, tx, tz).slice(0, 6)) {
      if (e.score <= 0) break;
      for (const d of [7, 9, 11]) {
        const sx = e.mx + e.nx * d, sz = e.mz + e.nz * d, ix = e.mx + e.nx * (d - 4), iz = e.mz + e.nz * (d - 4);
        if (!col.solidAt(sx, sz) && !col.solidAt(ix, iz)) { spot = { e, sx, sz, ix, iz }; break; }
      }
      if (spot) break;
    }
    if (!spot) { console.warn(`[landmarks] no room for the ${text} sign`); continue; }
    const { e, sx, sz, ix, iz } = spot;
    if (key !== 'stamp') {
      monumentSign(k, scene, text, sx, sz, height(sx, sz), Math.atan2(e.nx, e.nz));
      col.addCircle(sx, sz, 1.2, height(sx, sz) + 1.2);
    }
    out.interact.push({ key, name: text, x: ix, z: iz, r: 9 });
  }

  // ---- the Mitchell Building (registrar and student IDs): a sign and a door to use
  {
    const b = world.buildings.find((x) => x.n === 'Mitchell Building');
    if (b) {
      const r = decodeRing(b.p), [cx, cz] = centroid(r), e = facingEdge(r, 0, 0);
      const sx = e.mx + e.nx * 6, sz = e.mz + e.nz * 6;
      if (!col.solidAt(sx, sz)) { monumentSign(k, scene, 'Mitchell Building', sx, sz, height(sx, sz), Math.atan2(e.nx, e.nz)); col.addCircle(sx, sz, 1.2, height(sx, sz) + 1.2); }
      out.interact.push({ key: 'mitchell', name: 'Mitchell Building', x: e.mx + e.nx * 3, z: e.mz + e.nz * 3, r: 9 });
      void cx; void cz;
    }
  }

  // ---- bars on Route 1: storefront signs that glow at night
  const BAR_SIGNS = { cornerstone: ['CORNERSTONE', '#1c1c1c', '#ffd27a'], turf: ["TERRAPIN'S TURF", '#7d1b1b', '#ffe9b0'], looneys: ["LOONEY'S PUB", '#14361f', '#f6e7b0'] };
  for (const [key, [text, bg, fg]] of Object.entries(BAR_SIGNS)) {
    const id = L[key]?.id; const r = ring(id); if (!r) continue;
    const [cx, cz] = centroid(r);
    const e = facingEdge(r, cx + 200, cz); // Route 1 is east of the bars
    if (key !== 'turf') { // (the Turf has its own white stucco front, bldg/custom/south-campus.js)
      wallSign(scene, text, e, baseOf(id) + 3.9, Math.min(9, e.L * 0.8), { bg, fg, font: '700 84px Georgia, serif', glow: true });
      // awning
      const ry = Math.atan2(e.nx, e.nz);
      k.box(Math.min(e.L * 0.8, 10), 0.12, 1.6, bg, e.mx + e.nx * 0.9, baseOf(id) + 3.2, e.mz + e.nz * 0.9, ry, -0.25);
    }
    out.interact.push({ key, name: text.replace(/(^\w|\s\w)/g, (m) => m), x: e.mx + e.nx * 2.5, z: e.mz + e.nz * 2.5, r: 7, bar: true });
  }

  // ---- Greek houses: letters over the door, facing their street
  for (const b of world.buildings) {
    if (!/(Fraternity|Sorority) House/.test(b.n || '')) continue;
    const letters = greekLetters(b.n); if (!letters) continue;
    const r = decodeRing(b.p);
    const [cx, cz] = centroid(r);
    const [tx, tz] = nearestRoad(cx, cz);
    const e = facingEdge(r, tx, tz);
    const y = b.b / 100 + Math.min(b.h / 10 - 2.5, 6.2);
    wallSign(scene, letters, e, y, 2.8, { bg: '#f7f3ea', fg: /Sorority/.test(b.n) ? '#8a2a4a' : '#1f3c6e', font: '700 110px "Times New Roman", serif', w: 512, h: 200 });
    // columns at the door: Greek houses love a portico
    const tx2 = -e.nz, tz2 = e.nx;
    for (const o of [-1.6, 1.6]) k.cyl(0.18, 0.2, 4.6, 10, PAL.trim, e.mx + tx2 * o + e.nx * 1.6, b.b / 100 + 2.3, e.mz + tz2 * o + e.nz * 1.6);
    k.box(4.4, 0.35, 2.2, PAL.trim, e.mx + e.nx * 1.0, b.b / 100 + 4.7, e.mz + e.nz * 1.0, Math.atan2(e.nx, e.nz));
    out.interact.push({ key: 'greek', name: b.n.replace(' House', ''), x: e.mx + e.nx * 3, z: e.mz + e.nz * 3, r: 6, greek: true });
  }

  // ---- Circle of Failure: a brick roundel by South Campus Dining Hall
  {
    const x = L.circle.x / 10, z = L.circle.z / 10, y = height(x, z);
    k.cyl(5.2, 5.2, 0.12, 40, '#9a6a55', x, y + 0.04, z);
    k.cyl(4.2, 4.2, 0.14, 40, '#b07a62', x, y + 0.05, z);
    k.cyl(3.0, 3.0, 0.16, 32, '#8f5a48', x, y + 0.06, z);
    k.cyl(1.6, 1.6, 0.18, 24, '#c4b8a6', x, y + 0.07, z);
    k.cyl(0.7, 0.7, 0.2, 20, '#3a2f2a', x, y + 0.08, z);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.box(0.18, 0.17, 1.2, '#efe6d6', x + Math.cos(a) * 2.3, y + 0.07, z + Math.sin(a) * 2.3, -a + Math.PI / 2); }
    out.circle = { x, z, y, r: 5.2 };
  }

  // ---- SECU Stadium bowl
  {
    const bowl = secuBowl(world);
    if (bowl) {
      const { fx, fz, lx, lz, len, wid, outerR, rake: heightAt } = bowl;
      const base = height(fx, fz) + SECU_DROP; // (the ground inside the bowl is regraded SECU_DROP below the field: grades.js)
      const st = makeStands({ cx: fx, cz: fz, ax: lx, az: lz, halfL: len / 2 + 9, halfW: wid / 2 + 7, outerR, base, heightAt, seatColor: ['#b8202e', '#b8202e', '#e8e4da', '#b8202e', '#d9b02a'], k });
      col.addSurface({ bb: [fx - 160, fz - 160, fx + 160, fz + 160], at: (x, z) => {
        const y = st.at(x, z); if (y != null) return y;
        const dx = x - fx, dz = z - fz, u = dx * lx + dz * lz, v = -dx * lz + dz * lx;
        return Math.abs(u) < len / 2 + 9 && Math.abs(v) < wid / 2 + 7 ? base : null;
      } });
      // field paint: yard lines, end zones, the M at midfield
      const fieldK = new Kit();
      const fry = Math.atan2(lx, lz);
      fieldK.box(wid + 10, 0.06, len + 14, '#4f8a3a', fx, base + 0.03, fz, fry);
      for (let yd = -50; yd <= 50; yd += 5) fieldK.box(wid, 0.07, 0.2, '#f2f2ec', fx + lx * yd * 0.9144, base + 0.04, fz + lz * yd * 0.9144, fry);
      for (const s of [-1, 1]) fieldK.box(wid, 0.07, 9.1, '#b8202e', fx + lx * s * 54.85, base + 0.04, fz + lz * s * 54.85, fry);
      fieldK.cyl(6, 6, 0.08, 24, '#ffd200', fx, base + 0.045, fz);
      fieldK.cyl(5, 5, 0.09, 24, '#b8202e', fx, base + 0.05, fz);
      for (const s of [-1, 1]) { // goalposts
        const gx = fx + lx * s * 60, gz = fz + lz * s * 60;
        fieldK.cyl(0.12, 0.12, 3, 8, '#ffd200', gx, base + 1.5, gz);
        fieldK.box(5.6, 0.18, 0.18, '#ffd200', gx, base + 3, gz, fry);
        for (const o of [-2.8, 2.8]) fieldK.cyl(0.08, 0.08, 6, 8, '#ffd200', gx - lz * o, base + 6, gz + lx * o);
      }
      const fm = fieldK.mesh('secu-field', false); fm.receiveShadow = true; scene.add(fm);
      // scoreboard at the south end
      const sbx = fx - lx * (len / 2 + 30) * (lz < 0 ? 1 : -1), sbz = fz - lz * (len / 2 + 30) * (lz < 0 ? 1 : -1);
      out.stands.secu = { st, cx: fx, cz: fz, lx, lz, len, wid, base, scoreboard: { x: sbx, z: sbz, ry: Math.atan2(fx - sbx, fz - sbz) } };

      // ---- the stadium is closed off: a wall along the back of the bowl, so nobody walks in under the seats
      // (the seats are only a surface). The way in is the student gate on the sideline facing campus: on game
      // days you scan in there and get a seat in the student section; on other days it's locked (game.js).
      const P = st.prof.slice(0, -1);
      const ringAt = (dr) => P.map((p) => [fx + Math.cos(p.th) * (p.ro + dr), fz + Math.sin(p.th) * (p.ro + dr)]);
      col.addSolid({ ring: ringAt(0.4), holes: [ringAt(-0.9).reverse()], top: base + 40, base, bottomY: base - 10, id: 'secu-wall' });
      const angOf = (x, z) => { let a = Math.atan2(z - fz, x - fx); if (a < 0) a += Math.PI * 2; return a; };
      const profAt = (th) => st.prof[Math.floor((th / (Math.PI * 2)) * (st.prof.length - 1)) % (st.prof.length - 1)];
      // student section: the middle of the sideline nearest campus (the side whose normal points toward the Mall)
      // (never the Tyser Tower side: the stands stop at the tower there, so the gate would open onto its wall)
      const tyser = buildingsById.get(25215513), tc = tyser && centroid(decodeRing(tyser.p));
      const side = tc ? ((-lz * (tc[0] - fx) + lx * (tc[1] - fz)) > 0 ? -1 : 1) : (-lz * (0 - fx) + lx * (0 - fz)) > 0 ? 1 : -1;
      const studentTh = angOf(fx - lz * side, fz + lx * side);
      const SECTION = 0.42; // radians either side of the middle
      const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
      const sp = profAt(studentTh);
      const seatR = sp.ri + (sp.ro - sp.ri) * 0.3, gateR = sp.ro + 4;
      const seat = { x: fx + Math.cos(studentTh) * seatR, z: fz + Math.sin(studentTh) * seatR };
      seat.y = st.at(seat.x, seat.z) ?? base; seat.ry = Math.atan2(fx - seat.x, fz - seat.z); // facing the field
      const gate = { x: fx + Math.cos(studentTh) * gateR, z: fz + Math.sin(studentTh) * gateR };
      monumentSign(k, scene, 'Student Entrance', gate.x + Math.cos(studentTh) * 2, gate.z + Math.sin(studentTh) * 2, height(gate.x, gate.z), Math.atan2(Math.cos(studentTh), Math.sin(studentTh)));
      col.addCircle(gate.x + Math.cos(studentTh) * 2, gate.z + Math.sin(studentTh) * 2, 1.2, height(gate.x, gate.z) + 1.2);
      out.interact.push({ key: 'secu', name: 'SECU Stadium student gate', x: gate.x, z: gate.z, r: 6 });
      Object.assign(out.stands.secu, {
        seat, gate, studentTh,
        inBowl: (x, z) => { const r = Math.hypot(x - fx, z - fz); return r < profAt(angOf(x, z)).ro + 0.4; },
        inStudent: (x, z) => angDiff(angOf(x, z), studentTh) < SECTION,
        onField: (x, z) => { const dx = x - fx, dz = z - fz, u = dx * lx + dz * lz, v = -dx * lz + dz * lx; return Math.abs(u) < len / 2 + 5 && Math.abs(v) < wid / 2 + 2; },
      });
    }
  }
  // ---- Ludwig Field bleachers
  {
    const pitch = world.areas.filter((a) => a.t === 'pitch').map((a) => ({ a, r: decodeRing(a.p) })).find(({ r }) => { const [x, z] = centroid(r); return Math.hypot(x - world.landmarks.ludwig.x / 10, z - world.landmarks.ludwig.z / 10) < 60; });
    if (pitch) {
      const fr = pitch.r, [fx, fz] = centroid(fr);
      let lx = 1, lz = 0, len = 0;
      for (let i = 0; i < fr.length; i++) { const a = fr[i], c = fr[(i + 1) % fr.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l > len) { len = l; lx = (c[0] - a[0]) / l; lz = (c[1] - a[1]) / l; } }
      let wid = 0; for (const [x, z] of fr) wid = Math.max(wid, Math.abs(-(x - fx) * lz + (z - fz) * lx) * 2);
      const base = height(fx, fz);
      const halfL = len / 2 + 14, halfW = wid / 2 + 13;
      const outerR = (th) => {
        const dx = Math.cos(th), dz = Math.sin(th), u = Math.abs(dx * lx + dz * lz), v = Math.abs(-dx * lz + dz * lx);
        return Math.min(u > 1e-4 ? halfL / u : 1e9, v > 1e-4 ? halfW / v : 1e9) + 9;
      };
      const heightAt = (th) => { const along = Math.abs(Math.cos(th) * lx + Math.sin(th) * lz); return along > 0.45 ? 0.2 : 4.5; };
      const st = makeStands({ cx: fx, cz: fz, ax: lx, az: lz, halfL, halfW, outerR, base, heightAt, seatColor: ['#9aa1a6', '#b8202e'], k });
      col.addSurface({ bb: [fx - 120, fz - 120, fx + 120, fz + 120], at: (x, z) => st.at(x, z) });
      const fk = new Kit();
      const fry = Math.atan2(lx, lz);
      fk.box(0.15, 0.06, len, '#f2f2ec', fx, base + 0.04, fz, fry);
      for (const s of [-1, 1]) { const gx = fx + lx * s * (len / 2 - 0.5), gz = fz + lz * s * (len / 2 - 0.5); fk.box(7.3, 0.12, 0.12, '#f2f2ec', gx, base + 2.44, gz, fry); for (const o of [-3.65, 3.65]) fk.cyl(0.06, 0.06, 2.44, 6, '#f2f2ec', gx - lz * o, base + 1.22, gz + lx * o); }
      fk.cyl(9.15, 9.15, 0.05, 32, '#f2f2ec', fx, base + 0.03, fz); fk.cyl(9.0, 9.0, 0.06, 32, '#5e9a45', fx, base + 0.035, fz);
      scene.add(fk.mesh('ludwig-lines', false));
      // a small scoreboard past the west end of the pitch, facing the field
      const ex = lx < 0 ? -1 : 1, sbx = fx - lx * ex * (halfL + 14), sbz = fz - lz * ex * (halfL + 14);
      out.stands.ludwig = { st, cx: fx, cz: fz, lx, lz, len, wid, base, scoreboard: { x: sbx, z: sbz, ry: Math.atan2(fx - sbx, fz - sbz) } };
    }
  }

  const m = k.mesh('landmarks'); if (m) scene.add(m);
  out.sundial = buildSundial({ height, col, scene });
  return out;
}

let _water = null;
// the ODK fountain's basins are lined with dark tile: deeper navy water with less sky in it
let _fwater = null;
// where a fall lands: a band of churned foam on the lower basin and small bubbles that swell, bob up and pop
function fallFoam(at, u, y, width, ry) {
  const g = new THREE.Group(); g.name = 'fall-foam';
  const uniforms = { uTime: U.uTime, uNight: U.uNight };
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(width, 0.7).rotateX(-Math.PI / 2).translate(0, 0, 0.3), new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float uTime, uNight; varying vec2 vUv;
      void main() {
        float churn = sin(vUv.x * 61.0 + uTime * 7.0) * sin(vUv.y * 17.0 - uTime * 9.0) + sin(vUv.x * 23.0 - uTime * 4.0 + vUv.y * 11.0);
        float a = smoothstep(0.0, 1.0, vUv.y) * (0.35 + 0.2 * churn); // strongest against the drop
        gl_FragColor = vec4(vec3(0.86, 0.93, 0.95) * mix(1.0, 0.4, uNight), clamp(a, 0.0, 0.75));
      }`,
  }));
  const [fx, fz] = at(u); foam.position.set(fx, y + 0.012, fz); foam.rotation.y = ry; g.add(foam);
  const N = 70, pos = new Float32Array(N * 3), rnd = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const near = Math.random() ** 2, [x, z] = at(u + 0.05 + near * 0.75, (Math.random() - 0.5) * width);
    pos.set([x, y + 0.02, z], i * 3);
    rnd.set([Math.random(), 1.2 + Math.random() * 1.6, 0.05 + Math.random() * 0.07], i * 3); // phase, rate, size
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 3));
  g.add(new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float uTime; attribute vec3 aRnd; varying float vAge;
      void main() {
        vAge = fract(uTime * aRnd.y + aRnd.x);
        vec3 p = position; p.y += sin(vAge * 3.14159) * 0.07;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = aRnd.z * (0.4 + vAge) * 420.0 / max(-mv.z, 0.5);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uNight; varying float vAge;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        if (r > 1.0) discard;
        float a = (0.35 + 0.55 * smoothstep(0.45, 0.85, r)) * (1.0 - vAge * vAge); // a bright-rimmed bubble that pops
        gl_FragColor = vec4(vec3(0.93, 0.97, 1.0) * mix(1.0, 0.4, uNight), a);
      }`,
  })));
  return g;
}

function fountainWater() {
  if (_fwater) return _fwater;
  _fwater = litMaterial({
    fPre: /* glsl */ `
      vec3 v = normalize(uCamPos - vWorld);
      float rip = fbm2(vWorld.xz * 2.4 + uTime * 0.8) - 0.5;
      float fres = pow(1.0 - max(dot(v, vec3(0.0, 1.0, 0.0)), 0.0), 4.0);
      vec3 deep = vec3(0.035, 0.07, 0.12);
      vec3 sky = horizonColor(reflect(-v, vec3(0.0, 1.0, 0.0))) * 0.75;
      vec3 wcol = mix(deep, sky, clamp(fres * 0.7 + rip * 0.2 + 0.08, 0.0, 1.0));`,
    albedo: 'wcol', unlit: true,
  });
  return _fwater;
}
export function waterMaterial() {
  if (_water) return _water;
  _water = litMaterial({
    fPre: /* glsl */ `
      vec3 v = normalize(uCamPos - vWorld);
      float rip = fbm2(vWorld.xz * 2.0 + uTime * 0.6) - 0.5;
      float fres = pow(1.0 - max(dot(v, vec3(0.0, 1.0, 0.0)), 0.0), 3.0);
      vec3 deep = vec3(0.07, 0.17, 0.2);
      vec3 sky = horizonColor(reflect(-v, vec3(0.0, 1.0, 0.0))) * 0.9;
      vec3 wcol = mix(deep, sky, clamp(fres + rip * 0.25 + 0.25, 0.0, 1.0));`,
    albedo: 'wcol', unlit: true,
  });
  return _water;
}
