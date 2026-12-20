// The glowing student who shows you the Circle dare: a lap around the Circle of Failure that stays outside its
// brick roundel (DARE_IN). The campus crowds the Circle (South Campus Dining Hall, LeFrak, the dorms), so the lap is
// found on the real map: the shortest closed walk around it, on open ground, between MIN_R and the band's outer edge.
import * as THREE from 'three';
import { friend } from './friends.js';
import { poseWalk } from './student.js';

// m from the middle: a lap counts between these (game.js). DARE_IN is the brick roundel's edge (5.2 m, landmarks.js) plus
// a foot, so stepping on the bricks you can see is what fails it
export const DARE_IN = 5.5, DARE_OUT = 80;
const MIN_R = 7, NA = 72, SHOW = 90, SPEED = 2.6, WAIT = 14, START_AT = 40;

// the shortest loop once around the Circle over open ground: [[x, z], ...] closed (first point = last)
export function findLap(c, col, height) {
  const R = []; for (let d = MIN_R; d <= DARE_OUT - 2; d += 1.5) R.push(d);
  const at = (a, i) => { const t = (a % NA) * 2 * Math.PI / NA; return [c.x + R[i] * Math.cos(t), c.z + R[i] * Math.sin(t)]; };
  const open = (x, z) => { const h = height(x, z); return !col.solidAt(x, z, h + 0.5) && !col.solidAt(x, z, h + 3) && col.groundAt(x, z, h + 0.5) - h < 0.6; };
  const ok = R.map(() => new Uint8Array(NA)); for (let i = 0; i < R.length; i++) for (let a = 0; a < NA; a++) ok[i][a] = open(...at(a, i)) ? 1 : 0;
  let best = null;
  for (const i0 of [0, 3, 8, 14, 22]) {
    if (i0 >= R.length || !ok[i0][0]) continue;
    // Dijkstra over (angle step 0..NA, radius index): arc length and radial moves
    const dist = new Float64Array((NA + 1) * R.length).fill(Infinity), prev = new Int32Array((NA + 1) * R.length).fill(-1);
    const id = (a, i) => a * R.length + i; dist[id(0, i0)] = 0;
    const open_ = [[0, 0, i0]];
    while (open_.length) {
      let k = 0; for (let j = 1; j < open_.length; j++) if (open_[j][0] < open_[k][0]) k = j;
      const [cost, a, i] = open_.splice(k, 1)[0];
      if (cost > dist[id(a, i)]) continue;
      if (a === NA && i === i0) break;
      for (const [da, di] of [[1, 0], [0, 1], [0, -1], [1, 1], [1, -1]]) {
        const na = a + da, ni = i + di; if (na > NA || ni < 0 || ni >= R.length || !ok[ni][na % NA]) continue;
        const step = Math.hypot(da * R[i] * 2 * Math.PI / NA, (R[ni] - R[i])), nc = cost + step;
        if (nc < dist[id(na, ni)]) { dist[id(na, ni)] = nc; prev[id(na, ni)] = id(a, i); open_.push([nc, na, ni]); }
      }
    }
    const end = id(NA, i0); if (!isFinite(dist[end]) || (best && dist[end] >= best.cost)) continue;
    const pts = []; for (let n = end; n >= 0; n = prev[n]) pts.push(at(Math.floor(n / R.length), n % R.length));
    best = { cost: dist[end], pts: pts.reverse() };
  }
  return best ? best.pts : null;
}

export function buildCircleGuide({ scene, col, height, lm, tags }) {
  const c = lm.circle; if (!c) return null;
  const root = new THREE.Group(); root.name = 'circle-guide'; root.visible = false; scene.add(root);
  const guide = friend({ shirt: '#ffd84a', trim: '#fff3b0', top: 'stripe', pants: '#f4f1ea', skin: '#ecc9a4', hair: '#f4f1ea', eyes: '#2a1c12', grin: true });
  root.add(guide.root);
  // the glow: a soft additive column around them, a halo on the ground, both pulsing
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false };
  const aura = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.5, 2.1, 14, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe27a', opacity: 0.32, side: THREE.DoubleSide, ...add }));
  aura.position.y = 1.05;
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.3, 1.2, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff0a0', opacity: 0.5, ...add }));
  halo.position.y = 0.06;
  const glow = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffd84a', opacity: 0.16, ...add }));
  glow.position.y = 1.0;
  root.add(aura, halo, glow);
  tags?.add(root, 'Follow me', 2.3);

  let lap = null, tried = false, len = 0, seg = [], s = 0, t = 0, placed = false;
  function prepare() {
    tried = true; lap = findLap(c, col, height);
    if (!lap) return;
    seg = []; len = 0;
    for (let i = 0; i + 1 < lap.length; i++) { const l = Math.hypot(lap[i + 1][0] - lap[i][0], lap[i + 1][1] - lap[i][1]); seg.push(l); len += l; }
  }
  const pos = (d, out) => { // point d metres along the lap (wraps)
    d = ((d % len) + len) % len;
    for (let i = 0; i < seg.length; i++) { if (d <= seg[i]) { const k = seg[i] ? d / seg[i] : 0; out[0] = lap[i][0] + (lap[i + 1][0] - lap[i][0]) * k; out[1] = lap[i][1] + (lap[i + 1][1] - lap[i][1]) * k; return out; } d -= seg[i]; }
    out[0] = lap.at(-1)[0]; out[1] = lap.at(-1)[1]; return out;
  };
  const P = [0, 0], Q = [0, 0];
  // every frame. p: the player; on: the dare is open and they're on foot-ish
  function update(dt, p, on) {
    const near = on && Math.hypot(p.x - c.x, p.z - c.z) < SHOW;
    if (!near) { root.visible = false; placed = false; return; }
    if (!tried) prepare();
    if (!lap) { root.visible = false; return; }
    if (!placed) { // first appearance: the point of the lap nearest you
      placed = true; let bd = Infinity;
      for (let d = 0; d < len; d += 2) { pos(d, P); const e = Math.hypot(P[0] - p.x, P[1] - p.z); if (e < bd) { bd = e; s = d; } }
    }
    // it waits for you if you fall behind, then carries on around
    pos(s, P);
    const gap = Math.hypot(P[0] - p.x, P[1] - p.z);
    const walking = gap < WAIT || gap < START_AT && !t;
    if (walking) s += SPEED * dt;
    t += dt;
    pos(s, P); pos(s + 0.6, Q);
    root.position.set(P[0], col.groundAt(P[0], P[1], height(P[0], P[1]) + 0.5), P[1]);
    root.rotation.y = Math.atan2(Q[0] - P[0], Q[1] - P[1]);
    poseWalk(guide,s*Math.PI/.88,walking ? SPEED : 0,t);
    const pulse = 1 + 0.1 * Math.sin(t * 3);
    aura.scale.set(pulse, 1, pulse); halo.scale.setScalar(pulse * 1.1); glow.scale.setScalar(pulse);
    root.visible = true;
  }
  return { root, update, get lap() { if (!tried) prepare(); return lap; } };
}
