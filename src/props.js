// Street furniture: instanced lamps, benches, bins, bike racks, parked e-scooters and bikes you can ride.
import * as THREE from 'three';
import { Kit, kitMaterial } from './kit.js';
import { litMaterial, PAL } from './gfx.js';

// Draw only the instances within R of the focus point; rebuilt every ~15 m of travel.
function nearInstanced(geo, material, list, name, R, shadow) {
  const im = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const mats = new Float32Array(list.length * 16);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  list.forEach(([x, y, z, ry], i) => { q.setFromAxisAngle(up, ry || 0); p.set(x, y, z); m.compose(p, q, s).toArray(mats, i * 16); });
  im.count = 0; im.castShadow = shadow; im.receiveShadow = true; im.frustumCulled = false; im.name = name;
  let lx = 1e9, lz = 1e9;
  im.updateNear = (px, pz, force) => {
    if (!force && Math.hypot(px - lx, pz - lz) < 15) return;
    lx = px; lz = pz;
    let n = 0; const r2 = R * R;
    for (let i = 0; i < list.length; i++) {
      const dx = list[i][0] - px, dz = list[i][2] - pz;
      if (dx * dx + dz * dz < r2) im.instanceMatrix.array.set(mats.subarray(i * 16, i * 16 + 16), (n++) * 16);
    }
    im.count = n; im.instanceMatrix.needsUpdate = true;
  };
  return im;
}

function instanced(kit, list, name, shadow = true) {
  const src = kit.mesh(name);
  const im = new THREE.InstancedMesh(src.geometry, kitMaterial(), Math.max(1, list.length));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  list.forEach(([x, y, z, ry], i) => { q.setFromAxisAngle(up, ry); p.set(x, y, z); m.compose(p, q, s); im.setMatrixAt(i, m); });
  im.count = list.length; im.castShadow = shadow; im.receiveShadow = true; im.name = name;
  im.computeBoundingSphere();
  return im;
}

