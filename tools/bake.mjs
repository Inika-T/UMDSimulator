// Bake OpenStreetMap + elevation into data/world.json.gz and data/terrain.bin.gz (local metres, see DESIGN.md).
// Usage: node tools/bake.mjs        (downloads are cached in tools/cache/)
import fs from 'node:fs';
import zlib from 'node:zlib';
import { CORE, OUTER, LAT0, LON0, proj, CORE_STEP, OUTER_STEP } from './config.mjs';
import { overpass, terrariumTile } from './fetch.mjs';
import { CORE_Q, OUTER_Q } from './queries.mjs';

const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);

// ---------------------------------------------------------------- deterministic RNG
let seed = 1234567;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const hash2 = (x, z) => {
  let h = (Math.imul(Math.floor(x) | 0, 374761393) + Math.imul(Math.floor(z) | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
// smooth value noise (for grove clustering)
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
  const s = (t) => t * t * (3 - 2 * t);
  const a = hash2(xi, zi), b = hash2(xi + 1, zi), c = hash2(xi, zi + 1), d = hash2(xi + 1, zi + 1);
  return a + (b - a) * s(fx) + (c - a) * s(fz) + (a - b - c + d) * s(fx) * s(fz);
}

// ---------------------------------------------------------------- geometry helpers
function area(r) { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]); return a / 2; }
function pip(x, z, r) {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, zi] = r[i], [xj, zj] = r[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function segDist2(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz;
  let t = l ? ((px - ax) * dx + (pz - az) * dz) / l : 0;
  t = Math.max(0, Math.min(1, t));
  const x = ax + t * dx - px, z = az + t * dz - pz;
  return x * x + z * z;
}
function dp(pts, eps) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let md = 0, mi = -1;
    for (let i = a + 1; i < b; i++) {
      const d = segDist2(pts[i][0], pts[i][1], pts[a][0], pts[a][1], pts[b][0], pts[b][1]);
      if (d > md) { md = d; mi = i; }
    }
    if (mi >= 0 && md > eps * eps) { keep[mi] = 1; stack.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
// closed ring in, closed-implicit ring out (no repeated last point), simplified, CCW (positive area in x/z = CW on map)
function cleanRing(r, eps) {
  if (r.length > 1 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1]) r = r.slice(0, -1);
  if (r.length < 3) return null;
  // DP on a closed ring: split at the farthest point from r[0]
  let far = 0, fd = 0;
  for (let i = 1; i < r.length; i++) { const d = (r[i][0] - r[0][0]) ** 2 + (r[i][1] - r[0][1]) ** 2; if (d > fd) { fd = d; far = i; } }
  const a = dp(r.slice(0, far + 1), eps), b = dp([...r.slice(far), r[0]], eps);
  r = [...a, ...b.slice(1, -1)];
  // drop duplicate consecutive points
  r = r.filter((p, i) => { const q = r[(i + r.length - 1) % r.length]; return i === 0 || Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.05; });
  if (r.length < 3) return null;
  return r;
}
const dm = (v) => Math.round(v * 10);
const flat = (r) => r.flatMap(([x, z]) => [dm(x), dm(z)]);

// ---------------------------------------------------------------- load OSM
log('fetching / loading OSM');
const core = await overpass('osm_core', CORE_Q);
const outer = await overpass('osm_outer', OUTER_Q);

function indexOSM(json) {
  const nodes = new Map(), ways = new Map(), rels = [];
  for (const e of json.elements) {
    if (e.type === 'node') nodes.set(e.id, e);
    else if (e.type === 'way') ways.set(e.id, e);
    else rels.push(e);
  }
  for (const n of nodes.values()) n.p = proj(n.lat, n.lon);
  return { nodes, ways, rels };
}
const C = indexOSM(core), O = indexOSM(outer);
const wayPts = (I, w) => w.nodes.map((id) => I.nodes.get(id)?.p).filter(Boolean);

// assemble multipolygon rings from member ways
function relRings(I, rel) {
  const outerW = [], innerW = [];
  for (const m of rel.members || []) {
    if (m.type !== 'way') continue;
    const w = I.ways.get(m.ref); if (!w) continue;
    (m.role === 'inner' ? innerW : outerW).push(w.nodes.slice());
  }
  const join = (list) => {
    const rings = [];
    const pool = list.slice();
    while (pool.length) {
      let cur = pool.shift();
      let guard = 0;
      while (cur[0] !== cur[cur.length - 1] && guard++ < 500) {
        const i = pool.findIndex((s) => s[0] === cur[cur.length - 1] || s[s.length - 1] === cur[cur.length - 1]);
        if (i < 0) break;
        const s = pool.splice(i, 1)[0];
        cur = cur.concat(s[0] === cur[cur.length - 1] ? s.slice(1) : s.slice().reverse().slice(1));
      }
      if (cur[0] === cur[cur.length - 1]) rings.push(cur.map((id) => I.nodes.get(id)?.p).filter(Boolean));
    }
    return rings;
  };
  const outs = join(outerW), ins = join(innerW);
  return outs.map((o) => ({ outer: o, holes: ins.filter((h) => pip(h[0][0], h[0][1], o)) }));
}

// ---------------------------------------------------------------- terrain
log('terrain tiles');
const Z = 15, N = 2 ** Z;
const tx = (lon) => ((lon + 180) / 360) * N;
const ty = (lat) => ((1 - Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) / 2) * N;
const tiles = new Map();
for (let x = Math.floor(tx(OUTER.w)); x <= Math.floor(tx(OUTER.e)); x++)
  for (let y = Math.floor(ty(OUTER.n)); y <= Math.floor(ty(OUTER.s)); y++) tiles.set(`${x}/${y}`, await terrariumTile(Z, x, y));
log(`  ${tiles.size} tiles`);
function elevLL(lat, lon) {
  const gx = tx(lon) * 256 - 0.5, gy = ty(lat) * 256 - 0.5;
  const x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
  const px = (x, y) => {
    const t = tiles.get(`${Math.floor(x / 256)}/${Math.floor(y / 256)}`);
    return t.data[(y & 255) * 256 + (x & 255)];
  };
  const a = px(x0, y0), b = px(x0 + 1, y0), c = px(x0, y0 + 1), d = px(x0 + 1, y0 + 1);
  return a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy;
}
const KX = 111320 * Math.cos((LAT0 * Math.PI) / 180), KZ = 110574;
const elevXZ = (x, z) => elevLL(LAT0 - z / KZ, LON0 + x / KX);
const H0 = elevXZ(0, 0);
log(`  origin elevation ${H0.toFixed(2)} m`);

function makeGrid(b, step) {
  const [x0, z1] = proj(b.s, b.w), [x1, z0] = proj(b.n, b.e);
  const nx = Math.ceil((x1 - x0) / step) + 1, nz = Math.ceil((z1 - z0) / step) + 1;
  const h = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) h[j * nx + i] = elevXZ(x0 + i * step, z0 + j * step) - H0;
  return { x0, z0, nx, nz, step, h };
}
const gCore = makeGrid(CORE, CORE_STEP), gOuter = makeGrid(OUTER, OUTER_STEP);
// light smoothing of the core grid (terrarium z15 is upsampled 10 m data; this removes stair steps)
{
  const { nx, nz, h } = gCore, tmp = new Float32Array(h);
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) {
      let s = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) s += h[(j + dj) * nx + i + di];
      tmp[j * nx + i] = s / 9;
    }
    h.set(tmp);
  }
}
function gridH(g, x, z) {
  const fx = (x - g.x0) / g.step, fz = (z - g.z0) / g.step;
  const i = Math.max(0, Math.min(g.nx - 2, Math.floor(fx))), j = Math.max(0, Math.min(g.nz - 2, Math.floor(fz)));
  const u = Math.max(0, Math.min(1, fx - i)), v = Math.max(0, Math.min(1, fz - j));
  const a = g.h[j * g.nx + i], b = g.h[j * g.nx + i + 1], c = g.h[(j + 1) * g.nx + i], d = g.h[(j + 1) * g.nx + i + 1];
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
}
const inCore = (x, z) => x >= gCore.x0 && z >= gCore.z0 && x <= gCore.x0 + (gCore.nx - 1) * gCore.step && z <= gCore.z0 + (gCore.nz - 1) * gCore.step;
const groundH = (x, z) => (inCore(x, z) ? gridH(gCore, x, z) : gridH(gOuter, x, z));

