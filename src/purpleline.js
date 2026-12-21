// The Purple Line through campus, as it stands in late 2026: track laid and embedded in Campus Drive, overhead
// wires up, the Campus Drive–UMD and Baltimore Avenue–UMD stations built, test trains running, and the work zones
// of UMD's lane and sidewalk closure notice (Aug 2026 to Jan 2027) still out along the alignment.
import * as THREE from 'three';
import { SINK } from './walks.js';
import { Kit, signMaterial } from './kit.js';
import { litMaterial, lin, U } from './gfx.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

// Both tracks from OpenStreetMap (ways 740537321 and 740537323), clipped to the campus core and simplified to 25 cm.
// Packed like world ways: x, z in decimetres.
export const TRACKS = [
  [-11420,612,-9624,1103,-9510,1119,-9459,1113,-9409,1097,-9364,1069,-9330,1032,-9317,1006,-9218,708,-9125,393,-9086,288,-9008,110,-8963,25,-8910,-65,-8810,-220,-8748,-301,-8681,-377,-8596,-467,-8491,-570,-8318,-720,-8208,-804,-8087,-887,-7960,-965,-7851,-1026,-7747,-1074,-7618,-1128,-7495,-1170,-7221,-1243,-6970,-1285,-6682,-1313,-6043,-1336,-5591,-1344,-4524,-1346,-4045,-1375,-3328,-1478,-3183,-1505,-2968,-1538,-2571,-1593,-2160,-1667,-1906,-1687,-1522,-1695,-1189,-1715,-826,-1726,693,-1749,1060,-1748,1132,-1747,1212,-1738,1319,-1717,1383,-1698,1509,-1648,1736,-1533,1959,-1428,2111,-1351,2541,-1106,2662,-1042,2853,-927,2919,-882,2982,-825,3047,-749,3115,-659,3560,-3,3625,85,3663,130,3735,201,3767,228,3815,259,3921,310,3988,336,4907,675,5103,739,5219,771,5354,800,5481,818,6752,949,6926,971,7100,1017,7176,1045,7289,1101,7417,1179,7492,1233,7632,1354,7732,1454,7775,1503,8081,1906,8209,2054,8388,2216,8528,2319,8611,2371,8742,2441,8920,2526,10985,3395,11163,3477,11338,3563,11480,3649], // way 740537321
  [11437,3550,11313,3481,11036,3367,10921,3315,10204,3014,8895,2475,8683,2371,8602,2322,8441,2211,8316,2104,8243,2034,8131,1903,7871,1547,7794,1454,7662,1317,7509,1185,7423,1125,7270,1035,7190,997,7050,941,6972,917,6683,861,5571,775,5433,758,5286,745,5217,732,5106,704,4839,612,3976,289,3868,240,3834,219,3770,168,3700,99,3650,39,3596,-31,3353,-451,3280,-570,3213,-661,3034,-864,2981,-904,2848,-998,2715,-1076,2365,-1247,2071,-1409,1748,-1573,1540,-1693,1297,-1780,1201,-1804,1088,-1820,943,-1829,720,-1827,-1761,-1774,-1917,-1766,-2066,-1752,-2382,-1707,-3175,-1584,-3609,-1508,-3819,-1479,-4034,-1444,-4151,-1430,-4412,-1415,-4541,-1414,-5921,-1432,-6241,-1424,-6535,-1412,-6863,-1365,-7033,-1321,-7182,-1296,-7419,-1240,-7546,-1201,-7670,-1158,-7862,-1074,-7984,-1009,-8095,-939,-8251,-832,-8377,-735,-8610,-525,-8739,-384,-8828,-273,-8934,-117,-9004,9,-9082,168,-9135,293,-9169,390,-9349,968,-9365,1000,-9397,1040,-9438,1065,-9472,1076,-9509,1081,-9554,1080,-9643,1064,-11419,565], // way 740537323
];
// Wikipedia station coordinates, projected: side platforms on Campus Drive west of Library Lane (south of Cole Field
// House), and flanking Rossborough Lane just east of Baltimore Avenue.
export const STATIONS = [
  { name: 'Campus Drive–UMD', x: -341, z: -151 },
  { name: 'Baltimore Avenue–UMD', x: 455, z: 54 },
];
// Work zones on the closures UMD lists for 8/29/26 to 1/26/27, each a stretch of roadside (path) and a sideways
// offset to the closed sidewalk (+ is to the left of the path direction, looking along +z as south). The exact spot
// within each listed stretch is a placeholder.
export const ZONES = [
  { name: 'Campus Drive, Union Drive to the M', path: [[-205, -167], [-150, -169.5]], off: 6.5 },
  { name: 'Baltimore Avenue, Hotel Drive to Fraternity Row', path: [[399, 76], [380, 133]], off: 6 },
  { name: 'Campus Drive, Rossborough Lane to River Road', path: [[769, 101], [775, 125], [784, 154]], off: -9.5 },
];
export const GAUGE = 1.435, PLATFORM = { len: 60, w: 3.6, h: 0.36 };
const PURPLE = '#4a1769', CONCRETE = '#9b978f', STEEL = '#5d5b58', POLE = '#5a5e63';

