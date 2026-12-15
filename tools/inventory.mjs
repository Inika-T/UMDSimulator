// Inventory of the buildings on the UMD campus from the baked map: id, name, OSM type, footprint size, centre,
// lat/lon, current height and the zone it falls in. Writes docs/buildings/inventory.json.
// Run: node tools/inventory.mjs
import fs from 'fs';
import zlib from 'zlib';
import { LAT0, LON0 } from './config.mjs';

const w = JSON.parse(zlib.gunzipSync(fs.readFileSync('data/world.json.gz')));
const ring = (p) => { const r = []; for (let k = 0; k < p.length; k += 2) r.push([p[k] / 10, p[k + 1] / 10]); return r; };
const pip = (x, z, r) => { let ins = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ins = !ins; } return ins; };
const area = (r) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return Math.abs(a / 2); };
const M_LAT = 111320, M_LON = 111320 * Math.cos((LAT0 * Math.PI) / 180);

// campus = the "University of Maryland" named place(s), if the bake kept one; otherwise a hand box
const campusRings = w.places.filter((p) => /University of Maryland/i.test(p.n)).map((p) => ring(p.p));
const onCampus = (x, z) => (campusRings.length ? campusRings.some((r) => pip(x, z, r)) : x > -1300 && x < 900 && z > -1200 && z < 700);

// zones, west -> east and north -> south (x east, z south, metres from the McKeldin Mall fountain)
function zone(x, z, n = '') {
  if (/Xfinity|Cole|Eppley|Ritchie|Reckord|Stadium|SECU|Shipley|Ludwig|Comcast|Field ?house|Golf/i.test(n)) return 'athletics';
  if (z < -520) return x < -350 ? 'north-campus-west' : 'north-campus-east';
  if (z < -150) return x < -150 ? 'stamp-hornbake' : x < 350 ? 'engineering-iribe' : 'east-campus';
  if (z < 220) return x < -300 ? 'west-campus' : x < 300 ? 'mckeldin-mall' : 'east-mall-clarice';
  return x < -150 ? 'south-hill-west' : x < 350 ? 'south-campus' : 'south-east';
}

// Named apartment complexes near campus that the campus test above leaves out (several are 'far' buildings): zone 'off-campus'.
// Parkside at College Park, The Courtyards (400/200/clubhouse/100/600/300/500/700), Mosaic at Metro, The Six (3), Monument Village,
// Attick Towers, Towers at University Town Center.
const OFF_CAMPUS = new Set([227830301, 235770841, 235770843, 235770844, 235770846, 235770848, 235770851, 235770852, 235770855, 246733766,
  746394054, 1495231797, 1495231798, 495571846, 224818358, 184499881]);

// Extra campus-edge buildings the on-campus test misses, with their zone (Terrapin Row 4-storey block).
const EXTRA_ZONE = new Map([[511269725, 'south-campus']]);

const out = [];
for (const b of w.buildings) {
  const extra = OFF_CAMPUS.has(b.id) || EXTRA_ZONE.has(b.id);
  if (b.far && !extra) continue;
  const r = ring(b.p); let cx = 0, cz = 0; for (const [x, z] of r) { cx += x; cz += z; } cx /= r.length; cz /= r.length;
  if (!extra && !onCampus(cx, cz)) continue;
  if (!extra && ['house', 'detached', 'semidetached_house', 'terrace'].includes(b.t)) continue; // neighbourhood houses keep the generic style
  out.push({
    id: b.id, name: b.n || null, type: b.t || null, area: Math.round(area(r)), x: Math.round(cx), z: Math.round(cz),
    lat: +(LAT0 - cz / M_LAT).toFixed(6), lon: +(LON0 + cx / M_LON).toFixed(6), h: b.h / 10, levels: b.lv || null, zone: EXTRA_ZONE.get(b.id) || (extra ? 'off-campus' : zone(cx, cz, b.n || '')),
  });
}
out.sort((a, b) => a.zone.localeCompare(b.zone) || b.area - a.area);
fs.mkdirSync('docs/buildings', { recursive: true });
fs.writeFileSync('docs/buildings/inventory.json', JSON.stringify(out, null, 1));
const byZone = {}; for (const b of out) { const s = (byZone[b.zone] ||= { all: 0, named: 0, big: 0 }); s.all++; if (b.name) s.named++; if (b.area > 150) s.big++; }
console.log(`campus rings: ${campusRings.length}; buildings: ${out.length} (${out.filter((b) => b.name).length} named)`);
console.table(byZone);
