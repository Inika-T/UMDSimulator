// Shuttle-UM: three campus buses, evenly spaced, running a loop on the real roads between Stamp and the Iribe
// Center (about a minute apart), waiting at each stop for a while. You can board it at a stop (E while it's waiting) and get off at
// a later stop. The route follows the same OSM road graph the cars use (both directions allowed, so the loop always
// connects). Low-poly bus, a pole-and-sign at each stop.
import * as THREE from 'three';
import { Kit, signMaterial } from './kit.js';
import { roadGraph } from './traffic.js';
import { avatar } from './friends.js';

const SPEED = 11, DWELL = 10, LANE = 1.9, ACCEL = 2.2, BRAKE = 7; // 11 m/s is the 25 mph campus limit
const HOLD = 1.5, PASS = 5; // it waits HOLD s behind students in its lane, then rolls on for PASS s
export const BUS = { LEN: 10.7, W: 2.6, H: 3.3 }; // a 35 ft Gillig Low Floor

// today's battery-electric Shuttle-UM livery (bus 8526, photographed Oct 2026): Terps-red lower body, black window
// band all round, white roof with red battery pods, a white + yellow stripe under the windows that sweeps up at the
// back, black rear with the yellow block M, black front cap with an amber destination sign, silver wheels
const RED = '#a51e2a', BLACK = '#17191b', WHITE = '#f2efe8', YELLOW = '#f2c230';
// What you see from inside (the body is hidden on the bus you ride, so the windows are open to the campus): floor, side panels up to the window sill, window posts, ceiling with light strips, rows of paired
// seats, yellow grab poles and rails, the fare box, the driver at the wheel and a few passengers.
export const BUS_SEAT = { x: 0, y: 2.0, z: -1.2 }; // where your eyes are: standing in the aisle
function busInterior() {
  const k = new Kit(), L = BUS.LEN, W = BUS.W, h = L / 2, FL = 0.45, IW = W / 2 - 0.1;
  const PANEL = '#c9ccd0', DARK = '#26282c', SEAT = '#2c3038', POLE = '#f2c230';
  k.box(W - 0.2, 0.06, L - 0.5, '#3b3e44', 0, FL - 0.03, 0); // floor
  k.box(0.7, 0.012, L - 2.2, '#4a4e55', 0, FL + 0.006, -0.6); // aisle runner
  k.box(0.06, 0.014, 1.0, POLE, IW - 0.5, FL + 0.008, h - 1.4); // yellow line at the door step
  for (const sd of [-1, 1]) {
    k.box(0.05, 1.1, L - 0.7, PANEL, sd * IW, FL + 0.55, 0); // side panel up to the sill
    k.box(0.06, 0.25, L - 0.7, PANEL, sd * IW, 2.78, 0); // header above the windows
    for (let z = -h + 0.9; z < h - 0.6; z += 1.45) k.box(0.07, 1.2, 0.1, DARK, sd * IW, 2.1, z); // window posts
    k.cyl(0.018, 0.018, L - 2.6, 6, POLE, sd * 0.5, 2.55, -0.5, 0, Math.PI / 2); // overhead grab rail
    k.box(0.5, 0.03, L - 1.6, '#fff6dc', sd * 0.75, 2.86, -0.3); // light strip
  }
  k.box(W - 0.2, 0.05, L - 0.5, '#e6e4de', 0, 2.9, 0); // ceiling
  k.box(W - 0.2, 2.45, 0.05, PANEL, 0, FL + 1.22, -h + 0.62); // rear wall
  // seats in pairs each side of the aisle, facing forward; the door takes the front of the right side
  const seat = (x, z, w = 0.84) => {
    k.box(w, 0.1, 0.42, SEAT, x, FL + 0.42, z); k.box(w, 0.36, 0.06, '#1b1d21', x, FL + 0.2, z - 0.1); // cushion on its pedestal
    k.box(w, 0.58, 0.08, SEAT, x, FL + 0.78, z - 0.23); k.box(w, 0.1, 0.085, RED, x, FL + 1.0, z - 0.23); // back with a red band
    k.box(w * 0.5, 0.03, 0.05, POLE, x, FL + 1.09, z - 0.23); // grab handle
  };
  for (let z = -h + 1.25; z < h - 2.2; z += 0.86) { seat(-0.8, z); if (z < h - 3.3) seat(0.8, z); }
  for (let z = -h + 1.25; z < h - 2.2; z += 1.72) for (const sd of [-1, 1]) { if (sd > 0 && z > h - 3.3) continue; k.cyl(0.02, 0.02, 2.9 - FL, 6, POLE, sd * 0.38, (2.9 + FL) / 2, z - 0.23); } // floor-to-ceiling poles
  // the front: dashboard, wheel, driver's seat and partition, fare box
  k.box(W - 0.3, 0.55, 0.5, '#1c1e21', 0, FL + 0.75, h - 0.4);
  k.cyl(0.21, 0.21, 0.03, 14, '#111214', -0.72, FL + 1.12, h - 0.82, 0, 1.1); k.cyl(0.025, 0.025, 0.3, 6, '#111214', -0.72, FL + 1.0, h - 0.7, 0, 1.1);
  k.box(0.55, 0.1, 0.5, '#1b1d21', -0.72, FL + 0.5, h - 1.5); k.box(0.55, 0.75, 0.09, '#1b1d21', -0.72, FL + 0.9, h - 1.78);
  k.box(0.9, 1.5, 0.04, '#4a4e55', -0.76, FL + 0.95, h - 1.95); // partition behind the driver
  k.box(0.22, 0.95, 0.22, '#8a8f96', -0.1, FL + 0.48, h - 1.15); k.box(0.24, 0.08, 0.24, RED, -0.1, FL + 0.98, h - 1.15); // fare box
  // people: the driver, and a few riders in their seats
  const person = (x, z, outfit) => {
    const m = avatar(outfit,true);
    k.parts.push(m.geometry.translate(x,FL-.32,z));
  };
  person(-.72,h-1.5,{shirt:'#1c2b4a',skin:'#c68a63',hair:'#1d1611'});
  const z0 = -h + 1.25;
  for (const [x,row] of [[-.82,2],[.8,1],[.8,4],[-.8,6]]) person(x,z0+.86*row);
  const m = k.mesh('shuttle-um-inside', false); m.name = 'shuttle-um-inside';
  return m;
}
function busKit() {
  const k = new Kit(), L = BUS.LEN, W = BUS.W, h = L / 2; // nose toward +z
  // Flush, non-overlapping blocks: stacked body slabs, then trim and panels mounted on their outer faces.
  // Nothing cuts through another block or shares a visible plane, so there is no z-fighting.
  const BW = W - 0.06, X = BW / 2, D = 0.025, GLASS = '#26343c';
  const Y0 = 0.36, Y1 = 1.50, Y2 = 2.80, Y3 = 3.12; // lower red body, black window band, white roof
  const zEnd = h - 0.06;
  k.box(BW, Y1 - Y0, 2 * zEnd, RED, 0, (Y0 + Y1) / 2, 0);
  k.box(BW, Y2 - Y1, 2 * zEnd, BLACK, 0, (Y1 + Y2) / 2, 0);
  k.box(BW, Y3 - Y2, 2 * zEnd, WHITE, 0, (Y2 + Y3) / 2, 0);
  k.box(BW, Y1 - Y0, 0.03, RED, 0, (Y0 + Y1) / 2, h - 0.045); // red lower front
  k.box(BW, Y3 - Y1, 0.03, BLACK, 0, (Y1 + Y3) / 2, h - 0.045); // black front cap
  k.box(BW, Y3 - Y0, 0.03, BLACK, 0, (Y0 + Y3) / 2, -h + 0.045); // black rear
  for (const x of [-0.55, 0.55]) k.box(0.78, 0.18, 4.8, RED, x, 3.21, -0.6); // red roof battery pods
  const sideX = X + D / 2;
  for (const sd of [-1, 1]) {
    const x = sd * sideX;
    // dark side glazing sits on the black band, with black pillars between panes
    for (const [z0, z1] of [[-3.10, -2.08], [-1.94, -0.92], [-0.78, 0.24], [0.38, 1.40], [1.54, 2.56], [2.70, 3.72]])
      k.box(D, 1.0, z1 - z0, GLASS, x, 2.16, (z0 + z1) / 2);
    if (sd < 0) k.box(D, 1.0, 0.96, GLASS, x, 2.16, 4.38); // driver window
    else for (const [z0, z1] of [[3.86, 4.32], [4.38, 4.86]]) k.box(D, 2.08, z1 - z0, GLASS, x, 1.62, (z0 + z1) / 2); // front door
    // white + yellow stripe under the windows, stopping before the door on the curb side
    const zs = -3.35, ze = sd < 0 ? 4.86 : 3.78;
    k.box(D, 0.08, ze - zs, WHITE, x, 1.42, (zs + ze) / 2);
    k.box(D, 0.08, ze - zs, YELLOW, x, 1.34, (zs + ze) / 2);
    // stair-step sweep up at the back, clear of the rear window panes
    for (let i = 0; i < 6; i++) k.box(D, 0.24, 0.27, i % 2 ? YELLOW : WHITE, x, 1.42 + i * 0.24, -3.485 - i * 0.27);
  }
  // front face: folded bike rack, bumper, headlights, windscreen and destination sign
  k.box(1.4, 0.1, 0.025, '#2a2a2a', 0, 0.77, h - 0.0175);
  k.box(BW, 0.34, 0.03, BLACK, 0, 0.55, h - 0.015);
  for (const x of [-0.95, 0.95]) k.box(0.26, 0.16, 0.015, '#f7e3a2', x, 1.22, h - 0.0225);
  k.box(2.24, 1.0, 0.02, '#1f2a33', 0, 2.20, h - 0.02);
  // rear face: tail lights, rear window, bumper and the block M
  const bz = -h + 0.03;
  for (const x of [-1.02, 1.02]) k.box(0.18, 0.36, 0.02, '#c5282f', x, 1.26, bz - 0.01);
  k.box(1.9, 0.6, 0.015, '#1f2a33', 0, 2.38, bz - 0.0075);
  k.box(BW, 0.3, 0.025, '#101214', 0, 0.53, bz - 0.0125);
  // wheels sit just proud of the body, with the hub a little prouder still (no shared face)
  for (const z of [-h + 2.4, h - 2.2]) for (const x of [-1.15, 1.15]) {
    k.cyl(0.5, 0.5, 0.28, 16, '#1c1c1c', x, 0.5, z, 0, 0, Math.PI / 2);
    k.cyl(0.27, 0.27, 0.30, 14, '#c8ccd0', x, 0.5, z, 0, 0, Math.PI / 2);
  }
  const g = new THREE.Group(); g.name = 'shuttle-um';
  g.add(k.mesh('shuttle-um-body'));
  const inside = busInterior(); inside.visible = false; g.add(inside); // shown only while you ride (see ride())
  const dest = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.3), signMaterial('CAMPUS LOOP', { bg: '#0b0b0b', fg: '#ffb23a', font: '700 96px "Courier New", monospace', glow: true }));
  dest.position.set(0, 2.92, h - 0.02); g.add(dest);
  const mSign = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.64), signMaterial('M', { bg: BLACK, fg: YELLOW, font: '900 300px Arial Black, Impact, sans-serif', w: 512, h: 512 }));
  mSign.position.set(0, 1.66, bz - 0.01); mSign.rotation.y = Math.PI; g.add(mSign);
  for (const sd of [-1, 1]) {
    const t = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.28), signMaterial('Shuttle-UM electric', { bg: WHITE, fg: RED, font: 'italic 700 80px Georgia, serif' }));
    t.position.set(sd * (X + 0.012), 1.12, 0.4); t.rotation.y = sd * Math.PI / 2; g.add(t);
  }
  return g;
}
function stopKit(name) {
  const k = new Kit();
  k.cyl(0.05, 0.05, 2.6, 6, '#6b6f73', 0, 1.3, 0);
  k.box(0.6, 0.45, 0.04, '#e21833', 0, 2.5, 0); k.box(0.5, 0.12, 0.045, '#ffffff', 0, 2.55, 0);
  k.box(1.6, 0.06, 0.5, '#7a5a3c', 0.9, 0.45, 0.4); k.box(1.6, 0.4, 0.05, '#7a5a3c', 0.9, 0.7, 0.62); // bench
  void name;
  return k.mesh('bus-stop');
}

