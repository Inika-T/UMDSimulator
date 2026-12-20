// Named friends you meet for quests: James and Leeann on the patio out front of Terrapin's Turf (Fishbowl Friday).
// Low-poly avatars in the same style as the rest of campus, each with a floating name tag.
import * as THREE from 'three';
import { Kit } from './kit.js';

import { makeCharacter, fixedStudent, resetPose, poseFall, poseWalk, recover } from './student.js';
import { LOOKS, randomLook } from './looks.js';

// Quest characters keep their identifying colours, hair and props.
const HANG = .09;
export function wavingAvatar(o) {
  const s = o.cup || o.can ? -1 : 1, ch = friend(o);
  return { ch, g: ch.root, arm: s < 0 ? ch.armL : ch.armR, side: s, wave: 0, t: 0 };
}
// call every frame: w waves for a few seconds each time you walk up (d = how far away you are)
const WAVE_AT = 6, WAVE_OFF = 9, WAVE_S = 2.6;
export function waveUpdate(w, dt, d, can = true) {
  if (d < WAVE_AT && !w.near && can) { w.near = true; w.t = WAVE_S; } else if (d > WAVE_OFF) w.near = false;
  w.t = Math.max(0, w.t - dt);
  const want = w.t > 0 && can ? 1 : 0;
  w.wave += (want - w.wave) * Math.min(1, dt * 7);
  w.arm.rotation.z = w.side * (HANG + w.wave * (2.55 + 0.28 * Math.sin(performance.now() / 1000 * 9)));
}
export function friend(o) {
  const top = { tee:'Tee', stripe:'Striped tee', hoodie:'Hoodie', merch:'Maryland', henley:'Henley' }[o.top] || 'Tee';
  const ch = makeCharacter(undefined, o.look || {
    hairStyle: o.long || o.style === 'long' ? 1 : o.style === 'curly' ? 4 : o.fringe ? 12 : 0,
    topStyle: LOOKS.topStyle.indexOf(top), bag: 1, glasses: o.glasses ? 2 : 0, face: o.grin ? 2 : o.blush ? 1 : 0,
  }, { skin:o.skin, top:o.shirt, bottom:o.pants, trim:o.trim, hair:o.hair, eyes:o.eyes, tips:o.tips });
  resetPose(ch);
  if (o.cup || o.can) {
    const k = new Kit();
    k.cyl(.044,.036,.139,10,o.cup ? '#e21833' : '#e3e3df',0,0,0);
    k.cyl(.046,.046,.018,10,'#f4f1ea',0,.072,0);
    if (o.can) k.cyl(.044,.042,.044,10,'#245392',0,.008,0);
    const drink = k.mesh('drink');
    drink.position.set(.04,-.323,.064); drink.rotation.x = .21; ch.elbowR.add(drink);
  }
  return ch;
}
export function avatar(o, sit = false) {
  const ch = friend(o || {look: randomLook()});
  if (sit) {
    ch.bag.visible = false;
    ch.legL.rotation.x = ch.legR.rotation.x = -1.49;
    ch.kneeL.rotation.x = ch.kneeR.rotation.x = 1.49;
    ch.elbowL.rotation.x = ch.elbowR.rotation.x = -1.28;
  }
  return fixedStudent(ch);
}