// ---------------------------------------------------------------- buildings
log('buildings');
function parseNum(s) { if (!s) return null; const m = String(s).replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? +m[0] : null; }
const SKIP_BUILDING = new Set(['roof', 'construction', 'no', 'carport', 'ruins']);
const buildings = [];
const seen = new Set();
function addBuilding(id, tags, outerRing, holes, isOuter) {
  if (SKIP_BUILDING.has(tags.building) || seen.has(id)) return;
  let r = cleanRing(outerRing, isOuter ? 0.8 : 0.45);
  if (!r) return;
  const a = Math.abs(area(r));
  if (a < 12) return;
  if (area(r) < 0) r.reverse(); // consistent winding
  const hs = holes.map((h) => cleanRing(h, 0.45)).filter((h) => h && Math.abs(area(h)) > 20).map((h) => (area(h) > 0 ? h.reverse() : h));
  let h = parseNum(tags.height);
  const lv = parseNum(tags['building:levels']);
  const minH = parseNum(tags.min_height);
  let src = 'h';
  if (!h && lv) { h = lv * 3.7 + 1.5; src = 'l'; }
  if (!h) {
    src = 'g';
    const t = tags.building;
    if (['house', 'detached', 'semidetached_house', 'residential'].includes(t) && a < 400) h = 8;
    else if (['shed', 'kiosk', 'hut', 'garage', 'toilets'].includes(t)) h = 3.5;
    else if (['garages', 'warehouse', 'service'].includes(t)) h = 6;
    else h = Math.min(9 + Math.sqrt(a) / 6, 19);
  }
  // level pad: median ground along the outline; lowest point for the wall skirt
  const gs = r.map(([x, z]) => groundH(x, z)).sort((p, q) => p - q);
  const base = gs[gs.length >> 1], low = gs[0];
  seen.add(id);
  const b = { id, p: flat(r), h: Math.round(h * 10), b: Math.round(base * 100), lo: Math.round(low * 100) };
  if (hs.length) b.hl = hs.map(flat);
  if (tags.name) b.n = tags.name;
  if (tags.building !== 'yes') b.t = tags.building;
  if (lv) b.lv = lv;
  if (src !== 'h') b.hs = src;
  if (minH) b.mh = Math.round(minH * 10);
  if (tags['roof:shape']) b.rs = tags['roof:shape'];
  if (tags['building:colour']) b.c = tags['building:colour'];
  if (tags['roof:colour']) b.rc = tags['roof:colour'];
  if (tags['building:material']) b.m = tags['building:material'];
  if (tags.amenity) b.am = tags.amenity;
  if (isOuter) b.far = 1;
  if (tags['building:part']) b.part = 1;
  buildings.push(b);
}
for (const w of C.ways.values()) {
  const t = w.tags || {};
  if (t.building && w.nodes[0] === w.nodes[w.nodes.length - 1]) addBuilding(w.id, t, wayPts(C, w), [], false);
}
for (const r of C.rels) {
  const t = r.tags || {};
  if (!t.building) continue;
  for (const poly of relRings(C, r)) addBuilding('r' + r.id + '_' + buildings.length, t, poly.outer, poly.holes, false);
}
const coreBox = (() => { const [x0, z1] = proj(CORE.s, CORE.w), [x1, z0] = proj(CORE.n, CORE.e); return { x0, x1, z0, z1 }; })();
for (const w of O.ways.values()) {
  const t = w.tags || {};
  if (!t.building || seen.has(w.id) || w.nodes[0] !== w.nodes[w.nodes.length - 1]) continue;
  const pts = wayPts(O, w);
  if (pts.length < 3) continue;
  const [cx, cz] = pts[0];
  if (cx > coreBox.x0 && cx < coreBox.x1 && cz > coreBox.z0 && cz < coreBox.z1) continue;
  addBuilding(w.id, t, pts, [], true);
}
log(`  ${buildings.length} buildings`);

