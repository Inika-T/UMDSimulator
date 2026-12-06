// The UH-1H "Huey" by the Manufacturing Building on Regents Drive: donated to Aerospace Engineering by the Maryland
// National Guard in 1998, no engine, broken windows, sitting on its skids (with ground-handling wheels) on a concrete
// pad along the treeline. Today it's charcoal black with a red-and-white tail rotor and yellow-tipped blades.
// Grad students sit in the cockpit; on football days it's a tailgate spot. One merged mesh plus a spinning rotor.
import * as THREE from 'three';
import { Kit } from './kit.js';

const BODY = '#2b2d30', BODY2 = '#3a3d41', GLASS = '#1c2a33', CRACK = '#c9d4d8', SKID = '#2a2a2a', PAD = '#b9b2a6';

function hueyKit(k) {
  // local frame: nose toward +z, ground at y = 0. Cabin ~2.6 m wide, fuselage ~12.7 m nose to tail.
  k.box(9.4, 0.3, 6.2, PAD, 0, 0.15, -0.6); // concrete pad
  const y0 = 0.62; // skids + wheels lift the belly
  // skids: two long tubes with upturned toes, cross tubes, ground-handling wheels
  for (const sx of [-1.25, 1.25]) {
    k.cyl(0.07, 0.07, 4.6, 6, SKID, sx, y0 - 0.38, 0.3, 0, Math.PI / 2);
    k.cyl(0.07, 0.07, 0.7, 6, SKID, sx, y0 - 0.22, 2.75, 0, -0.6);
    for (const z of [-1.2, 1.6]) { k.cyl(0.11, 0.11, 0.12, 10, '#111', sx * 1.08, y0 - 0.38, z, 0, 0, Math.PI / 2); k.box(0.05, 0.3, 0.05, SKID, sx * 1.04, y0 - 0.3, z); }
  }
  for (const z of [-0.9, 1.4]) { k.cyl(0.06, 0.06, 2.5, 6, SKID, 0, y0 - 0.1, z, 0, 0, Math.PI / 2); for (const sx of [-1.2, 1.2]) k.cyl(0.06, 0.06, 0.6, 6, SKID, sx, y0 - 0.25, z, 0, 0, sx * 0.4); }
  // cabin: a box with a rounded nose and a roof hump for the transmission
  k.box(2.5, 1.9, 4.0, BODY, 0, y0 + 0.95, 0.2);
  k.sphere(1.25, BODY, 0, y0 + 0.95, 2.2, 1, 0.78, 1.0, 12, 8);
  k.box(1.5, 0.7, 2.4, BODY2, 0, y0 + 2.1, -0.2); // transmission fairing
  k.box(1.1, 0.6, 1.6, BODY2, 0, y0 + 2.1, -1.9); // engine cowl (empty)
  // windows: windscreen and chin bubbles, cabin door windows; some broken (pale crack lines)
  k.sphere(1.27, GLASS, 0, y0 + 1.15, 2.25, 0.96, 0.55, 0.92, 12, 6);
  for (const sx of [-1, 1]) {
    k.box(0.04, 0.6, 0.8, GLASS, sx * 1.26, y0 + 1.35, 1.0);
    k.box(0.04, 0.6, 1.1, GLASS, sx * 1.26, y0 + 1.35, -0.4);
    k.box(0.045, 0.04, 0.7, CRACK, sx * 1.265, y0 + 1.4, 1.0, 0, 0.5);
    k.box(0.045, 0.04, 0.5, CRACK, sx * 1.265, y0 + 1.3, -0.5, 0, -0.7);
    k.box(0.03, 1.6, 0.05, '#1a1b1d', sx * 1.27, y0 + 0.95, 0.4); // door seam
  }
  // tail boom: tapering back, horizontal stabilizer, fin, red/white tail rotor
  k.add(new THREE.CylinderGeometry(0.32, 0.62, 6.2, 10).rotateX(Math.PI / 2), BODY, new THREE.Matrix4().makeTranslation(0, y0 + 1.55, -4.9));
  k.box(2.6, 0.06, 0.6, BODY2, 0, y0 + 1.5, -6.0);
  k.box(0.12, 1.5, 1.0, BODY, 0, y0 + 2.2, -7.9, 0, -0.45);
  k.box(0.13, 0.3, 0.5, '#e21833', 0, y0 + 2.85, -8.2, 0, -0.45);
  k.box(0.13, 0.2, 0.5, '#f4f1ea', 0, y0 + 2.62, -8.1, 0, -0.45);
  k.cyl(0.07, 0.07, 0.2, 6, BODY2, 0.15, y0 + 2.35, -8.0, 0, 0, Math.PI / 2);
  for (const [s, c] of [[1, '#e21833'], [-1, '#f4f1ea']]) k.box(0.04, 1.3, 0.12, c, 0.27, y0 + 2.35 + s * 0.35, -8.0, 0, 0, 0);
  // plaque on a post by the nose
  k.cyl(0.04, 0.04, 0.9, 6, '#555', 1.9, 0.75, 3.3); k.box(0.45, 0.32, 0.04, '#3b3b3b', 1.9, 1.25, 3.3, 0, -0.5);
  return k;
}
function rotorKit(k) {
  // two-bladed main rotor, ~14.6 m across: dark blades with a yellow tip stripe; the blades droop a little
  k.cyl(0.12, 0.12, 0.7, 8, BODY2, 0, 0.35, 0);
  k.box(0.7, 0.18, 0.3, BODY2, 0, 0.72, 0);
  for (const s of [-1, 1]) {
    k.box(6.6, 0.06, 0.53, '#1e1f21', s * 3.9, 0.7 - 0.12, 0, 0, 0, s * -0.035);
    k.box(0.35, 0.062, 0.535, '#f2c230', s * 6.9, 0.7 - 0.24, 0, 0, 0, s * -0.035);
  }
  return k;
}

