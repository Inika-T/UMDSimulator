// Checks on the baked walks and roads (data/walks.json.gz) and the surface the game builds from them, no browser needed.
// Usage: node tools/walkstest.mjs   Run it after tools/walks.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { decodeRing, makeHeight, parseTerrain } from '../src/data.js';
import { applyGrades, ESJ_NORTH, ESJ_WEST } from '../src/grades.js';
import { cutRamps, inArea, paving } from '../src/mall-plan.js';
import { footGraph } from '../src/npcs.js';
import { RAISE, RAMP_LEN, RAMP_SIDE, SINK, STALL, TILE, VERSION, cells, installWalks, makeSurface, stopAt } from '../src/walks.js';

const read = (f) => fs.readFileSync(new URL('../data/' + f, import.meta.url)), json = (f) => JSON.parse(gunzipSync(read(f)));
const world = json('world.json.gz'), data = json('walks.json.gz'), bytes = gunzipSync(read('terrain.bin.gz'));
const terrain = parseTerrain(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)), height = makeHeight(terrain);
applyGrades(height, terrain, world);
const houses = world.buildings.filter((b) => !b.far).map((b) => decodeRing(b.p)).filter((r) => r.length > 2).map((r) => ({ r, x0: Math.min(...r.map((p) => p[0])), x1: Math.max(...r.map((p) => p[0])), z0: Math.min(...r.map((p) => p[1])), z1: Math.max(...r.map((p) => p[1])) }));
const pip = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const indoors = (x, z) => houses.some((h) => x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1 && pip(x, z, h.r));
installWalks(world, data);
const core = terrain.core, S = makeSurface(data, height, core), X1 = core.x0 + (core.nx - 3) * core.step, Z1 = core.z0 + (core.nz - 3) * core.step;
const inCore = (x, z) => x > core.x0 + 8 && x < X1 && z > core.z0 + 8 && z < Z1;
// every metre of a way: visit(x, z, metres)
const along = (w, visit) => { for (let k = 0; k + 3 < w.p.length; k += 2) { const ax = w.p[k] / 10, az = w.p[k + 1] / 10, dx = w.p[k + 2] / 10 - ax, dz = w.p[k + 3] / 10 - az, L = Math.hypot(dx, dz), n = Math.max(1, Math.round(L)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; visit(ax + dx * t, az + dz * t, L / n); } } };
const show = (list) => list.slice(0, 6).map((p) => p.map((v) => (typeof v === 'number' ? v.toFixed(1) : v)).join(',')).join('  ');

// the file belongs to this version of the game
assert.equal(data.v, VERSION);
assert.equal(JSON.parse(read('manifest.json')).files['walks.json.gz'], read('walks.json.gz').length, 'the manifest has the size of walks.json.gz');

// every shape is filled exactly: no holes and no stray triangles
{
  const area = (r) => { let a = 0; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) a += r[j] * r[i + 1] - r[i] * r[j + 1]; return Math.abs(a / 2); };
  for (const key in data.tiles) for (const k of 'cbkrapg') for (const q of data.tiles[key][k] || []) {
    const r = (k === 'p' ? q.slice(1) : q).map((v) => v / 100); let sum = 0;
    for (let i = 0; i < r.length; i++) assert.ok(r[i] >= -0.011 && r[i] <= TILE + 0.011, `tile ${key}: ${k} stays inside its tile`);
    cells(r, (p, i, j, far, tri) => { for (let t = 0; t < tri.length; t += 3) sum += area([0, 1, 2].flatMap((m) => [p[tri[t + m] * 2], p[tri[t + m] * 2 + 1]])); });
    assert.ok(Math.abs(sum - area(r)) < 0.3 + area(r) * 0.002, `tile ${key}: a ${k} shape of ${area(r).toFixed(1)} m2 is drawn as ${sum.toFixed(1)} m2`);
  }
}

