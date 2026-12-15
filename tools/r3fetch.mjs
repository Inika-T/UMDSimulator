// Round 3 research data for ONE building: OSM geometry + tags, measurements, Esri aerial with the outline drawn on it,
// and the UMD Facilities photo when the building is in api.umd.io.
// Usage: node tools/r3fetch.mjs <id> [--out dir] [--zoom 19] [--pad 25]
//   id = OSM way id (23502759) or relation id as in docs/buildings/inventory.json (r20447084_1737).
// Writes outline.json, outline.txt, aerial.jpg (outline + 10 m scale bar + north arrow), aerial_clean.jpg, facilities.jpg.
// The aerial uses one headless chromium 2D canvas (no WebGL) and honours the browser.lock file from ROUND3_BRIEF.md.
// Responses are cached under tools/cache/r3fetch/ (gitignored).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { LAT0, LON0, KX, KZ, proj } from './config.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const SCRATCH = 'C:/Users/kerry/AppData/Local/Temp/claude/C--Users-kerry-UMDSimulator/687803a7-de2a-4dfe-8807-ac0429ebde3d/scratchpad';
const LOCK = SCRATCH + '/browser.lock';
const CACHE = path.join(HERE, 'cache', 'r3fetch');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const id = args.find((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
if (!id) { console.log('usage: node tools/r3fetch.mjs <id> [--out dir] [--zoom 19] [--pad 25]'); process.exit(1); }
const OUT = opt('out', `${SCRATCH}/r3/fetch/${id}`);
let ZOOM = +opt('zoom', 19);
const PAD = +opt('pad', 25);
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(CACHE, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- cached HTTP ----------
async function get(url, key, { binary = false, optional = false } = {}) {
  const f = path.join(CACHE, key);
  if (fs.existsSync(f)) return binary ? fs.readFileSync(f) : fs.readFileSync(f, 'utf8');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: '*/*' } });
      if (res.status === 404 && optional) return null;
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const buf = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(f, buf);
      return binary ? buf : buf.toString('utf8');
    } catch (e) {
      if (attempt === 2) { if (optional) return null; throw new Error(url + ': ' + e.message); }
      await sleep(1500 * (attempt + 1));
    }
  }
}