// stops: [{ name, x, z }] in order around the loop
export function makeShuttle({ world, scene, height, stops, count = 3 }) {
  const G = roadGraph(world.ways); if (!G.nx.length || stops.length < 2) return null;
  const nearest = (x, z) => { let b = 0, bd = Infinity; for (let i = 0; i < G.nx.length; i++) { const d = (G.nx[i] - x) ** 2 + (G.nz[i] - z) ** 2; if (d < bd) { bd = d; b = i; } } return b; };
  // undirected neighbours
  const nb = G.nx.map(() => []);
  G.out.forEach((l, a) => l.forEach((e) => { nb[a].push(e.to); nb[e.to].push(a); }));
  function path(a, b) { // Dijkstra on distance
    const dist = new Float64Array(G.nx.length).fill(Infinity), prev = new Int32Array(G.nx.length).fill(-1), done = new Uint8Array(G.nx.length);
    dist[a] = 0;
    for (;;) {
      let u = -1, ud = Infinity; for (let i = 0; i < dist.length; i++) if (!done[i] && dist[i] < ud) { ud = dist[i]; u = i; }
      if (u < 0 || u === b) break; done[u] = 1;
      for (const v of nb[u]) { const d = ud + Math.hypot(G.nx[u] - G.nx[v], G.nz[u] - G.nz[v]); if (d < dist[v]) { dist[v] = d; prev[v] = u; } }
    }
    if (!isFinite(dist[b])) return null;
    const out = []; for (let v = b; v >= 0; v = prev[v]) out.push(v); return out.reverse();
  }
  const nodes = stops.map((s) => nearest(s.x, s.z));
  const pts = [], stopAt = []; // polyline (x,z) and, for each stop, its index in pts
  for (let i = 0; i < nodes.length; i++) {
    const p = path(nodes[i], nodes[(i + 1) % nodes.length]); if (!p) return null;
    stopAt.push(pts.length);
    for (let k = 0; k < p.length - 1; k++) pts.push([G.nx[p[k]], G.nz[p[k]]]);
  }
  // keep right: shift each point to the right of travel
  const n = pts.length, lane = pts.map((p, i) => {
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n]; let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    return [p[0] - dz * LANE, p[1] + dx * LANE];
  });
  const segL = lane.map((p, i) => Math.hypot(lane[(i + 1) % n][0] - p[0], lane[(i + 1) % n][1] - p[1]));
  const cum = []; let L = 0; for (const l of segL) { cum.push(L); L += l; }
  const stopS = stopAt.map((i) => cum[i]);
  const at = (s) => { s = ((s % L) + L) % L; let i = 0; while (i < n - 1 && cum[i + 1] <= s) i++; const t = (s - cum[i]) / (segL[i] || 1), a = lane[i], b = lane[(i + 1) % n]; return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }; };

  const stopList = stops.map((s, i) => {
    const p = at(stopS[i]), sx = Math.sin(p.yaw), sz = Math.cos(p.yaw), spot = (d, a) => ({ x: p.x - sz * d + sx * a, z: p.z + sx * d + sz * a }); // d to the right of the bus, a ahead of it
    // behind the curb, however wide the road is: the nearest place off the asphalt and clear of a crossing
    let side = spot(2.6, 0), best = Infinity;
    if (world.surface) for (let a = -6; a <= 6; a += 0.5) for (let d = 2.6; d < 9; d += 0.2) {
      const cost = d - 2.6 + Math.abs(a); if (cost >= best) break;
      if ([[0, 0], [0.5, 0], [-0.5, 0], [0, 0.8], [0, -0.8]].every(([u, v]) => { const q = spot(d + u, a + v); return !'rp'.includes(world.surface.kind(q.x, q.z) || '-'); })) { best = cost; side = spot(d, a); }
    }
    const m = stopKit(s.name); m.position.set(side.x, height(side.x, side.z), side.z); m.rotation.y = p.yaw; scene.add(m);
    return { name: s.name, key: s.key, s: stopS[i], x: side.x, z: side.z };
  });
  // ---- the buses: COUNT of them spread evenly round the loop. Each one: s = metres along the loop, at_ = the stop it's
  // at (while dwelling) or last left, v = speed, st = what the game reads (where it is, whether it's waiting, its stops)
  const first = busKit();
  const buses = Array.from({ length: count }, (_, i) => {
    const mesh = i ? first.clone() : first; scene.add(mesh);
    const s = (i * L) / count;
    let at_ = 0; for (let k = 0; k < stopList.length; k++) if (stopList[k].s <= s + 1e-6) at_ = k;
    const b = { i, mesh, s, at_, v: 0, dwell: i ? 0 : DWELL, held: 0, pass: 0, st: { x: 0, z: 0, yaw: 0, waiting: !i, stop: stopList[at_], next: stopList[(at_ + 1) % stopList.length] } };
    return b;
  });
  // sit on the road at both axles (the higher wheel of each), pitched along the slope, so it never sinks into a hill
  const AX_F = BUS.LEN / 2 - 2.2, AX_R = BUS.LEN / 2 - 2.4, AX_W = 1.15;
  function place(b) {
    const p = at(b.s), fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    const axle = (u) => Math.max(height(p.x + fx * u + fz * AX_W, p.z + fz * u - fx * AX_W), height(p.x + fx * u - fz * AX_W, p.z + fz * u + fx * AX_W), height(p.x + fx * u, p.z + fz * u));
    const fy = axle(AX_F), ry = axle(-AX_R), slope = (fy - ry) / (AX_F + AX_R);
    b.st.x = p.x; b.st.z = p.z; b.st.yaw = p.yaw; b.st.y = ry + slope * AX_R + 0.04;
    b.mesh.position.set(p.x, b.st.y, p.z); b.mesh.rotation.set(-Math.atan(slope), p.yaw, 0, 'YXZ');
  }
  // is this point in the bus's lane just ahead of it?
  function ahead(b, o) {
    const fx = Math.sin(b.st.yaw), fz = Math.cos(b.st.yaw), look = 4 + b.v * 1.4;
    const dx = o.x - b.st.x, dz = o.z - b.st.z, u = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
    return u > BUS.LEN / 2 - 1 && u < BUS.LEN / 2 + look + (o.ux != null ? 3 : 0) && side < BUS.W / 2 + 0.7; // a car is 4.5 m long: keep its length clear too
  }
  // one step of a bus's own motion: dwell at a stop, else drive toward the next one (halt = something is in the way)
  function advance(b, dt, halt) {
    if (b.dwell > 0) { b.dwell -= dt; b.waiting = true; b.v = 0; return; }
    b.waiting = false;
    const next = (b.at_ + 1) % stopList.length, target = stopList[next].s + (next === 0 ? L : 0);
    const want = halt ? 0 : Math.min(SPEED, Math.sqrt(2 * 1.6 * Math.max(0, target - b.s)) + 0.8); // slow into the stop
    b.v = want < b.v ? Math.max(want, b.v - BRAKE * dt) : Math.min(want, b.v + ACCEL * dt);
    b.s = Math.min(target, b.s + b.v * dt);
    if (b.s >= target - 1e-6) { b.at_ = next; b.s = stopList[next].s; b.dwell = DWELL; b.v = 0; }
  }
  // ---- In a lobby every player must see the same buses, so they run off the shared clock (Kerry's multiplayer): one
  // lap of one bus is worked out once in fixed 1/HZ steps with nobody in the way, and at shared time t bus i is simply
  // at step (t + i/COUNT of a lap) of that lap. No braking for people there (each player's crowd is their own).
  const HZ = 30;
  let clock = null, lapN = 0, lapS = null, lapV = null, lapAt = null, lapW = null;
  function measureLap() {
    const r = { s: 0, at_: 0, v: 0, dwell: DWELL, waiting: true }, S = [], V = [], A = [], W = [];
    do { S.push(r.s); V.push(r.v); A.push(r.at_); W.push(r.dwell > 0 ? 1 : 0); advance(r, 1 / HZ, false); } while (!(r.at_ === 0 && r.dwell === DWELL) && S.length < 2e6);
    lapN = S.length; lapS = Float64Array.from(S); lapV = Float64Array.from(V); lapAt = Int32Array.from(A); lapW = Uint8Array.from(W);
  }
  function syncTo(t) {
    const k0 = ((Math.floor(t * HZ) % lapN) + lapN) % lapN;
    for (const b of buses) {
      const k = (k0 + Math.round((b.i * lapN) / count)) % lapN;
      b.s = lapS[k]; b.v = lapV[k]; b.at_ = lapAt[k]; b.dwell = lapW[k] ? DWELL : 0; b.waiting = !!lapW[k];
      b.st.waiting = !!lapW[k]; b.st.stop = stopList[b.at_]; b.st.next = stopList[(b.at_ + 1) % stopList.length]; place(b);
    }
  }
  function setClock(fn) {
    clock = fn || null;
    if (clock) { if (!lapN) measureLap(); syncTo(clock()); }
  }
  // near: (x, z) -> students around a point (or a plain list of them); you: the player's position (null while riding)
  // cars: the traffic list ({ x, z, ux, uz, v }); the bus waits behind one going its way (cars give way to the bus)
  function update(dt, near, you, cars) {
    if (clock) return syncTo(clock());
    for (const b of buses) {
      let halt = false;
      if (b.dwell <= 0) {
        // It always stops for you. For students it stops too, but only for HOLD s: then it rolls on for PASS s (they
        // step aside in their own time), so it can't sit behind a crowd for minutes.
        b.pass = Math.max(0, b.pass - dt);
        const people = typeof near === 'function' ? near(b.st.x, b.st.z) : near || [];
        const crowd = b.pass <= 0 && people.some((o) => ahead(b, o));
        if (crowd) { b.held += dt; if (b.held > HOLD) { b.held = 0; b.pass = PASS; } } else b.held = Math.max(0, b.held - dt);
        const lead = buses.find((o) => o !== b && ((o.s - b.s + L) % L) < BUS.LEN + 8); // the bus in front, if it's close
        const fx = Math.sin(b.st.yaw), fz = Math.cos(b.st.yaw);
        const car = !!cars && cars.some((c) => c.ux * fx + c.uz * fz > 0.5 && ahead(b, c));
        halt = (you && ahead(b, you)) || (crowd && b.pass <= 0) || !!lead || car;
      }
      advance(b, dt, halt);
      b.st.waiting = b.dwell > 0; b.st.stop = stopList[b.at_]; b.st.next = stopList[(b.at_ + 1) % stopList.length]; place(b);
    }
  }
  // keep a walker at pos (Vector3) out of every bus body. Returns null, or { front, v, yaw } for the bus that pushed:
  // front = it was the front bumper, v = how fast the bus was going
  function pushOut(pos) {
    for (const b of buses) {
      const fx = Math.sin(b.st.yaw), fz = Math.cos(b.st.yaw), dx = pos.x - b.st.x, dz = pos.z - b.st.z;
      const u = dx * fx + dz * fz, w = dx * fz - dz * fx, hu = BUS.LEN / 2 + 0.35, hw = BUS.W / 2 + 0.35;
      if (Math.abs(u) >= hu || Math.abs(w) >= hw || pos.y > height(b.st.x, b.st.z) + BUS.H) continue;
      // out through the nearest side
      let nu = u, nw = w; const end = hu - Math.abs(u) < hw - Math.abs(w);
      if (end) nu = Math.sign(u || 1) * hu; else nw = Math.sign(w || 1) * hw;
      pos.x = b.st.x + nu * fx + nw * fz; pos.z = b.st.z + nu * fz - nw * fx;
      return { front: end && u > 0, v: b.v, yaw: b.st.yaw };
    }
    return null;
  }
  // the bus the game means by "the bus": the one you're riding, else one waiting at a stop within reach of you (to
  // board), else bus 0 (so every player in a lobby names the same bus)
  let riding = null, fx0 = 1e9, fz0 = 1e9;
  const pick = () => {
    if (riding) return riding;
    let best = null, bd = 40;
    for (const b of buses) { if (!b.st.waiting) continue; const d = Math.hypot(b.st.x - fx0, b.st.z - fz0); if (d < bd) { bd = d; best = b; } }
    return best || buses[0];
  };
  buses.forEach(place);
  return {
    update, setClock, pushOut, stops: stopList, buses, mesh: first, length: L,
    get st() { return pick().st; }, get speed() { return pick().v; }, get lap() { return lapN / HZ; },
    focus(x, z) { fx0 = x; fz0 = z; }, // where "within reach" is measured from (the player)
    // board or leave: the bus you're on shows its cabin instead of its body (whose top faces would hide the seats)
    ride(on) { riding = on ? pick() : null; for (const b of buses) for (const m of b.mesh.children) m.visible = (m.name === 'shuttle-um-inside') === (b === riding); },
    // your eye point inside the bus you're riding (world space), or null
    seat(out) { if (!riding) return null; riding.mesh.updateMatrixWorld(); return out.set(BUS_SEAT.x, BUS_SEAT.y, BUS_SEAT.z).applyMatrix4(riding.mesh.matrixWorld); },
  };
}
