// Unit checks for pure game logic (no browser). Usage: node tools/test.mjs
import assert from 'node:assert/strict';
import { paintedRect } from '../src/terrain.js';
import { hourAngle } from '../src/sundial.js';
import { rubPose } from '../src/noserub.js';
import * as THREE from 'three';
import { makeNPCs, footGraph, busyness } from '../src/npcs.js';
import { makeTraffic, oneWay } from '../src/traffic.js';
import { SEASONS, seasonFor, cherrySpots, makeSeasons } from '../src/seasons.js';
import { buildTrees } from '../src/trees.js';
import { U, SKY } from '../src/gfx.js';

const set = (tiles) => { const s = new Set(tiles.map(([i, j]) => i + ',' + j)); return (i, j) => s.has(i + ',' + j); };
const all = (wx, wz, n) => { const t = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) t.push([wx + i, wz + j]); return t; };

// near-ground tile window: only fully painted rows and columns are shown
assert.deepEqual(paintedRect(set(all(-2, 3, 4)), -2, 3, 4), [-2, 3, 1, 6], 'complete window shows whole');
assert.equal(paintedRect(set([]), 0, 0, 4), null, 'nothing painted shows nothing');
assert.deepEqual(paintedRect(set(all(0, 0, 4).filter(([, j]) => j !== 0)), 0, 0, 4), [0, 1, 3, 3], 'missing top row is cut');
assert.deepEqual(paintedRect(set(all(0, 0, 4).filter(([i]) => i !== 3)), 0, 0, 4), [0, 0, 2, 3], 'missing right column is cut');
assert.deepEqual(paintedRect(set(all(1, 1, 2)), 0, 0, 4), [1, 1, 2, 2], 'painted centre only shows the centre');
{
  // whatever is missing, the shown rectangle never contains an unpainted tile
  let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let k = 0; k < 500; k++) {
    const tiles = all(-4, -4, 8).filter(() => rnd() < 0.85), has = set(tiles), r = paintedRect(has, -4, -4, 8);
    if (r) for (let j = r[1]; j <= r[3]; j++) for (let i = r[0]; i <= r[2]; i++) assert.ok(has(i, j), `hole at ${i},${j}`);
  }
}
// sundial hour lines: noon points north, 6 am and 6 pm lie east-west, afternoon is east
const deg = (r) => (r * 180) / Math.PI;
assert.equal(hourAngle(12), 0, 'noon line is the meridian');
assert.ok(Math.abs(deg(hourAngle(18)) - 90) < 1e-6 && Math.abs(deg(hourAngle(6)) + 90) < 1e-6, 'six o clock lines are east-west');
assert.ok(Math.abs(deg(hourAngle(15)) - 32.18) < 0.05, '3 pm line at 38.99 N is about 32.2 degrees');
for (let h = 7; h < 12; h++) assert.ok(Math.abs(hourAngle(h) + hourAngle(24 - h)) < 1e-9, 'morning mirrors afternoon');

