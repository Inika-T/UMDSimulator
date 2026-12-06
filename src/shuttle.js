// Shuttle-UM: one campus bus running a loop on the real roads between a few stops (Stamp, Xfinity Center, the
// Iribe Center), waiting at each stop for a while. You can board it at a stop (E while it's waiting) and get off at
// a later stop. The route follows the same OSM road graph the cars use (both directions allowed, so the loop always
// connects). Low-poly bus, a pole-and-sign at each stop.
import * as THREE from 'three';
import { Kit, signMaterial } from './kit.js';
import { roadGraph } from './traffic.js';

const SPEED = 8.5, DWELL = 14, LANE = 1.9, ACCEL = 2.2, BRAKE = 7;
export const BUS = { LEN: 10.7, W: 2.6, H: 3.3 }; // a 35 ft Gillig Low Floor

// today's battery-electric Shuttle-UM livery (bus 8526, photographed Oct 2026): Terps-red lower body, black window
// band all round, white roof with red battery pods, a white + yellow stripe under the windows that sweeps up at the
// back, black rear with the yellow block M, black front cap with an amber destination sign, silver wheels
const RED = '#a51e2a', BLACK = '#17191b', WHITE = '#f2efe8', YELLOW = '#f2c230';
function busKit() {
  const k = new Kit(), L = BUS.LEN, W = BUS.W, h = L / 2; // nose toward +z
  k.box(W, 1.25, L, RED, 0, 0.95, 0); // lower body
  k.box(W + 0.01, 1.3, L - 0.3, BLACK, 0, 2.2, -0.05); // window band
  k.box(W, 0.5, L, WHITE, 0, 3.05, 0); // roof
  k.box(W - 0.5, 0.45, L * 0.55, WHITE, 0, 3.5, -0.6); // battery pods
  for (const sd of [-1, 1]) {
    k.box(0.02, 0.36, 2.0, RED, sd * (W / 2 - 0.24), 3.5, 1.0); k.box(0.02, 0.36, 2.2, RED, sd * (W / 2 - 0.24), 3.5, -2.2); // pod panels
    k.box(0.02, 0.12, L * 0.62, WHITE, sd * (W / 2 + 0.01), 1.6, 1.2); k.box(0.02, 0.1, L * 0.62, YELLOW, sd * (W / 2 + 0.012), 1.5, 1.2); // stripe
    for (let i = 0; i < 6; i++) k.box(0.02, 0.12, 0.35, i % 2 ? YELLOW : WHITE, sd * (W / 2 + 0.013), 1.7 + i * 0.22, -1.9 - i * 0.32); // the sweep up at the back
    k.box(0.02, 0.32, 1.9, WHITE, sd * (W / 2 + 0.012), 1.32, 2.6); // "Shuttle-UM electric" panel
    k.box(0.03, 2.2, 1.0, BLACK, sd * (W / 2 + 0.005), 1.45, h - 1.4); // front door glass
  }
  k.box(W, 2.0, 0.6, BLACK, 0, 2.1, -h + 0.3); // black rear
  k.box(0.55, 0.65, 0.02, YELLOW, 0, 1.6, -h - 0.01); k.box(0.3, 0.42, 0.025, RED, 0, 1.6, -h - 0.015); // the M block
  k.box(W - 0.1, 1.3, 0.06, '#1f2a33', 0, 2.05, h + 0.01); // windscreen
  k.box(W, 0.55, 0.3, BLACK, 0, 3.0, h - 0.1); // front cap
  k.box(W, 0.35, 0.35, BLACK, 0, 0.45, h + 0.05); // bumper
  k.box(1.4, 0.06, 0.4, '#2a2a2a', 0, 0.85, h + 0.3); // bike rack
  for (const z of [-h + 2.4, h - 2.2]) for (const x of [-1.15, 1.15]) { k.cyl(0.5, 0.5, 0.3, 12, '#1c1c1c', x, 0.5, z, 0, 0, Math.PI / 2); k.cyl(0.3, 0.3, 0.31, 10, '#c8ccd0', x, 0.5, z, 0, 0, Math.PI / 2); }
  const g = new THREE.Group(); g.name = 'shuttle-um';
  g.add(k.mesh('shuttle-um-body'));
  const dest = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.3), signMaterial('CAMPUS LOOP', { bg: '#0b0b0b', fg: '#ffb23a', font: '700 96px "Courier New", monospace', glow: true }));
  dest.position.set(0, 2.95, h + 0.06); g.add(dest);
  for (const sd of [-1, 1]) {
    const t = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.3), signMaterial('Shuttle-UM electric', { bg: WHITE, fg: RED, font: 'italic 700 80px Georgia, serif' }));
    t.position.set(sd * (W / 2 + 0.03), 1.32, 2.6); t.rotation.y = sd * Math.PI / 2; g.add(t);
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
export function makeShuttle({ world, scene, height, stops }) {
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

  const bus = busKit(); scene.add(bus);
  const stopList = stops.map((s, i) => {
    const p = at(stopS[i]), side = { x: p.x - Math.cos(p.yaw) * 2.6, z: p.z + Math.sin(p.yaw) * 2.6 }; // curb, right of the bus
    const m = stopKit(s.name); m.position.set(side.x, height(side.x, side.z), side.z); m.rotation.y = p.yaw; scene.add(m);
    return { name: s.name, key: s.key, s: stopS[i], x: side.x, z: side.z };
  });
  let s = 0, dwell = DWELL, at_ = 0, v = 0; // at_: index of the stop it's at (while dwelling) or heading to; v: speed
  const st = { x: 0, z: 0, yaw: 0, waiting: true, stop: stopList[0], next: stopList[1 % stopList.length] };
  function place() { const p = at(s); st.x = p.x; st.z = p.z; st.yaw = p.yaw; bus.position.set(p.x, height(p.x, p.z), p.z); bus.rotation.y = p.yaw; }
  // is anyone (students, you) standing in the lane ahead? people: [{ x, z }]
  function blockedAhead(people) {
    const fx = Math.sin(st.yaw), fz = Math.cos(st.yaw), look = 4 + v * 1.4;
    for (const o of people) {
      const dx = o.x - st.x, dz = o.z - st.z, ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
      if (ahead > BUS.LEN / 2 - 1 && ahead < BUS.LEN / 2 + look && side < BUS.W / 2 + 0.7) return true;
    }
    return false;
  }
  function step(dt, people) {
    if (dwell > 0) { dwell -= dt; st.waiting = true; st.stop = stopList[at_]; v = 0; }
    else {
      st.waiting = false;
      const next = (at_ + 1) % stopList.length, target = stopList[next].s + (next === 0 ? L : 0);
      // brake for people in the lane, slow into the stop, otherwise ease up to speed
      const want = blockedAhead(people) ? 0 : Math.min(SPEED, Math.sqrt(2 * 1.6 * Math.max(0, target - s)) + 0.8);
      v = want < v ? Math.max(want, v - BRAKE * dt) : Math.min(want, v + ACCEL * dt);
      s = Math.min(target, s + v * dt);
      if (s >= target - 1e-6) { at_ = next; s = stopList[next].s; dwell = DWELL; v = 0; }
    }
  }
  // In a lobby every player must ride the same bus, so it runs off the shared clock: the same fixed steps from the
  // same start, replayed up to (shared time mod one lap). No braking for people (each player's crowd is their own).
  // A lap ends exactly back in the start state (stop 0, full dwell), so stepping across a wrap or replaying from 0
  // lands on the same state.
  const HZ = 30, NONE = [], CATCH_UP = 5 * HZ; // further behind than this (a join, a wrap, the clock going back): replay
  let clock = null, lap = 0, simK = 0;
  function restart() { s = 0; dwell = DWELL; at_ = 0; v = 0; simK = 0; st.waiting = true; st.stop = stopList[0]; }
  function measureLap() {
    restart(); let k = 0;
    do { step(1 / HZ, NONE); k++; } while (!(at_ === 0 && dwell === DWELL) && k < 2e6);
    restart();
    return k;
  }
  function syncTo(t) {
    const k = ((Math.floor(t * HZ) % lap) + lap) % lap;
    if (k < simK || k - simK > CATCH_UP) restart();
    for (; simK < k; simK++) step(1 / HZ, NONE);
  }
  function update(dt, people = []) {
    if (clock) syncTo(clock()); else step(dt, people);
    st.next = stopList[(at_ + 1) % stopList.length];
    place();
  }
  function setClock(fn) {
    clock = fn || null;
    if (clock) { lap ||= measureLap(); restart(); syncTo(clock()); st.next = stopList[(at_ + 1) % stopList.length]; place(); }
  }
  // keep a walker at pos (Vector3) out of the bus body
  function pushOut(pos) {
    const fx = Math.sin(st.yaw), fz = Math.cos(st.yaw), dx = pos.x - st.x, dz = pos.z - st.z;
    const u = dx * fx + dz * fz, w = dx * fz - dz * fx, hu = BUS.LEN / 2 + 0.35, hw = BUS.W / 2 + 0.35;
    if (Math.abs(u) >= hu || Math.abs(w) >= hw || pos.y > height(st.x, st.z) + BUS.H) return false;
    // out through the nearest side
    let nu = u, nw = w;
    if (hu - Math.abs(u) < hw - Math.abs(w)) nu = Math.sign(u || 1) * hu; else nw = Math.sign(w || 1) * hw;
    pos.x = st.x + nu * fx + nw * fz; pos.z = st.z + nu * fz - nw * fx;
    return true;
  }
  place();
  return { update, setClock, pushOut, st, stops: stopList, mesh: bus, length: L, get speed() { return v; }, get lap() { return lap / HZ; } };
}