// building lookup grid (for trees and point queries)
const BG = 40;
const bgrid = new Map();
buildings.forEach((b, i) => {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let k = 0; k < b.p.length; k += 2) { x0 = Math.min(x0, b.p[k]); x1 = Math.max(x1, b.p[k]); z0 = Math.min(z0, b.p[k + 1]); z1 = Math.max(z1, b.p[k + 1]); }
  b._ring = []; for (let k = 0; k < b.p.length; k += 2) b._ring.push([b.p[k] / 10, b.p[k + 1] / 10]);
  for (let gx = Math.floor(x0 / 10 / BG); gx <= Math.floor(x1 / 10 / BG); gx++)
    for (let gz = Math.floor(z0 / 10 / BG); gz <= Math.floor(z1 / 10 / BG); gz++) {
      const k = gx + ',' + gz; if (!bgrid.has(k)) bgrid.set(k, []); bgrid.get(k).push(i);
    }
});
function buildingAt(x, z, pad = 0) {
  const list = bgrid.get(Math.floor(x / BG) + ',' + Math.floor(z / BG));
  if (!list) return -1;
  for (const i of list) {
    const r = buildings[i]._ring;
    if (pip(x, z, r)) return i;
    if (pad > 0) for (let a = 0, c = r.length - 1; a < r.length; c = a++) if (segDist2(x, z, r[a][0], r[a][1], r[c][0], r[c][1]) < pad * pad) return i;
  }
  return -1;
}

