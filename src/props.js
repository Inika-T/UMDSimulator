// Street furniture: instanced lamps, benches, bins, bike racks, parked e-scooters and bikes you can ride.
import * as THREE from 'three';
import { Kit, kitMaterial } from './kit.js';
import { litMaterial } from './gfx.js';
import { rideModel } from './rides.js';
import { walkways } from './paths.js';
import { ESJ_WEST, ESJ_LOT } from './grades.js';
import { mckTerrace } from './mckeldin.js';
import { inMall, paving } from './mall-plan.js';

// Draw only the instances within R of the focus point; rebuilt every ~15 m of travel.
function nearInstanced(geo, material, list, name, R, shadow, inner = 0) {
  const im = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const mats = new Float32Array(list.length * 16);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  function cacheMatrix([x, y, z, ry], i) {
    q.setFromAxisAngle(up, ry || 0); p.set(x, y, z); m.compose(p, q, s).toArray(mats, i * 16);
  }
  list.forEach(cacheMatrix);
  im.count = 0; im.castShadow = shadow; im.receiveShadow = true; im.frustumCulled = false; im.name = name;
  let lx = 1e9, lz = 1e9;
  im.setPlacement = (i, placement) => {
    list[i] = placement;
    if (placement) cacheMatrix(placement, i);
    lx = Infinity; // refresh the compact visible list even if the camera stands still
  };
  im.updateNear = (px, pz, force) => {
    if (!force && Math.hypot(px - lx, pz - lz) < 15) return;
    lx = px; lz = pz;
    let n = 0; const r2 = R * R, min2 = inner * inner;
    for (let i = 0; i < list.length; i++) {
      if (!list[i]) continue;
      const dx = list[i][0] - px, dz = list[i][2] - pz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= min2 && d2 < r2) im.instanceMatrix.array.set(mats.subarray(i * 16, i * 16 + 16), (n++) * 16);
    }
    im.count = n;
    im.instanceMatrix.clearUpdateRanges();
    if (n) { im.instanceMatrix.addUpdateRange(0, n * 16); im.instanceMatrix.needsUpdate = true; }
  };
  return im;
}