export const unpack = (p) => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i] / 10, p[i + 1] / 10]); return o; };

// points every <= step metres along a polyline, with unit tangent (tx, tz) and left normal (nx, nz) = (-tz, tx)
export function sample(poly, step) {
  const out = [];
  for (let i = 0; i < poly.length - 1; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[i + 1], L = Math.sqrt((bx - ax) ** 2 + (bz - az) ** 2); if (L < 1e-6) continue;
    const n = Math.max(1, Math.ceil(L / step));
    for (let k = 0; k < n; k++) { const t = k / n; out.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, tx: (bx - ax) / L, tz: (bz - az) / L }); }
  }
  const [lx, lz] = poly.at(-1), last = out.at(-1); out.push({ x: lx, z: lz, tx: last.tx, tz: last.tz });
  for (let i = 1; i < out.length - 1; i++) { // smooth the tangent at the joints
    const a = out[i - 1], b = out[i + 1], dx = b.x - a.x, dz = b.z - a.z, L = Math.sqrt(dx * dx + dz * dz) || 1;
    out[i].tx = dx / L; out[i].tz = dz / L;
  }
  for (const s of out) { s.nx = -s.tz; s.nz = s.tx; }
  return out;
}
export function nearest(poly, x, z) {
  let best = null;
  for (let i = 0; i < poly.length - 1; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), px = ax + dx * t, pz = az + dz * t, d = Math.sqrt((x - px) ** 2 + (z - pz) ** 2);
    if (!best || d < best.d) { const L = Math.sqrt(L2); best = { x: px, z: pz, d, tx: dx / L, tz: dz / L }; }
  }
  return best;
}