export function buildHuey({ scene, col, height, world }) {
  const mfg = world.buildings.find((b) => b.n === 'Manufacturing Building'); if (!mfg) return null;
  // north side of the building (smaller z), along the treeline
  let x0 = 0, zMin = Infinity; const n = mfg.p.length / 2;
  for (let i = 0; i < mfg.p.length; i += 2) { x0 += mfg.p[i] / 10 / n; zMin = Math.min(zMin, mfg.p[i + 1] / 10); }
  let x = x0, z = zMin - 13;
  const ry = Math.PI / 2; // nose east, broadside to the building
  const clear = (cx, cz) => { for (const [u, v] of [[0, 0], [4, 0], [-4, 0], [-8, 0], [0, 2], [0, -2]]) { const px = cx + Math.sin(ry) * u + Math.cos(ry) * v, pz = cz + Math.cos(ry) * u - Math.sin(ry) * v; if (col.solidAt(px, pz)) return false; } return true; };
  for (let i = 0; i < 20 && !clear(x, z); i++) z -= 2;
  const y = height(x, z);
  const body = hueyKit(new Kit()).mesh('huey');
  const rotor = rotorKit(new Kit()).mesh('huey-rotor');
  const group = new THREE.Group(); group.name = 'huey';
  group.position.set(x, y, z); group.rotation.y = ry;
  rotor.position.set(0, 0.62 + 2.45, -0.2);
  group.add(body, rotor); scene.add(group);
  // collision: the fuselage (cabin + boom) as an oriented box; you stand next to the cockpit door to use it
  const c = Math.cos(ry), s = Math.sin(ry);
  const toW = (u, v) => [x + s * v + c * u, z + c * v - s * u];
  col.addSolid({ ring: [toW(-1.3, -2.0), toW(1.3, -2.0), toW(1.3, 3.4), toW(-1.3, 3.4)], holes: [], base: y, top: y + 3.0, bottomY: y - 1, name: 'UH-1H Huey' });
  col.addSolid({ ring: [toW(-0.5, -8.4), toW(0.5, -8.4), toW(0.5, -2.0), toW(-0.5, -2.0)], holes: [], base: y + 1.0, top: y + 2.4, bottomY: y + 1.0, name: 'UH-1H Huey' });
  const [dx, dz] = toW(2.4, 1.4); // the cockpit door on the side away from the building
  // tailgaters on football days: a ring of people with coolers
  const crowd = new Kit();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, r = 6 + (i % 3) * 1.3, px = Math.cos(a) * r, pz = Math.sin(a) * r + 1;
    const shirt = ['#e21833', '#ffd200', '#111111', '#f4f1ea'][i % 4];
    crowd.box(0.38, 0.6, 0.25, shirt, px, 0.95, pz, -a); crowd.box(0.32, 0.65, 0.22, '#2b3442', px, 0.33, pz, -a); crowd.sphere(0.14, '#d8a27a', px, 1.4, pz);
    if (i % 3 === 0) crowd.box(0.6, 0.4, 0.4, i % 2 ? '#2d6ad8' : '#e21833', px * 0.8, 0.2, pz * 0.8, a);
  }
  const crowdMesh = crowd.mesh('huey-tailgate'); crowdMesh.visible = false; group.add(crowdMesh);
  let spin = 0, spinV = 0;
  return {
    x, z, y, door: { x: dx, z: dz }, group,
    // start attempt: a working start spins the rotor up for a few seconds; a sputter only twitches it
    start(ok) { spinV = ok ? 9 : 1.2; spin = ok ? 7 : 1.2; },
    setTailgate(on) { crowdMesh.visible = on; },
    update(dt) {
      if (spin > 0) { spin -= dt; rotor.rotation.y += spinV * dt * Math.min(1, spin); }
    },
  };
}