// James and Leeann stand on the grass by the street out front of the Turf, off to one side of its door, facing the street.
// You can punch them (X): a stagger each time, and three in a row ragdoll them: they fly back tumbling, bounce, lie on
// their back for a few seconds, get up where they landed and walk back to their spot.
const PUNCHES_DOWN = 3, PUNCH_WINDOW = 4, DOWN_S = 3, RISE_S = 0.6, LAUNCH = 5, LIFT = 4.5, WALK = 1.4;
const _up = new THREE.Vector3(0, 1, 0), _yaw = new THREE.Quaternion(), _tilt = new THREE.Quaternion(), _ax = new THREE.Vector3();
const _dq = new THREE.Quaternion(), _c = new THREE.Vector3(), _e = new THREE.Euler();
export function buildTurfFriends({ scene, col, height, lm, tags }) {
  const door = lm.interact.find((i) => i.key === 'turf'); if (!door) return null;
  // somewhere open out front of the door (not inside the bar, a wall or a sign): straight out first, then along the street
  let at = null;
  const nx = door.door?.nx ?? 1, nz = door.door?.nz ?? 0; // out from the door; (-nz, nx) runs along the front
  for (const [out, side] of [[3.2, 4.5], [3.2, -4.5], [4.2, 4.5], [4.2, -4.5], [3.2, 3], [3.2, -3], [4, 0], [5, 0]]) {
    const x = door.x + nx * out - nz * side, z = door.z + nz * out + nx * side;
    if (!col.solidAt(x, z) && !col.solidAt(x + 1.5, z) && !col.solidAt(x - 1.5, z) && !col.solidAt(x, z + 1.5) && !col.solidAt(x, z - 1.5)) { at = { x, z }; break; }
  }
  if (!at) at = { x: door.x + nx * 4, z: door.z + nz * 4 };
  const people = [
    { name: 'James', o: { shirt: '#2f6fc4', trim: '#2a62ad', top: 'hoodie', pants: '#3b3b44', skin: '#e0ac85', hair: '#6b4a2e', style: 'curly', eyes: '#6b4423', can: true }, dx: -0.8 },
    { name: 'Leeann', o: { shirt: '#f4f1ea', trim: '#dcd8cc', top: 'tee', pants: '#3b3b44', skin: '#ecc9a4', hair: '#0e0e10', style: 'long', tips: '#2f7fe0', eyes: '#2a1c12', cup: true }, dx: 0.8 },
  ];
  const face = Math.atan2(nx, nz); // turned away from the bar, toward the street
  const group = new THREE.Group(); group.name = 'turf-friends';
  const list = [];
  for (const p of people) {
    const g = new THREE.Group();
    const w = wavingAvatar(p.o); g.add(w.g); tags?.add(g, p.name);
    const x = at.x + Math.cos(face) * p.dx, z = at.z - Math.sin(face) * p.dx;
    g.position.set(x, col.groundAt(x, z, height(x, z) + 0.5), z);
    const yaw = face + (p.dx < 0 ? 0.35 : -0.35); // turned a bit toward each other
    g.rotation.y = yaw;
    group.add(g);
    col.addCircle(x, z, 0.35, g.position.y + 1.8);
    list.push({ name: p.name, g, x, z, hx: x, hz: z, yaw, hits: [], t: 0, state: 'stand', dx: 0, dz: 1, wob: 0, w,
      vx: 0, vy: 0, vz: 0, cy: 0, spin: 0, bounced: false, q: new THREE.Quaternion(), ax: new THREE.Vector3(), lieQ: new THREE.Quaternion(), upQ: new THREE.Quaternion() });
  }
  scene.add(group);
  function pose(m) { // tipped over about their feet toward (m.dx, m.dz): 0 upright, 1 flat on their back
    _yaw.setFromAxisAngle(_up, m.yaw);
    _ax.set(m.dz, 0, -m.dx);
    _tilt.setFromAxisAngle(_ax, m.tilt);
    m.g.quaternion.copy(_tilt).multiply(_yaw);
  }
  // a punch from (fx, fz) at person m; true when it put them down
  function punch(m, fx, fz, now = performance.now() / 1000) {
    if (m.state !== 'stand') return false;
    const l = Math.hypot(m.x - fx, m.z - fz) || 1; m.dx = (m.x - fx) / l; m.dz = (m.z - fz) / l;
    m.hits = m.hits.filter((t) => now - t < PUNCH_WINDOW); m.hits.push(now);
    if (m.hits.length >= PUNCHES_DOWN) { // ragdoll: launched back and up, tumbling backward (about the tip-over axis)
      m.hits.length = 0; m.state = 'fly'; m.t = 0; m.bounced = false;
      m.vx = m.dx * LAUNCH; m.vz = m.dz * LAUNCH; m.vy = LIFT; m.cy = m.g.position.y + 0.95; m.spin = 8 + Math.random() * 3;
      m.ax.set(m.dz + (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.4, -m.dx + (Math.random() - 0.5) * 0.5).normalize();
      m.q.copy(m.g.quaternion);
      return true;
    }
    m.wob = 1; return false;
  }
  const groundAt = (x, z, y) => col.groundAt(x, z, y ?? height(x, z) + 0.5);
  // the body turns about its middle (0, 0.95, 0) with its centre at height cy
  function place(m) {
    m.g.quaternion.copy(m.q); _c.set(0, 0.95, 0).applyQuaternion(m.q);
    m.g.position.set(m.x - _c.x, m.cy - _c.y, m.z - _c.z);
  }
  function rag(m, dt) {
    m.t += dt;
    if (m.state === 'fly') {
      m.vy -= 9.8 * 1.6 * dt;
      const nx = m.x + m.vx * dt, nz = m.z + m.vz * dt;
      const home = Math.hypot(nx - m.hx, nz - m.hz) < 0.6; // their own collider stays at their spot
      if (!home && col.solidAt(nx, nz)) { m.vx *= -0.35; m.vz *= -0.35; } else { m.x = nx; m.z = nz; } // bounce off walls
      m.cy += m.vy * dt;
      m.q.premultiply(_dq.setFromAxisAngle(m.ax, m.spin * dt));
      const ground = groundAt(m.x, m.z, m.cy + 0.3);
      if (m.cy - 0.3 <= ground && m.vy < 0) {
        if (!m.bounced && m.vy < -4) { m.bounced = true; m.vy *= -0.3; m.vx *= 0.45; m.vz *= 0.45; m.spin *= 0.5; m.cy = ground + 0.3; }
        else { // flat on their back, head the way the tumble left it
          m.state = 'down'; m.t = 0; const yaw = _e.setFromQuaternion(m.q, 'YXZ').y;
          m.lieQ.setFromEuler(_e.set(-Math.PI / 2, yaw, 0, 'YXZ')); m.upQ.setFromAxisAngle(_up, yaw);
        }
      }
      poseFall(m.w.ch,'fly',m.t);
    } else if (m.state === 'down') {
      const ground = groundAt(m.x, m.z);
      m.q.slerp(m.lieQ, Math.min(1, dt * 12)); m.cy += (ground + 0.24 - m.cy) * Math.min(1, dt * 14);
      poseFall(m.w.ch,'lie',m.t);
      if (m.t >= DOWN_S) { m.state = 'rise'; m.t = 0; }
    } else if (m.state === 'rise') {
      const ground = groundAt(m.x, m.z), k = Math.min(1, m.t / RISE_S);
      m.cy = ground + recover(m.q,m.lieQ,m.upQ,k);
      poseFall(m.w.ch,'up',m.t,k);
      if (k >= 1) { m.state = 'back'; m.t = 0; }
    } else { // walk back to their spot, then turn to face the street again
      const ex = m.hx - m.x, ez = m.hz - m.z, d = Math.hypot(ex, ez);
      if (d > 0.04) { const st = Math.min(d, WALK * dt); m.x += ex / d * st; m.z += ez / d * st; _yaw.setFromAxisAngle(_up, Math.atan2(ex, ez)); }
      else { m.x = m.hx; m.z = m.hz; _yaw.setFromAxisAngle(_up, m.yaw); }
      m.q.slerp(_yaw, Math.min(1, dt * 8));
      poseWalk(m.w.ch,m.t*WALK*Math.PI/.74,d > .04 ? WALK : 0,m.t);
      m.cy = groundAt(m.x, m.z) + 0.95;
      if (d <= 0.04 && m.q.angleTo(_yaw) < 0.02) { m.state = 'stand'; m.tilt = 0; pose(m); m.g.position.set(m.x, groundAt(m.x, m.z), m.z); return; }
    }
    place(m);
  }
  function update(dt, px = Infinity, pz = Infinity) {
    for (const m of list) {
      waveUpdate(m.w, dt, Math.hypot(px - m.x, pz - m.z), m.state === 'stand'); // a wave as you walk up (not while they're down)
      if (m.state === 'stand') {
        if (m.wob > 0) { m.wob = Math.max(0, m.wob - dt * 2.5); m.tilt = 0.28 * m.wob * Math.sin((1 - m.wob) * 14 + 1.4); pose(m); } else if (m.tilt) { m.tilt = 0; pose(m); }
        continue;
      }
      rag(m, dt);
    }
  }
  return { x: at.x, z: at.z, group, people: list, punch, update };
}

// Cameos: friends standing around campus. They turn to you and wave when you walk up. No quest logic.
//   Samarth on the sideline of the soccer field (Ludwig), Thomas by the baseball field (Shipley), Alan outside Iribe,
//   Lily out front of Eppley, Colin out front of Stamp.
const CAMEOS = [
  { name: 'Samarth', where: 'soccer', o: { shirt: '#e21833', top: 'merch', pants: '#1c1c1c', skin: '#a8734f', hair: '#17110d', eyes: '#6b4423', glasses: true } },
  { name: 'Thomas', where: 'baseball', o: { shirt: '#161616', trim: '#101010', top: 'henley', pants: '#b9b3a3', skin: '#f2cdb0', hair: '#e3c56b', eyes: '#6b4423', cup: true } },
  { name: 'Alan', where: 'iribe', o: { shirt: '#3b3b44', trim: '#ffd200', pants: '#2b3442', skin: '#ecc9a4', hair: '#0e0e10', eyes: '#2a1c12' } },
  { name: 'Lily', where: 'eppley', o: { shirt: '#8e5bd0', trim: '#7646b8', top: 'tee', pants: '#2b3442', skin: '#ecc9a4', hair: '#0e0e10', style: 'long', eyes: '#0d0d0f' } },
  { name: 'Colin', where: 'stamp', o: { shirt: '#3f7a5a', trim: '#346649', top: 'hoodie', pants: '#3b3b44', skin: '#ecc9a4', hair: '#0e0e10', eyes: '#0d0d0f' } },
  // no name given yet: she has no name tag
  { name: null, where: 'centreville', o: { shirt: '#f79cc3', trim: '#ee86b2', top: 'tee', pants: '#5c86c9', skin: '#f0c9a8', hair: '#cfa867', style: 'long', eyes: '#6b4423' } },
];
export function buildCameos({ scene, col, height, lm, world, props, diamond, tags }) {
  const posts = [...(props?.placed?.lamps || []), ...(props?.placed?.benches || [])]; // [x, y, z, ...]: lamps are not walls, so the wall check misses them
  // somewhere to stand with nothing solid within 2 m and no lamp post or bench within 3 m
  const open = (x, z) => { for (let dx = -2; dx <= 2; dx += 0.2) for (let dz = -2; dz <= 2; dz += 0.2) if (dx * dx + dz * dz <= 4 && col.solidAt(x + dx, z + dz)) return false; return !posts.some((p) => Math.hypot(p[0] - x, p[2] - z) < 3); };
  // the first open spot on a ring of radius r around (cx, cz), starting toward (tx, tz)
  const ringSpot = (cx, cz, r, tx = cx, tz = cz + 1) => {
    const a0 = Math.atan2(tx - cx, tz - cz);
    for (let k = 0; k < 16; k++) { const a = a0 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * (Math.PI / 8), x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; if (open(x, z)) return { x, z, face: Math.atan2(cx - x, cz - z) + Math.PI }; }
    return null;
  };
  // beside a quest building's door, facing out
  const byDoor = (key) => { const d = lm.interact.find((i) => i.key === key)?.door; if (!d) return null; for (const out of [3.5, 5, 6.5]) for (const along of [3.5, 5, 6.5, 8]) for (const s of [1, -1]) { const x = d.x + d.nx * out - d.nz * along * s, z = d.z + d.nz * out + d.nx * along * s; if (open(x, z)) return { x, z, face: Math.atan2(d.nx, d.nz) }; } return null; };
  const spots = {
    soccer: () => { const f = lm.stands?.ludwig; if (!f) return null; const h = f.wid / 2 + 3; for (const s of [1, -1]) { const x = f.cx - f.lz * h * s, z = f.cz + f.lx * h * s; if (open(x, z)) return { x, z, face: Math.atan2(f.cx - x, f.cz - z) }; } return null; }, // facing the pitch
    baseball: () => { // on deck at Shipley Field: in foul ground on the first-base side of home plate, watching the mound
      if (diamond) { const { home: [hx, hz], out: [dx, dz], first: [rx, rz] } = diamond; for (const [u, w] of [[3, 8], [5, 10], [1, 9], [8, 12], [3, -8], [5, -10]]) { const x = hx + dx * u + rx * w, z = hz + dz * u + rz * w; if (open(x, z)) return { x, z, face: Math.atan2(hx + dx * 18.4 - x, hz + dz * 18.4 - z) }; } }
      const b = world.buildings.find((q) => /Shipley/i.test(q.n || '')); if (!b) return null; let cx = 0, cz = 0; const n = b.p.length / 2; for (let i = 0; i < b.p.length; i += 2) { cx += b.p[i] / 10 / n; cz += b.p[i + 1] / 10 / n; } const r = Math.max(...Array.from({ length: n }, (_, i) => Math.hypot(b.p[i * 2] / 10 - cx, b.p[i * 2 + 1] / 10 - cz))) + 5; return ringSpot(cx, cz, r); },
    centreville: () => { // out front of Centreville Hall, on the side facing the middle of campus
      const b = world.buildings.find((q) => /^Centreville Hall/i.test(q.n || '')); if (!b) return null;
      let cx = 0, cz = 0; const n = b.p.length / 2; for (let i = 0; i < b.p.length; i += 2) { cx += b.p[i] / 10 / n; cz += b.p[i + 1] / 10 / n; }
      const r = Math.max(...Array.from({ length: n }, (_, i) => Math.hypot(b.p[i * 2] / 10 - cx, b.p[i * 2 + 1] / 10 - cz)));
      for (const k of [0.75, 0.9, 1.05, 1.2]) { const at = ringSpot(cx, cz, r * k + 3, 0, 0); if (at) return at; }
      return null;
    },
    iribe: () => byDoor('iribe'), eppley: () => byDoor('eppley'), stamp: () => byDoor('stamp'),
  };
  const group = new THREE.Group(); group.name = 'cameos'; scene.add(group);
  const list = [];
  for (const c of CAMEOS) {
    const at = spots[c.where](); if (!at) { console.warn(`[cameos] nowhere to stand for ${c.name}`); continue; }
    const g = new THREE.Group(), w = wavingAvatar(c.o); g.add(w.g); if (c.name) tags?.add(g, c.name);
    g.position.set(at.x, col.groundAt(at.x, at.z, height(at.x, at.z) + 0.5), at.z); g.rotation.y = at.face;
    group.add(g); col.addCircle(at.x, at.z, 0.35, g.position.y + 1.8);
    list.push({ name: c.name, x: at.x, z: at.z, g, w, yaw: at.face, home: at.face });
  }
  // every frame: wave at you when you come close, turned your way while you are; back to where they were looking after
  function update(dt, px, pz) {
    for (const m of list) {
      const d = Math.hypot(px - m.x, pz - m.z);
      waveUpdate(m.w, dt, d);
      const want = d < WAVE_OFF ? Math.atan2(px - m.x, pz - m.z) : m.home;
      let turn = want - m.yaw; turn -= Math.round(turn / (2 * Math.PI)) * 2 * Math.PI;
      m.yaw += turn * Math.min(1, dt * 4); m.g.rotation.y = m.yaw;
    }
  }
  return { list, update };
}