// ---------------------------------------------------------------- ways (roads, paths) and areas
log('roads and land cover');
const ROAD_W = {
  motorway: 14, trunk: 14, primary: 13, secondary: 11, tertiary: 9, unclassified: 7, residential: 7,
  service: 5, living_street: 6, pedestrian: 6, footway: 2.4, path: 2.2, cycleway: 2.6, steps: 3, track: 3,
  motorway_link: 7, trunk_link: 7, primary_link: 7, secondary_link: 7, tertiary_link: 6, busway: 7,
};
const ROAD_CLASS = { motorway: 'r', trunk: 'r', primary: 'r', secondary: 'r', tertiary: 'r', unclassified: 'r', residential: 'r', service: 's', living_street: 'r', busway: 'r', pedestrian: 'm', footway: 'f', path: 'f', cycleway: 'f', steps: 't', track: 'f' };
const ways = [];
const areas = [];
const AREA = (t) => {
  if (t.amenity === 'parking' && t.parking !== 'underground' && t.parking !== 'multi-storey') return 'parking';
  if (t.natural === 'water' || t.waterway === 'riverbank' || t.water || t.landuse === 'reservoir' || t.landuse === 'basin' || t.amenity === 'fountain') return 'water';
  if (t.leisure === 'pitch') return t.sport === 'soccer' || t.sport === 'american_football' || t.surface === 'artificial_turf' ? 'pitch' : t.surface === 'asphalt' || t.surface === 'concrete' || t.sport === 'basketball' || t.sport === 'tennis' ? 'court' : 'pitch';
  if (t.leisure === 'track') return 'track';
  if (t.natural === 'wood' || t.landuse === 'forest' || t.natural === 'scrub') return 'wood';
  if (t.natural === 'sand' || t.leisure === 'playground') return 'sand';
  if ((t.highway === 'pedestrian' && t.area === 'yes') || t['area:highway'] || t.place === 'square' || t.amenity === 'bicycle_parking') return 'plaza';
  if (t.landuse === 'construction') return 'construction';
  if (['grass', 'meadow', 'recreation_ground', 'village_green', 'cemetery'].includes(t.landuse) || ['park', 'garden', 'golf_course'].includes(t.leisure) || t.natural === 'grassland') return 'grass';
  if (t.leisure === 'stadium') return 'stadium';
  if (t.landuse === 'railway' || t.railway === 'platform') return 'plaza';
  return null;
};
const AREA_ORDER = { grass: 1, wood: 2, stadium: 2, construction: 3, sand: 4, parking: 5, plaza: 6, court: 7, pitch: 8, track: 7, water: 9 };
function addArea(type, ring, holes, name, far) {
  let r = cleanRing(ring, far ? 3 : 0.8); if (!r) return;
  if (Math.abs(area(r)) < 20) return;
  const a = { t: type, p: flat(r) };
  const hs = holes.map((h) => cleanRing(h, 0.8)).filter(Boolean);
  if (hs.length) a.hl = hs.map(flat);
  if (name) a.n = name;
  if (far) a.far = 1;
  areas.push(a);
}
for (const w of C.ways.values()) {
  const t = w.tags; if (!t) continue;
  const closed = w.nodes[0] === w.nodes[w.nodes.length - 1];
  if (t.highway && ROAD_W[t.highway] && !(t.area === 'yes')) {
    const pts = dp(wayPts(C, w), 0.5);
    if (pts.length < 2) continue;
    let width = parseNum(t.width) || (t.lanes ? Math.max(ROAD_W[t.highway] * 0.6, parseNum(t.lanes) * 3.3 + 1) : ROAD_W[t.highway]);
    const cls = ROAD_CLASS[t.highway] || 'f';
    let surf = t.surface || '';
    const wy = { c: cls, w: Math.round(width * 10), p: flat(pts) };
    if (t.name) wy.n = t.name;
    if (/brick|paving_stones|sett|cobblestone/.test(surf)) wy.s = 'b';
    if (t.tunnel === 'yes' || t.layer < 0 || t.indoor === 'yes') continue;
    if (t.bridge === 'yes') wy.br = 1;
    ways.push(wy);
    continue;
  }
  if (t.railway && !closed) {
    const pts = dp(wayPts(C, w), 0.5);
    if (pts.length >= 2 && !['abandoned', 'razed', 'proposed'].includes(t.railway)) ways.push({ c: 'l', w: 30, p: flat(pts) });
    continue;
  }
  if (t.waterway && !closed && ['stream', 'river', 'ditch', 'canal'].includes(t.waterway)) {
    const pts = dp(wayPts(C, w), 0.8);
    if (pts.length >= 2) ways.push({ c: 'w', w: t.waterway === 'river' ? 80 : 30, p: flat(pts) });
    continue;
  }
  if (!closed || t.building) continue;
  const type = AREA(t);
  if (type) addArea(type, wayPts(C, w), [], t.name, false);
}
for (const r of C.rels) {
  const t = r.tags || {};
  if (t.building) continue;
  const type = AREA(t);
  if (!type) continue;
  for (const poly of relRings(C, r)) addArea(type, poly.outer, poly.holes, t.name, false);
}
// outer land cover and roads (coarse)
for (const w of O.ways.values()) {
  const t = w.tags; if (!t || t.building) continue;
  const pts = wayPts(O, w); if (pts.length < 2) continue;
  const [cx, cz] = pts[0];
  if (cx > coreBox.x0 && cx < coreBox.x1 && cz > coreBox.z0 && cz < coreBox.z1) continue;
  if (t.highway && ROAD_W[t.highway]) { ways.push({ c: 'r', w: Math.round(ROAD_W[t.highway] * 10), p: flat(dp(pts, 2)), far: 1 }); continue; }
  if (w.nodes[0] !== w.nodes[w.nodes.length - 1]) continue;
  const type = AREA(t);
  if (type) addArea(type, pts, [], null, true);
}
areas.sort((a, b) => (AREA_ORDER[a.t] || 0) - (AREA_ORDER[b.t] || 0));
log(`  ${ways.length} ways, ${areas.length} areas`);

