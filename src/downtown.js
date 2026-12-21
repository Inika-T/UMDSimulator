// Downtown College Park as it is now: the shops and restaurants on Route 1 between Lehigh Road and Hartwick Road,
// and on Knox Road. Names and positions are OpenStreetMap's (fetched December 2026); each one gets a shopfront on the
// nearest street-facing wall of the building it is in: a glass front with a door, an awning and a sign in its colours.
// Not here: Terrapin's Turf and Cornerstone (they have their own fronts), and the 7313 Baltimore Avenue strip.
import * as THREE from 'three';
import { Kit, signMaterial } from './kit.js';
import { proj, decodeRing } from './data.js';
import { paved } from './paths.js';

// name, lat, lon, awning/sign colour, lettering colour
export const SHOPS = [
  ['BLAZE PIZZA', 38.98178, -76.93758, '#e8590c', '#ffffff'],
  ["TODAY'S HAIR", 38.98173, -76.93840, '#3b3d40', '#ffffff'],
  ['POTBELLY', 38.98173, -76.93812, '#5b2d1a', '#f3c23c'],
  ['PIZZA KINGDOM', 38.98172, -76.93832, '#a3201d', '#ffe9b0'],
  ['CHASE', 38.98172, -76.93757, '#0f5aa6', '#ffffff'],
  ['THE TATTOOERY', 38.98169, -76.93816, '#1c1c1c', '#e6e3dc'],
  ['ADIDAS · STRIPE 3', 38.98162, -76.93756, '#111111', '#ffffff'],
  ["CLUCKSTER'S", 38.98153, -76.93755, '#d9a21b', '#2a1a10'],
  ['POPEYES', 38.98149, -76.93741, '#f15a22', '#ffffff'],
  ['INSOMNIA COOKIES', 38.98142, -76.93880, '#4b2a7a', '#ffffff'],
  ['MARATHON DELI', 38.98133, -76.93813, '#1f4f9a', '#ffffff'],
  ['REVO NAIL & SPA', 38.98121, -76.93813, '#b0527a', '#ffffff'],
  ['QU JAPAN', 38.98114, -76.93810, '#1c1c1c', '#e03a2f'],
  ['SHAKE SHACK', 38.98106, -76.93877, '#2b2e2b', '#6cc24a'],
  ["RAISING CANE'S", 38.98102, -76.93816, '#b2272d', '#ffffff'],
  ['THE GREENE TURTLE', 38.98086, -76.93899, '#1f5c3a', '#f3c23c'],
  ['CAVA', 38.98072, -76.93902, '#f4a01c', '#2a1a10'],
  ['FIVE GUYS', 38.98064, -76.93901, '#d21f26', '#ffffff'],
  ['BANK OF AMERICA', 38.98061, -76.93819, '#12326e', '#ffffff'],
  ['LEDO PIZZA', 38.98056, -76.93693, '#1f6b3a', '#ffffff'],
  ['STARBUCKS', 38.98054, -76.93896, '#0b5a3e', '#ffffff'],
  ["R.J. BENTLEY'S", 38.98051, -76.93755, '#7a1e1e', '#f3d9a0'],
  ['CHIPOTLE', 38.98047, -76.93895, '#6b1d14', '#ffffff'],
  ['M&T BANK', 38.98041, -76.93639, '#1f6b3a', '#ffd200'],
  ['HONEY PIG BBQ', 38.98034, -76.93895, '#c0392b', '#ffe9b0'],
  ["ALINA'S HAIR SALON", 38.98032, -76.93771, '#5a3d7a', '#ffffff'],
  ['BANANAS HAIR DESIGN', 38.98022, -76.93673, '#e0b21c', '#2a1a10'],
  ['NOODLES & COMPANY', 38.98013, -76.93898, '#c8102e', '#ffffff'],
  ['PANDA EXPRESS', 38.98001, -76.93883, '#c8102e', '#ffffff'],
  ['COLD STONE CREAMERY', 38.98001, -76.93870, '#8a1f2b', '#ffffff'],
  ["DOMINO'S", 38.97997, -76.93851, '#0b5fa5', '#ffffff'],
  ['CVS PHARMACY', 38.97995, -76.93832, '#cc0000', '#ffffff'],
  ['&PIZZA', 38.97993, -76.93817, '#111111', '#ffffff'],
];
const ROUTE1_X = 345, NEAR_ROUTE1 = 45; // Baltimore Avenue runs north-south here; shops beside it face it
const REACH = 16, WIDTH = 6, MIN_W = 2.6, SKIP = /^(Terrapin's Turf|Cornerstone Grill & Loft)$/;

const pip = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };

// the wall a shop fronts on: the nearest one, preferring a wall with a street or walk in front of it
export function placeShops(world, shops = SHOPS) {
  const onPaved = paved(world), rings = [];
  for (const b of world.buildings) { if (SKIP.test(b.n || '')) continue; const r = decodeRing(b.p); if (r.length < 3) continue; const xs = r.map((p) => p[0]), zs = r.map((p) => p[1]); rings.push({ b, r, x0: Math.min(...xs) - REACH, x1: Math.max(...xs) + REACH, z0: Math.min(...zs) - REACH, z1: Math.max(...zs) + REACH }); }
  const out = [];
  for (const [name, lat, lon, bg, fg] of shops) {
    const [px, pz] = proj(lat, lon); let best = null;
    for (const { b, r, x0, x1, z0, z1 } of rings) {
      if (px < x0 || px > x1 || pz < z0 || pz > z1) continue;
      for (let i = 0; i < r.length; i++) {
        const a = r[i], c = r[(i + 1) % r.length], dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz); if (L < MIN_W) continue;
        const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (L * L)));
        const x = a[0] + dx * t, z = a[1] + dz * t, d = Math.hypot(px - x, pz - z); if (d > REACH) continue;
        let nx = dz / L, nz = -dx / L; if (pip(x + nx * 0.2, z + nz * 0.2, r)) { nx = -nx; nz = -nz; }
        const away = Math.abs(x - ROUTE1_X) < NEAR_ROUTE1 && nx * (ROUTE1_X - x) <= 0.3 * Math.abs(ROUTE1_X - x);
        let score = d + (away ? 6 : 0); if (best && score >= best.score) continue;
        if (!onPaved(x + nx * 4, z + nz * 4, 3)) score += 7;
        if (!best || score < best.score) best = { score, name, bg, fg, b, edge: b.id + ':' + i, ax: a[0], az: a[1], rx: dx / L, rz: dz / L, nx, nz, L, s: t * L };
      }
    }
    if (best) out.push(best); else console.warn(`[downtown] no wall for ${name}`);
  }
  // neighbours on one wall share it: each front is as wide as the gap allows, kept inside the wall
  const walls = new Map(); for (const s of out) (walls.get(s.edge) || walls.set(s.edge, []).get(s.edge)).push(s);
  for (const list of walls.values()) {
    list.sort((a, b) => a.s - b.s);
    list.forEach((s, i) => {
      const gap = Math.min(i ? s.s - list[i - 1].s : Infinity, i < list.length - 1 ? list[i + 1].s - s.s : Infinity);
      s.w = Math.max(MIN_W, Math.min(WIDTH, gap - 0.3, s.L - 0.4));
      s.s = Math.max(s.w / 2 + 0.2, Math.min(s.L - s.w / 2 - 0.2, s.s));
      s.x = s.ax + s.rx * s.s; s.z = s.az + s.rz * s.s;
    });
  }
  return out;
}

export function buildDowntown({ world, scene, height }) {
  const shops = placeShops(world), k = new Kit(), group = new THREE.Group(); group.name = 'downtown';
  for (const s of shops) {
    const y = height(s.x + s.nx, s.z + s.nz), ry = Math.atan2(s.nx, s.nz), w = s.w;
    const at = (along, out) => [s.x + s.rx * along + s.nx * out, s.z + s.rz * along + s.nz * out];
    const box = (bw, bh, bd, hex, along, by, out, rx = 0) => { const [x, z] = at(along, out); k.box(bw, bh, bd, hex, x, y + by, z, ry, rx); };
    box(w, 3.1, 0.1, '#2b2e31', 0, 1.55, 0.05); // the frame
    box(w - 0.3, 2.3, 0.06, '#33454f', 0, 1.4, 0.11); // glass
    const door = Math.min(0, w / 2 - 1.2);
    box(1.0, 2.25, 0.07, '#1b2329', door, 1.13, 0.14); box(0.05, 0.5, 0.06, '#c9ccd0', door + 0.36, 1.1, 0.2); // the door and its pull
    for (let a = -w / 2 + 1.4; a < w / 2 - 0.4; a += 1.4) box(0.06, 2.3, 0.05, '#2b2e31', a, 1.4, 0.15); // mullions
    box(w - 0.3, 0.35, 0.3, '#3a3d40', 0, 0.18, 0.2); // sill
    box(w, 0.1, 1.25, s.bg, 0, 2.95, 0.66, -0.32); // awning
    box(w, 0.22, 0.05, s.bg, 0, 2.66, 1.26); // its valance
    const sw = w - 0.2, sh = Math.min(0.8, sw * 0.2), W = 1024, H = Math.round((W * sh) / sw);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), signMaterial(s.name, { bg: s.bg, fg: s.fg, font: `700 ${Math.round(H * 0.6)}px Arial, sans-serif`, w: W, h: H, glow: true }));
    const [sx, sz] = at(0, 0.16); m.position.set(sx, y + 3.72, sz); m.rotation.y = ry; m.name = 'shop ' + s.name; group.add(m);
    box(sw + 0.16, sh + 0.14, 0.06, '#1f2224', 0, 3.72, 0.1); // sign backing
  }
  const mesh = k.mesh('downtown-fronts'); if (mesh) group.add(mesh);
  scene.add(group);
  return { shops, group };
}
