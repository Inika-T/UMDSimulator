// Things you can carry: the item catalog (names, HUD icons, little Kit models), and the pickups lying around campus
// near quest spots. Items fill a small bag; offerings at a Testudo use them up one at a time.
import * as THREE from 'three';
import { Kit } from './kit.js';

// a: the name with its article, for sentences. build(k): the model at real size, sitting on y = 0.
export const ITEMS = {
  flower: { name: 'Flower', a: 'a flower', icon: '🌼', build: (k) => flower(k, 'susan', 0, 0, 0, 1.6, 0.3, () => 0.5) }, // a black-eyed Susan, Maryland's state flower
  candle: { name: 'Candle', a: 'a candle', icon: '🕯️', build: (k) => { k.cyl(0.05, 0.05, 0.16, 8, '#f4efe4', 0, 0.08, 0); k.cone(0.02, 0.05, 6, '#ffb040', 0, 0.19, 0); } },
  apple: { name: 'Apple', a: 'an apple', icon: '🍎', food: true, build: (k) => { k.sphere(0.07, '#b8202e', 0, 0.07, 0); k.cyl(0.006, 0.006, 0.04, 4, '#3b2a1e', 0, 0.15, 0); } },
  note: { name: 'Study notes', a: 'a page of study notes', icon: '📝', build: (k) => { k.box(0.2, 0.01, 0.26, '#f7f3ea', 0, 0.01, 0, 0.3); k.box(0.14, 0.011, 0.01, '#2d4a6a', 0, 0.011, -0.05, 0.3); k.box(0.14, 0.011, 0.01, '#2d4a6a', 0, 0.011, 0.02, 0.3); } },
  coffee: { name: 'Coffee', a: 'a coffee', icon: '☕', build: (k) => { k.cyl(0.05, 0.04, 0.14, 10, '#f4efe4', 0, 0.07, 0); k.cyl(0.052, 0.052, 0.02, 10, '#1c1c1c', 0, 0.15, 0); k.cyl(0.051, 0.046, 0.05, 10, '#14361f', 0, 0.07, 0); } },
  pen: { name: 'Pen', a: 'a pen', icon: '🖊️', build: (k) => { k.cyl(0.008, 0.008, 0.14, 5, '#2d5a8a', 0, 0.01, 0, 0, Math.PI / 2); } },
  fries: { name: 'Old Bay fries', a: 'some Old Bay fries', icon: '🍟', food: true, build: (k) => { k.box(0.12, 0.1, 0.08, '#e21833', 0, 0.05, 0); for (let i = 0; i < 6; i++) k.box(0.014, 0.09, 0.014, '#f2c14e', -0.04 + (i % 3) * 0.04, 0.12, -0.015 + Math.floor(i / 3) * 0.03, 0, 0, (i - 2.5) * 0.08); } },
  diamondback: { name: 'The Diamondback', a: 'a copy of The Diamondback', icon: '📰', build: (k) => { k.box(0.24, 0.02, 0.32, '#efeae0', 0, 0.01, 0, 0.2); k.box(0.24, 0.022, 0.05, '#b8202e', Math.sin(0.2) * -0.12, 0.011, Math.cos(0.2) * -0.12, 0.2); } },
  // a snack to go from a dining hall or bar (eaten with F, or left for Testudo): a little paper bag
  snack: { name: 'Snack', a: 'a snack', icon: '🥯', food: true, build: (k) => { k.box(0.12, 0.14, 0.08, '#c8a676', 0, 0.07, 0); k.box(0.12, 0.03, 0.08, '#b2905f', 0, 0.155, 0, 0, 0.3); } },
  // a thick used textbook (the free shelf in McKeldin has them): a Finals Shrine offering
  textbook: { name: 'Textbook', a: 'a textbook', icon: '📕', build: (k) => { k.box(0.2, 0.05, 0.26, '#b8202e', 0, 0.025, 0, 0.25); k.box(0.19, 0.04, 0.25, '#f4efe4', 0.006, 0.025, 0, 0.25); } },
  // Laundry Hostage: the last sock of the load (a squirrel tends to run off with it)
  sock: { name: 'Sock', a: 'your sock', icon: '🧦', build: (k) => { k.box(0.07, 0.03, 0.2, '#f4f1ea', 0, 0.015, 0); k.box(0.071, 0.031, 0.04, '#e21833', 0, 0.016, -0.07); } },
  oldbay: { name: 'Can of Old Bay', a: 'a can of Old Bay', icon: '🧂', build: (k) => { k.cyl(0.045, 0.045, 0.13, 10, '#f2c230', 0, 0.065, 0); k.cyl(0.046, 0.046, 0.05, 10, '#1f4e9a', 0, 0.07, 0); k.cyl(0.04, 0.045, 0.02, 10, '#e21833', 0, 0.14, 0); } },
};
// offerings saved before items existed were stored by index into this list
export const LEGACY_OFFERINGS = ['flower', 'candle', 'apple', 'note', 'coffee', 'pen'];
export const itemId = (v) => (typeof v === 'number' ? LEGACY_OFFERINGS[v] || 'flower' : ITEMS[v] ? v : 'flower');