// nose rub: starts and ends at rest, reaches out in the middle, and finishes
{
  const a = rubPose(0), m = rubPose(0.9), e = rubPose(1.7);
  assert.equal(a.move, 0); assert.equal(a.reach, 0);
  assert.equal(m.move, 1); assert.ok(m.reach > 0.99, 'arm out while rubbing');
  assert.equal(e.reach, 0); assert.ok(e.done && !m.done);
  for (let t = 0; t <= 1.7; t += 0.01) { const p = rubPose(t); assert.ok(Math.abs(p.wiggle) <= p.reach + 1e-9, 'only wiggles while reaching'); }
}
// footways: shared nodes join ways; NPC numbers stay under the pool and follow the density setting
{
  const ways = [];
  for (let i = -10; i <= 10; i++) {
    ways.push({ c: 'f', w: 25, p: [i * 200, -2000, i * 200, 0, i * 200, 2000] }); // N-S paths every 20 m
    ways.push({ c: 'f', w: 25, p: [-2000, i * 200, 0, i * 200, 2000, i * 200] }); // E-W
  }
  const G = footGraph(ways);
  assert.ok(G.adj.every((a) => a.length >= 1), 'every node is connected');
  assert.ok(G.adj[G.nx.findIndex((x, i) => x === 0 && G.nz[i] === 0)].length === 4, 'crossing paths share a node');
  assert.ok(busyness(-241, -234) > 0.99 && busyness(0, 0) > 0.99 && busyness(900, 900) < 0.01, 'busy at Stamp and the mall, quiet far away');
  const col = { solidAt: () => null, groundAt: () => 0 };
  const npcs = makeNPCs({ world: { ways }, height: () => 0, col, scene: new THREE.Scene() });
  for (let i = 0; i < 300; i++) npcs.update(1 / 30, 0, 0);
  const normal = npcs.count;
  assert.ok(normal > 50 && normal <= 360, `normal crowd within the pool (${normal})`);
  npcs.setDensity('low'); for (let i = 0; i < 300; i++) npcs.update(1 / 30, 0, 0);
  assert.ok(npcs.count <= normal, 'fewer at low density');
  npcs.setDensity('off'); npcs.update(1 / 30, 0, 0);
  assert.equal(npcs.count, 0, 'off means nobody');
  npcs.setDensity('high'); for (let i = 0; i < 300; i++) npcs.update(1 / 30, 0, 0);
  assert.ok(npcs.count <= 360, 'never more than the pool');
  // walkers stay within a step of their path
  const M = new THREE.Matrix4(), p = new THREE.Vector3();
  for (let i = 0; i < npcs.mesh.count; i++) {
    npcs.mesh.getMatrixAt(i, M); p.setFromMatrixPosition(M);
    if (npcs.mesh.geometry.attributes.aAnim.getZ(i) !== 0) continue;
    const off = Math.min(Math.abs(p.x - Math.round(p.x / 20) * 20), Math.abs(p.z - Math.round(p.z / 20) * 20));
    assert.ok(off < 2.2, `walker on a path (${off.toFixed(2)} m off)`);
  }
}

// divided roads: a carriageway with its twin on its left runs as drawn
{
  const east = { c: 'r', n: 'Baltimore Avenue', w: 80, p: [0, 0, 1000, 0, 2000, 0] }; // runs east, z = 0
  const twinNorth = { c: 'r', n: 'Baltimore Avenue', w: 80, p: [2000, -150, 1000, -150, 0, -150] }; // 15 m north
  assert.equal(oneWay(east, [east, twinNorth]), 1, 'eastbound with the westbound to its north (left) is one-way as drawn');
  const flipped = { ...east, p: [2000, 0, 1000, 0, 0, 0] }; // same line drawn westward: the twin is now on its right
  assert.equal(oneWay(flipped, [flipped, twinNorth]), -1, 'drawn against traffic is reversed');
  const further = { c: 'r', n: 'Baltimore Avenue', w: 80, p: [2100, 0, 3000, 0] }; // same line further along, not a twin
  assert.equal(oneWay(east, [east, further]), 0, 'a later piece of the same road is not a twin');
}

