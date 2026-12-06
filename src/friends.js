// Named friends you meet for quests: James and Leeann on the patio out front of Terrapin's Turf (trivia night).
// Low-poly avatars in the same style as the rest of campus, each with a floating name tag.
import * as THREE from 'three';
import { Kit } from './kit.js';

// a standing student, facing +z. o: { shirt, trim, pants, skin, hair, long (hair down the back), cup (holding a drink) }
export function avatar(o) {
  const k = new Kit();
  for (const x of [-0.09, 0.09]) { k.box(0.13, 0.8, 0.16, o.pants, x, 0.4, 0); k.box(0.14, 0.08, 0.24, '#f2f2ec', x, 0.04, 0.03); } // legs, sneakers
  k.box(0.42, 0.6, 0.25, o.shirt, 0, 1.1, 0); // torso
  k.box(0.43, 0.1, 0.26, o.trim, 0, 1.0, 0.001); // a stripe across the hoodie
  for (const s of [-1, 1]) k.box(0.1, 0.56, 0.12, o.shirt, s * 0.27, 1.1, 0, 0, 0, s * 0.08); // arms
  k.sphere(0.15, o.skin, 0, 1.58, 0); // head
  k.sphere(0.16, o.hair, 0, 1.65, -0.03, 1, 0.7, 1); // hair
  if (o.long) k.box(0.28, 0.42, 0.08, o.hair, 0, 1.42, -0.12);
  if (o.cup) { k.cyl(0.045, 0.035, 0.14, 8, '#e21833', 0.3, 0.86, 0.1); k.cyl(0.046, 0.046, 0.02, 8, '#f4f1ea', 0.3, 0.94, 0.1); }
  return k.mesh('friend');
}

// a name tag that always faces the camera
export function nameTag(text) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
  const c = cv.getContext('2d');
  c.fillStyle = 'rgba(20,20,20,0.72)'; c.beginPath(); c.roundRect(4, 8, 248, 48, 22); c.fill();
  c.fillStyle = '#ffd200'; c.font = '700 30px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 128, 33);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthWrite: false }));
  s.scale.set(1.2, 0.3, 1); s.position.y = 2.15;
  return s;
}

// James and Leeann stand out front of the Turf, 3-4 m to the side of its door, facing the street
export function buildTurfFriends({ scene, col, height, lm }) {
  const door = lm.interact.find((i) => i.key === 'turf'); if (!door) return null;
  // somewhere open beside the door (not inside the bar or a sign)
  let at = null;
  for (const [dx, dz] of [[4, 0], [-4, 0], [0, 4], [0, -4], [5, 3], [-5, 3], [5, -3], [-5, -3]]) {
    const x = door.x + dx, z = door.z + dz;
    if (!col.solidAt(x, z) && !col.solidAt(x + 1.2, z) && !col.solidAt(x - 1.2, z)) { at = { x, z }; break; }
  }
  if (!at) at = { x: door.x, z: door.z };
  const people = [
    { name: 'James', o: { shirt: '#e21833', trim: '#ffd200', pants: '#2f3d5c', skin: '#c68a63', hair: '#1f1712' }, dx: -0.6 },
    { name: 'Leeann', o: { shirt: '#1c1c1c', trim: '#ffd200', pants: '#3b3b44', skin: '#e3b48f', hair: '#3a2416', long: true, cup: true }, dx: 0.6 },
  ];
  const face = Math.atan2(door.x - at.x, door.z - at.z) + Math.PI; // turned away from the bar, toward the street
  const group = new THREE.Group(); group.name = 'turf-friends';
  for (const p of people) {
    const g = new THREE.Group();
    g.add(avatar(p.o)); g.add(nameTag(p.name));
    const x = at.x + Math.cos(face) * p.dx, z = at.z - Math.sin(face) * p.dx;
    g.position.set(x, col.groundAt(x, z, height(x, z) + 0.5), z); g.rotation.y = face + (p.dx < 0 ? 0.35 : -0.35); // turned a bit toward each other
    group.add(g);
    col.addCircle(x, z, 0.35, g.position.y + 1.8);
  }
  scene.add(group);
  return { x: at.x, z: at.z, group };
}

