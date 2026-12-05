// Cars on the campus roads (OSM ways by name): right-hand lanes, keep their distance, slow and give way at
// junctions, stop for the player, and spawn and despawn out of sight. One instanced mesh.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { litMaterial, lin } from './gfx.js';

export const ROADS = new Set(['Campus Drive', 'Regents Drive', 'Stadium Drive', 'Baltimore Avenue', 'Paint Branch Drive',
  'Union Drive', 'Fieldhouse Drive', 'Valley Drive', 'Mowatt Lane', 'Knox Road', 'University Boulevard East']);
const LIMIT = { 'Baltimore Avenue': 13.4, 'University Boulevard East': 13.4 }; // 30 mph; campus roads 25 mph
const R = 260, MAX = 48, BASE = 26, CELL = 60;

// Divided roads come as two OSM ways of the same name a few metres apart. Driving on the right, the other
// carriageway is on your left, so each way runs one way: the direction that keeps its twin on the left.
// Returns 1 (as drawn), -1 (reversed) or 0 (two-way).
export function oneWay(way, twins) {
  const p = way.p, n = p.length / 2; if (n < 2) return 0;
  const k = Math.max(0, Math.floor(n / 2) - 1);
  const ax = p[k * 2] / 10, az = p[k * 2 + 1] / 10, bx = p[k * 2 + 2] / 10, bz = p[k * 2 + 3] / 10;
  const len = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / len, uz = (bz - az) / len, mx = (ax + bx) / 2, mz = (az + bz) / 2;
  let best = null;
  for (const o of twins) {
    if (o === way) continue;
    for (let i = 0; i + 3 < o.p.length; i += 2) {
      const cx = o.p[i] / 10, cz = o.p[i + 1] / 10, dx = o.p[i + 2] / 10 - cx, dz = o.p[i + 3] / 10 - cz, l = Math.hypot(dx, dz) || 1;
      if (Math.abs((dx * ux + dz * uz) / l) < 0.94) continue; // not parallel
      const t = ((mx - cx) * dx + (mz - cz) * dz) / (l * l); if (t < 0 || t > 1) continue; // beside it, not further along
      const qx = cx + dx * t - mx, qz = cz + dz * t - mz, d = Math.hypot(qx, qz);
      if (d < 5 || d > 40) continue;
      if (!best || d < best.d) best = { d, side: -qx * uz + qz * ux }; // >0: twin is to the right of a->b
    }
  }
  return best ? (best.side < 0 ? 1 : -1) : 0;
}

export function roadGraph(ways) {
  const id = new Map(), nx = [], nz = [], out = [];
  const node = (x, z) => { const k = x + ',' + z; let i = id.get(k); if (i === undefined) { i = nx.length; id.set(k, i); nx.push(x / 10); nz.push(z / 10); out.push([]); } return i; };
  const roads = ways.filter((w) => w.c === 'r' && !w.far && ROADS.has(w.n));
  const byName = new Map(); for (const w of roads) { if (!byName.has(w.n)) byName.set(w.n, []); byName.get(w.n).push(w); }
  let oneways = 0;
  for (const w of roads) {
    const dir = oneWay(w, byName.get(w.n)); if (dir) oneways++;
    const width = (w.w || 70) / 10, lim = LIMIT[w.n] || 11.2;
    let prev = -1;
    for (let k = 0; k < w.p.length; k += 2) {
      const i = node(w.p[k], w.p[k + 1]);
      if (prev >= 0 && prev !== i) {
        const lane = dir ? width / 4 : Math.min(1.8, width / 4); // one-way: drive the right-hand of its lanes
        if (dir >= 0) out[prev].push({ to: i, w: width, lane, lim, n: w.n });
        if (dir <= 0) out[i].push({ to: prev, w: width, lane, lim, n: w.n });
      }
      prev = i;
    }
  }
  return { nx, nz, out, oneways, ways: roads.length };
}