export function buildProps({ world, height, col, scene }) {
  let seed = 4242;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const free = (x, z, r = 1.2) => !col.solidAt(x, z) && !col.solidAt(x + r, z) && !col.solidAt(x - r, z) && !col.solidAt(x, z + r) && !col.solidAt(x, z - r);
  // ---- roads (incl. service drives) and parking lots: nothing gets placed on them
  const RG = 20, roadGrid = new Map(), MAXM = 1; // MAXM: the widest margin any caller asks for
  for (const w of world.ways) {
    if (w.far || (w.c !== 'r' && w.c !== 's')) continue;
    const hw = w.w / 20; // half the road's width
    for (let i = 0; i + 3 < w.p.length; i += 2) {
      const seg = [w.p[i] / 10, w.p[i + 1] / 10, w.p[i + 2] / 10, w.p[i + 3] / 10, hw], r = hw + MAXM;
      for (let cx = Math.floor((Math.min(seg[0], seg[2]) - r) / RG); cx <= Math.floor((Math.max(seg[0], seg[2]) + r) / RG); cx++)
        for (let cz = Math.floor((Math.min(seg[1], seg[3]) - r) / RG); cz <= Math.floor((Math.max(seg[1], seg[3]) + r) / RG); cz++) {
          const k = cx + ',' + cz; if (!roadGrid.has(k)) roadGrid.set(k, []); roadGrid.get(k).push(seg);
        }
    }
  }
  const lots = world.areas.filter((a) => a.t === 'parking' && !a.far).map((a) => {
    const xs = [], zs = []; for (let i = 0; i < a.p.length; i += 2) { xs.push(a.p[i] / 10); zs.push(a.p[i + 1] / 10); }
    return { xs, zs, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
  });
  // on (or within margin m of) a road; lot: also count parking lots
  function onRoad(x, z, m = 0.3, lot = true) {
    for (const [ax, az, bx, bz, hw] of roadGrid.get(Math.floor(x / RG) + ',' + Math.floor(z / RG)) || []) {
      const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < hw + m) return true;
    }
    if (lot) for (const L of lots) {
      if (x < L.x0 || x > L.x1 || z < L.z0 || z > L.z1) continue;
      let inside = false;
      for (let i = 0, j = L.xs.length - 1; i < L.xs.length; j = i++)
        if ((L.zs[i] > z) !== (L.zs[j] > z) && x < ((L.xs[j] - L.xs[i]) * (z - L.zs[i])) / (L.zs[j] - L.zs[i]) + L.xs[i]) inside = !inside;
      if (inside) return true;
    }
    return false;
  }
  // street furniture: off roads (street lamps may stand in parking lots, everything else may not)
  const offRoad = (x, z, r) => !onRoad(x, z, r);
  const lampOK = (x, z) => !onRoad(x, z, 0.2, false);

  const lamps = [], benches = [], racks = [], bins = [], scooters = [], bikes = [];
  const lampKey = new Set();
  const addLamp = (x, z, ry) => { if (!lampOK(x, z)) return; const k = Math.floor(x / 24) + ',' + Math.floor(z / 24); if (lampKey.has(k)) return; lampKey.add(k); lamps.push([x, height(x, z), z, ry]); };
  for (const p of world.points) {
    const x = p.x / 10, z = p.z / 10;
    if (p.k === 'lamp') addLamp(x, z, 0);
    else if (p.k === 'bench' && free(x, z, 0.6) && offRoad(x, z, 0.9)) benches.push([x, height(x, z), z, rnd() * 6.28]);
    else if (p.k === 'rack' && free(x, z, 0.8) && offRoad(x, z, 1.0)) racks.push([x, height(x, z), z, rnd() * 6.28]);
    else if (p.k === 'bin' && free(x, z, 0.3) && offRoad(x, z, 0.4)) bins.push([x, height(x, z), z, 0]);
  }
  // lamps and benches along footpaths
  for (const w of world.ways) {
    if (w.far || !['f', 'm', 'r', 's'].includes(w.c)) continue;
    let acc = rnd() * 20;
    for (let i = 0; i + 3 < w.p.length; i += 2) {
      const ax = w.p[i] / 10, az = w.p[i + 1] / 10, bx = w.p[i + 2] / 10, bz = w.p[i + 3] / 10;
      const L = Math.hypot(bx - ax, bz - az); if (L < 0.5) continue;
      const nx = -(bz - az) / L, nz = (bx - ax) / L, ry = Math.atan2(nx, nz);
      for (let s = acc; s < L; s += 30) {
        const off = w.w / 20 + 0.9;
        const x = ax + ((bx - ax) * s) / L + nx * off, z = az + ((bz - az) * s) / L + nz * off;
        if (free(x, z, 0.8)) addLamp(x, z, ry);
        if (w.c !== 'r' && rnd() < 0.12) { const bxp = x + (bx - ax) / L * 4, bzp = z + (bz - az) / L * 4; if (free(bxp, bzp, 1) && offRoad(bxp, bzp, 0.9)) benches.push([bxp, height(bxp, bzp), bzp, ry + Math.PI]); }
      }
      acc = (acc - L % 30 + 30) % 30;
    }
  }

  // ---- rideable bikes and e-scooters: parked at and around bike racks, never on a road, service drive or parking lot
  const parkedAt = [];
  const roomy = (x, z) => free(x, z, 0.5) && !onRoad(x, z, 0.8) && parkedAt.every(([px, pz]) => (px - x) ** 2 + (pz - z) ** 2 > 1.0);
  const park = (list, x, z, ry) => { parkedAt.push([x, z]); list.push([x, height(x, z), z, ry]); };
  // a free spot 1.6 to 5 m from a rack
  const near = (cx, cz) => { for (let t = 0; t < 10; t++) { const a = rnd() * 6.28, d = 1.6 + rnd() * 3.4, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (roomy(x, z)) return [x, z]; } return null; };
  for (const [x, , z, ry] of racks) {
    // one in the rack's empty slot (local x = -0.8), facing along the rack's local +z
    const bx = x - 0.8 * Math.cos(ry), bz = z + 0.8 * Math.sin(ry);
    if (rnd() < 0.75 && roomy(bx, bz)) park(bikes, bx, bz, ry);
    if (rnd() < 0.3) { const q = near(x, z); if (q) park(bikes, q[0], q[1], ry + (rnd() - 0.5) * 0.6); }
    for (let n = rnd() < 0.5 ? 1 : 2; n > 0; n--) { const q = near(x, z); if (q) park(scooters, q[0], q[1], rnd() * 6.28); }
  }

  // ---- prototypes
  const lampK = new Kit();
  lampK.cyl(0.07, 0.1, 4.2, 8, '#2a2d30', 0, 2.1, 0);
  lampK.cyl(0.16, 0.2, 0.3, 8, '#2a2d30', 0, 0.15, 0);
  lampK.cyl(0.2, 0.13, 0.18, 8, '#2a2d30', 0, 4.28, 0);
  lampK.cone(0.22, 0.25, 8, '#2a2d30', 0, 4.95, 0);
  const lampIm = nearInstanced(lampK.mesh('lamp').geometry, kitMaterial(), lamps, 'lamps', 320, false);
  // glowing globes (warm at night)
  const globe = nearInstanced(new THREE.SphereGeometry(0.24, 8, 5), litMaterial({ unlit: true, noShadow: true, albedo: 'mix(vec3(0.85, 0.82, 0.74), vec3(1.6, 1.15, 0.6), uNight)' }), lamps.map(([x, y, z]) => [x, y + 4.62, z, 0]), 'lamp-globes', 420, false);

  const benchK = new Kit();
  for (const x of [-0.75, 0.75]) { benchK.box(0.08, 0.45, 0.5, '#2a2d30', x, 0.22, 0); benchK.box(0.08, 0.5, 0.06, '#2a2d30', x, 0.65, -0.24); }
  for (let i = 0; i < 4; i++) benchK.box(1.7, 0.05, 0.1, '#8a6040', 0, 0.47, -0.18 + i * 0.12);
  for (let i = 0; i < 3; i++) benchK.box(1.7, 0.09, 0.04, '#8a6040', 0, 0.62 + i * 0.13, -0.26);
  const binK = new Kit(); binK.cyl(0.28, 0.25, 0.9, 10, '#1d2a22', 0, 0.45, 0); binK.cyl(0.3, 0.3, 0.06, 10, '#2a2d30', 0, 0.92, 0);
  const rackK = new Kit();
  for (let i = 0; i < 5; i++) rackK.add(new THREE.TorusGeometry(0.4, 0.035, 5, 10, Math.PI), '#7a8086', null), rackK.parts[rackK.parts.length - 1].translate(-1.6 + i * 0.8, 0.45, 0);
  // a few parked bikes in each rack
  for (const i of [0, 2, 3]) { const x = -1.6 + i * 0.8; for (const z of [-0.5, 0.5]) rackK.add(new THREE.TorusGeometry(0.32, 0.03, 5, 14), '#1c1c1c', null), rackK.parts[rackK.parts.length - 1].rotateY(Math.PI / 2).translate(x, 0.34, z); rackK.box(0.05, 0.05, 0.9, ['#2d5a8a', '#b8202e', '#3f6a3c'][i % 3], x, 0.6, 0); }
  const scootK = new Kit();
  scootK.box(0.18, 0.06, 0.8, '#1c1c1c', 0, 0.12, 0);
  scootK.cyl(0.025, 0.025, 1.0, 8, '#e21833', 0, 0.62, 0.38, 0, -0.12);
  scootK.cyl(0.02, 0.02, 0.5, 8, '#1c1c1c', 0, 1.12, 0.44, 0, 0, Math.PI / 2);
  for (const z of [-0.36, 0.36]) scootK.add(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 12).rotateZ(Math.PI / 2), '#1c1c1c', null), scootK.parts[scootK.parts.length - 1].translate(0, 0.1, z);
  scootK.box(0.1, 0.1, 0.02, PAL.gold, 0, 1.0, 0.46);
  // same shape as the ridden bike in player.js
  const bikeK = new Kit();
  for (const z of [-0.52, 0.52]) bikeK.add(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 14).rotateZ(Math.PI / 2), '#1c1c1c', null), bikeK.parts[bikeK.parts.length - 1].translate(0, 0.34, z);
  bikeK.cyl(0.025, 0.025, 0.85, 6, PAL.red, 0, 0.62, 0, 0, Math.PI / 2 - 0.35);
  bikeK.cyl(0.025, 0.025, 0.6, 6, PAL.red, 0, 0.55, -0.28, 0, 0.45);
  bikeK.cyl(0.025, 0.025, 0.65, 6, PAL.red, 0, 0.62, 0.42, 0, -0.25);
  bikeK.box(0.12, 0.05, 0.22, '#1c1c1c', 0, 0.9, -0.2);
  bikeK.cyl(0.02, 0.02, 0.5, 6, '#9aa1a6', 0, 0.98, 0.48, 0, 0, Math.PI / 2);

  const scooterIm = instanced(scootK, scooters, 'scooters');
  const bikeIm = instanced(bikeK, bikes, 'bikes');
  const benchIm = nearInstanced(benchK.mesh('bench').geometry, kitMaterial(), benches, 'benches', 220, true);
  const binIm = nearInstanced(binK.mesh('bin').geometry, kitMaterial(), bins, 'bins', 160, false);
  const rackIm = nearInstanced(rackK.mesh('rack').geometry, kitMaterial(), racks, 'racks', 200, true);
  const nearSets = [lampIm, globe, benchIm, binIm, rackIm];
  scene.add(...nearSets, scooterIm, bikeIm);
  for (const [x, , z] of lamps) col.addCircle(x, z, 0.18);
  for (const [x, , z] of benches) col.addCircle(x, z, 0.5, height(x, z) + 0.5);
  for (const [x, , z] of bins) col.addCircle(x, z, 0.3);

  // parked rides (scooters, bikes): track which are taken so the parked one disappears while ridden
  const hide = new THREE.Matrix4().makeScale(0, 0, 0);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  const parked = (list, im, kind) => list.map(([x, y, z, ry], i) => ({ i, x, y, z, ry, kind, im, taken: false }));
  const scooterList = parked(scooters, scooterIm, 'scooter'), bikeList = parked(bikes, bikeIm, 'bike');
  // take (no x) or park at x, z facing ry
  function setRide(s, x, z, ry) {
    if (x === undefined) { s.im.setMatrixAt(s.i, hide); s.taken = true; }
    else { s.x = x; s.z = z; s.y = height(x, z); s.ry = ry; s.taken = false; q.setFromAxisAngle(up, ry); p.set(x, s.y, z); s.im.setMatrixAt(s.i, m4.compose(p, q, one)); }
    s.im.instanceMatrix.needsUpdate = true;
  }
  const update = (px, pz, force) => { for (const im of nearSets) im.updateNear(px, pz, force); };
  return { lamps: lamps.length, benches: benches.length, placed: { lamps, benches, racks, bins }, scooters: scooterList, bikes: bikeList, rides: { scooter: scooterList, bike: bikeList }, setRide, update };
}