// ---------- geometry helpers (game metres: x east, z south) ----------
const xz = ([lat, lon]) => proj(lat, lon);
const areaOf = (r) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return Math.abs(a / 2); };
const bearing = (a, b) => ((Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI + 360) % 360;
const COMP = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
const compass = (b) => COMP[Math.round(b / 22.5) % 16];
const open = (r) => (r.length > 1 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1] ? r.slice(0, -1) : r);
function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = []; for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  const up = []; for (const q of p.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function minRect(r) {
  const h = hull(r); let best = null;
  for (let i = 0; i < h.length; i++) {
    const a = h[i], b = h[(i + 1) % h.length], th = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(th), s = Math.sin(th);
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const q of h) { const u = q[0] * c + q[1] * s, v = -q[0] * s + q[1] * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const A = (u1 - u0) * (v1 - v0);
    if (!best || A < best.A) best = { A, th, c, s, u0, u1, v0, v1 };
  }
  if (!best) return null;
  const { c, s, u0, u1, v0, v1, th } = best, back = (u, v) => [u * c - v * s, u * s + v * c];
  const du = u1 - u0, dv = v1 - v0, longU = du >= dv;
  const axis = longU ? th : th + Math.PI / 2;   // direction (in x,z) of the long side
  const brg = ((Math.atan2(Math.cos(axis), -Math.sin(axis)) * 180) / Math.PI + 360) % 180; // compass bearing of the long axis, 0-180
  return { long: Math.max(du, dv), short: Math.min(du, dv), area: best.A, longAxisBearingDeg: brg, corners: [back(u0, v0), back(u1, v0), back(u1, v1), back(u0, v1)] };
}

// ---------- OSM ----------
const parseXml = (xml) => {
  const nodes = new Map(), ways = new Map(), rels = new Map();
  const tagsOf = (body) => { const t = {}; for (const m of body.matchAll(/<tag k="([^"]*)" v="([^"]*)"\s*\/>/g)) t[m[1]] = m[2].replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'); return t; };
  for (const m of xml.matchAll(/<node id="(\d+)"[^>]*?lat="([-\d.]+)" lon="([-\d.]+)"/g)) nodes.set(m[1], [+m[2], +m[3]]);
  for (const m of xml.matchAll(/<way id="(\d+)"[^>]*?>([\s\S]*?)<\/way>/g)) ways.set(m[1], { id: m[1], nds: [...m[2].matchAll(/<nd ref="(\d+)"/g)].map((x) => x[1]), tags: tagsOf(m[2]) });
  for (const m of xml.matchAll(/<relation id="(\d+)"[^>]*?>([\s\S]*?)<\/relation>/g)) rels.set(m[1], { id: m[1], members: [...m[2].matchAll(/<member type="(\w+)" ref="(\d+)" role="([^"]*)"/g)].map((x) => ({ type: x[1], ref: x[2], role: x[3] })), tags: tagsOf(m[2]) });
  return { nodes, ways, rels };
};
const wayPts = (osm, w) => w.nds.map((n) => osm.nodes.get(n)).filter(Boolean);
function joinRings(segs) {   // join open way segments into closed rings
  const rings = []; const rest = segs.map((s) => s.slice());
  while (rest.length) {
    let cur = rest.shift();
    const same = (a, b) => a[0] === b[0] && a[1] === b[1];
    for (let guard = 0; guard < 500 && !same(cur[0], cur[cur.length - 1]); guard++) {
      const k = rest.findIndex((s) => same(s[0], cur[cur.length - 1]) || same(s[s.length - 1], cur[cur.length - 1]));
      if (k < 0) break;
      let s = rest.splice(k, 1)[0]; if (!same(s[0], cur[cur.length - 1])) s = s.reverse();
      cur = cur.concat(s.slice(1));
    }
    rings.push(cur);
  }
  return rings;
}
const pip = (x, z, r) => { let ins = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ins = !ins; } return ins; };

const isRel = /^r\d+/.test(id);
const osmId = isRel ? id.match(/^r(\d+)/)[1] : id;
const notes = [];
const out = { id, source: null, tags: {}, rings: [], parts: [], relationTags: null };

// baked ring (fallback + cross-check)
let baked = null;
try {
  const w = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'data/world.json.gz'))));
  const b = w.buildings.find((b) => String(b.id) === String(id));
  if (b) { const r = []; for (let k = 0; k < b.p.length; k += 2) r.push([b.p[k] / 10, b.p[k + 1] / 10]); baked = { ring: r, h: b.h / 10, name: b.n || null, type: b.t || null, levels: b.lv || null }; }
} catch (e) { notes.push('world.json.gz not readable: ' + e.message); }

let mainRings = [], partRings = [], osm = null;
try {
  const xml = await get(`https://www.openstreetmap.org/api/0.6/${isRel ? 'relation' : 'way'}/${osmId}/full`, `osm/${isRel ? 'rel' : 'way'}${osmId}.xml`);
  osm = parseXml(xml);
  if (isRel) {
    const rel = osm.rels.get(osmId); out.relationTags = rel.tags; out.tags = rel.tags;
    const outerSegs = [], mkTags = {};
    for (const m of rel.members) {
      if (m.type !== 'way') continue; const w = osm.ways.get(m.ref); if (!w) continue;
      if (m.role === 'outer' || m.role === '') outerSegs.push(wayPts(osm, w));
      else if (m.role === 'part' || w.tags['building:part']) partRings.push({ wayId: w.id, tags: w.tags, ring: wayPts(osm, w) });
      else if (m.role === 'inner') notes.push('inner way ' + w.id + ' (courtyard hole)');
    }
    const rings = joinRings(outerSegs);
    mainRings = rings.map((r) => ({ ring: r, tags: rel.tags }));
    // the baked id suffix is an index among bake output, so say which ring matches the baked one
    out.source = `OSM relation ${osmId} (${rings.length} outer ring(s))`;
  } else {
    const w = osm.ways.get(osmId); out.tags = w.tags;
    mainRings = [{ ring: wayPts(osm, w), tags: w.tags }]; out.source = `OSM way ${osmId}`;
  }
} catch (e) {
  notes.push('OSM fetch failed (' + e.message + '); using the ring baked in data/world.json.gz');
  if (!baked) { console.error('no OSM data and not in world.json.gz'); process.exit(2); }
  out.source = 'world.json.gz (baked ring; OSM unavailable)';
  mainRings = [{ ring: baked.ring.map(([x, z]) => [LAT0 - z / KZ, LON0 + x / KX]), tags: {} }];
  out.tags = { name: baked.name, building: baked.type, height: baked.h, 'building:levels': baked.levels };
}

