// Validate building specs (src/bldg/specs/*.js) against docs/buildings/SPEC.md and the inventory.
// Usage: node tools/checkspecs.mjs [zone ...] [--quiet]   (exit 1 on errors)
// Checks: field types, enums, hex colours, edges, ids present in inventory.json (and in their zone), duplicates
// across zone files, custom builder names in src/bldg/custom/<zone>.js, rings near the building they belong to.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ZONES, validateZone } from '../src/bldg/schema.js';
import { proj } from './config.mjs';

const args = process.argv.slice(2), quiet = args.includes('--quiet');
const zones = args.filter((a) => !a.startsWith('--'));
const want = zones.length ? zones : [...ZONES, ...(fs.existsSync('src/bldg/specs/_test.js') && zones.includes('_test') ? ['_test'] : [])];
const inv = JSON.parse(fs.readFileSync('docs/buildings/inventory.json', 'utf8'));
const byId = new Map(inv.map((b) => [b.id, b]));
const seen = new Map();
let errors = 0, warns = 0;
const imp = async (f) => import(pathToFileURL(path.resolve(f)).href + '?t=' + Date.now());
const centroidLL = (r) => { let a = 0, b = 0; for (const [la, lo] of r) { a += la; b += lo; } return proj(a / r.length, b / r.length); };

const rows = [];
for (const zone of want) {
  const file = `src/bldg/specs/${zone}.js`;
  const out = [];
  const say = (level, msg) => { out.push({ level, msg }); if (level === 'error') errors++; else warns++; };
  let mod;
  try { mod = await imp(file); } catch (e) { say('error', `${file} does not load: ${e.message}`); rows.push({ zone, n: 0, extras: 0, out }); continue; }
  let customs = {};
  if (fs.existsSync(`src/bldg/custom/${zone}.js`)) {
    try { const c = await imp(`src/bldg/custom/${zone}.js`); customs = { ...(c.default || {}) }; for (const [k, v] of Object.entries(c)) if (k !== 'default' && typeof v === 'function') customs[k] = v; }
    catch (e) { say('warn', `custom/${zone}.js does not load in node (${e.message.split('\n')[0]}); custom names not checked`); customs = null; }
  }
  const res = validateZone(zone, mod.default);
  for (const p of res.problems) say(p.level, p.msg);
  for (const [id, s] of res.specs) {
    const b = byId.get(id), tag = `${zone}.${id} ${s.name || ''}`;
    if (!b) say('error', `${tag}: id not in docs/buildings/inventory.json`);
    else if (b.zone !== zone && zone !== '_test') say('warn', `${tag}: inventory puts it in zone '${b.zone}'`);
    if (seen.has(id) && zone !== '_test') say('error', `${tag}: also specced in ${seen.get(id)}`); else seen.set(id, zone);
    for (const f of s.features || []) if (f && f.type === 'custom' && customs && !customs[f.name]) say('error', `${tag}: custom builder '${f.name}' is not exported by custom/${zone}.js`);
    const rings = [s.footprint, ...(s.parts || []).map((p) => p && p.ring)].filter((r) => Array.isArray(r) && r.length > 2 && r.every((p) => Array.isArray(p) && p.length === 2));
    if (b) for (const r of rings) { const [x, z] = centroidLL(r), d = Math.hypot(x - b.x, z - b.z); if (d > 120) say('warn', `${tag}: a footprint/part ring is ${d.toFixed(0)} m from the building (lat/lon swapped?)`); }
  }
  for (const e of res.extras) if (e.kind === 'custom' && customs && !customs[e.fn || e.name]) say('error', `${zone}.extra ${e.name}: custom builder not exported by custom/${zone}.js`);
  rows.push({ zone, n: res.specs.length, total: inv.filter((b) => b.zone === zone).length, extras: res.extras.length, out });
}
for (const r of rows) {
  const e = r.out.filter((o) => o.level === 'error').length, w = r.out.length - e;
  console.log(`${r.zone.padEnd(20)} ${String(r.n).padStart(3)}${r.total != null ? '/' + String(r.total).padEnd(4) : '     '} specs  ${r.extras} extra  ${e ? e + ' errors' : 'ok'}${w ? `, ${w} warnings` : ''}`);
  if (!quiet) for (const o of r.out) console.log(`    ${o.level === 'error' ? 'ERROR' : 'warn '} ${o.msg}`);
}
console.log(`\n${seen.size} buildings specced, ${errors} errors, ${warns} warnings`);
process.exit(errors ? 1 : 0);