// Cameos: three friends standing around campus with one thing to say each (E next to them). No quest logic.
//   Samarth on the sideline of the soccer field (Ludwig), Thomas by the baseball field (Shipley), Alan outside Iribe.
const CAMEOS = [
  { name: 'Samarth', where: 'soccer', o: { shirt: '#f4f1ea', trim: '#e21833', pants: '#1c1c1c', skin: '#a8734f', hair: '#17110d' },
    lines: ['"Next goal wins." It has been next goal wins for forty minutes.', '"You playing? We need one more. We always need one more."'] },
  { name: 'Thomas', where: 'baseball', o: { shirt: '#2f3d5c', trim: '#f4f1ea', pants: '#b9b3a3', skin: '#e3b48f', hair: '#6b4a2e' },
    lines: ['"Bottom of the ninth, two outs. I am mostly here for the sunflower seeds."', '"Shipley is the best seat on campus and nobody knows it."'] },
  { name: 'Alan', where: 'iribe', o: { shirt: '#3b3b44', trim: '#ffd200', pants: '#2b3442', skin: '#d9a57c', hair: '#1d1611', cup: true },
    lines: ['"It compiled on the first try. I do not trust it."', '"I have been in Iribe since Tuesday. What day is it?"'] },
];
export function buildCameos({ scene, col, height, lm, world }) {
  const open = (x, z) => !col.solidAt(x, z) && !col.solidAt(x + 0.8, z) && !col.solidAt(x - 0.8, z) && !col.solidAt(x, z + 0.8) && !col.solidAt(x, z - 0.8);
  // the first open spot on a ring of radius r around (cx, cz), starting toward (tx, tz)
  const ringSpot = (cx, cz, r, tx = cx, tz = cz + 1) => {
    const a0 = Math.atan2(tx - cx, tz - cz);
    for (let k = 0; k < 16; k++) { const a = a0 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * (Math.PI / 8), x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; if (open(x, z)) return { x, z, face: Math.atan2(cx - x, cz - z) + Math.PI }; }
    return null;
  };
  const spots = {
    soccer: () => { const f = lm.stands?.ludwig; if (!f) return null; const h = f.wid / 2 + 3; for (const s of [1, -1]) { const x = f.cx - f.lz * h * s, z = f.cz + f.lx * h * s; if (open(x, z)) return { x, z, face: Math.atan2(f.cx - x, f.cz - z) }; } return null; }, // facing the pitch
    baseball: () => { const b = world.buildings.find((q) => /Shipley/i.test(q.n || '')); if (!b) return null; let cx = 0, cz = 0; const n = b.p.length / 2; for (let i = 0; i < b.p.length; i += 2) { cx += b.p[i] / 10 / n; cz += b.p[i + 1] / 10 / n; } const r = Math.max(...Array.from({ length: n }, (_, i) => Math.hypot(b.p[i * 2] / 10 - cx, b.p[i * 2 + 1] / 10 - cz))) + 5; return ringSpot(cx, cz, r); },
    iribe: () => { const d = lm.interact.find((i) => i.key === 'iribe')?.door; if (!d) return null; for (const s of [1, -1]) { const x = d.x + d.nx * 3.5 - d.nz * 3.5 * s, z = d.z + d.nz * 3.5 + d.nx * 3.5 * s; if (open(x, z)) return { x, z, face: Math.atan2(d.nx, d.nz) }; } return null; }, // beside the door, facing out
  };
  const group = new THREE.Group(); group.name = 'cameos'; scene.add(group);
  const list = [];
  for (const c of CAMEOS) {
    const at = spots[c.where](); if (!at) { console.warn(`[cameos] nowhere to stand for ${c.name}`); continue; }
    const g = new THREE.Group(); g.add(avatar(c.o)); g.add(nameTag(c.name));
    g.position.set(at.x, col.groundAt(at.x, at.z, height(at.x, at.z) + 0.5), at.z); g.rotation.y = at.face;
    group.add(g); col.addCircle(at.x, at.z, 0.35, g.position.y + 1.8);
    list.push({ name: c.name, x: at.x, z: at.z, lines: c.lines });
  }
  return list;
}