// cars: stay under the cap, keep their distance, stop for the player
{
  const ways = [{ c: 'r', n: 'Campus Drive', w: 80, p: [-3000, 0, 3000, 0] }, { c: 'r', n: 'Campus Drive', w: 80, p: [0, -3000, 0, 0, 0, 3000] }];
  const T = makeTraffic({ world: { ways }, height: () => 0, scene: new THREE.Scene() });
  for (let i = 0; i < 600; i++) T.update(1 / 30, 0, 0, null);
  assert.ok(T.count > 0 && T.count <= 48, `cars within the cap (${T.count})`);
  for (const a of T.cars) for (const b of T.cars) {
    if (a === b || a.ux * b.ux + a.uz * b.uz < 0.9) continue; // same direction only
    const side = Math.abs(-(b.x - a.x) * a.uz + (b.z - a.z) * a.ux);
    if (side < 1) assert.ok(Math.hypot(b.x - a.x, b.z - a.z) > 4, 'no two cars in one spot of a lane');
  }
  // right-hand traffic: an eastbound car sits south (+z) of the centre line
  for (const c of T.cars) if (c.ux > 0.9) assert.ok(c.z > 0, 'eastbound keeps right');
  // the player standing in the road: cars heading at them stop short
  let closest = 1e9;
  for (let i = 0; i < 3000; i++) {
    T.update(1 / 30, 150, 1.8, null);
    for (const c of T.cars) { const ahead = (150 - c.x) * c.ux + (1.8 - c.z) * c.uz; if (ahead > 0 && Math.abs(-(150 - c.x) * c.uz + (1.8 - c.z) * c.ux) < 1.5) closest = Math.min(closest, ahead); }
  }
  assert.ok(closest > 3 && closest < 30, `cars queue up short of the player (${closest.toFixed(1)} m)`);
}
// seasons: the semester calendar picks the season, every season is complete, switching drives every system
{
  assert.deepEqual(seasonFor(false, 0.02), { season: 'summer', month: 'Aug' }, 'fall semester opens in late summer');
  assert.deepEqual(seasonFor(false, 0.4), { season: 'fall', month: 'Oct' }, 'mid fall semester is October');
  assert.equal(seasonFor(false, 0.95).season, 'winter', 'finals in December');
  assert.deepEqual(seasonFor(true, 0.05), { season: 'winter', month: 'Jan' }, 'spring semester starts in winter');
  assert.equal(seasonFor(true, 0.5).month, 'Mar'); assert.equal(seasonFor(true, 0.5).season, 'spring');
  assert.equal(seasonFor(true, 1.5).month, 'May', 'clamped past the end');
  for (const [name, c] of Object.entries(SEASONS)) {
    for (const k of ['trees', 'lawn', 'dry', 'snow', 'sky', 'crowd']) assert.ok(c[k] !== undefined, `${name}.${k}`);
    assert.ok(c.trees.leaf.length && c.trees.conifer.length, `${name} tree colours`);
    assert.ok(Math.abs(c.trees.leaf.reduce((a, [, w]) => a + w, 0) - 1) < 1e-6, `${name} leaf weights sum to 1`);
  }
  const world = { buildings: [{ n: 'Reckord Armory', p: [0, 0, 200, 0, 200, 200, 0, 200] }], trees: [100, 100, 0, 100, 2000, 2000, 0, 100, 150, 150, 1, 100] };
  assert.deepEqual(cherrySpots(world).map((s) => [s.kind, s.x, s.z]), [['Yoshino', 10, 10]], 'cherry spot at the armory centroid');
  const trees = buildTrees(world, () => 0, new THREE.Scene());
  const npcLog = [], wLog = [], ui = {};
  const S = makeSeasons({ world, trees, npcs: { setSeason: (c) => npcLog.push(c) }, weather: { setSeason: (c) => wLog.push(c) }, ui });
  S.apply('spring', 'Mar');
  assert.equal(trees.cherry[0], 0, 'tree beside the armory flowers'); assert.equal(trees.cherry[1], -1, 'far tree does not');
  assert.equal(trees.cherry[2], -1, 'conifers never flower');
  assert.equal(ui.month, 'Mar'); assert.equal(wLog.at(-1).fall, 'petals');
  S.apply('spring', 'May');
  assert.equal(trees.cherry[0], -1, 'blossom is over by May'); assert.equal(wLog.at(-1).fall, null);
  S.apply('winter', null);
  assert.equal(trees.mid[0].material.uniforms.uBare.value, 1, 'deciduous trees bare in winter');
  assert.equal(trees.mid[1].material.uniforms.uBare.value, 0, 'conifers keep their needles');
  assert.ok(U.uSnow.value > 0.5 && SKY.decl < -15, 'snow and a low winter sun'); assert.equal(wLog.at(-1).fall, 'snow');
  S.apply('summer', null);
  assert.equal(U.uSnow.value, 0); assert.ok(npcLog.at(-1).crowd < 0.6, 'fewer students in summer');
  assert.equal(S.apply('summer', null), false, 'same season twice is a no-op');
  S.apply('fall', 'Oct');
  assert.equal(SKY.decl, -9, 'mid-October sun'); assert.equal(trees.mid[0].material.uniforms.uBare.value, 0);
}
console.log('tools/test.mjs: all checks passed');