// building:part ways near the main outline (also for plain ways), via a small bbox map call
try {
  const all = mainRings.flatMap((r) => r.ring); const lats = all.map((p) => p[0]), lons = all.map((p) => p[1]);
  const bb = [Math.min(...lons) - 0.0002, Math.min(...lats) - 0.0002, Math.max(...lons) + 0.0002, Math.max(...lats) + 0.0002].map((v) => v.toFixed(5));
  const xml = await get(`https://www.openstreetmap.org/api/0.6/map?bbox=${bb.join(',')}`, `osm/map_${bb.join('_')}.xml`, { optional: true });
  if (xml) {
    const m = parseXml(xml); const rings = mainRings.map((r) => r.ring.map(xz));
    const have = new Set(partRings.map((p) => p.wayId));
    for (const w of m.ways.values()) {
      if (!w.tags['building:part'] || have.has(w.id)) continue;
      const pts = wayPts(m, w); if (pts.length < 3) continue;
      const c = pts.map(xz).reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
      if (rings.some((r) => pip(c[0], c[1], r))) partRings.push({ wayId: w.id, tags: w.tags, ring: pts });
    }
  }
} catch (e) { notes.push('building:part lookup failed: ' + e.message); }

// ---------- outline measurements ----------
const pickTags = (t) => { const o = {}; for (const [k, v] of Object.entries(t || {})) if (/^(height|min_height|building|building:|roof:|name|alt_name|colour|material|start_date|addr:|operator|layer|amenity|tourism|office|description|note|website|wikipedia|wikidata|ref)/.test(k)) o[k] = v; return o; };
function measure(ring) {
  const r = open(ring), p = r.map(xz); const edges = [];
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]), br = bearing(a, b); edges.push({ from: i, to: (i + 1) % p.length, len: +len.toFixed(2), bearing: +br.toFixed(1), compass: compass(br) }); }
  const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
  const rect = minRect(p);
  return {
    vertices: r.map((q, i) => ({ i, lat: +q[0].toFixed(7), lon: +q[1].toFixed(7), x: +p[i][0].toFixed(2), z: +p[i][1].toFixed(2) })), edges,
    bbox: { w: +(Math.max(...xs) - Math.min(...xs)).toFixed(1), d: +(Math.max(...zs) - Math.min(...zs)).toFixed(1), minX: +Math.min(...xs).toFixed(1), maxX: +Math.max(...xs).toFixed(1), minZ: +Math.min(...zs).toFixed(1), maxZ: +Math.max(...zs).toFixed(1) },
    area: +areaOf(p).toFixed(1),
    minRect: rect && { long: +rect.long.toFixed(1), short: +rect.short.toFixed(1), area: +rect.area.toFixed(1), longAxisBearingDeg: +rect.longAxisBearingDeg.toFixed(1), longAxisCompass: compass(rect.longAxisBearingDeg), fill: +(areaOf(p) / rect.area).toFixed(2) },
  };
}
out.rings = mainRings.map((r, i) => ({ index: i, tags: pickTags(r.tags), ...measure(r.ring) }));
out.parts = partRings.map((p) => ({ wayId: p.wayId, tags: pickTags(p.tags), ...measure(p.ring) }));
if (baked) {
  const bp = baked.ring, bx = bp.reduce((a, q) => a + q[0] / bp.length, 0), bz = bp.reduce((a, q) => a + q[1] / bp.length, 0);
  out.baked = { area: +areaOf(bp).toFixed(1), height: baked.h, levels: baked.levels, name: baked.name, centre: { x: +bx.toFixed(1), z: +bz.toFixed(1) } };
  // which OSM ring is the one the game uses
  let bestI = -1, bestD = 1e9;
  out.rings.forEach((r, i) => { const rr = open(mainRings[i].ring).map(xz), cx = rr.reduce((a, q) => a + q[0] / rr.length, 0), cz = rr.reduce((a, q) => a + q[1] / rr.length, 0), d = Math.hypot(cx - bx, cz - bz); if (d < bestD) { bestD = d; bestI = i; } });
  out.baked.matchesRing = bestI; out.baked.centreDistanceM = +bestD.toFixed(1);
}
const allPts = [...mainRings, ...partRings].flatMap((r) => r.ring);
const minLat = Math.min(...allPts.map((p) => p[0])), maxLat = Math.max(...allPts.map((p) => p[0])), minLon = Math.min(...allPts.map((p) => p[1])), maxLon = Math.max(...allPts.map((p) => p[1]));
const centre = [(minLat + maxLat) / 2, (minLon + maxLon) / 2];
out.centre = { lat: +centre[0].toFixed(6), lon: +centre[1].toFixed(6), x: +xz(centre)[0].toFixed(1), z: +xz(centre)[1].toFixed(1) };