// ---------------------------------------------------------------- road index (for tree avoidance)
const RG = 25;
const rgrid = new Map();
ways.forEach((w, wi) => {
  if (w.c === 'w') return;
  for (let k = 0; k + 3 < w.p.length; k += 2) {
    const ax = w.p[k] / 10, az = w.p[k + 1] / 10, bx = w.p[k + 2] / 10, bz = w.p[k + 3] / 10;
    const pad = w.w / 20 + 3;
    for (let gx = Math.floor((Math.min(ax, bx) - pad) / RG); gx <= Math.floor((Math.max(ax, bx) + pad) / RG); gx++)
      for (let gz = Math.floor((Math.min(az, bz) - pad) / RG); gz <= Math.floor((Math.max(az, bz) + pad) / RG); gz++) {
        const key = gx + ',' + gz; if (!rgrid.has(key)) rgrid.set(key, []); rgrid.get(key).push([ax, az, bx, bz, w.w / 20]);
      }
  }
});
function nearRoad(x, z, extra) {
  const list = rgrid.get(Math.floor(x / RG) + ',' + Math.floor(z / RG)); if (!list) return false;
  for (const [ax, az, bx, bz, hw] of list) if (segDist2(x, z, ax, az, bx, bz) < (hw + extra) ** 2) return true;
  return false;
}
const areaRings = areas.map((a) => { const r = []; for (let k = 0; k < a.p.length; k += 2) r.push([a.p[k] / 10, a.p[k + 1] / 10]); return { t: a.t, r, bb: bbox(r) }; });
function bbox(r) { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of r) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { x0, x1, z0, z1 }; }
function areaTypeAt(x, z) {
  let t = null;
  for (const a of areaRings) if (x >= a.bb.x0 && x <= a.bb.x1 && z >= a.bb.z0 && z <= a.bb.z1 && pip(x, z, a.r)) t = a.t; // later = higher priority
  return t;
}