export function* buildProps({ world, height, col, scene }) {
  let seed = 4242;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const free = (x, z, r = 1.2) => !col.solidAt(x, z) && !col.solidAt(x + r, z) && !col.solidAt(x - r, z) && !col.solidAt(x, z + r) && !col.solidAt(x, z - r);
  // ---- roads (incl. service drives) and parking lots: nothing gets placed on them
  const RG = 20, roadGrid = new Map(), MAXM = 1; // MAXM: the widest margin any caller asks for
  for (const w of world.ways) {
    if (w.far || (w.c !== 'r' && w.c !== 's')) continue;
    const hw = w.w / 20; // half the road's width
    for (let i = 0; i + 3 < w.p.length; i += 2) {
      const seg = [w.p[i] / 10, w.p[i + 1] / 10, w.p[i + 2] / 10, w.p[i + 3] / 10, hw], r = hw + MAXM;
      for (let cx = Math.floor((Math.min(seg[0], seg[2]) - r) / RG); cx <= Math.floor((Math.max(seg[0], seg[2]) + r) / RG); cx++)
        for (let cz = Math.floor((Math.min(seg[1], seg[3]) - r) / RG); cz <= Math.floor((Math.max(seg[1], seg[3]) + r) / RG); cz++) {
          const k = cx * 1e5 + cz; if (!roadGrid.has(k)) roadGrid.set(k, []); roadGrid.get(k).push(seg);
        }
    }
  }
  const lots = world.areas.filter((a) => a.t === 'parking' && !a.far).map((a) => {
    const xs = [], zs = []; for (let i = 0; i < a.p.length; i += 2) { xs.push(a.p[i] / 10); zs.push(a.p[i + 1] / 10); }
    return { xs, zs, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
  });
  // on (or within margin m of) a road; lot: also count parking lots
  function onRoad(x, z, m = 0.3, lot = true) {
    for (const [ax, az, bx, bz, hw] of roadGrid.get(Math.floor(x / RG) * 1e5 + Math.floor(z / RG)) || []) {
      const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < hw + m) return true;
    }
    if (lot) for (const L of lots) {
      if (x < L.x0 || x > L.x1 || z < L.z0 || z > L.z1) continue;
      let inside = false;
      for (let i = 0, j = L.xs.length - 1; i < L.xs.length; j = i++)
        if ((L.zs[i] > z) !== (L.zs[j] > z) && x < ((L.xs[j] - L.xs[i]) * (z - L.zs[i])) / (L.zs[j] - L.zs[i]) + L.xs[i]) inside = !inside;
      if (inside) return true;
    }
    return false;
  }
  // the McKeldin Mall fountain (five-tier ODK cascade) and its hedge planter at the uphill end: keep street furniture out
  const fArea = world.areas.find((a) => /McKeldin Mall fountain/i.test(a.n || ''));
  const inFountain = (() => {
    if (!fArea) return () => false;
    const r = []; for (let i = 0; i < fArea.p.length; i += 2) r.push([fArea.p[i] / 10, fArea.p[i + 1] / 10]);
    let cx = 0, cz = 0; for (const [x, z] of r) { cx += x; cz += z; } cx /= r.length; cz /= r.length;
    let ux = 0, uz = 0, len = 0;
    for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l > len) { len = l; ux = (c[0] - a[0]) / l; uz = (c[1] - a[1]) / l; } }
    const up = height(cx - ux * len / 2, cz - uz * len / 2) >= height(cx + ux * len / 2, cz + uz * len / 2) ? -1 : 1; // planter end
    return (x, z, m = 0.8) => {
      const u = (x - cx) * ux + (z - cz) * uz, v = -(x - cx) * uz + (z - cz) * ux, ue = u * up; // ue > 0 toward the planter
      return Math.abs(v) < 2.6 + m && ue > -len / 2 - 0.6 - m && ue < len / 2 + 13.5 + m;
    };
  })();
  const offRoad = (x, z, r) => !onRoad(x, z, r) && !inFountain(x, z, r);
  // ---- walkways (footways, mall, steps, roads, service drives): a segment grid for nearest-path queries
  const PG = 10, pathGrid = new Map(), REACH = 8; // REACH: farthest anyone searches past a path's edge
  for (const w of walkways(world)) {
    if (w.far || !'fmtrs'.includes(w.c)) continue;
    for (let i = 0; i + 3 < w.p.length; i += 2) {
      const ax = w.p[i] / 10, az = w.p[i + 1] / 10, bx = w.p[i + 2] / 10, bz = w.p[i + 3] / 10, L = Math.hypot(bx - ax, bz - az);
      if (L < 0.05) continue;
      const sg = { ax, az, bx, bz, ux: (bx - ax) / L, uz: (bz - az) / L, L, hw: w.w / 20, c: w.c }, r = sg.hw + REACH;
      for (let cx = Math.floor((Math.min(ax, bx) - r) / PG); cx <= Math.floor((Math.max(ax, bx) + r) / PG); cx++)
        for (let cz = Math.floor((Math.min(az, bz) - r) / PG); cz <= Math.floor((Math.max(az, bz) + r) / PG); cz++) {
          const k = cx * 1e5 + cz; if (!pathGrid.has(k)) pathGrid.set(k, []); pathGrid.get(k).push(sg);
        }
    }
  }
  // nearest path by distance past its edge e (< 0: on it), within REACH: foot point (px, pz), side s (+1: left of its direction)
  function nearPath(x, z, skip = '') {
    let best = null;
    for (const sg of pathGrid.get(Math.floor(x / PG) * 1e5 + Math.floor(z / PG)) || []) {
      if (skip.includes(sg.c)) continue;
      const t = Math.max(0, Math.min(sg.L, (x - sg.ax) * sg.ux + (z - sg.az) * sg.uz)), px = sg.ax + sg.ux * t, pz = sg.az + sg.uz * t;
      const e = Math.hypot(x - px, z - pz) - sg.hw;
      if (!best || e < best.e) best = { e, sg, px, pz, s: (x - px) * -sg.uz + (z - pz) * sg.ux >= 0 ? 1 : -1 };
    }
    return best && best.e < REACH ? best : null;
  }
  const onPath = (x, z, m, skip) => { const n = nearPath(x, z, skip); return !!n && n.e < m; };
  const inPoly = (L, x, z) => { if (x < L.x0 || x > L.x1 || z < L.z0 || z > L.z1) return false; let ins = false; for (let i = 0, j = L.xs.length - 1; i < L.xs.length; j = i++) if ((L.zs[i] > z) !== (L.zs[j] > z) && x < ((L.xs[j] - L.xs[i]) * (z - L.zs[i])) / (L.zs[j] - L.zs[i]) + L.xs[i]) ins = !ins; return ins; };
  const inLot = (x, z) => lots.some((L) => inPoly(L, x, z));
  const plazas = world.areas.filter((a) => a.t === 'plaza' && !a.far).map((a) => {
    const xs = [], zs = []; for (let i = 0; i < a.p.length; i += 2) { xs.push(a.p[i] / 10); zs.push(a.p[i + 1] / 10); }
    return { xs, zs, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
  });
  // open paving (plaza areas, the pedestrian mall): furniture may stand on it
  const paved = (x, z) => onPath(x, z, 0, 'ftrs') || plazas.some((L) => inPoly(L, x, z));

  // the built walks, curbs, roads and lots (walks.js): nothing stands on them, except on open paving
  const kindAt = world.surface ? world.surface.kind : () => null, onSlab = (x, z, r) => { for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (kindAt(x + a, z + b)) return true; return false; };

  // ---- footprints: oriented boxes (centre, ry, half-extents along local x / z); local x -> (cos ry, -sin ry), z -> (sin ry, cos ry)
  // Each footprint fits within 2 m of its centre. Index all possible neighbours
  // once instead of testing every bike and bench on campus at each candidate.
  const taken = new Map(), cell = (x, z) => Math.floor(x / 8) * 1e5 + Math.floor(z / 8);
  function reserve(box) {
    const [x,z] = box;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const key = cell(x,z) + i*1e5 + j;
      if (!taken.has(key)) taken.set(key, []);
      taken.get(key).push(box);
    }
  }
  const pts = (x, z, ry, hx, hz) => { const c = Math.cos(ry), s = Math.sin(ry), o = []; for (const a of [-1, -0.5, 0, 0.5, 1]) for (const b of [-1, 0, 1]) o.push([x + c * hx * a + s * hz * b, z - s * hx * a + c * hz * b]); return o; };
  const inBox = ([x, z, ry, hx, hz], px, pz) => { const dx = px - x, dz = pz - z, c = Math.cos(ry), s = Math.sin(ry); return Math.abs(dx * c - dz * s) < hx && Math.abs(dx * s + dz * c) < hz; };
  // fits: off every path (by m; mall paving allowed when mall), off buildings and parking lots, clear of placed boxes
  function fits(x, z, ry, hx, hz, m, mall) {
    const P = pts(x, z, ry, hx, hz), box = [x, z, ry, hx, hz];
    for (const [px, pz] of P) if (onPath(px, pz, m, mall ? 'm' : '') || paving(px, pz).d < 0.2 || (kindAt(px, pz) && !(mall && 'cb'.includes(kindAt(px, pz)))) || col.solidAt(px, pz) || inLot(px, pz) || inFountain(px, pz, 0.3)) return false;
    for (const b of taken.get(cell(x,z)) || []) if (Math.hypot(b[0] - x, b[1] - z) < Math.hypot(b[3], b[4]) + Math.hypot(hx, hz) && (P.some(([px, pz]) => inBox(b, px, pz)) || pts(...b).some(([px, pz]) => inBox(box, px, pz)))) return false;
    return true;
  }
  // Put a hx x hz footprint beside the path nearest (x, z): long side (local x) along it, `gaps` m off its edge, on the side
  // it is already on (either if it sits on the path), sliding along the path if that spot is blocked. rot(ux, uz, nx, nz)
  // gives ry from the path direction and the normal pointing away from it. Null if nothing fits.
  function beside(x, z, hx, hz, gaps, rot, slide = [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, 3.2, -3.2, 4.4, -4.4]) {
    const mall = paved(x, z), n = nearPath(x, z, mall ? 'm' : '');
    if (!n) return null;
    const { sg } = n, sides = n.e < 0 ? [n.s, -n.s] : [n.s];
    for (const sd of sides) {
      const nx = -sg.uz * sd, nz = sg.ux * sd, ry = rot(sg.ux, sg.uz, nx, nz);
      for (const g of gaps) for (const a of slide) {
        const px = n.px + sg.ux * a + nx * (sg.hw + g + hz), pz = n.pz + sg.uz * a + nz * (sg.hw + g + hz);
        if (fits(px, pz, ry, hx, hz, 0.15, mall)) return [px, pz, ry];
      }
    }
    return null;
  }
  // stay put, only turning to the nearest path (open paving, or no path within reach)
  function inPlace(x, z, hx, hz, rot) {
    const mall = paved(x, z), n = nearPath(x, z, mall ? 'm' : ''), ry = n ? rot(n.sg.ux, n.sg.uz, -n.sg.uz * n.s, n.sg.ux * n.s) : rnd() * 6.28;
    return fits(x, z, ry, hx, hz, 0.15, mall) ? [x, z, ry] : null;
  }
  const dropped = []; // real racks / benches with nowhere to stand (audit)
  const RACK = [1.8, 0.85], BENCH = [0.85, 0.3]; // half-extents: a rack with its bikes, a bench
  const rackRot = (ux, uz) => Math.atan2(-uz, ux) + (rnd() < 0.5 ? Math.PI : 0); // hoops (local x) along the path
  const benchRot = (ux, uz, nx, nz) => Math.atan2(-nx, -nz); // seat (local +z) faces the path, so the bench runs along it
  // spots kept clear of benches by hand [x, z, radius]: the front steps of South Campus Dining Hall, the extra bench east of
  // the sundial circle on the McKeldin Mall (the ring of benches round the circle stays), and the Circle of Failure
  const NO_BENCH = [[-156.8, 292.3, 4], [-48.4, 5.2, 2.5], ...(world.landmarks?.circle ? [[world.landmarks.circle.x / 10, world.landmarks.circle.z / 10, 30]] : [])];
  // the Circle of Failure's brick plate (radius 5.2 m, landmarks.js): racks, lamps and parked rides stay off it. Furniture
  // that lands on it slides straight out to just past the edge; `reach` is how far the thing itself extends from its centre
  const CIRCLE = world.landmarks?.circle ? [world.landmarks.circle.x / 10, world.landmarks.circle.z / 10, 5.2] : null;
  const onCircle = (x, z, reach) => !!CIRCLE && Math.hypot(x - CIRCLE[0], z - CIRCLE[1]) < CIRCLE[2] + reach;
  const offCircle = (x, z, reach) => {
    if (!onCircle(x, z, reach)) return [x, z];
    const dx = x - CIRCLE[0], dz = z - CIRCLE[1], l = Math.hypot(dx, dz) || 1, r = CIRCLE[2] + reach + 0.3;
    return [CIRCLE[0] + dx / l * r, CIRCLE[1] + dz / l * r];
  };
  // the roads out at the map's edge are left out of the road grid above, so benches check them here
  const farRoads = new Map();
  for (const w of world.ways) if (w.far && w.c === 'r') for (let i = 0; i + 3 < w.p.length; i += 2) {
    const edge = [w.p[i] / 10, w.p[i + 1] / 10, w.p[i + 2] / 10, w.p[i + 3] / 10, w.w / 20 + 0.3];
    const [ax,az,bx,bz,r] = edge;
    for (let a = Math.floor((Math.min(ax,bx)-r)/RG); a <= Math.floor((Math.max(ax,bx)+r)/RG); a++)
      for (let b = Math.floor((Math.min(az,bz)-r)/RG); b <= Math.floor((Math.max(az,bz)+r)/RG); b++) {
        const key = a*1e5+b;
        if (!farRoads.has(key)) farRoads.set(key, []);
        farRoads.get(key).push(edge);
      }
  }
  const onFarRoad = (x, z) => farRoads.get(Math.floor(x/RG)*1e5+Math.floor(z/RG))?.some(([ax,az,bx,bz,r]) => {
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - ax - dx * t, z - az - dz * t) < r;
  });
  const put = (list, [x, z, ry], [hx, hz]) => {
    if (list === racks) [x, z] = offCircle(x, z, hx); // (a rack is its long half-extent across)
    // The open center of Stamp's brick plaza is the route to the doors.
    if ((list === benches || list === bins) && inMall(x, z)) return;
    if (list === benches && x > -267.7 && x < -258.0 && z > -188.5 && z < -173.4) return;
    if (inChePorch(x, z) || onTerrace(x, z)) return;
    if (list === benches && (NO_BENCH.some(([bx, bz, r]) => (x - bx) ** 2 + (z - bz) ** 2 < r * r) || onFarRoad(x, z))) return;
    reserve([x, z, ry, hx, hz]); list.push([x, height(x, z), z, ry]);
  };
  // real (OSM) racks and benches: on open paving (or out of reach of any path) stay put, else snap beside the nearest path
  function placeReal(list, x, z, size, gaps, rot) {
    const n = nearPath(x, z, paved(x, z) ? 'm' : '');
    const r = (!n || (paved(x, z) && n.e > 0.15) ? inPlace(x, z, ...size, rot) : null) || beside(x, z, ...size, gaps, rot) || inPlace(x, z, ...size, rot)
      || beside(x, z, ...size, [...gaps, 1.4, 2], rot, [-8, -7, -6, -5, 5, 6, 7, 8]); // last resort: farther along / off the path
    if (r) put(list, r, size); else dropped.push([x, z, list === racks ? 'rack' : 'bench']);
  }

  // lamps: never on a path (street lamps may stand in parking lots); real ones standing on a path step off its edge
  const eastLot = world.areas.includes(ESJ_LOT);
  const lampOK = (x, z) => !(x >= ESJ_WEST.wallX && x <= ESJ_WEST.facade && z >= ESJ_WEST.southEdge && z <= ESJ_WEST.courtEnd)
    && !(eastLot && x >= ESJ_LOT.west && x <= ESJ_LOT.east && z >= ESJ_LOT.north && z <= ESJ_LOT.south)
    && !onRoad(x, z, 0.2, false) && !onPath(x, z, 0.1, 'm') && !onSlab(x, z, 0.25) && !inFountain(x, z, 0.5);
  const lamps = [], benches = [], racks = [], bins = [], scooters = [], bikes = [];
  const lampKey = new Set();
  // the Chemical & Nuclear Engineering porch and its front beds are laid out by hand (bldg/custom/engineering-iribe.js)
  // McKeldin's terrace has its own benches, walls and planting beds.
  const mt = mckTerrace();
  const onTerrace = (x, z) => !!mt && x > mt.head - 1 && x < mt.foot + 1 && Math.abs(z - mt.zc) < mt.outer + 1;
  const inChePorch = (x, z) => x > 219 && x < 247 && z > -482 && z < -466;
  const addLamp = (x, z, ry) => { [x, z] = offCircle(x, z, 0.5); if (inMall(x, z) || paving(x, z).d < 0.3 || !lampOK(x, z) || inChePorch(x, z) || onTerrace(x, z)) return; /* the Mall's are placed by mall.js */ const k = Math.floor(x / 24) + ',' + Math.floor(z / 24); if (lampKey.has(k)) return; lampKey.add(k); lamps.push([x, height(x, z), z, ry]); };
  for (const p of world.points) {
    let x = p.x / 10, z = p.z / 10;
    yield;
    if (p.k === 'lamp') {
      const n = nearPath(x, z, 'm');
      if (n && n.e < 0.1) { const d = n.sg.hw + 0.4, px = n.px - n.sg.uz * n.s * d, pz = n.pz + n.sg.ux * n.s * d; if (!col.solidAt(px, pz)) x = px, z = pz; }
      if (n && onSlab(x, z, 0.25)) for (let d = 0.4; d <= 3.2; d += 0.4) { const px = x - n.sg.uz * n.s * d, pz = z + n.sg.ux * n.s * d; if (!onSlab(px, pz, 0.25) && !col.solidAt(px, pz)) { x = px; z = pz; break; } } // off the wider paving there
      addLamp(x, z, 0);
    } else if (p.k === 'bench' && x > -268 && x < -255 && z > -188 && z < -178) {
      // Two rows face the brick plaza, centered on the steps and doors.
      const side = x < -262.85 ? -1 : 1;
      const row = Math.max(0, Math.min(3, Math.round((-178.6 - z) / 2.8)));
      const bx = side < 0 ? -268.35 : -257.35, bz = -175.5 - row * 2.9;
      put(benches, [bx, bz, side < 0 ? Math.PI / 2 : -Math.PI / 2], BENCH);
    } else if (p.k === 'bench' && free(x, z, 0.6)) placeReal(benches, x, z, BENCH, [0.35, 0.6, 0.9, 0.2], benchRot);
    else if (p.k === 'rack' && free(x, z, 0.8)) placeReal(racks, x, z, RACK, [0.5, 0.35, 0.8, 1.0], rackRot);
    else if (p.k === 'bin' && !inMall(x, z) && paving(x, z).d > 0.35 && free(x, z, 0.3) && offRoad(x, z, 0.4)) bins.push([x, height(x, z), z, 0]);
  }
  // lamps along footpaths and roads, benches along footpaths (beside the nearest path, facing it)
  for (const w of world.ways) {
    if (w.far || !['f', 'm', 'r', 's'].includes(w.c)) continue;
    yield;
    let acc = rnd() * 20;
    for (let i = 0; i + 3 < w.p.length; i += 2) {
      const ax = w.p[i] / 10, az = w.p[i + 1] / 10, bx = w.p[i + 2] / 10, bz = w.p[i + 3] / 10;
      const L = Math.hypot(bx - ax, bz - az); if (L < 0.5) continue;
      const nx = -(bz - az) / L, nz = (bx - ax) / L, ry = Math.atan2(nx, nz);
      for (let s = acc; s < L; s += 30) {
        const at = (off) => [ax + ((bx - ax) * s) / L + nx * off, az + ((bz - az) * s) / L + nz * off], off = w.w / 20 + 0.9, [x, z] = at(off);
        // beside the road, or behind the sidewalk where that runs along the curb
        const spot = [off, off + 1.6, off + 2.4, off + 3.4, off + 4.4].map(at).find(([px, pz]) => free(px, pz, 0.8) && lampOK(px, pz)); if (spot) addLamp(...spot, ry);
        if ((w.c === 'f' || w.c === 'm') && rnd() < 0.12) {
          const bxp = x + (bx - ax) / L * 4, bzp = z + (bz - az) / L * 4, r = free(bxp, bzp, 1) && beside(bxp, bzp, ...BENCH, [0.35, 0.6], benchRot, [0, 1, -1, 2, -2]);
          if (r) put(benches, r, BENCH);
        }
      }
      acc = (acc - L % 30 + 30) % 30;
    }
  }

  // the porch's one lamp stands in the west junipers, in line with the left brick pier
  lamps.push([229.4, height(229.4, -471.4), -471.4, 0]);

  // two benches behind the terrace's front wall, facing the library
  if (mt) for (const dz of [-2.7, 2.7]) benches.push([mt.face - 0.55, mt.middle, mt.zc + dz, -Math.PI / 2]);

  // ---- rideable bikes and e-scooters: one in each rack's empty slot, more lined up past its ends in the same row
  // (perpendicular to the path, like the racked ones); never on a path, building, lot or each other
  const BIKE = [0.31, 0.86], SCOOT = [0.31, 0.6];
  const park = (list, x, z, ry, size) => { if (onCircle(x, z, 1)) return false; if (size) reserve([x, z, ry, ...size]); list.push([x, height(x, z), z, ry]); return true; };
  for (const [x, , z, ry] of racks) {
    yield;
    const c = Math.cos(ry), s = Math.sin(ry), at = (lx) => [x + c * lx, z - s * lx]; // a spot along the rack's row
    // the empty slot (local x = -0.8), facing along the rack's local +z
    if (rnd() < 0.75) { const [bx, bz] = at(-0.8); if (free(bx, bz, 0.3)) park(bikes, bx, bz, ry); }
    const want = [];
    if (rnd() < 0.3) want.push([bikes, BIKE]);
    for (let n = rnd() < 0.5 ? 1 : 2; n > 0; n--) want.push([scooters, SCOOT]);
    for (const [list, size] of want) for (const lx of [2.5, -2.5, 3.2, -3.2, 3.9, -3.9, 4.6, -4.6]) {
      const [px, pz] = at(lx), f = ry + (rnd() < 0.5 ? Math.PI : 0); // either way round
      if (fits(px, pz, f, ...size, 0.15, paved(px, pz))) { park(list, px, pz, f, size); break; }
    }
  }

  // Veo bikes and scooters in the two racks of the Chemical & Nuclear Engineering porch (the racks themselves are part
  // of bldg/custom/engineering-iribe.js), front wheels to the wall. Added last so other rides keep their places.
  for (const sd of [-1, 1]) [bikes, scooters, bikes, scooters, bikes, scooters].forEach((list, i) => park(list, 233 + sd * (4.9 + i * 0.95), -480.75, Math.PI));

  yield;
  // ---- prototypes
  const lampK = new Kit();
  lampK.cyl(0.07, 0.1, 4.2, 8, '#2a2d30', 0, 2.1, 0);
  lampK.cyl(0.16, 0.2, 0.3, 8, '#2a2d30', 0, 0.15, 0);
  lampK.cyl(0.2, 0.13, 0.18, 8, '#2a2d30', 0, 4.28, 0);
  lampK.cone(0.22, 0.25, 8, '#2a2d30', 0, 4.95, 0);
  const lampIm = nearInstanced(lampK.mesh('lamp').geometry, kitMaterial(), lamps, 'lamps', 150, false);
  const post = new Kit().box(0.16, 4.4, 0.16, '#2a2d30', 0, 2.2, 0);
  const posts = nearInstanced(post.mesh('post').geometry, kitMaterial(), lamps, 'lamps-mid', 400, false, 150);
  // glowing globes (warm at night)
  const globe = nearInstanced(new THREE.SphereGeometry(0.24, 8, 5), litMaterial({ unlit: true, noShadow: true, albedo: 'mix(vec3(0.85, 0.82, 0.74), vec3(1.6, 1.15, 0.6), uNight)' }), lamps.map(([x, y, z]) => [x, y + 4.62, z, 0]), 'lamp-globes', 420, false);

  const benchK = new Kit();
  for (const x of [-0.75, 0.75]) { benchK.box(0.08, 0.45, 0.5, '#2a2d30', x, 0.22, 0); benchK.box(0.08, 0.5, 0.06, '#2a2d30', x, 0.65, -0.24); }
  for (let i = 0; i < 4; i++) benchK.box(1.7, 0.05, 0.1, '#8a6040', 0, 0.47, -0.18 + i * 0.12);
  for (let i = 0; i < 3; i++) benchK.box(1.7, 0.09, 0.04, '#8a6040', 0, 0.62 + i * 0.13, -0.26);
  const binK = new Kit(); binK.cyl(0.28, 0.25, 0.9, 10, '#1d2a22', 0, 0.45, 0); binK.cyl(0.3, 0.3, 0.06, 10, '#2a2d30', 0, 0.92, 0);
  const rackK = new Kit();
  for (let i = 0; i < 5; i++) {
    const x = -1.6 + i * 0.8;
    rackK.geo(new THREE.TorusGeometry(0.4, 0.035, 5, 10, Math.PI), '#7a8086', x, 0.45, 0);
  }
  for (let i = 0; i <= 5; i++) rackK.cyl(0.035, 0.035, 0.46, 6, '#7a8086', -2 + i * 0.8, 0.225, 0);
  const bike = rideModel('bike').parked;
  for (const i of [0, 2, 3]) rackK.parts.push(bike.clone().translate(-1.6 + i * 0.8, 0, 0));
  const scooterIm = nearInstanced(rideModel('scooter').parked, kitMaterial(), scooters, 'scooters', 180, true);
  const bikeIm = nearInstanced(bike, kitMaterial(), bikes, 'bikes', 180, true);
  const benchIm = nearInstanced(benchK.mesh('bench').geometry, kitMaterial(), benches, 'benches', 150, true);
  const seat = new Kit().box(1.7, 0.12, 0.5, '#8a6040', 0, 0.45, 0).box(1.7, 0.4, 0.08, '#8a6040', 0, 0.75, -0.23);
  const seats = nearInstanced(seat.mesh('seat').geometry, kitMaterial(), benches, 'benches-mid', 240, false, 150);
  const binIm = nearInstanced(binK.mesh('bin').geometry, kitMaterial(), bins, 'bins', 160, false);
  const rackIm = nearInstanced(rackK.mesh('rack').geometry, kitMaterial(), racks, 'racks', 200, true);
  const nearSets = [lampIm, posts, globe, benchIm, seats, binIm, rackIm, scooterIm, bikeIm];
  scene.add(...nearSets);
  for (const [x, y, z] of lamps) col.addCrashProp(x, z, 0.18, y, y + 5.08);
  for (const [x, y, z, ry] of benches) {
    // Cover both ends of the seat as well as the centre, along its local X axis.
    for (const offset of [-0.55, 0, 0.55]) {
      col.addCrashProp(x + offset * Math.cos(ry), z - offset * Math.sin(ry), 0.3, y, y + 0.9);
    }
  }
  for (const [x, , z] of bins) col.addCircle(x, z, 0.3);

  // parked rides (scooters, bikes): track which are taken so the parked one disappears while ridden
  const parked = (list, im, kind) => list.map(([x, y, z, ry], i) => ({ i, x, y, z, ry, kind, im, taken: false }));
  const scooterList = parked(scooters, scooterIm, 'scooter'), bikeList = parked(bikes, bikeIm, 'bike');
  // take (no x) or park at x, z facing ry
  function setRide(s, x, z, ry) {
    s.taken = x === undefined;
    if (!s.taken) { s.x = x; s.z = z; s.y = height(x, z); s.ry = ry; }
    s.im.setPlacement(s.i, s.taken ? null : [s.x, s.y, s.z, s.ry]);
  }
  const update = (px, pz, force) => { for (const im of nearSets) im.updateNear(px, pz, force); };
  return { lamps: lamps.length, benches: benches.length, placed: { lamps, benches, racks, bins, dropped }, scooters: scooterList, bikes: bikeList, rides: { scooter: scooterList, bike: bikeList }, setRide, update };
}