// one surface everywhere: nothing lies on top of anything else, the lawn is open over every road, and is there elsewhere
{
  const at = (kinds, x, z) => kinds.split('').filter((k) => k === 'g' ? (() => { const t = S.at(Math.floor((x - core.x0) / TILE), Math.floor((z - core.z0) / TILE)); if (!t?.cut) return true; return t.g.some((r) => { let c = false; const lx = x - t.x, lz = z - t.z; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > lz) !== (r[j + 1] > lz) && lx < ((r[j] - r[i]) * (lz - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; }); })() : S.has(k, x, z));
  let n = 0; const bad = [];
  for (let x = core.x0 + 9.13; x < X1; x += 3.37) for (let z = core.z0 + 9.41; z < Z1; z += 3.37) {
    const k = S.kind(x, z), l = at('cbkprg', x, z), low = l.filter((c) => 'pr'.includes(c)), up = l.filter((c) => 'cbk'.includes(c)); n++;
    if (k === 't' || inArea(x, z)) continue;
    if (low.length > 1 || up.length > 1 || (low.length && up.length) || (low.length && l.includes('g')) || (!low.length && !l.includes('g') && !indoors(x, z))) bad.push([x, z, l.join('') || 'nothing']);
  }
  assert.ok(bad.length < n * 3e-5, `${bad.length} of ${n} spots have the wrong layers: ${show(bad)}`);
}

// where a curb ramp opens the Mall's slabs, the ramp fills the whole hole: no squares of grass beside it
{
  const was = [], bad = []; for (const [x, z] of data.ramps) for (let a = -5; a <= 5; a += 0.2) for (let b = -5; b <= 5; b += 0.2) if (inArea(x + a, z + b) && paving(x + a, z + b).d < 0) was.push([x + a, z + b]);
  cutRamps(data.ramps, RAMP_LEN, RAMP_SIDE); for (const [x, z] of was) if (paving(x, z).d > 0 && !S.kind(x, z)) bad.push([x, z]);
  assert.ok(was.length > 500 && bad.length < 2, `grass in the Mall's walks beside a curb ramp: ${show(bad)}`);
}

// cars drive on the sunk asphalt, people on the paving
{
  const off = []; let all = 0, miss = 0;
  for (const w of data.roads) along(w, (x, z, l) => { if (!inCore(x, z) || indoors(x, z)) return; all += l; const k = S.kind(x, z); if (k !== 'r') { miss += l; off.push([x, z, k || 'lawn']); } else assert.ok(S.ground(x, z) < S.lattice(x, z) - SINK + 0.04, 'the road is sunk'); });
  assert.ok(miss < all * 0.001, `${miss.toFixed(0)} of ${all.toFixed(0)} m of road run off the asphalt: ${show(off)}`);
}
{
  const off = []; let all = 0, miss = 0;
  for (const w of data.walks) { if (w.mall || w.guided || w.link) continue; along(w, (x, z, l) => { if (!inCore(x, z) || indoors(x, z) || inArea(x, z)) return; all += l; const k = S.kind(x, z); if (!k) { miss += l; off.push([x, z, 'lawn']); } }); }
  assert.ok(miss < all * 0.003, `${miss.toFixed(0)} of ${all.toFixed(0)} m of walk have no paving: ${show(off)}`);
}

// no slab lies on a road: asphalt runs from side to side, and a walk crosses on a painted crossing or not at all
{
  const off = [];
  for (const w of data.roads) {
    let total = 0, d = 0; along(w, (x, z, l) => { total += l; });
    for (let k = 0; k + 3 < w.p.length; k += 2) {
      const ax = w.p[k] / 10, az = w.p[k + 1] / 10, dx = w.p[k + 2] / 10 - ax, dz = w.p[k + 3] / 10 - az, L = Math.hypot(dx, dz), hw = w.w / 20 - 0.8;
      for (let s = 0.25; s < L; s += 0.75) if (d + s > 3 && d + s < total - 3) for (const v of [-hw, -hw / 2, 0, hw / 2, hw]) { const x = ax + (dx * s - dz * v) / L, z = az + (dz * s + dx * v) / L; if (inCore(x, z) && 'cbt'.includes(S.kind(x, z) || '-')) off.push([x, z, S.kind(x, z)]); }
      d += L;
    }
  }
  assert.equal(off.length, 0, `${off.length} spots on roads are paved over: ${show(off)}`);
}
// nor out on a parking lot, unless it runs along a wall
{
  const gap = (x, z, r) => Math.min(...r.map(([bx, bz], i) => { const [ax, az] = r.at(i - 1), dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); }));
  const lots = world.areas.filter((a) => a.t === 'parking' && !a.far).map((a) => decodeRing(a.p)).filter((r) => r.length > 2), off = [];
  for (const w of data.walks) along(w, (x, z) => { if (inCore(x, z) && 'cb'.includes(S.kind(x, z) || '-') && lots.some((r) => pip(x, z, r) && gap(x, z, r) > 5) && !houses.some((h) => x > h.x0 - 7 && x < h.x1 + 7 && z > h.z0 - 7 && z < h.z1 + 7 && gap(x, z, h.r) < 7)) off.push([x, z]); });
  assert.equal(off.length, 0, `${off.length} m of slab lie out on parking lots: ${show(off)}`);
}

// slabs stand clear of the lawn that is drawn, whichever way it slopes
{
  const low = []; for (const w of data.walks) along(w, (x, z) => { if (!inCore(x, z) || inArea(x, z)) return; const k = S.kind(x, z); if ((k === 'c' || k === 'b') && Math.abs(S.ground(x, z) - S.lattice(x, z) - RAISE) > 1e-6) low.push([x, z]); });
  assert.equal(low.length, 0, `not level with the rest: ${show(low)}`);
}