// ---------- UMD building list + facilities photo ----------
const norm = (s) => String(s || '').toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
let umd = null;
try {
  const list = JSON.parse(await get('https://api.umd.io/v1/map/buildings', 'umdio_buildings.json'));
  const name = norm(out.tags.name || baked?.name), near = (b) => Math.hypot((b.lat - centre[0]) * KZ, (b.long - centre[1]) * KX);
  let hit = name ? list.find((b) => norm(b.name) === name) : null, how = 'name';
  if (hit && near(hit) > 400) hit = null; // same name elsewhere
  if (!hit) { const c = list.map((b) => [near(b), b]).sort((a, b) => a[0] - b[0])[0]; if (c && c[0] <= 60) { hit = c[1]; how = `nearest, ${c[0].toFixed(0)} m`; } }
  if (!hit && name) { const c = list.find((b) => norm(b.name).includes(name) || name.includes(norm(b.name))); if (c && near(c) <= 150) { hit = c; how = 'partial name'; } }
  if (hit) {
    umd = { number: hit.id, name: hit.name, code: hit.code, lat: hit.lat, lon: hit.long, matchedBy: how, distanceM: +near(hit).toFixed(0) };
    const img = await get(`https://facilities.umd.edu/sites/default/files/UMDBuildings/${hit.id}.jpg`, `facilities/${hit.id}.jpg`, { binary: true, optional: true });
    if (img) { fs.writeFileSync(path.join(OUT, 'facilities.jpg'), img); umd.photo = 'facilities.jpg'; } else umd.photo = null;
  }
} catch (e) { notes.push('umd.io lookup failed: ' + e.message); }
out.umd = umd;
out.notes = notes;

// ---------- outline.json / outline.txt ----------
fs.writeFileSync(path.join(OUT, 'outline.json'), JSON.stringify(out, null, 1));
const L = [];
const f1 = (v) => v.toFixed(1);
L.push(`BUILDING ${id}   source: ${out.source}`);
L.push(`centre lat/lon ${out.centre.lat}, ${out.centre.lon}   game x/z ${out.centre.x}, ${out.centre.z}  (x east, z south, origin McKeldin fountain)`);
const T = (t) => Object.entries(t).map(([k, v]) => `  ${k} = ${v}`).join('\n') || '  (no tags)';
L.push('TAGS', T(out.tags));
if (out.baked) L.push(`game bake: height ${out.baked.height} m, levels ${out.baked.levels}, area ${out.baked.area} m2, matches ring #${out.baked.matchesRing} (centre ${out.baked.centreDistanceM} m off)`);
if (umd) L.push(`UMD facilities: #${umd.number} "${umd.name}" (${umd.matchedBy}, ${umd.distanceM} m)  photo: ${umd.photo || 'none (404)'}`);
const dump = (r, title) => {
  L.push('', `== ${title} ==`);
  L.push(`area ${r.area} m2   bbox ${r.bbox.w} (E-W) x ${r.bbox.d} (N-S) m   min-area rectangle ${r.minRect.long} x ${r.minRect.short} m, long axis bearing ${r.minRect.longAxisBearingDeg} deg (${r.minRect.longAxisCompass}/${compass((r.minRect.longAxisBearingDeg + 180) % 360)}), fill ${r.minRect.fill}`);
  if (Object.keys(r.tags).length && title.startsWith('part')) L.push(T(r.tags));
  L.push('vertices (i: lat, lon | x, z):');
  for (const v of r.vertices) L.push(`  ${String(v.i).padStart(2)}: ${v.lat}, ${v.lon} | ${v.x}, ${v.z}`);
  L.push('edges (from->to: length m, bearing deg, compass):');
  for (const e of r.edges) L.push(`  ${String(e.from).padStart(2)}->${String(e.to).padEnd(2)}: ${String(e.len).padStart(7)} m  ${String(e.bearing).padStart(5)} deg ${e.compass}`);
};
out.rings.forEach((r, i) => dump(r, `ring ${i}${out.baked && out.baked.matchesRing === i ? ' (the one the game uses)' : ''}${out.rings.length > 1 ? ` of ${out.rings.length}` : ''}`));
if (out.parts.length) { L.push('', `building:part rings: ${out.parts.length}`); out.parts.forEach((p, i) => { const h = p.tags.height || '-', lv = p.tags['building:levels'] || '-'; L.push(`  part ${i} (way ${p.wayId}): height ${h}, levels ${lv}, roof ${p.tags['roof:shape'] || '-'}, area ${p.area} m2, ${p.minRect.long} x ${p.minRect.short} m`); }); out.parts.forEach((p, i) => dump(p, `part ${i} (way ${p.wayId})`)); } else L.push('', 'no building:part rings in OSM');
if (notes.length) L.push('', 'NOTES', ...notes.map((n) => '  ' + n));
fs.writeFileSync(path.join(OUT, 'outline.txt'), L.join('\n') + '\n');
console.log(L.join('\n'));