function carMesh() {
  const k = new Kit(), W = '#ffffff';
  k.box(1.8, 0.62, 4.5, W, 0, 0.6, 0); // body
  k.box(1.58, 0.58, 2.2, W, 0, 1.2, -0.25); // cabin, body colour
  k.box(1.62, 0.36, 1.86, '#2a3640', 0, 1.2, -0.25); // side windows
  k.box(1.4, 0.36, 2.24, '#2a3640', 0, 1.2, -0.25); // windscreen and rear window
  k.box(1.78, 0.16, 0.1, '#2a2a2a', 0, 0.36, 2.25).box(1.78, 0.16, 0.1, '#2a2a2a', 0, 0.36, -2.25); // bumpers
  for (const x of [-0.62, 0.62]) { k.box(0.34, 0.12, 0.05, '#fff2c0', x, 0.74, 2.26); k.box(0.36, 0.12, 0.05, '#d01010', x, 0.76, -2.26); }
  for (const x of [-0.82, 0.82]) for (const z of [-1.45, 1.4]) k.cyl(0.33, 0.33, 0.24, 10, '#1a1a1a', x, 0.33, z, 0, 0, Math.PI / 2);
  return k.mesh('car').geometry;
}

const COLORS = ['#f2f2f2', '#f2f2f2', '#1b1b1b', '#1b1b1b', '#8e949a', '#8e949a', '#5d636a', '#b5121b', '#24406e', '#6b7a5a', '#c8c1b0', '#7a1f2b'];

