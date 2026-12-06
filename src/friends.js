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