export function buildPurpleLine({ scene, height, ground = height, col }) {
  const bed = (x, z) => Math.min(ground(x, z), height(x, z) - SINK); // the track lies in the roadway, which the bake carries along it
  const tracks = TRACKS.map(unpack), out = { tracks, meshes: [] };
  const add = (m) => { if (m) { scene.add(m); out.meshes.push(m); } return m; };

  // ---- track: a concrete slab with two rails, both following the ground
  const pos = [], colr = [];
  function ribbon(S, off, w, dy, hex) {
    const c = lin(hex);
    for (let i = 0; i < S.length - 1; i++) {
      const q = [S[i], S[i + 1]].flatMap((s) => [-1, 1].map((e) => { const o = off + e * w / 2, x = s.x + s.nx * o, z = s.z + s.nz * o; return [x, bed(x, z) + dy, z]; }));
      // q: a-left, a-right, b-left, b-right; wind so the face points up
      for (const v of [q[0], q[1], q[2], q[1], q[3], q[2]]) { pos.push(...v); colr.push(c.r, c.g, c.b); }
    }
  }
  for (const t of tracks) {
    const S = sample(t, 3);
    ribbon(S, 0, 2.9, 0.035, CONCRETE);
    for (const e of [-1, 1]) ribbon(S, e * (GAUGE / 2 + 0.035), 0.07, 0.05, STEEL);
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  tg.computeVertexNormals();
  const trackMat = litMaterial({ vertexColors: true, noSnow: true, albedo: 'vCol * (0.93 + 0.1 * noiseT(vWorld.xz * 1.5))' });
  trackMat.polygonOffset = true; trackMat.polygonOffsetFactor = -2; trackMat.polygonOffsetUnits = -2;
  const track = add(new THREE.Mesh(tg, trackMat)); track.receiveShadow = true; track.name = 'purple-line-track';

  // ---- overhead contact system: a centre pole with two arms where the tracks run side by side, side poles where
  // they split; contact and messenger wire over each track
  const k = new Kit(), wire = [], WIRE_Y = 5.6;
  const pole = (x, z, arms) => {
    const y = ground(x, z); k.cyl(0.13, 0.16, 7, 8, POLE, x, y + 3.5, z);
    for (const [ax, az] of arms) {
      const dx = ax - x, dz = az - z, L = Math.sqrt(dx * dx + dz * dz), ry = Math.atan2(dx, dz);
      k.box(0.07, 0.07, L, POLE, x + dx / 2, y + WIRE_Y + 0.9, z + dz / 2, ry);
      k.box(0.05, 0.9, 0.05, POLE, ax, y + WIRE_Y + 0.45, az); // dropper down to the contact wire
    }
    col?.addCircle(x, z, 0.2);
  };
  tracks.forEach((t, ti) => {
    const other = tracks[1 - ti];
    for (const s of sample(t, 45)) {
      const o = nearest(other, s.x, s.z), gap = o.d;
      if (gap > 2.5 && gap < 8) { if (ti === 0) pole((s.x + o.x) / 2, (s.z + o.z) / 2, [[s.x, s.z], [o.x, o.z]]); }
      else { const sg = gap >= 8 ? 1 : (s.nx * (o.x - s.x) + s.nz * (o.z - s.z) > 0 ? -1 : 1); pole(s.x + s.nx * 2.6 * sg, s.z + s.nz * 2.6 * sg, [[s.x, s.z]]); }
    }
    const S = sample(t, 6);
    for (let i = 0; i < S.length - 1; i++) for (const dy of [WIRE_Y, WIRE_Y + 0.9]) {
      const a = S[i], b = S[i + 1]; wire.push(a.x, ground(a.x, a.z) + dy, a.z, b.x, ground(b.x, b.z) + dy, b.z);
    }
  });
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
  const wires = add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x2a2a2c, transparent: true, opacity: 0.75 }))); wires.name = 'purple-line-wires';

  // ---- stations: two side platforms outside the tracks, each with two shelters and a name sign
  const signs = [];
  for (const st of STATIONS) {
    const near = tracks.map((t) => nearest(t, st.x, st.z));
    near.forEach((p, i) => {
      const q = near[1 - i], away = Math.sign((p.x - q.x) * -p.tz + (p.z - q.z) * p.tx) || 1; // which side of p is away from q
      const nx = -p.tz * away, nz = p.tx * away, o = GAUGE / 2 + 0.7 + PLATFORM.w / 2; // platform edge ~1.4 m from the track centre
      const cx = p.x + nx * o, cz = p.z + nz * o, ry = Math.atan2(p.tx, p.tz), y0 = ground(cx, cz) + PLATFORM.h;
      k.box(PLATFORM.w, PLATFORM.h + 1, PLATFORM.len, CONCRETE, cx, y0 - (PLATFORM.h + 1) / 2, cz, ry);
      k.box(0.6, 0.02, PLATFORM.len, '#e8c21c', cx - nx * (PLATFORM.w / 2 - 0.3), y0 + 0.01, cz - nz * (PLATFORM.w / 2 - 0.3), ry); // detectable warning strip
      for (const along of [-12, 12]) {
        const sx = cx + p.tx * along + nx * 0.6, sz = cz + p.tz * along + nz * 0.6;
        for (const [a, b] of [[-3.2, -0.9], [3.2, -0.9], [-3.2, 0.9], [3.2, 0.9]]) {
          const px = sx + p.tx * a + nx * b, pz = sz + p.tz * a + nz * b; k.box(0.1, 2.7, 0.1, '#3d3f44', px, y0 + 1.35, pz, ry); col?.addCircle(px, pz, 0.12);
        }
        k.box(2.6, 0.12, 7.2, '#e9e7e2', sx, y0 + 2.76, sz, ry);
        k.box(0.06, 0.3, 7.2, PURPLE, sx - nx * 1.33, y0 + 2.7, sz - nz * 1.33, ry);
        k.box(0.03, 1.9, 6.4, '#a7bfc6', sx + nx * 0.9, y0 + 1.3, sz + nz * 0.9, ry); // back glass
        k.box(0.5, 0.06, 4, '#6a6d72', sx + nx * 0.55, y0 + 0.5, sz + nz * 0.55, ry); // bench
      }
      // name sign hung under the roof of the first shelter, facing the track
      signs.push({ text: st.name, x: cx - p.tx * 12 - nx * 0.45, y: y0 + 2.45, z: cz - p.tz * 12 - nz * 0.45, ry: Math.atan2(-nx, -nz) });
      // the platform top is walkable
      const hl = PLATFORM.len / 2, hw = PLATFORM.w / 2, top = y0;
      col?.addSurface({ bb: [cx - hl, cz - hl, cx + hl, cz + hl], at: (x, z) => {
        const dx = x - cx, dz = z - cz; return Math.abs(dx * p.tx + dz * p.tz) <= hl && Math.abs(dx * nx + dz * nz) <= hw ? top : null;
      } });
    });
  }
  const signMesh = (list, w, h, mat, name) => {
    const gs = list.map((s) => { const g = new THREE.PlaneGeometry(w, h); g.rotateY(s.ry); g.translate(s.x, s.y, s.z); return g; });
    const m = add(new THREE.Mesh(mergeGeometries(gs), mat)); m.name = name;
  };
  for (const st of STATIONS) signMesh(signs.filter((s) => s.text === st.name), 3.2, 0.5, signMaterial(st.name, { bg: PURPLE, fg: '#ffffff', font: '600 64px Arial, sans-serif', glow: true }), 'purple-line-sign');

  // ---- work zones
  const glow = new Kit(), zoneSigns = [], pools = [], bands = [];
  for (const zn of ZONES) {
    const S = sample(zn.path, 1), at = (s, o) => ({ x: s.x + s.nx * o, z: s.z + s.nz * o });
    const ok = (p) => !col?.solidAt(p.x, p.z);
    // the fenced-off strip, from just inside the jersey walls to just past the fence, for keeping walkers out
    const sg = Math.sign(zn.off), lo = Math.min(zn.off, zn.off + sg * 1.4) - 0.7, hi = Math.max(zn.off, zn.off + sg * 1.4) + 0.7;
    const xs = S.map((q) => q.x), zs = S.map((q) => q.z);
    const pad = Math.max(Math.abs(lo), Math.abs(hi)) + 1;
    bands.push({ S, lo, hi, bb: [Math.min(...xs) - pad, Math.min(...zs) - pad, Math.max(...xs) + pad, Math.max(...zs) + pad] });
    S.forEach((s, i) => {
      const ry = Math.atan2(s.tx, s.tz), w = at(s, zn.off), f = at(s, zn.off + Math.sign(zn.off) * 1.4);
      if (i % 3 === 0 && i < S.length - 2 && ok(w)) { // jersey walls, 3 m each
        const y = ground(w.x, w.z), c = at(S[i + 1] || s, zn.off);
        k.box(0.6, 0.32, 2.95, '#bdb9b1', c.x, y + 0.16, c.z, ry); k.box(0.28, 0.5, 2.95, '#bdb9b1', c.x, y + 0.57, c.z, ry);
      }
      if (ok(w)) col?.addCircle(w.x, w.z, 0.4, ground(w.x, w.z) + 0.82);
      if (i % 2 === 0 && ok(f)) { // orange safety fence on posts
        const y = ground(f.x, f.z); k.box(0.04, 1.3, 0.04, '#3a3a3a', f.x, y + 0.65, f.z, ry);
        if (i < S.length - 2) { const g = at(S[i + 1], zn.off + Math.sign(zn.off) * 1.4); k.box(0.02, 1.1, 2.02, '#f26a1b', g.x, y + 0.65, g.z, ry); }
      }
    });
    // channelizer drums tapering in at both ends, cones along the wall, signs facing the oncoming side
    for (const [s, dir] of [[S[0], -1], [S.at(-1), 1]]) {
      for (let j = 1; j <= 5; j++) {
        const p = { x: s.x + s.tx * dir * j * 2.2 + s.nx * zn.off * (1 - j / 6), z: s.z + s.tz * dir * j * 2.2 + s.nz * zn.off * (1 - j / 6) };
        if (!ok(p)) continue; const y = ground(p.x, p.z);
        for (let b = 0; b < 4; b++) k.cyl(0.27, 0.29, 0.22, 10, b % 2 ? '#f4f1ea' : '#f26a1b', p.x, y + 0.11 + b * 0.22, p.z);
        k.cyl(0.4, 0.4, 0.06, 10, '#1c1c1c', p.x, y + 0.03, p.z);
      }
      const sp = { x: s.x + s.tx * dir * 14 + s.nx * zn.off, z: s.z + s.tz * dir * 14 + s.nz * zn.off };
      if (ok(sp)) {
        const y = ground(sp.x, sp.z), ry = Math.atan2(s.tx * dir, s.tz * dir);
        k.box(0.06, 2.1, 0.06, '#3a3a3a', sp.x, y + 1.05, sp.z, ry);
        k.box(1.1, 1.1, 0.03, '#f26a1b', sp.x, y + 2.0, sp.z, ry, 0, Math.PI / 4); // orange warning diamond
        zoneSigns.push({ text: 'ROAD WORK', bg: '#f26a1b', x: sp.x + s.tx * dir * 0.02, y: y + 2.0, z: sp.z + s.tz * dir * 0.02, ry });
        const sw = { x: sp.x - s.tx * dir * 6, z: sp.z - s.tz * dir * 6 }, y2 = ground(sw.x, sw.z);
        k.box(0.06, 1.4, 0.06, '#3a3a3a', sw.x, y2 + 0.7, sw.z, ry);
        zoneSigns.push({ text: 'SIDEWALK CLOSED', bg: '#f4f1ea', x: sw.x + s.tx * dir * 0.04, y: y2 + 1.25, z: sw.z + s.tz * dir * 0.04, ry });
      }
    }
    for (let i = 4; i < S.length - 4; i += 6) { const c = at(S[i], zn.off - Math.sign(zn.off) * 0.9); if (!ok(c)) continue; const y = ground(c.x, c.z);
      k.cone(0.17, 0.7, 10, '#f26a1b', c.x, y + 0.37, c.z); k.cyl(0.11, 0.13, 0.1, 10, '#f4f1ea', c.x, y + 0.42, c.z); k.box(0.38, 0.03, 0.38, '#1c1c1c', c.x, y + 0.015, c.z); }
    // a light tower and a gravel pile inside the closure
    const m = S[Math.floor(S.length / 2)], lt = at(m, zn.off + Math.sign(zn.off) * 3.2), gp = at(S[Math.floor(S.length / 4)], zn.off + Math.sign(zn.off) * 3);
    if (ok(lt)) {
      const y = ground(lt.x, lt.z), ry = Math.atan2(m.tx, m.tz);
      k.box(1.3, 0.9, 2.4, '#d8a21e', lt.x, y + 0.75, lt.z, ry); k.cyl(0.3, 0.3, 0.2, 10, '#1c1c1c', lt.x, y + 0.3, lt.z, ry, 0, Math.PI / 2);
      k.cyl(0.06, 0.08, 6, 6, '#8a8c8f', lt.x, y + 4.2, lt.z); k.box(1.5, 0.1, 0.1, '#3a3a3a', lt.x, y + 7.2, lt.z, ry + Math.PI / 2);
      for (const e of [-0.55, -0.2, 0.2, 0.55]) glow.box(0.34, 0.4, 0.14, '#ffffff', lt.x + m.tx * e, y + 7.5, lt.z + m.tz * e, ry + Math.PI / 2, -0.5);
      pools.push([at(m, zn.off + Math.sign(zn.off) * 0.5), 9]);
      col?.addCircle(lt.x, lt.z, 1.3, y + 1.2);
    }
    if (ok(gp)) { const y = ground(gp.x, gp.z); k.cyl(2.2, 2.4, 0.06, 14, '#6b5a45', gp.x, y + 0.03, gp.z); k.cone(1.5, 0.8, 12, '#8f8679', gp.x, y + 0.4, gp.z); }
  }
  for (const [text, bg, w, h] of [['ROAD WORK', '#f26a1b', 0.95, 0.32], ['SIDEWALK CLOSED', '#f4f1ea', 0.9, 0.45]]) {
    const list = zoneSigns.filter((s) => s.text === text);
    if (list.length) signMesh(list, w, h, signMaterial(text, { bg, fg: '#111111', font: '700 64px Arial, sans-serif', w: 512, h: Math.round(512 * h / w) }), 'work-zone-sign');
  }
  // is (x, z) inside a work zone's fenced strip?
  out.closedAt = (x, z) => {
    for (const b of bands) {
      if (x < b.bb[0] || x > b.bb[2] || z < b.bb[1] || z > b.bb[3]) continue;
      for (const q of b.S) {
        const dx = x - q.x, dz = z - q.z, along = dx * q.tx + dz * q.tz;
        if (Math.abs(along) > 0.6) continue;
        const lat = dx * q.nx + dz * q.nz; if (lat >= b.lo && lat <= b.hi) return true;
      }
    }
    return false;
  };
  add(k.mesh('purple-line'));
  const lamps = glow.mesh('work-lights', false);
  if (lamps) { lamps.material = litMaterial({ vertexColors: true, unlit: true, noShadow: true, albedo: 'mix(vec3(0.55, 0.56, 0.52), vec3(2.6, 2.5, 2.1), uNight)' }); add(lamps); }
  // the light the towers throw on the ground at night: an additive disc that hugs the terrain
  if (pools.length) {
    const gs = pools.map(([p, r]) => {
      const g = new THREE.CircleGeometry(r, 24); g.rotateX(-Math.PI / 2); const a = g.attributes.position;
      for (let i = 0; i < a.count; i++) { const x = a.getX(i) + p.x, z = a.getZ(i) + p.z; a.setXYZ(i, x, ground(x, z) + 0.08, z); }
      return g;
    });
    const pm = new THREE.ShaderMaterial({
      uniforms: { uNight: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uNight; varying vec2 vUv; void main() { float d = length(vUv - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.93, 0.75) * 0.6 * uNight * pow(max(1.0 - d, 0.0), 1.5), 1.0); }',
    });
    pm.uniforms.uNight = U.uNight; pm.polygonOffset = true; pm.polygonOffsetFactor = -4; pm.polygonOffsetUnits = -4;
    const pool = add(new THREE.Mesh(mergeGeometries(gs), pm)); pool.name = 'work-light-pools';
  }
  return out;
}