// ---------------------------------------------------------------- trees
log('trees');
const trees = []; // x, z (dm), kind (0 broadleaf, 1 conifer, 2 small ornamental), scale (percent)
// Open lawns stay clear (trees only in a band along their edges): McKeldin Mall, Fraternity Fields
const OPEN = [[27643847, 14], [25692128, 10]].map(([id, band]) => { const w = C.ways.get(id); return w ? { r: wayPts(C, w), band } : null; }).filter(Boolean);
function inMallCentre(x, z) {
  for (const { r, band } of OPEN) {
    if (!pip(x, z, r)) continue;
    let d = Infinity;
    for (let i = 0; i + 1 < r.length; i++) d = Math.min(d, segDist2(x, z, r[i][0], r[i][1], r[i + 1][0], r[i + 1][1]));
    if (Math.sqrt(d) > band) return true;
  }
  return false;
}
const treeOK = (x, z) => !inMallCentre(x, z) && buildingAt(x, z, 2.5) < 0 && !nearRoad(x, z, 2.2) && !['water', 'pitch', 'court', 'track', 'parking', 'plaza', 'sand', 'construction', 'stadium'].includes(areaTypeAt(x, z));
const tgrid = new Set();
const tkey = (x, z) => Math.floor(x / 4) + ',' + Math.floor(z / 4);
function tryTree(x, z, kind, scale, force) {
  const k = tkey(x, z);
  if (tgrid.has(k)) return false;
  if (!force && !treeOK(x, z)) return false;
  if (force && buildingAt(x, z, 1) >= 0) return false;
  tgrid.add(k);
  trees.push(dm(x), dm(z), kind, Math.round(scale * 100));
  return true;
}
for (const n of C.nodes.values()) if (n.tags?.natural === 'tree') {
  const leaf = n.tags.leaf_type === 'needleleaved' ? 1 : 0;
  tryTree(n.p[0], n.p[1], leaf, 0.85 + rnd() * 0.4, true);
}
log(`  ${trees.length / 4} mapped trees`);
for (const w of C.ways.values()) if (w.tags?.natural === 'tree_row') {
  const pts = wayPts(C, w);
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az);
    for (let s = 0; s < L; s += 9) tryTree(ax + ((bx - ax) * s) / L, az + ((bz - az) * s) / L, 0, 0.9 + rnd() * 0.3, true);
  }
}
// woods: dense, clustered
for (const a of areaRings) if (a.t === 'wood') {
  const { x0, x1, z0, z1 } = a.bb;
  const far = !(x0 < coreBox.x1 && x1 > coreBox.x0 && z0 < coreBox.z1 && z1 > coreBox.z0);
  const step = far ? 11 : 6.5;
  for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) {
    const jx = x + (rnd() - 0.5) * step, jz = z + (rnd() - 0.5) * step;
    if (vnoise(jx / 40, jz / 40) < 0.28) continue;
    if (!pip(jx, jz, a.r)) continue;
    tryTree(jx, jz, rnd() < 0.18 ? 1 : 0, 0.8 + rnd() * 0.55, false);
  }
}
// along footpaths and in lawns inside the core (clustered, never a grid)
for (const w of ways) {
  if (w.far || !['f', 'm', 's', 'r'].includes(w.c)) continue;
  const prob = w.c === 'm' ? 0.55 : w.c === 'f' ? 0.35 : 0.22;
  for (let k = 0; k + 3 < w.p.length; k += 2) {
    const ax = w.p[k] / 10, az = w.p[k + 1] / 10, bx = w.p[k + 2] / 10, bz = w.p[k + 3] / 10;
    const L = Math.hypot(bx - ax, bz - az); if (L < 1) continue;
    const nx = -(bz - az) / L, nz = (bx - ax) / L;
    for (let s = rnd() * 6; s < L; s += 8 + rnd() * 6) {
      const px = ax + ((bx - ax) * s) / L, pz = az + ((bz - az) * s) / L;
      if (vnoise(px / 55, pz / 55) < 0.42) continue;
      for (const side of [-1, 1]) {
        if (rnd() > prob) continue;
        const off = w.w / 20 + 3.5 + rnd() * 4;
        tryTree(px + nx * off * side, pz + nz * off * side, rnd() < 0.08 ? 1 : rnd() < 0.15 ? 2 : 0, 0.75 + rnd() * 0.5, false);
      }
    }
  }
}
// sparse lawn groves on open grass
for (const a of areaRings) if (a.t === 'grass') {
  const { x0, x1, z0, z1 } = a.bb;
  for (let x = x0; x < x1; x += 14) for (let z = z0; z < z1; z += 14) {
    const jx = x + rnd() * 14, jz = z + rnd() * 14;
    if (vnoise(jx / 70 + 7, jz / 70) < 0.62) continue;
    if (!pip(jx, jz, a.r)) continue;
    tryTree(jx, jz, rnd() < 0.15 ? 1 : 0, 0.8 + rnd() * 0.5, false);
  }
}
log(`  ${trees.length / 4} trees total`);

