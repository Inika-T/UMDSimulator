// A campus tour: a guide walking backwards in a red polo, holding a sign, with a cluster of visitors following,
// looping around McKeldin Mall. Hit them on an e-scooter and they scatter like bowling pins (cartoon: they bounce,
// sit there seeing stars for a moment, then shuffle back and the tour carries on).
import * as THREE from 'three';
import { Kit } from './kit.js';
import { decodeRing } from './data.js';

const SPEED = 1.1, N = 10;
const SKIN = ['#f1c7a3', '#d8a27a', '#b57b54', '#8a5a3c', '#5e3c28'], SHIRT = ['#2d6ad8', '#f4f1ea', '#3f6a3c', '#ffd200', '#7d1b1b', '#5a3f6a', '#d4702a', '#1f2f3a'];

function personKit(shirt, skin, guide) {
  const k = new Kit();
  k.box(0.32, 0.8, 0.22, '#2b3442', 0, 0.4, 0); // legs
  k.box(0.42, 0.6, 0.26, shirt, 0, 1.1, 0);
  k.sphere(0.15, skin, 0, 1.58, 0);
  if (guide) { k.cyl(0.02, 0.02, 1.0, 5, '#555', 0.3, 1.5, 0.15); k.box(0.6, 0.4, 0.03, '#e21833', 0.3, 2.1, 0.15); k.box(0.5, 0.12, 0.035, '#ffffff', 0.3, 2.1, 0.15); }
  else if (Math.random() < 0.4) k.box(0.3, 0.38, 0.16, '#3a3a3a', 0, 1.15, -0.2); // backpack
  return k.mesh('tourist');
}

export function makeTour({ world, scene, height }) {
  const mall = world.places.find((p) => p.n === 'McKeldin Mall'); if (!mall) return null;
  const r = decodeRing(mall.p);
  let cx = 0, cz = 0; for (const [x, z] of r) { cx += x / r.length; cz += z / r.length; }
  const loop = r.map(([x, z]) => [cx + (x - cx) * 0.8, cz + (z - cz) * 0.8]);
  const segs = []; let L = 0;
  for (let i = 0; i < loop.length; i++) { const a = loop[i], b = loop[(i + 1) % loop.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push({ a, b, l, s: L }); L += l; }
  const at = (s) => { s = ((s % L) + L) % L; for (const g of segs) if (s <= g.s + g.l) { const t = (s - g.s) / g.l; return { x: g.a[0] + (g.b[0] - g.a[0]) * t, z: g.a[1] + (g.b[1] - g.a[1]) * t, dx: (g.b[0] - g.a[0]) / g.l, dz: (g.b[1] - g.a[1]) / g.l }; } return { x: loop[0][0], z: loop[0][1], dx: 1, dz: 0 }; };

  const group = new THREE.Group(); group.name = 'tour'; scene.add(group);
  const people = [];
  for (let i = 0; i < N; i++) {
    const guide = i === 0;
    const m = personKit(guide ? '#e21833' : SHIRT[i % SHIRT.length], SKIN[(i * 3) % SKIN.length], guide);
    group.add(m);
    // slot: how far behind the guide (along the loop) and to the side
    people.push({ m, guide, back: guide ? 0 : 2.6 + Math.floor((i - 1) / 3) * 1.0, side: guide ? 0 : ((i - 1) % 3 - 1) * 0.8 + (Math.random() - 0.5) * 0.3, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, state: 'walk', t: 0, ph: Math.random() * 6 });
  }
  let s = 0, scatterT = 0, cool = 0;
  let clock = null; // in a lobby: () => shared world seconds, so every player sees the tour in the same place

  function slot(p) {
    const q = at(s - p.back);
    return { x: q.x + q.dz * p.side, z: q.z - q.dx * p.side, yaw: Math.atan2(q.dx, q.dz) + (p.guide ? Math.PI : 0) };
  }
  function scatter(px, pz) {
    scatterT = 7; cool = 3;
    for (const p of people) {
      let dx = p.x - px, dz = p.z - pz; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
      const a = (Math.random() - 0.5) * 1.2, sp = 5 + Math.random() * 4;
      p.vx = (dx * Math.cos(a) - dz * Math.sin(a)) * sp; p.vz = (dz * Math.cos(a) + dx * Math.sin(a)) * sp; p.vy = 4 + Math.random() * 3;
      p.spin = (Math.random() - 0.5) * 14; p.state = 'fly';
    }
  }
  function update(dt, t) {
    cool = Math.max(0, cool - dt);
    if (clock) { s = SPEED * clock(); if (scatterT > 0) scatterT -= dt; } // shared: the slots don't wait for the scattered
    else if (scatterT > 0) scatterT -= dt; else s += SPEED * dt;
    for (const p of people) {
      const w = slot(p);
      if (p.state === 'fly') {
        p.vy -= 18 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.m.rotation.x += p.spin * dt;
        const g = height(p.x, p.z);
        if (p.y <= g) { p.y = g; if (p.vy < -3) { p.vy *= -0.35; p.vx *= 0.5; p.vz *= 0.5; } else { p.state = 'dazed'; p.t = 2.5; p.m.rotation.x = 0; } }
      } else if (p.state === 'dazed') {
        p.t -= dt; p.y = height(p.x, p.z); p.m.rotation.y += dt * 3; // looking around, seeing stars
        if (p.t <= 0) p.state = 'back';
      } else if (p.state === 'back') { // shuffle back to their place in the tour
        const dx = w.x - p.x, dz = w.z - p.z, d = Math.hypot(dx, dz);
        if (d < 0.3) p.state = 'walk';
        else { const st = Math.min(d, 2.2 * dt); p.x += dx / d * st; p.z += dz / d * st; p.m.rotation.y = Math.atan2(dx, dz); }
        p.y = height(p.x, p.z);
      } else { p.x = w.x; p.z = w.z; p.y = height(p.x, p.z) + Math.abs(Math.sin(t * 6 + p.ph)) * 0.05 * (scatterT > 0 ? 0 : 1); p.m.rotation.set(0, w.yaw, 0); }
      p.m.position.set(p.x, p.y, p.z);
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
  update(0, 0);
  return { update, hit, scatterAt, setClock, people, group, get guide() { return people[0]; }, at };
}