// ------------------------------------------------------------------ flowers
// Petals are flattened octahedra (8 triangles each), so a bed of a hundred flowers stays cheap.
const OCT = new THREE.OctahedronGeometry(1, 0);
const _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _s = new THREE.Matrix4();
// a petal of length len pointing out from (x,y,z) at angle a, tipped up by tilt
function petal(k, hex, x, y, z, a, tilt, len, wid, off) {
  _m.makeTranslation(x, y, z).multiply(_r.makeRotationY(a)).multiply(_s.makeRotationZ(tilt)).multiply(_r.makeTranslation(off + len, 0, 0)).multiply(_s.makeScale(len, len * 0.14, wid));
  k.add(OCT, hex, _m);
}
export const FLOWER_KINDS = {
  susan: { petals: ['#f2b705', '#f5c01a'], center: '#3a2414', n: 8 }, // black-eyed Susan
  daisy: { petals: ['#f7f4ec', '#ffffff'], center: '#f2c230', n: 8 },
  tulip: { petals: ['#d81e34', '#e8344a', '#c4162b'], cup: true },
  goldtulip: { petals: ['#ffd200', '#f5c400'], cup: true },
  lavender: { petals: ['#8a6cc4', '#7a5cb8', '#9b80d0'], spike: true },
};
const GREEN = ['#3d6b2f', '#4a7a35', '#355f2a'];
// one flower at (x,y,z), height h (metres before scale s); rnd: a 0..1 source
export function flower(k, kind, x, y, z, s, h, rnd) {
  const F = FLOWER_KINDS[kind], top = y + h * s, a0 = rnd() * 6.28, col = F.petals[Math.floor(rnd() * F.petals.length)];
  k.cyl(0.007 * s, 0.01 * s, h * s, 4, GREEN[Math.floor(rnd() * 3)], x, y + h * s / 2, z);
  for (let i = 0; i < 2; i++) petal(k, GREEN[i], x, y + h * s * (0.25 + i * 0.2), z, a0 + i * 2.6, 0.7, 0.07 * s, 0.022 * s, 0);
  if (F.spike) { // lavender: a spike of little buds
    for (let i = 0; i < 6; i++) { const r = (0.022 - i * 0.0025) * s; _m.makeTranslation(x, top + i * 0.03 * s, z).multiply(_s.makeScale(r, r * 1.5, r)); k.add(OCT, F.petals[i % F.petals.length], _m); }
    return;
  }
  if (F.cup) { // tulip: three tall petals around a closed cup
    for (let i = 0; i < 3; i++) { const a = a0 + i * 2.094; _m.makeTranslation(x + Math.cos(a) * 0.016 * s, top + 0.04 * s, z - Math.sin(a) * 0.016 * s).multiply(_r.makeRotationY(a)).multiply(_s.makeRotationZ(-0.18)).multiply(_r.makeScale(0.028 * s, 0.06 * s, 0.03 * s)); k.add(OCT, col, _m); }
    _m.makeTranslation(x, top + 0.03 * s, z).multiply(_s.makeScale(0.026 * s, 0.045 * s, 0.026 * s)); k.add(OCT, col, _m);
    return;
  }
  for (let i = 0; i < F.n; i++) petal(k, i % 2 ? col : F.petals[0], x, top, z, a0 + (i / F.n) * 6.283, 0.15 + rnd() * 0.12, 0.035 * s, 0.013 * s, 0.012 * s);
  _m.makeTranslation(x, top + 0.006 * s, z).multiply(_s.makeScale(0.017 * s, 0.012 * s, 0.017 * s)); k.add(OCT, F.center, _m);
}
// a flower bed: an oval of slightly darker grass, rx by rz metres (long side along local x), packed with one or two kinds
export function flowerBed(kinds, rx, rz, seed = 1) {
  let t = seed * 9301 + 49297; const rnd = () => ((t = (t * 9301 + 49297) % 233280) / 233280);
  const k = new Kit();
  k.add(new THREE.CylinderGeometry(1, 1, 0.04, 20).scale(rx + 0.4, 1, rz + 0.4), '#3f6a2e', _m.makeTranslation(0, 0.02, 0)); // a patch of slightly darker green
  const n = Math.round(rx * rz * 11);
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 0.92, x = Math.cos(a) * r * rx, z = Math.sin(a) * r * rz;
    const kind = kinds[Math.floor(rnd() * kinds.length)], h = (kind === 'lavender' ? 0.32 : kind.includes('tulip') ? 0.3 : 0.38) * (0.8 + rnd() * 0.4);
    flower(k, kind, x, 0.07, z, 1.5, h * (1 - r * 0.25), rnd); // a little taller in the middle
  }
  return k.mesh('flower-bed', false);
}

export function itemMesh(id, name = 'item') {
  const k = new Kit(); ITEMS[itemId(id)].build(k);
  return k.mesh(name, false);
}