// ---------------------------------------------------------------- points (props, named points)
const points = [];
for (const n of C.nodes.values()) {
  const t = n.tags; if (!t) continue;
  const kind = t.amenity === 'bench' ? 'bench' : t.highway === 'street_lamp' ? 'lamp' : t.amenity === 'bicycle_parking' ? 'rack' : t.amenity === 'waste_basket' ? 'bin' : t.amenity === 'fountain' ? 'fountain' : t.tourism === 'artwork' ? 'art' : ['bar', 'pub', 'restaurant', 'cafe', 'fast_food'].includes(t.amenity) ? 'food' : null;
  if (!kind) continue;
  const pt = { k: kind, x: dm(n.p[0]), z: dm(n.p[1]) };
  if (t.name) pt.n = t.name;
  if (t.amenity && kind === 'food') pt.a = t.amenity;
  points.push(pt);
}

// ---------------------------------------------------------------- named places (for banners)
const places = [];
for (const w of C.ways.values()) {
  const t = w.tags; if (!t?.name || t.building || t.highway) continue;
  if (!(t.leisure || t.landuse || t.amenity === 'university' || t.place || t.natural || t.area === 'yes' || t.tourism)) continue;
  if (w.nodes[0] !== w.nodes[w.nodes.length - 1]) continue;
  const r = cleanRing(wayPts(C, w), 2); if (!r) continue;
  if (Math.abs(area(r)) > 600000) continue;
  places.push({ n: t.name, p: flat(r) });
}

