// Sanity check for src/paths.js without a browser: merges parallel sidewalks and finds road crossings on the baked
// world, then prints counts and sample locations (metres, x east / z south).
// Usage: node tools/pathcheck.mjs [samples=8]
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { walkways, crossings, pathStats } from '../src/paths.js';

const N = +process.argv[2] || 8;
const world = JSON.parse(gunzipSync(readFileSync(new URL('../data/world.json.gz', import.meta.url))));
const t0 = performance.now();
const ways = walkways(world), cr = crossings(world), st = pathStats(world);
const ms = (performance.now() - t0).toFixed(0);
const foot = (w) => w.c === 'f' || w.c === 'm';
const f = (v) => v.toFixed(1);
console.log(`processed in ${ms} ms`);
console.log(`footways: ${world.ways.filter(foot).length} raw -> ${ways.filter(foot).length} (${st.mergedWays} merged bands)`);
console.log(`parallel pairs merged: ${st.pairs}, merged length ${f(st.mergedLen)} m`);
const merged = ways.filter((w) => w.merged).sort((a, b) => b.p.length - a.p.length);
const hist = {};
for (const w of merged) { const k = Math.round(w.w / 10); hist[k] = (hist[k] || 0) + 1; }
console.log('merged widths (m: count):', JSON.stringify(hist));
for (const w of merged.slice(0, N)) console.log(`  band w=${f(w.w / 10)} m from (${f(w.p[0] / 10)}, ${f(w.p[1] / 10)}) to (${f(w.p.at(-2) / 10)}, ${f(w.p.at(-1) / 10)})${w.n ? ' ' + w.n : ''}`);
const byRoad = { r: 0, s: 0 };
for (const c of cr) byRoad[c.road]++;
console.log(`crossings: ${cr.length} (road ${byRoad.r}, service ${byRoad.s}, far ${cr.filter((c) => c.far).length})`);
const step = Math.max(1, Math.floor(cr.length / N));
for (let i = 0; i < cr.length; i += step) {
  const c = cr[i], skew = Math.acos(Math.min(1, Math.abs(-c.dirz * c.crx + c.dirx * c.crz))) * 180 / Math.PI;
  console.log(`  ${c.road} (${f(c.x)}, ${f(c.z)}) road dir ${f(Math.atan2(c.dirz, c.dirx) * 180 / Math.PI)} deg, ${f(c.width)} x ${f(c.length)} m, skew ${f(skew)} deg`);
}
// near Stamp on Campus Drive
const near = cr.filter((c) => Math.hypot(c.x + 240, c.z + 200) < 120);
console.log(`crossings within 120 m of (-240, -200): ${near.length}`, near.map((c) => `(${f(c.x)}, ${f(c.z)})`).join(' '));