export function makeTraffic({ world, height, scene }) {
  const G = roadGraph(world.ways);
  const edges = [];
  G.out.forEach((list, a) => list.forEach((e) => edges.push({ a, e, x: (G.nx[a] + G.nx[e.to]) / 2, z: (G.nz[a] + G.nz[e.to]) / 2 })));
  const cells = new Map();
  for (const ed of edges) { const k = Math.floor(ed.x / CELL) + ',' + Math.floor(ed.z / CELL); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(ed); }
  const indeg = new Array(G.nx.length).fill(0); G.out.forEach((l) => l.forEach((e) => indeg[e.to]++));
  const junction = (i) => G.out[i].length + indeg[i] > 4; // three or more roads meet

  const mat = litMaterial({
    vertexColors: true,
    albedo: 'vCol.r > 0.99 && vCol.g > 0.99 && vCol.b > 0.99 ? vInst : vCol',
    emission: '(vCol.r > 0.99 && vCol.g > 0.8 && vCol.b < 0.7 ? vec3(2.2, 2.0, 1.5) : vCol.r > 0.5 && vCol.g < 0.02 ? vec3(1.4, 0.05, 0.03) : vec3(0.0)) * uNight',
  });
  const mesh = new THREE.InstancedMesh(carMesh(), mat, MAX);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true; mesh.name = 'traffic';
  scene.add(mesh);

  let seed = 77, density = 1;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const cars = [], pool = Array.from({ length: MAX }, () => ({}));
  const frustum = new THREE.Frustum(), PM = new THREE.Matrix4(), V3 = new THREE.Vector3();

  function setEdge(c, a, e) {
    c.a = a; c.e = e; c.b = e.to;
    const dx = G.nx[c.b] - G.nx[a], dz = G.nz[c.b] - G.nz[a];
    c.len = Math.hypot(dx, dz) || 1; c.ux = dx / c.len; c.uz = dz / c.len;
  }
  function pos(c) {
    c.x = G.nx[c.a] + c.ux * c.t - c.uz * c.e.lane; c.z = G.nz[c.a] + c.uz * c.t + c.ux * c.e.lane; // lane to the right
  }
  function nextEdge(c) {
    const opts = G.out[c.b].filter((e) => e.to !== c.a);
    if (opts.length) return opts[Math.floor(rnd() * opts.length)];
    return G.out[c.b].find((e) => e.to === c.a) || null; // dead end: turn round
  }

  function spawn(px, pz, camOK) {
    const cx = Math.floor(px / CELL), cz = Math.floor(pz / CELL), r = Math.ceil(R / CELL);
    const k = cx + Math.floor((rnd() * 2 - 1) * (r + 0.99)) + ',' + (cz + Math.floor((rnd() * 2 - 1) * (r + 0.99)));
    const list = cells.get(k); if (!list) return;
    const ed = list[Math.floor(rnd() * list.length)], c = pool.pop(); if (!c) return;
    setEdge(c, ed.a, ed.e); c.t = rnd() * c.len; pos(c);
    const d = Math.hypot(c.x - px, c.z - pz);
    V3.set(c.x, height(c.x, c.z) + 1, c.z);
    const hidden = !camOK || !frustum.containsPoint(V3);
    if (d > R || (d < 90 && !hidden) || d < 25 || cars.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < 14)) { pool.push(c); return; }
    c.v = c.e.lim * 0.8; c.yaw = Math.atan2(c.ux, c.uz);
    c.col = lin(COLORS[Math.floor(rnd() * COLORS.length)]);
    c.sl = 0.94 + rnd() * 0.12; c.sh = rnd() < 0.3 ? 1.16 : 1; // longer cars, taller SUVs
    cars.push(c);
  }

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), SC = new THREE.Vector3();
  function update(dt, px, pz, camera) {
    if (camera) { PM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(PM); }
    const want = Math.min(MAX, Math.round(BASE * density));
    for (let i = cars.length - 1; i >= 0; i--) {
      const c = cars[i], d = Math.hypot(c.x - px, c.z - pz);
      V3.set(c.x, height(c.x, c.z) + 1, c.z);
      const seen = camera && d < 160 && frustum.containsPoint(V3);
      if ((d > R + 40 || cars.length > want + 4 || c.gone) && !seen) { cars[i] = cars[cars.length - 1]; cars.pop(); c.gone = false; pool.push(c); }
    }
    for (let n = 0; n < 3 && cars.length < want; n++) spawn(px, pz, !!camera);

    for (const c of cars) {
      let target = c.e.lim;
      // the car ahead in this lane
      for (const o of cars) {
        if (o === c) continue;
        const rx = o.x - c.x, rz = o.z - c.z, ahead = rx * c.ux + rz * c.uz;
        if (ahead <= 0 || ahead > 30) continue;
        if (Math.abs(-rx * c.uz + rz * c.ux) > 1.6 || o.ux * c.ux + o.uz * c.uz < 0.3) continue;
        target = Math.min(target, Math.max(0, (ahead - 7) * 0.9), o.v + (ahead - 9) * 0.5);
      }
      // the player in the road
      { const rx = px - c.x, rz = pz - c.z, ahead = rx * c.ux + rz * c.uz;
        if (ahead > 0 && ahead < 22 && Math.abs(-rx * c.uz + rz * c.ux) < 2.2) target = Math.min(target, Math.max(0, (ahead - 5.5) * 0.8)); }
      // students crossing or lying in the road (only tracked near the player, where you'd see it)
      if (obstacles.length && Math.abs(c.x - px) < 80 && Math.abs(c.z - pz) < 80) for (const o of obstacles) {
        const rx = o.x - c.x, rz = o.z - c.z, ahead = rx * c.ux + rz * c.uz;
        if (ahead > 0 && ahead < 18 && Math.abs(-rx * c.uz + rz * c.ux) < 1.8) target = Math.min(target, Math.max(0, (ahead - 4.5) * 0.8));
      }
      // junctions: slow down, and wait while another car is crossing
      const toEnd = c.len - c.t;
      if (junction(c.b) && toEnd < 25) {
        target = Math.min(target, 4 + toEnd * 0.35);
        const bx = G.nx[c.b], bz = G.nz[c.b];
        const busy = cars.some((o) => o !== c && Math.hypot(o.x - bx, o.z - bz) < 8 && (o.ux * c.ux + o.uz * c.uz) < 0.7 && o.v > 0.5);
        if (busy && toEnd > 6) target = Math.min(target, Math.max(0, (toEnd - 8) * 0.6));
      }
      c.v += Math.max(-7 * dt, Math.min(2.5 * dt, target - c.v)); // brake harder than accelerate
      c.t += c.v * dt;
      let guard = 0;
      while (c.t > c.len && guard++ < 4) {
        const e = nextEdge(c); if (!e) { c.gone = true; c.t = c.len; break; }
        c.t -= c.len; setEdge(c, c.b, e);
      }
      pos(c);
    }
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      let d = Math.atan2(c.ux, c.uz) - c.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); c.yaw += d * Math.min(1, dt * 5);
      const fy = height(c.x + Math.sin(c.yaw) * 2, c.z + Math.cos(c.yaw) * 2), by = height(c.x - Math.sin(c.yaw) * 2, c.z - Math.cos(c.yaw) * 2);
      E.set(-Math.atan2(fy - by, 4), c.yaw, 0, 'YXZ'); Q.setFromEuler(E);
      P.set(c.x, (fy + by) / 2 + 0.02, c.z); SC.set(1, c.sh, c.sl);
      mesh.setMatrixAt(i, M.compose(P, Q, SC)); mesh.setColorAt(i, c.col);
    }
    mesh.count = cars.length;
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
  }

  let obstacles = [];
  return { update, mesh, graph: G, get count() { return cars.length; }, cars, setObstacles(list) { obstacles = list; }, setDensity(k) { density = { off: 0, low: 0.5, normal: 1, high: 1.5 }[k] ?? 1; } };
}