// ---------------------------------------------------------------- resolve the landmarks list
const LANDMARKS = {
  stamp: 23543832, y: 981881553, mckeldin: 23408799, iribe: 684949095, clark: 363185813, vanmunching: 24006939,
  south: 23891590, xfinity: 23544340, cornerstone: 93686233, turf: 93686051, clarice: 'r9660599',
};
const lm = {};
for (const [key, id] of Object.entries(LANDMARKS)) {
  let idx = buildings.findIndex((b) => b.id === id || String(b.id).startsWith(id + '_'));
  if (idx < 0) { console.warn('  landmark not found as building:', key, id); continue; }
  const b = buildings[idx];
  let cx = 0, cz = 0; for (const [x, z] of b._ring) { cx += x; cz += z; }
  lm[key] = { id: b.id, x: dm(cx / b._ring.length), z: dm(cz / b._ring.length), n: b.n };
}
const pointLM = {
  looneys: [38.9908682, -76.9345543], y251: [38.9925, -76.94958], secu: [38.9903, -76.94734], fountain: [38.98599, -76.94186],
  circle: [38.98247, -76.94448], ludwig: [38.98801, -76.95061], fratrow: [38.98395, -76.93511],
};
for (const [k, [la, lo]] of Object.entries(pointLM)) {
  const [x, z] = proj(la, lo);
  const bi = buildingAt(x, z);
  lm[k] = { x: dm(x), z: dm(z) };
  if (bi >= 0 && ['looneys', 'y251'].includes(k)) { lm[k].id = buildings[bi].id; buildings[bi].n ||= k === 'looneys' ? "Looney's Pub" : '251 North'; lm[k].n = buildings[bi].n; }
}
// Testudo statues from OSM artwork nodes
const testudos = [];
for (const n of C.nodes.values()) if (/^Testudo/.test(n.tags?.name || '')) testudos.push({ n: n.tags.name.replace('Comcast Center', 'Xfinity Center'), x: dm(n.p[0]), z: dm(n.p[1]) });
log(`  ${testudos.length} Testudo statues, landmarks: ${Object.keys(lm).join(' ')}`);

// stadium and field outlines
const stadiums = [];
for (const id of [23547175, 24935905]) {
  const w = C.ways.get(id); if (!w) continue;
  const r = cleanRing(wayPts(C, w), 0.8);
  stadiums.push({ id, n: w.tags.name, p: flat(r) });
}

// ---------------------------------------------------------------- write
for (const b of buildings) delete b._ring;
const world = {
  v: 1, origin: { lat: LAT0, lon: LON0, h: +H0.toFixed(2) },
  core: CORE, outer: OUTER,
  buildings, ways, areas, trees, points, places, landmarks: lm, testudos, stadiums,
};
fs.mkdirSync('data', { recursive: true });
const js = JSON.stringify(world);
fs.writeFileSync('data/world.json.gz', zlib.gzipSync(js, { level: 9 }));

// terrain container: magic, header length, JSON header, 8-byte aligned Int16 arrays (centimetres)
function toI16(g) { const a = new Int16Array(g.h.length); for (let i = 0; i < a.length; i++) a[i] = Math.round(g.h[i] * 100); return a; }
const arrays = { core: toI16(gCore), outer: toI16(gOuter) };
const hdr = { core: { x0: gCore.x0, z0: gCore.z0, nx: gCore.nx, nz: gCore.nz, step: gCore.step }, outer: { x0: gOuter.x0, z0: gOuter.z0, nx: gOuter.nx, nz: gOuter.nz, step: gOuter.step }, arrays: [] };
let off = 0;
const parts = [];
for (const [name, arr] of Object.entries(arrays)) { hdr.arrays.push({ name, type: 'i16', count: arr.length, offset: off }); off += Math.ceil(arr.byteLength / 8) * 8; parts.push(arr); }
let hj = Buffer.from(JSON.stringify(hdr)); const hpad = Math.ceil((8 + hj.length) / 8) * 8 - 8; hj = Buffer.concat([hj, Buffer.alloc(hpad - hj.length, 32)]);
const head = Buffer.alloc(8); head.write('UMDT', 0); head.writeUInt32LE(hj.length, 4);
const body = Buffer.alloc(off); let o = 0; for (const a of parts) { Buffer.from(a.buffer).copy(body, o); o += Math.ceil(a.byteLength / 8) * 8; }
fs.writeFileSync('data/terrain.bin.gz', zlib.gzipSync(Buffer.concat([head, hj, body]), { level: 9 }));

const manifest = { files: {} };
for (const f of ['world.json.gz', 'terrain.bin.gz']) manifest.files[f] = fs.statSync('data/' + f).size;
fs.writeFileSync('data/manifest.json', JSON.stringify(manifest, null, 1));
log(`wrote world ${(js.length / 1e6).toFixed(2)} MB raw, ${(manifest.files['world.json.gz'] / 1e6).toFixed(2)} MB gz; terrain ${(manifest.files['terrain.bin.gz'] / 1e6).toFixed(2)} MB gz`);
log(`core grid ${gCore.nx}x${gCore.nz}, outer grid ${gOuter.nx}x${gOuter.nz}`);
