// Small figures for quests: the Jim Henson memorial by Stamp (Henson in bronze sitting on a bench, Kermit beside
// him, placed where OpenStreetMap has "Jim Henson and Kermit Statue"), and the friend waiting for your ice cream.
import * as THREE from 'three';
import { Kit } from './kit.js';

const BRONZE = '#6e5a3c', DARK = '#4a3c28', KERMIT = '#4f9a3a', GRANITE = '#a19c95';

function hensonKit(k) {
  // bench (bronze too), facing +z; Henson sits on the left half, Kermit on the right
  k.box(2.2, 0.08, 0.55, DARK, 0, 0.48, 0); k.box(2.2, 0.5, 0.06, DARK, 0, 0.78, -0.26);
  for (const x of [-1, 1]) { k.box(0.08, 0.48, 0.5, DARK, x, 0.24, 0); k.box(0.08, 0.3, 0.5, DARK, x, 0.66, 0); }
  k.box(2.8, 0.12, 1.3, GRANITE, 0, 0.06, 0.15); // plinth
  // Jim Henson: seated, legs crossed, beard, hand toward Kermit
  const x = -0.45;
  k.box(0.46, 0.62, 0.3, BRONZE, x, 0.86, -0.05); // torso
  k.box(0.42, 0.16, 0.5, BRONZE, x, 0.58, 0.18); // thighs
  k.box(0.17, 0.48, 0.16, BRONZE, x - 0.1, 0.3, 0.42); k.box(0.17, 0.16, 0.42, BRONZE, x + 0.12, 0.68, 0.32, 0, 0.25); // legs, one crossed
  k.sphere(0.15, BRONZE, x, 1.35, -0.02, 1, 1.15, 1);
  k.sphere(0.12, DARK, x, 1.25, 0.06, 1, 1.1, 0.8); // beard
  k.sphere(0.16, DARK, x, 1.42, -0.06, 1.05, 0.7, 1.05); // hair
  k.box(0.12, 0.45, 0.12, BRONZE, x - 0.27, 0.86, 0.02, 0, 0, 0.15);
  k.box(0.12, 0.12, 0.5, BRONZE, x + 0.25, 0.72, 0.14, 0, 0.2); // arm reaching toward Kermit
  // Kermit, sitting on the bench, green (the statue's Kermit is bronze; a green frog reads better at game scale)
  const kx = 0.35;
  k.sphere(0.13, KERMIT, kx, 0.66, 0.02, 1, 1.2, 0.9);
  k.sphere(0.1, KERMIT, kx, 0.88, 0.04, 1.2, 0.8, 1);
  for (const s of [-1, 1]) { k.sphere(0.045, '#f4f1ea', kx + s * 0.05, 0.96, 0.09); k.sphere(0.018, '#111', kx + s * 0.05, 0.965, 0.13); }
  k.box(0.2, 0.03, 0.06, '#c9302c', kx, 0.86, 0.12); // mouth
  for (const s of [-1, 1]) k.box(0.05, 0.05, 0.3, KERMIT, kx + s * 0.07, 0.53, 0.2);
  k.cone(0.13, 0.08, 8, KERMIT, kx, 0.79, 0.03); // collar points
  return k;
}

export function buildHenson({ world, scene, col, height }) {
  const pt = world.points.find((p) => /Henson/i.test(p.n || '')); if (!pt) return null;
  const x = pt.x / 10, z = pt.z / 10, y = height(x, z);
  // face away from Stamp (the bench sits with its back to the building)
  const stamp = world.landmarks.stamp, ry = stamp ? Math.atan2(x - stamp.x / 10, z - stamp.z / 10) : 0;
  const m = hensonKit(new Kit()).mesh('jim-henson-memorial');
  m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
  for (const offset of [-0.75, 0, 0.75]) {
    col.addCrashProp(x + offset * Math.cos(ry), z - offset * Math.sin(ry), 0.35, y, y + 1.03);
  }
  // the free end of the bench, next to Kermit, is where you sit
  return { x, z, y, ry, seat: { x: x + Math.cos(ry) * 0.9 + Math.sin(ry) * 0.9, z: z - Math.sin(ry) * 0.9 + Math.cos(ry) * 0.9 } };
}

// a friend in a Terps shirt, waving, for the ice cream delivery
export function friendMesh() {
  const k = new Kit();
  k.box(0.3, 0.8, 0.2, '#2b3442', 0, 0.4, 0); k.box(0.42, 0.6, 0.26, '#e21833', 0, 1.1, 0); k.box(0.3, 0.12, 0.27, '#ffd200', 0, 1.2, 0.001);
  k.sphere(0.15, '#d8a27a', 0, 1.58, 0); k.sphere(0.16, '#2a1c14', 0, 1.65, -0.03, 1, 0.7, 1);
  k.box(0.1, 0.55, 0.1, '#d8a27a', 0.32, 1.65, 0, 0, 0, -0.35); // waving arm
  const m = k.mesh('friend'); m.visible = false;
  return m;
}
void THREE;