// curb ramps: one even slope from the road up to the walk, with nothing left standing on it
{
  const bad = []; let n = 0;
  for (const [x, z, dx, dz, w] of data.ramps) {
    if (!w || !inCore(x, z)) continue; n++; // (no width: the sloped side of another one)
    for (const v of [-0.3, 0, 0.3]) { let was = null; for (let s = 0.03; s <= RAMP_LEN + 0.2; s += 0.05) { const X = x + dx * s - dz * v * w, Z = z + dz * s + dx * v * w, k = S.kind(X, Z), y = 'pcb'.includes(k || '-') && !inArea(X, Z) ? S.ground(X, Z) - S.lattice(X, Z) : null; if (y !== null && was !== null && Math.abs(y - was) > 0.06) { bad.push([X, Z, y - was]); s = 9; v === 0 || (was = null); } was = y; } }
  }
  assert.ok(n > 500 && bad.length < n * 0.02, `${bad.length} upright edges on ${n} curb ramps: ${show(bad)}`);
}

// the walks meet ESJ's paving level
{
  const e = ESJ_WEST, off = []; let n = 0;
  const look = (x, z) => { if (!'cb'.includes(S.kind(x, z) || '-')) return; n++; if (Math.abs(S.ground(x, z) - e.upper) > 0.03) off.push([x, z, S.ground(x, z) - e.upper]); };
  for (let x = e.west + 0.3; x < e.facade; x += 0.5) look(x, e.north - 0.1); for (let z = e.north + 0.3; z < e.wallEnd; z += 0.5) look(e.west - 0.1, z);
  assert.ok(n > 8 && !off.length, `${off.length} of ${n} spots are not level with ESJ's plaza: ${show(off)}`);
  const d = ESJ_NORTH, step = S.ground(25.4, d.edge - 0.1) - d.walk; assert.ok('cb'.includes(S.kind(25.4, d.edge - 0.1) || '-') && Math.abs(step) < 0.03, `the walk to ESJ's north door is ${step.toFixed(2)} m off its landing`);
}

// parking: every lot has stalls with parking blocks, and they stand on the asphalt, clear of walks and crossings
{
  const blocks = data.stalls.flatMap(([x, z, ax, az, side, n, deep, wide = STALL]) => Array.from({ length: n }, (_, i) => [x + ax * (i + 0.5) * wide - az * side * stopAt(deep), z + az * (i + 0.5) * wide + ax * side * stopAt(deep)])), off = blocks.filter(([x, z]) => S.kind(x, z) !== 'r');
  assert.equal(off.length, 0, `${off.length} of ${blocks.length} parking blocks are not on asphalt: ${show(off)}`);
  const lots = world.areas.filter((a) => a.t === 'parking' && !a.far && !a.coverWays).map((a) => decodeRing(a.p)), bare = lots.filter((r) => !blocks.some(([x, z]) => pip(x, z, r)));
  assert.equal(bare.length, 0, `${bare.length} of ${lots.length} lots have no parking blocks: ${show(bare.map((r) => r[0]))}`);
}

// steps: comfortable risers, level with the walks at both ends
for (const f of S.flights) {
  const at = `steps at ${f.a}`; assert.ok(Math.abs(f.rise) < 0.21 && Math.abs(f.rise) > 0.08, `${at}: riser ${f.rise.toFixed(2)} m`);
  assert.ok(Math.abs(f.level(0) - f.yA) < 0.22 && Math.abs(f.level(f.L) - f.yB) < 1e-6, `${at}: they arrive where the walk is`);
}

// people can walk from nearly anywhere to nearly anywhere
{
  const G = footGraph(data.walks), n = G.nx.length, id = new Int32Array(n).fill(-1), len = []; let total = 0;
  for (let s = 0; s < n; s++) { if (id[s] >= 0) continue; const c = len.length, q = [s]; id[s] = c; let l = 0; while (q.length) { const i = q.pop(); for (const j of G.adj[i]) { l += Math.hypot(G.nx[i] - G.nx[j], G.nz[i] - G.nz[j]) / 2; if (id[j] < 0) { id[j] = c; q.push(j); } } } len.push(l); total += l; }
  assert.ok(Math.max(...len) > total * 0.9, `the biggest connected piece is ${(Math.max(...len) / total * 100).toFixed(1)}% of the walks`);
}

// doors: nearly all have paving in front of them
{
  // (not those under a porch or where two buildings join, nor ESJ's, which has paving of its own)
  const esj = (x, z) => x > ESJ_WEST.west - 8 && x < ESJ_WEST.east + 3 && z > ESJ_WEST.north - 3 && z < ESJ_WEST.courtEnd + 3;
  const doors = JSON.parse(fs.readFileSync(new URL('./walks/doors.json', import.meta.url))), bare = doors.filter(([x, z, nx, nz]) => { if (!inCore(x, z) || inArea(x, z) || indoors(x + nx * 1.2, z + nz * 1.2) || esj(x, z)) return false; for (let t = 0.4; t < 7; t += 0.4) if (S.kind(x + nx * t, z + nz * t)) return false; return true; });
  assert.ok(bare.length <= doors.length * 0.03, `${bare.length} of ${doors.length} doors open onto grass: ${show(bare)}`);
}
console.log('tools/walkstest.mjs: all checks passed');