// lay a flower bed flush on the slope: a plane fitted to the ground under the oval, tilted to it, then raised just enough
// that no edge of the oval sinks into a bump
const _up = new THREE.Vector3(0, 1, 0), _n = new THREE.Vector3(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion();
function layBed(m, pl, height) {
  const { rx, rz, ry } = pl.bed, R = 0.4, N = 12;
  const at = (a, r) => { const lx = Math.cos(a) * r * (rx + R), lz = Math.sin(a) * r * (rz + R), c = Math.cos(ry), s = Math.sin(ry); return [pl.x + lx * c + lz * s, pl.z - lx * s + lz * c]; };
  // the slope: the height difference across the bed, east-west and north-south
  const w = Math.max(rx, rz) * 0.5 + 0.3;
  const gx = (height(pl.x + w, pl.z) - height(pl.x - w, pl.z)) / (2 * w), gz = (height(pl.x, pl.z + w) - height(pl.x, pl.z - w)) / (2 * w);
  _n.set(-gx, 1, -gz).normalize();
  _qa.setFromUnitVectors(_up, _n); _qb.setFromAxisAngle(_up, ry); // yaw in the bed's own frame, then tilt
  m.quaternion.copy(_qa).multiply(_qb);
  // the plane through the middle at the tilt: how far the ground rises above it anywhere under the oval
  const y0 = height(pl.x, pl.z); let lift = 0;
  for (let i = 0; i < N; i++) for (const r of [0.5, 1]) {
    const [x, z] = at((i / N) * Math.PI * 2, r), plane = y0 + gx * (x - pl.x) + gz * (z - pl.z);
    lift = Math.max(lift, height(x, z) - plane);
  }
  m.position.y = y0 + lift;
}
// Pickups: an item floating a little off the ground, slowly turning and bobbing over a gold ring. E picks it up;
// it comes back after RESPAWN seconds of play. places: [{ item, x, z, endless? }] (moved off walls if needed);
// an endless one (the Diamondback stack) is always there.
export const RESPAWN = 90;
export function makePickups({ scene, col, height, places }) {
  const group = new THREE.Group(); group.name = 'pickups'; scene.add(group);
  const ringK = new Kit(); ringK.cyl(0.55, 0.55, 0.03, 24, '#ffd200', 0, 0.015, 0); ringK.cyl(0.42, 0.42, 0.035, 24, '#f4f1ea', 0, 0.017, 0);
  const ringMesh = ringK.mesh('pickup-ring', false);
  const list = [];
  for (const pl of places) {
    if (pl.bed) { // a flower bed: no ring, no floating item; pick a flower anywhere along its edge
      const y = height(pl.x, pl.z), m = flowerBed(pl.bed.kinds, pl.bed.rx, pl.bed.rz, list.length + 3);
      m.position.set(pl.x, y, pl.z); m.receiveShadow = true; group.add(m);
      layBed(m, pl, height);
      list.push({ item: pl.item, x: pl.x, z: pl.z, y: m.position.y, g: m, bed: pl.bed, away: 0 });
      continue;
    }
    let { x, z } = pl;
    for (let a = 0; a < 12 && col.solidAt(x, z); a++) { x = pl.x + Math.cos(a * 0.52) * (2 + a * 0.4); z = pl.z + Math.sin(a * 0.52) * (2 + a * 0.4); }
    if (col.solidAt(x, z)) continue;
    const y = col.groundAt(x, z, height(x, z) + 0.5);
    const g = new THREE.Group(); g.position.set(x, y, z); g.name = 'pickup ' + pl.item;
    const ring = new THREE.Mesh(ringMesh.geometry, ringMesh.material); ring.receiveShadow = true;
    const m = itemMesh(pl.item, 'pickup-item'); m.scale.setScalar(2.4); m.castShadow = true;
    g.add(ring, m); group.add(g);
    list.push({ item: pl.item, x, z, y, g, m, away: 0, ph: list.length * 1.7, endless: !!pl.endless });
  }
  return {
    list,
    // the nearest pickup in reach that is lying there now
    near(px, pz, r = 2.6) {
      let best = null, bd = Infinity;
      for (const p of list) {
        if (p.away > 0) continue;
        const d = Math.hypot(px - p.x, pz - p.z), reach = p.bed ? Math.max(p.bed.rx, p.bed.rz) + 1.6 : r;
        if (d < reach && d < bd) { bd = d; best = p; }
      }
      return best ? { p: best, d: bd } : null;
    },
    take(p) { if (p.bed || p.endless) return; p.away = RESPAWN; p.g.visible = false; }, // a bed or an endless stack never runs out
    update(dt, t) {
      for (const p of list) {
        if (p.away > 0 && (p.away -= dt) <= 0) { p.away = 0; p.g.visible = true; }
        if (!p.g.visible || p.bed) continue;
        p.m.position.y = 0.45 + Math.sin(t * 2 + p.ph) * 0.12;
        p.m.rotation.y = t * 0.9 + p.ph;
      }
    },
  };
}
