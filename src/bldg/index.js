// Building specs: load the zone spec files + custom builders, validate, index by OSM id.
// Format: docs/buildings/SPEC.md. Rendering: render.js (called from buildBuildings). Custom builder ctx: README.md:
//   { THREE, Kit, mat, lin, PAL, kit, scene, col, height, addSolid, addSurface, addCircle, block, sign, b, spec, feature,
//     zone, name, ring, ringLatLon, base, eave, top, roofAt, edge(dir, part), toXZ, toLatLon, wall, trim, roofColor }
// Every import is a literal so esbuild can bundle it, and each sits in its own try/catch: a half-written zone file
// (a research agent is editing it) only logs an error, the game still boots.
import { ZONES, validateZone } from './schema.js';

const SPEC_FILES = {
  'athletics': () => import('./specs/athletics.js'),
  'east-campus': () => import('./specs/east-campus.js'),
  'east-mall-clarice': () => import('./specs/east-mall-clarice.js'),
  'engineering-iribe': () => import('./specs/engineering-iribe.js'),
  'mckeldin-mall': () => import('./specs/mckeldin-mall.js'),
  'north-campus-east': () => import('./specs/north-campus-east.js'),
  'north-campus-west': () => import('./specs/north-campus-west.js'),
  'off-campus': () => import('./specs/off-campus.js'),
  'south-campus': () => import('./specs/south-campus.js'),
  'south-east': () => import('./specs/south-east.js'),
  'south-hill-west': () => import('./specs/south-hill-west.js'),
  'stamp-hornbake': () => import('./specs/stamp-hornbake.js'),
  'west-campus': () => import('./specs/west-campus.js'),
};
const CUSTOM_FILES = {
  'athletics': () => import('./custom/athletics.js'),
  'east-campus': () => import('./custom/east-campus.js'),
  'east-mall-clarice': () => import('./custom/east-mall-clarice.js'),
  'engineering-iribe': () => import('./custom/engineering-iribe.js'),
  'mckeldin-mall': () => import('./custom/mckeldin-mall.js'),
  'north-campus-east': () => import('./custom/north-campus-east.js'),
  'north-campus-west': () => import('./custom/north-campus-west.js'),
  'off-campus': () => import('./custom/off-campus.js'),
  'south-campus': () => import('./custom/south-campus.js'),
  'south-east': () => import('./custom/south-east.js'),
  'south-hill-west': () => import('./custom/south-hill-west.js'),
  'stamp-hornbake': () => import('./custom/stamp-hornbake.js'),
  'west-campus': () => import('./custom/west-campus.js'),
};
void ZONES;

async function load(what, fn) {
  try { return await fn(); } catch (e) { console.error(`[bldg] could not load ${what}:`, e); return null; }
}
// custom module -> { name: fn } (default-export object and/or named function exports)
function customsOf(mod) {
  const out = {};
  if (!mod) return out;
  if (mod.default && typeof mod.default === 'object') for (const [k, v] of Object.entries(mod.default)) if (typeof v === 'function') out[k] = v;
  for (const [k, v] of Object.entries(mod)) if (k !== 'default' && typeof v === 'function') out[k] = v;
  return out;
}

// -> { byId: Map(id -> { spec, zone }), extras: [{ ...extra, zone }], customs: { zone: { name: fn } }, problems }
export async function loadSpecs({ test = typeof location !== 'undefined' && /[?&]bldgtest\b/.test(location.search), off = typeof location !== 'undefined' && /[?&]nobldg\b/.test(location.search) } = {}) {
  const byId = new Map(), extras = [], customs = {}, problems = [];
  if (off) return { byId, extras, customs, problems };
  const files = Object.entries(SPEC_FILES);
  if (test) files.push(['_test', () => import('./specs/_test.js')]);
  const mods = await Promise.all(files.map(([z, fn]) => load(`specs/${z}.js`, fn)));
  const cmods = await Promise.all(Object.entries(CUSTOM_FILES).map(([z, fn]) => load(`custom/${z}.js`, fn)));
  Object.keys(CUSTOM_FILES).forEach((z, i) => { customs[z] = customsOf(cmods[i]); });
  customs._test = customs._test || {};
  files.forEach(([zone], i) => {
    const mod = mods[i]; if (!mod) return;
    let res;
    try { res = validateZone(zone, mod.default); } catch (e) { console.error(`[bldg] ${zone}: validation crashed`, e); return; }
    for (const p of res.problems) { problems.push(p); (p.level === 'error' ? console.error : console.warn)('[bldg] ' + p.msg); }
    for (const [id, spec] of res.specs) {
      if (byId.has(id) && zone !== '_test') console.warn(`[bldg] ${id} specced in both ${byId.get(id).zone} and ${zone}; using ${zone}`);
      byId.set(id, { spec, zone });
    }
    for (const e of res.extras) extras.push({ ...e, zone });
  });
  return { byId, extras, customs, problems };
}
