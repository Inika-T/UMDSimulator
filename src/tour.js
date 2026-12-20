// A campus tour: a guide walking backwards in a red polo, holding a sign, with a cluster of visitors following,
// looping around McKeldin Mall. Hit them on an e-scooter and they scatter like bowling pins (cartoon: they bounce,
// sit there seeing stars for a moment, then shuffle back and the tour carries on).
import * as THREE from 'three';
import { Kit } from './kit.js';
import { decodeRing } from './data.js';

const SPEED = 1.1, N = 10;
function signKit() {
  const k = new Kit();
  k.cyl(0.02, 0.02, 1.0, 5, '#555', 0.3, 1.5, 0.15); k.box(0.6, 0.4, 0.03, '#e21833', 0.3, 2.1, 0.15); k.box(0.5, 0.12, 0.035, '#ffffff', 0.3, 2.1, 0.15);
  return k.mesh('tour-sign');
}

export function makeTour({ world, scene, height, crowd }) {
  const mall = world.places.find((p) => p.n === 'McKeldin Mall'); if (!mall) return null;
  const r = decodeRing(mall.p);
  let cx = 0, cz = 0; for (const [x, z] of r) { cx += x / r.length; cz += z / r.length; }
  const loop = r.map(([x, z]) => [cx + (x - cx) * 0.8, cz + (z - cz) * 0.8]);
  const segs = []; let L = 0;
  for (let i = 0; i < loop.length; i++) { const a = loop[i], b = loop[(i + 1) % loop.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push({ a, b, l, s: L }); L += l; }
  const at = (s) => { s = ((s % L) + L) % L; for (const g of segs) if (s <= g.s + g.l) { const t = (s - g.s) / g.l; return { x: g.a[0] + (g.b[0] - g.a[0]) * t, z: g.a[1] + (g.b[1] - g.a[1]) * t, dx: (g.b[0] - g.a[0]) / g.l, dz: (g.b[1] - g.a[1]) / g.l }; } return { x: loop[0][0], z: loop[0][1], dx: 1, dz: 0 }; };

  const group = new THREE.Group(); group.name = 'tour'; scene.add(group);
  const bodies = crowd.squad(N, ['#e21833']), sign = signKit(); // the guide's red polo
  group.add(bodies.mesh, sign);
  const people = [];
  for (let i = 0; i < N; i++) {
    const guide = i === 0;
    // slot: how far behind the guide (along the loop) and to the side
    people.push({ guide, rx: 0, ry: 0, back: guide ? 0 : 2.6 + Math.floor((i - 1) / 3) * 1.0, side: guide ? 0 : ((i - 1) % 3 - 1) * 0.8 + (Math.random() - 0.5) * 0.3, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, state: 'walk', t: 0, dodge: 0 });
  }
  let s = 0, scatterT = 0, cool = 0;
  let clock = null; // in a lobby: () => shared world seconds, so every player sees the tour in the same place

  function slot(p) {
    const q = at(s - p.back), side = p.side + p.dodge;
    return { x: q.x + q.dz * side, z: q.z - q.dx * side, dx: q.dx, dz: q.dz, yaw: Math.atan2(q.dx, q.dz) + (p.guide ? Math.PI : 0) };
  }
  // the same manners as the crowd: step aside from anyone in the way
  const near = [];
  function sidestep(p, dt) {
    const q = at(s - p.back);
    let push = 0;
    for (const o of crowd.near(p.x, p.z, 1.7, near)) {
      if (o.squad || o.ch) continue;
      const rx = o.x - p.x, rz = o.z - p.z, ahead = rx * q.dx + rz * q.dz, side = rx * q.dz - rz * q.dx;
      if (ahead > -0.3 && ahead < 1.6 && Math.abs(side) < 0.75) push -= Math.sign(side) || 1;
    }
    if (push) p.dodge = Math.max(-1.1, Math.min(1.1, p.dodge + Math.sign(push) * 1.4 * dt));
    else p.dodge -= Math.sign(p.dodge) * Math.min(Math.abs(p.dodge), 0.5 * dt);
  }
  // like walkers, the tour waits while you're standing in its way
  const blocked = (you) => !!you && people.some((p) => {
    if (p.state !== 'walk') return false;
    const q = at(s - p.back), rx = you.x - p.x, rz = you.z - p.z, ahead = rx * q.dx + rz * q.dz;
    return ahead > 0 && ahead < 0.8 && Math.abs(rx * q.dz - rz * q.dx) < 0.62 && Math.abs(you.y - p.y) < 1.6;
  });
  function scatter(px, pz) {
    scatterT = 7; cool = 3;
    for (const [i, p] of people.entries()) {
      if (bodies.members[i].down) continue; // already tumbling
      let dx = p.x - px, dz = p.z - pz; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
      const a = (Math.random() - 0.5) * 1.2, sp = 5 + Math.random() * 4;
      p.vx = (dx * Math.cos(a) - dz * Math.sin(a)) * sp; p.vz = (dz * Math.cos(a) + dx * Math.sin(a)) * sp; p.vy = 4 + Math.random() * 3;
      p.spin = (Math.random() - 0.5) * 14; p.state = 'fly';
    }
  }
  function update(dt, you = null) {
    cool = Math.max(0, cool - dt);
    const waiting = !clock && (scatterT > 0 || blocked(you));
    if (scatterT > 0) scatterT -= dt;
    if (clock) s = SPEED * clock(); // shared: the slots don't wait for anyone
    else if (!waiting) s += SPEED * dt;
    for (const [i, p] of people.entries()) {
      const n = bodies.members[i];
      // knocked over like any student (bumps.js): wait, then walk back from where they landed
      if (n.down) { p.state = 'down'; if (!clock) scatterT = Math.max(scatterT, 1); }
      else if (n.landed) { Object.assign(p, { x: n.landed.x, z: n.landed.z, ry: n.landed.yaw, rx: 0, state: 'back' }); n.landed = null; }
      if (p.state === 'walk') sidestep(p, dt);
      const w = slot(p);
      let speed = 0;
      if (p.state === 'fly') {
        p.vy -= 18 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.rx += p.spin * dt; speed = 4;
        const g = height(p.x, p.z);
        if (p.y <= g) { p.y = g; if (p.vy < -3) { p.vy *= -0.35; p.vx *= 0.5; p.vz *= 0.5; } else { p.state = 'dazed'; p.t = 2.5; p.rx = 0; } }
      } else if (p.state === 'dazed') {
        p.t -= dt; p.y = height(p.x, p.z); p.ry += dt * 3; // looking around, seeing stars
        if (p.t <= 0) p.state = 'back';
      } else if (p.state === 'back') { // shuffle back to their place in the tour
        const dx = w.x - p.x, dz = w.z - p.z, d = Math.hypot(dx, dz);
        if (d < 0.3) p.state = 'walk';
        else { const st = Math.min(d, 2.2 * dt); p.x += dx / d * st; p.z += dz / d * st; p.ry = Math.atan2(dx, dz); speed = 2.2; }
        p.y = height(p.x, p.z);
      } else { p.x = w.x; p.z = w.z; p.y = height(p.x, p.z); p.rx = 0; p.ry = w.yaw; speed = waiting ? 0 : SPEED; }
      bodies.set(i, p.x, p.y, p.z, p.rx, p.ry, speed, dt, p.state !== 'fly' && p.state !== 'down');
      if (p.guide) { sign.visible = !n.down; sign.position.set(p.x, p.y, p.z); sign.rotation.set(p.rx, p.ry, 0,'YXZ'); }
    }
  }
  // a rider at (px,pz) going `speed`: true if this hit scatters the tour
  function hit(px, pz, speed) {
    if (cool > 0 || speed < 2.5) return false;
    for (const p of people) if (p.state === 'walk' && Math.hypot(p.x - px, p.z - pz) < 1.1) { scatter(px, pz); return true; }
    return false;
  }
  // another player's hit (multiplayer): the tour scatters away from (x, z) here too
  function scatterAt(x, z) { if (cool > 0) return false; scatter(x, z); return true; }
  function setClock(fn) { clock = fn || null; }
  update(0);
  return { update, hit, scatterAt, setClock, people, group, get guide() { return people[0]; }, at };
}