// ---------- aerial ----------
const mPerPx = (z) => (156543.03392 * Math.cos((centre[0] * Math.PI) / 180)) / 2 ** z;
const wm = (lat, lon, z) => { const s = 256 * 2 ** z, sin = Math.sin((lat * Math.PI) / 180); return [((lon + 180) / 360) * s, (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * s]; };
const dLat = PAD / 111320, dLon = PAD / KX;
let tiles;
for (;;) {
  const a = wm(maxLat + dLat, minLon - dLon, ZOOM), b = wm(minLat - dLat, maxLon + dLon, ZOOM);
  tiles = { x0: Math.floor(a[0] / 256), x1: Math.floor(b[0] / 256), y0: Math.floor(a[1] / 256), y1: Math.floor(b[1] / 256), px0: a[0], py0: a[1], px1: b[0], py1: b[1] };
  if ((tiles.x1 - tiles.x0 + 1) * (tiles.y1 - tiles.y0 + 1) <= 80 || ZOOM <= 16) break;
  ZOOM--; notes.push('area too big, zoom lowered to ' + ZOOM);
}
const tileData = [];
for (let y = tiles.y0; y <= tiles.y1; y++) for (let x = tiles.x0; x <= tiles.x1; x++) {
  const key = `esri/${ZOOM}/${x}_${y}.jpg`, cached = fs.existsSync(path.join(CACHE, key));
  const buf = await get(`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${ZOOM}/${y}/${x}`, key, { binary: true, optional: true });
  if (buf) tileData.push({ x, y, uri: 'data:image/jpeg;base64,' + buf.toString('base64') });
  if (!cached) await sleep(150);
}
console.log(`\naerial: zoom ${ZOOM}, ${tileData.length} tiles (x ${tiles.x0}-${tiles.x1}, y ${tiles.y0}-${tiles.y1}), ${mPerPx(ZOOM).toFixed(3)} m/px`);

// scale so the image is at least ~1000 px on its long side
const wPx = tiles.px1 - tiles.px0, hPx = tiles.py1 - tiles.py0, SC = Math.max(1, Math.min(4, Math.ceil(1000 / Math.max(wPx, hPx))));
const toPx = (lat, lon) => { const q = wm(lat, lon, ZOOM); return [(q[0] - tiles.px0) * SC, (q[1] - tiles.py0) * SC]; };
const draw = {
  W: Math.round(wPx * SC), H: Math.round(hPx * SC), SC, mpp: mPerPx(ZOOM) / SC,
  tiles: tileData.map((t) => ({ uri: t.uri, x: (t.x * 256 - tiles.px0) * SC, y: (t.y * 256 - tiles.py0) * SC, s: 256 * SC })),
  rings: mainRings.map((r, i) => ({ pts: open(r.ring).map((p) => toPx(p[0], p[1])), main: !out.baked || out.baked.matchesRing === i })),
  parts: partRings.map((p) => ({ pts: open(p.ring).map((q) => toPx(q[0], q[1])) })),
};

// one headless browser at a time: honour the lock file from the brief
async function lock() {
  for (let i = 0; i < 40; i++) {
    let young = false;
    try { young = Date.now() - fs.statSync(LOCK).mtimeMs < 20 * 60 * 1000; } catch {}
    if (!young) { fs.mkdirSync(path.dirname(LOCK), { recursive: true }); fs.writeFileSync(LOCK, 'r3fetch ' + id + ' ' + new Date().toISOString()); return; }
    console.log('browser.lock is held, waiting 30 s...'); await sleep(30000);
  }
  throw new Error('browser.lock stayed held for 20 minutes');
}
let chromium;
try { ({ chromium } = await import('playwright')); } catch {
  const { createRequire } = await import('node:module');
  ({ chromium } = createRequire(path.join(process.env.PLAYWRIGHT_DIR || SCRATCH, 'node_modules', 'x.js'))('playwright'));
}
const pwDir = path.join(os.homedir(), 'AppData/Local/ms-playwright');
let exe = process.env.CHROME;
if (!exe && fs.existsSync(pwDir)) for (const d of fs.readdirSync(pwDir).filter((d) => d.startsWith('chromium-')).sort().reverse()) {
  for (const sub of ['chrome-win64', 'chrome-win']) { const p = path.join(pwDir, d, sub, 'chrome.exe'); if (!exe && fs.existsSync(p)) exe = p; }
}
await lock();
let browser;
try {
  browser = await chromium.launch({ executablePath: exe });
  const page = await browser.newPage();
  const res = await page.evaluate(async (d) => {
    const load = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('bad tile')); i.src = u; });
    const c = document.createElement('canvas'); c.width = d.W; c.height = d.H; const g = c.getContext('2d');
    g.fillStyle = '#222'; g.fillRect(0, 0, d.W, d.H);
    for (const t of d.tiles) { try { g.drawImage(await load(t.uri), t.x, t.y, t.s + 0.5, t.s + 0.5); } catch {} }
    const clean = c.toDataURL('image/jpeg', 0.92);
    const path2 = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
    g.lineJoin = 'round';
    for (const p of d.parts) { path2(p.pts); g.strokeStyle = '#ffe000'; g.lineWidth = 2; g.stroke(); }
    for (const r of d.rings) { path2(r.pts); g.strokeStyle = r.main ? '#00e5ff' : 'rgba(0,229,255,0.55)'; g.lineWidth = 1.6; g.stroke(); }
    // vertex numbers on the first ring so they match outline.txt
    g.font = 'bold 11px sans-serif'; g.textBaseline = 'middle';
    d.rings.forEach((r) => r.pts.forEach(([x, y], i) => { g.fillStyle = '#00e5ff'; g.fillRect(x - 1.5, y - 1.5, 3, 3); g.fillStyle = '#000'; g.fillText(i, x + 5.5, y + 0.5); g.fillStyle = '#fff'; g.fillText(i, x + 5, y); }));
    // 10 m scale bar
    const bl = 10 / d.mpp, bx = 16, by = d.H - 22;
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(bx - 8, by - 20, bl + 16, 36);
    g.fillStyle = '#fff'; g.fillRect(bx, by, bl, 4); g.fillRect(bx, by - 5, 2, 9); g.fillRect(bx + bl - 2, by - 5, 2, 9);
    g.font = 'bold 13px sans-serif'; g.textBaseline = 'alphabetic'; g.fillText('10 m', bx + bl / 2 - 14, by - 8);
    // north arrow (image is north-up)
    const nx = d.W - 30, ny = 52; g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(nx - 22, ny - 44, 44, 70);
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(nx, ny - 30); g.lineTo(nx - 9, ny + 6); g.lineTo(nx, ny - 2); g.lineTo(nx + 9, ny + 6); g.closePath(); g.fill();
    g.font = 'bold 15px sans-serif'; g.fillText('N', nx - 5, ny + 22);
    return { clean, over: c.toDataURL('image/jpeg', 0.92) };
  }, draw);
  fs.writeFileSync(path.join(OUT, 'aerial_clean.jpg'), Buffer.from(res.clean.split(',')[1], 'base64'));
  fs.writeFileSync(path.join(OUT, 'aerial.jpg'), Buffer.from(res.over.split(',')[1], 'base64'));
  console.log('saved', path.join(OUT, 'aerial.jpg'), `(${draw.W}x${draw.H})`);
} finally {
  if (browser) await browser.close().catch(() => {});
  try { fs.unlinkSync(LOCK); } catch {}
}
console.log('done ->', OUT);
