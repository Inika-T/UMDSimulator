// Things you can carry: the item catalog (names, HUD icons, little Kit models), and the pickups lying around campus
// near quest spots. Items fill a small bag; offerings at a Testudo use them up one at a time.
import * as THREE from 'three';
import { Kit } from './kit.js';

// a: the name with its article, for sentences. build(k): the model at real size, sitting on y = 0.
export const ITEMS = {
  flower: { name: 'Flower', a: 'a flower', icon: '🌸', build: (k) => { k.cyl(0.03, 0.03, 0.3, 5, '#3f6a3c', 0, 0.15, 0); for (let i = 0; i < 5; i++) k.sphere(0.06, ['#e21833', '#ffd200', '#f4f1ea', '#d4702a', '#b8402e'][i], Math.cos(i) * 0.06, 0.32, Math.sin(i) * 0.06); } },
  candle: { name: 'Candle', a: 'a candle', icon: '🕯️', build: (k) => { k.cyl(0.05, 0.05, 0.16, 8, '#f4efe4', 0, 0.08, 0); k.cone(0.02, 0.05, 6, '#ffb040', 0, 0.19, 0); } },
  apple: { name: 'Apple', a: 'an apple', icon: '🍎', build: (k) => { k.sphere(0.07, '#b8202e', 0, 0.07, 0); k.cyl(0.006, 0.006, 0.04, 4, '#3b2a1e', 0, 0.15, 0); } },
  note: { name: 'Study notes', a: 'a page of study notes', icon: '📝', build: (k) => { k.box(0.2, 0.01, 0.26, '#f7f3ea', 0, 0.01, 0, 0.3); k.box(0.14, 0.011, 0.01, '#2d4a6a', 0, 0.011, -0.05, 0.3); k.box(0.14, 0.011, 0.01, '#2d4a6a', 0, 0.011, 0.02, 0.3); } },
  coffee: { name: 'Coffee', a: 'a coffee', icon: '☕', build: (k) => { k.cyl(0.05, 0.04, 0.14, 10, '#f4efe4', 0, 0.07, 0); k.cyl(0.052, 0.052, 0.02, 10, '#1c1c1c', 0, 0.15, 0); k.cyl(0.051, 0.046, 0.05, 10, '#14361f', 0, 0.07, 0); } },
  pen: { name: 'Pen', a: 'a pen', icon: '🖊️', build: (k) => { k.cyl(0.008, 0.008, 0.14, 5, '#2d5a8a', 0, 0.01, 0, 0, Math.PI / 2); } },
  fries: { name: 'Old Bay fries', a: 'some Old Bay fries', icon: '🍟', build: (k) => { k.box(0.12, 0.1, 0.08, '#e21833', 0, 0.05, 0); for (let i = 0; i < 6; i++) k.box(0.014, 0.09, 0.014, '#f2c14e', -0.04 + (i % 3) * 0.04, 0.12, -0.015 + Math.floor(i / 3) * 0.03, 0, 0, (i - 2.5) * 0.08); } },
  diamondback: { name: 'The Diamondback', a: 'a copy of The Diamondback', icon: '📰', build: (k) => { k.box(0.24, 0.02, 0.32, '#efeae0', 0, 0.01, 0, 0.2); k.box(0.24, 0.022, 0.05, '#b8202e', Math.sin(0.2) * -0.12, 0.011, Math.cos(0.2) * -0.12, 0.2); } },
  oldbay: { name: 'Can of Old Bay', a: 'a can of Old Bay', icon: '🧂', build: (k) => { k.cyl(0.045, 0.045, 0.13, 10, '#f2c230', 0, 0.065, 0); k.cyl(0.046, 0.046, 0.05, 10, '#1f4e9a', 0, 0.07, 0); k.cyl(0.04, 0.045, 0.02, 10, '#e21833', 0, 0.14, 0); } },
};
// offerings saved before items existed were stored by index into this list
export const LEGACY_OFFERINGS = ['flower', 'candle', 'apple', 'note', 'coffee', 'pen'];
export const itemId = (v) => (typeof v === 'number' ? LEGACY_OFFERINGS[v] || 'flower' : ITEMS[v] ? v : 'flower');

export function itemMesh(id, name = 'item') {
  const k = new Kit(); ITEMS[itemId(id)].build(k);
  return k.mesh(name, false);
}

// Pickups: an item floating a little off the ground, slowly turning and bobbing over a gold ring. E picks it up;
// it comes back after RESPAWN seconds of play. places: [{ item, x, z }] (moved off walls if needed).
export const RESPAWN = 90;
export function makePickups({ scene, col, height, places }) {
  const group = new THREE.Group(); group.name = 'pickups'; scene.add(group);
  const ringK = new Kit(); ringK.cyl(0.55, 0.55, 0.03, 24, '#ffd200', 0, 0.015, 0); ringK.cyl(0.42, 0.42, 0.035, 24, '#f4f1ea', 0, 0.017, 0);
  const ringMesh = ringK.mesh('pickup-ring', false);
  const list = [];
  for (const pl of places) {
    let { x, z } = pl;
    for (let a = 0; a < 12 && col.solidAt(x, z); a++) { x = pl.x + Math.cos(a * 0.52) * (2 + a * 0.4); z = pl.z + Math.sin(a * 0.52) * (2 + a * 0.4); }
    if (col.solidAt(x, z)) continue;
    const y = col.groundAt(x, z, height(x, z) + 0.5);
    const g = new THREE.Group(); g.position.set(x, y, z); g.name = 'pickup ' + pl.item;
    const ring = new THREE.Mesh(ringMesh.geometry, ringMesh.material); ring.receiveShadow = true;
    const m = itemMesh(pl.item, 'pickup-item'); m.scale.setScalar(2.4); m.castShadow = true;
    g.add(ring, m); group.add(g);
    list.push({ item: pl.item, x, z, y, g, m, away: 0, ph: list.length * 1.7 });
  }
  return {
    list,
    // the nearest pickup in reach that is lying there now
    near(px, pz, r = 2.6) { let best = null, bd = r; for (const p of list) { if (p.away > 0) continue; const d = Math.hypot(px - p.x, pz - p.z); if (d < bd) { bd = d; best = p; } } return best ? { p: best, d: bd } : null; },
    take(p) { p.away = RESPAWN; p.g.visible = false; },
    update(dt, t) {
      for (const p of list) {
        if (p.away > 0 && (p.away -= dt) <= 0) { p.away = 0; p.g.visible = true; }
        if (!p.g.visible) continue;
        p.m.position.y = 0.45 + Math.sin(t * 2 + p.ph) * 0.12;
        p.m.rotation.y = t * 0.9 + p.ph;
      }
    },
  };
}
