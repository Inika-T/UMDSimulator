// Terrain meshes (core 4 m grid + coarse outer ring) and the painted ground textures.
import * as THREE from 'three';
import { litMaterial, PAL } from './gfx.js';
import { decodeRing } from './data.js';
import { walkways, crossings } from './paths.js';
import { inMall, inArea, AREA, PIECES, SUNDIAL_R, paving } from './mall-plan.js';
import { SUNDIAL } from './sundial.js';
import { TILE, BLOCK, groundPieces, roadPaint, walkTops, shape, meshOf } from './walks.js';
import { Kit } from './kit.js';

const AREA_COL = {
  grass: '#7f9a4c', wood: '#6b7c3e', pitch: '#5e9a45', court: '#4f7a6a', track: '#a6503c', parking: '#62666a',
  water: '#4e7f8a', sand: '#c9b38f', plaza: '#c7bcaa', construction: '#a08e72', stadium: '#7f9a4c',
};
const ASPHALT = '#5c6064', WALK = '#cfc6b6'; // the baked roads and walks, all one shade
const WAY_COL = { r: '#5a5e62', s: '#676b6e', m: '#c7bcaa', f: '#cfc6b6', t: '#bdb4a4', l: '#7d746a', w: '#4e7f8a' };

// Lawn colour patches in world metres, so every canvas that covers a spot paints the same patch there.
function makePatches(box, n, seed) {
  let s = seed;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const out = [];
  for (let i = 0; i < n; i++) {
    const x = box.x0 + r() * (box.x1 - box.x0), z = box.z0 + r() * (box.z1 - box.z0), rad = 18 * (0.6 + r() * 2.2);
    const c = r() < 0.5 ? 'rgba(163,154,90,' : r() < 0.5 ? 'rgba(96,128,58,' : 'rgba(140,150,70,';
    out.push({ x, z, rad, c, a: 0.18 + r() * 0.2 });
  }
  return out;
}

// bounding box of a packed decimetre ring, cached on the array
const BB = new WeakMap();
function bbox(p) {
  let b = BB.get(p);
  if (!b) {
    b = [Infinity, Infinity, -Infinity, -Infinity];
    for (let k = 0; k < p.length; k += 2) { const x = p[k] / 10, z = p[k + 1] / 10; if (x < b[0]) b[0] = x; if (z < b[1]) b[1] = z; if (x > b[2]) b[2] = x; if (z > b[3]) b[3] = z; }
    BB.set(p, b);
  }
  return b;
}

function paintGround(layers, box, size, far, patches) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  paintInto(cv, layers, box, far, patches);
  return cv;
}

// Paints the ground for `box` (metres) into the whole of `cv`. The lawn underneath comes from `patches`, or is
// copied from `lawn` ({cv, box}), a pre-painted patch layer, which is much cheaper for small tiles.
function paintInto(cv, layers, box, far, patches, lawn) {
  const size = cv.width;
  const ctx = cv.getContext('2d');
  const sx = size / (box.x1 - box.x0), sz = size / (box.z1 - box.z0);
  const X = (x) => (x - box.x0) * sx, Z = (z) => (z - box.z0) * sz;
  const m = 6; // metres of slack for line widths
  const hits = (p, pad = m) => { const b = bbox(p); return b[2] > box.x0 - pad && b[0] < box.x1 + pad && b[3] > box.z0 - pad && b[1] < box.z1 + pad; };
  // base lawn with macro patches
  ctx.fillStyle = PAL.lawn; ctx.fillRect(0, 0, size, size);
  if (lawn) {
    const L = lawn.box, k = lawn.cv.width / (L.x1 - L.x0);
    ctx.drawImage(lawn.cv, (box.x0 - L.x0) * k, (box.z0 - L.z0) * k, (box.x1 - box.x0) * k, (box.z1 - box.z0) * k, 0, 0, size, size);
  }
  for (const q of lawn ? [] : patches) {
    if (q.x + q.rad < box.x0 || q.x - q.rad > box.x1 || q.z + q.rad < box.z0 || q.z - q.rad > box.z1) continue;
    const x = X(q.x), y = Z(q.z), rad = q.rad * sx;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, q.c + q.a + ')'); g.addColorStop(1, q.c + '0)');
    ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const path = (p) => { ctx.beginPath(); for (let k = 0; k < p.length; k += 2) { const x = X(p[k] / 10), y = Z(p[k + 1] / 10); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } };
  const poly = (a) => { path(a.p); ctx.closePath(); for (const h of a.hl || []) { const pts = h; ctx.moveTo(X(pts[0] / 10), Z(pts[1] / 10)); for (let k = 2; k < pts.length; k += 2) ctx.lineTo(X(pts[k] / 10), Z(pts[k + 1] / 10)); ctx.closePath(); } };
  const pavedCourts = [];
  for (const a of layers.areas) {
    if (!far && a.far) continue;
    if (!hits(a.p)) continue;
    if (layers.slabs && !a.far && (a.t === 'parking' || a.t === 'plaza')) continue; // in the baked layout below
    if (a.coverWays) pavedCourts.push(a);
    ctx.fillStyle = AREA_COL[a.t] || PAL.lawn;
    poly(a); ctx.fill('evenodd');
    if (a.t === 'parking') { ctx.strokeStyle = 'rgba(120,124,128,1)'; ctx.lineWidth = Math.max(1, 1.2 * sx); poly(a); ctx.stroke(); }
    if (a.t === 'pitch' && !far) { ctx.strokeStyle = 'rgba(240,240,230,0.85)'; ctx.lineWidth = Math.max(1, 0.25 * sx); poly(a); ctx.stroke(); }
  }
  // a strip of planting bed hugging every footprint so walls meet the ground cleanly
  ctx.strokeStyle = layers.slabs ? '#6f7442' : '#bfb5a4'; ctx.lineWidth = (layers.slabs ? 1.5 : 2.2) * sx; ctx.lineJoin = 'round';
  for (const b of layers.buildings) { if (b.far && !far) continue; if (!far && b.t === 'house') continue; if (!hits(b.p)) continue; if (inArea(b.p[0] / 10, b.p[1] / 10)) continue; path(b.p); ctx.closePath(); ctx.stroke(); }
  // roads, widest first so footpaths draw over road shoulders
  const ways = layers.ways.filter((w) => (far || !w.far) && hits(w.p, m + w.w / 20));
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const w of ways) {
    if (w.c === 'r' || w.c === 's') { // curbs
      ctx.strokeStyle = '#a9a297'; ctx.lineWidth = (w.w / 10 + 1.2) * sx; path(w.p); ctx.stroke();
    }
  }
  // McKeldin Mall's walks are real geometry (mall.js), so no footway is painted in their area: roads only there.
  // paintWalks puts them, and the baked layout, on the canvas for the map and the distance.
  let clipped = false;
  const offMall = (on) => {
    if (on === clipped) return;
    if (on) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, cv.width, cv.height); for (const r of AREA) { r.forEach(([x, z], i) => (i ? ctx.lineTo(X(x), Z(z)) : ctx.moveTo(X(x), Z(z)))); ctx.closePath(); } ctx.clip('evenodd'); }
    else ctx.restore();
    clipped = on;
  };
  for (const w of ways) {
    if (w.mall) continue;
    offMall(w.c !== 'r' && w.c !== 's');
    ctx.strokeStyle = w.s === 'b' ? PAL.brickPave : WAY_COL[w.c] || '#cfc6b6';
    ctx.lineWidth = Math.max(far ? 1 : 1.5, (w.w / 10) * sx);
    ctx.lineCap = w.clean ? 'square' : 'round'; ctx.lineJoin = w.clean ? 'miter' : 'round';
    path(w.p); ctx.stroke();
  }
  offMall(false);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // Stamp's south plaza has a broad brick center and pale concrete edges, centered on the
  // portico steps and doors. Bounds follow the Esri aerial and the Campus Drive photos.
  if (!layers.slabs && box.x0 < -254 && box.x1 > -269 && box.z0 < -173 && box.z1 > -190) {
    const rectangle = (x0, z0, x1, z1) => ctx.fillRect(X(x0), Z(z0), (x1 - x0) * sx, (z1 - z0) * sz);
    const cx = -262.85;
    ctx.fillStyle = '#cfc6b6';
    rectangle(cx - 6.35, -188.5, cx + 6.35, -173.4);
    ctx.fillStyle = PAL.brickPave;
    rectangle(cx - 4.85, -188.5, cx + 4.85, -174.6);
  }
  if (!far) {
    // centre lines on through roads
    ctx.setLineDash([3 * sx, 4 * sx]); ctx.strokeStyle = 'rgba(232,196,80,0.9)'; ctx.lineWidth = Math.max(1, 0.18 * sx);
    for (const w of layers.slabs ? [] : ways) if (w.c === 'r' && w.w >= 80) { path(w.p); ctx.stroke(); }
    ctx.setLineDash([]);
  }
  // Inside a paved court the mapped service drive becomes an uncurbed aisle.
  for (const area of pavedCourts) {
    ctx.fillStyle = AREA_COL[area.t];
    poly(area); ctx.fill('evenodd');
  }
  paintCrossings(ctx, layers.slabs ? layers.crossings.filter((c) => c.far) : layers.crossings, box, far, X, Z, sx, !!layers.slabs);
}

// The walks and roads that stand as real geometry up close (walks.js, mall.js), painted over a canvas of the core: for
// the ground in the distance, the map and the footstep sounds.
function paintWalks(cv, layers, box) {
  const ctx = cv.getContext('2d'), sx = cv.width / (box.x1 - box.x0), sz = cv.height / (box.z1 - box.z0);
  const X = (x) => (x - box.x0) * sx, Z = (z) => (z - box.z0) * sz;
  const path = (p) => { ctx.beginPath(); for (let k = 0; k < p.length; k += 2) ctx.lineTo(X(p[k] / 10), Z(p[k + 1] / 10)); };
  paintSlabs(ctx, layers.slabs, box, X, Z, sx);
  for (const [m, col] of [['cx', WALK], ['b', PAL.brickPave]]) {
    ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 1;
    for (const p of PIECES) if (m.includes(p.m)) { ctx.beginPath(); for (const [x, z] of p.r) ctx.lineTo(X(x), Z(z)); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  }
  ctx.fillStyle = PAL.brickPave; ctx.beginPath(); ctx.arc(X(SUNDIAL.x), Z(SUNDIAL.z), SUNDIAL_R * sx, 0, 7); ctx.fill();
  ctx.fillStyle = AREA_COL.water; for (const a of layers.areas) if (a.t === 'water' && inMall(...decodeRing(a.p)[0])) { path(a.p); ctx.fill(); }
  ctx.setLineDash([3 * sx, 4 * sx]); ctx.strokeStyle = 'rgba(232,196,80,0.9)'; ctx.lineWidth = Math.max(1, 0.18 * sx);
  for (const w of layers.lines) if (w.w >= 80) { path(w.p); ctx.stroke(); }
  ctx.setLineDash([]);
  paintCrossings(ctx, layers.crossings.filter((c) => !c.far), box, false, X, Z, sx, true);
}

// The baked roads, lots and walks (walks.js), for the map.
function paintSlabs(ctx, S, box, X, Z, sx) {
  const ox = S.at0[0], oz = S.at0[1], list = [];
  for (let j = Math.floor((box.z0 - 1 - oz) / TILE); j <= Math.floor((box.z1 + 1 - oz) / TILE); j++) for (let i = Math.floor((box.x0 - 1 - ox) / TILE); i <= Math.floor((box.x1 + 1 - ox) / TILE); i++) { const t = S.at(i, j); if (t) list.push(t); }
  ctx.lineJoin = 'round';
  for (const [kinds, col, edge] of [['r', ASPHALT, 0.36], ['k', WALK, 0.04], ['cp', WALK, 0.1], ['b', PAL.brickPave, 0.04]]) {
    ctx.fillStyle = ctx.strokeStyle = col; ctx.lineWidth = Math.max(0.8, edge * sx);
    for (const t of list) { // (tile by tile: one path for the whole campus takes seconds to fill)
      ctx.beginPath(); let any = false;
      for (const q of t.rings) {
        if (!kinds.includes(q.kind)) continue; any = true; const r = q.r;
        for (let k = 0; k < r.length; k += 2) { const x = X(t.x + r[k]), y = Z(t.z + r[k + 1]); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.closePath();
      }
      if (any) { ctx.fill(); ctx.stroke(); } // (the stroke closes the seams between tiles)
    }
  }
  ctx.lineCap = 'butt'; ctx.strokeStyle = '#bdb4a4';
  for (const f of S.flights) { if (f.bb[2] < box.x0 || f.bb[0] > box.x1 || f.bb[3] < box.z0 || f.bb[1] > box.z1) continue; ctx.lineWidth = f.w * sx; ctx.beginPath(); ctx.moveTo(X(f.a[0]), Z(f.a[1])); ctx.lineTo(X(f.b[0]), Z(f.b[1])); ctx.stroke(); }
}

// Zebra crossings: the band over the road is set back to asphalt (the footway was painted across it), then white
// bars 0.6 m wide with 0.6 m gaps, running along the road, fill the road width; a stop line before each approach on
// two-lane roads. The band follows the footway direction, so skewed crossings are parallelograms. Under 3 px a
// metre the bars would alias, so coarse canvases get a pale patch instead.
function paintCrossings(ctx, list, box, far, X, Z, sx, baked) {
  for (const c of list) {
    if ((c.far && !far) || c.x < box.x0 - 12 || c.x > box.x1 + 12 || c.z < box.z0 - 12 || c.z > box.z1 + 12) continue;
    const dx = c.dirx, dz = c.dirz, nx = -dz, nz = dx, k = c.crx * nx + c.crz * nz;
    const fx = c.crx / k, fz = c.crz / k; // one metre across the road, along the footway
    const A = c.width / 2 / k, L = c.length / 2;
    // quad in (a along the road, b across it); skew: b steps along the footway (true) or the road normal (false)
    const quad = (a0, a1, b0, b1, skew) => {
      const px = skew ? fx : nx, pz = skew ? fz : nz;
      ctx.beginPath();
      for (const [a, b] of [[a0, b0], [a1, b0], [a1, b1], [a0, b1]]) ctx.lineTo(X(c.x + dx * a + px * b), Z(c.z + dz * a + pz * b));
      ctx.closePath(); ctx.fill();
    };
    ctx.fillStyle = baked && !c.far ? ASPHALT : WAY_COL[c.road];
    quad(-A - 0.15, A + 0.15, -L, L, true);
    if (sx < 3) { ctx.fillStyle = 'rgba(226,226,220,0.6)'; quad(-A, A, -L + 0.3, L - 0.3, true); continue; }
    ctx.fillStyle = '#e6e6df';
    const n = Math.floor((c.length + 0.6) / 1.2 - 0.3), b0 = -(n * 1.2 - 0.6) / 2;
    for (let i = 0; i < n; i++) quad(-A, A, b0 + i * 1.2, b0 + i * 1.2 + 0.6, true);
    if (c.road === 'r' && c.length >= 6) { // traffic keeps right: +d traffic is on the +n half and stops on the -d side
      const ks = (fx * dx + fz * dz) * L, a0 = -A + Math.min(0, ks) - 1.2, a1 = A + Math.max(0, -ks) + 1.2;
      quad(a0 - 0.45, a0, 0.15, L - 0.25, false);
      quad(a1, a1 + 0.45, -L + 0.25, -0.15, false);
    }
  }
}

// Sharp ground around the camera, about 0.16 m a texel (the core map is 0.6 m). A wrap-around 2048 px texture holds
// an 8 x 8 window of 40 m tiles; world position picks the texel (uv = position / 320 m, repeating), so moving on
// only repaints the tiles that come into the window, nearest first, one per frame (about 2.5 ms each).
const NEAR = { TILE_M: 40, TILE_PX: 256, N: 8, FADE_M: 24 };

// The part of an n x n tile window (tiles wx.. , wz..) that is safe to show, with no unpainted tile inside: trim
// the edge with the largest share of unpainted tiles; once every edge is whole, trim toward any hole left inside.
// Returns [i0, j0, i1, j1] (inclusive tile indices) or null.
export function paintedRect(has, wx, wz, n) {
  let i0 = wx, i1 = wx + n - 1, j0 = wz, j1 = wz + n - 1;
  const rowGap = (j) => { let m = 0; for (let i = i0; i <= i1; i++) if (!has(i, j)) m++; return m / (i1 - i0 + 1); };
  const colGap = (i) => { let m = 0; for (let j = j0; j <= j1; j++) if (!has(i, j)) m++; return m / (j1 - j0 + 1); };
  const trim = (k) => { if (k === 0) j0++; else if (k === 1) j1--; else if (k === 2) i0++; else i1--; };
  while (i0 <= i1 && j0 <= j1) {
    const g = [rowGap(j0), rowGap(j1), colGap(i0), colGap(i1)], worst = Math.max(...g);
    if (worst > 0) { trim(g.indexOf(worst)); continue; }
    let hole = null;
    for (let j = j0 + 1; j < j1 && !hole; j++) for (let i = i0 + 1; i < i1; i++) if (!has(i, j)) { hole = [i, j]; break; }
    if (!hole) return [i0, j0, i1, j1];
    const d = [hole[1] - j0, j1 - hole[1], hole[0] - i0, i1 - hole[0]];
    trim(d.indexOf(Math.min(...d)));
  }
  return null;
}
function makeNear(layers, patches, coreBox) {
  const { TILE_M, TILE_PX, N } = NEAR, SPAN = TILE_M * N;
  // Four-by-four blocks of tiles share a feature list. Include the brush width across cell edges.
  const cellSize = TILE_M * 4, cells = new Map();
  const emptyLayers = () => ({ areas: [], buildings: [], ways: [], lines: [], crossings: [], slabs: layers.slabs });
  const empty = emptyLayers();
  for (const [name, items] of Object.entries(layers)) {
    if (name === 'slabs') continue;
    for (const item of items) {
      if (item.far || (name === 'buildings' && item.t === 'house')) continue;
      const bounds = item.p ? bbox(item.p) : [item.x, item.z, item.x, item.z];
      const pad = name === 'crossings' ? 12 : name === 'ways' || name === 'lines' ? 6 + item.w / 20 : 6;
      for (let x = Math.floor((bounds[0] - pad) / cellSize); x <= Math.floor((bounds[2] + pad) / cellSize); x++) {
        for (let z = Math.floor((bounds[1] - pad) / cellSize); z <= Math.floor((bounds[3] + pad) / cellSize); z++) {
          const key = x + ',' + z;
          if (!cells.has(key)) cells.set(key, emptyLayers());
          cells.get(key)[name].push(item);
        }
      }
    }
  }
  // the lawn patches alone, 1024 px over the core (patches are 11 m across or more, so 2.5 m a pixel holds them)
  const lawn = { cv: document.createElement('canvas'), box: coreBox };
  lawn.cv.width = lawn.cv.height = 1024;
  lawn.cv.getContext('2d', { willReadFrequently: true });
  paintInto(lawn.cv, { ...empty, slabs: null }, coreBox, false, patches);
  const big = document.createElement('canvas'); big.width = big.height = TILE_PX * N;
  const tex = new THREE.CanvasTexture(big);
  tex.flipY = false; tex.colorSpace = THREE.NoColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  // This atlas changes a tile at a time. Use the mipmapped campus map where fine texels are too small to resolve.
  tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  const tile = document.createElement('canvas'); tile.width = tile.height = TILE_PX;
  tile.getContext('2d', { willReadFrequently: true }); // CPU raster: uploading a GPU canvas stalls for its flush
  const tileTex = new THREE.CanvasTexture(tile); // only a source for copyTextureToTexture, never bound
  const uni = { uNear: { value: tex }, uNearBox: { value: new THREE.Vector4(0, 0, 0, 0) }, uNearOn: { value: 0 }, uNearSpan: { value: SPAN } };
  const slots = new Array(N * N).fill(null); // which world tile each slot holds, as "ix,iz"
  const slotOf = (ix, iz) => ((iz % N + N) % N) * N + ((ix % N + N) % N);
  const dst = new THREE.Vector2();
  let primed = false, completeX = null, completeZ = null, hasPaintedRect = false, nextUpload = 0;

  function paintTile(renderer, ix, iz) {
    const box = { x0: ix * TILE_M, z0: iz * TILE_M, x1: (ix + 1) * TILE_M, z1: (iz + 1) * TILE_M };
    const key = Math.floor(box.x0 / cellSize) + ',' + Math.floor(box.z0 / cellSize);
    paintInto(tile, cells.get(key) || empty, box, false, patches, lawn);
    const s = slotOf(ix, iz);
    renderer.copyTextureToTexture(tileTex, tex, null, dst.set((s % N) * TILE_PX, Math.floor(s / N) * TILE_PX));
    slots[s] = ix + ',' + iz;
  }

  function update(x, z, clearance, renderer, allowUpload) {
    const detail = 1 - THREE.MathUtils.smoothstep(clearance, 18, 42);
    uni.uNearOn.value = hasPaintedRect ? detail : 0;
    if (!detail || !allowUpload) return;
    if (!primed) { primed = true; renderer.initTexture(tex); }
    const wx = Math.round(x / TILE_M) - N / 2, wz = Math.round(z / TILE_M) - N / 2; // window: tiles wx .. wx+N-1
    if (wx === completeX && wz === completeZ) return;
    const now = performance.now();
    if (now < nextUpload) return;
    const has = (ix, iz) => slots[slotOf(ix, iz)] === ix + ',' + iz;
    let next = null, best = Infinity;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      if (has(wx + i, wz + j)) continue;
      const d = ((wx + i + 0.5) * TILE_M - x) ** 2 + ((wz + j + 0.5) * TILE_M - z) ** 2;
      if (d < best) { best = d; next = [wx + i, wz + j]; }
    }
    if (next) {
      paintTile(renderer, next[0], next[1]);
      // Limit uploads during fast travel. The base map covers tiles that are still queued.
      nextUpload = now + 32 + 64 * (1 - detail);
      completeX = completeZ = null;
    } else {
      completeX = wx; completeZ = wz;
    }
    const r = paintedRect(has, wx, wz, N);
    hasPaintedRect = !!r;
    uni.uNearOn.value = r ? detail : 0;
    if (r) uni.uNearBox.value.set(r[0] * TILE_M, r[1] * TILE_M, (r[2] + 1) * TILE_M, (r[3] + 1) * TILE_M);
  }
  return { uni, update, lawn };
}

// lawn at half-metre detail where the ground steps (McKeldin Mall's plaza). It sinks out of sight under the paving
// and the fountain, and its rim matches the 4 m mesh around it exactly.
function lawnPatch([x0, z0, x1, z1], grid, height, material) {
  const S = 0.5, nx = Math.round((x1 - x0) / S) + 1, nz = Math.round((z1 - z0) / S) + 1, k = Math.round(grid.step / S);
  const pos = [], nor = [], index = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * S, z = z0 + j * S;
    let y;
    if (i === 0 || i === nx - 1) { const a = j - (j % k), t = (j - a) / k; y = t ? height(x, z0 + a * S) * (1 - t) + height(x, z0 + (a + k) * S) * t : height(x, z); }
    else if (j === 0 || j === nz - 1) { const a = i - (i % k), t = (i - a) / k; y = t ? height(x0 + a * S, z) * (1 - t) + height(x0 + (a + k) * S, z) * t : height(x, z); }
    else y = height(x, z) - (paving(x, z).d < -0.6 ? 0.6 : 0);
    pos.push(x, y, z);
    const gx = (height(x - 1, z) - height(x + 1, z)) / 2, gz = (height(x, z - 1) - height(x, z + 1)) / 2, l = Math.hypot(gx, 1, gz);
    nor.push(gx / l, 1 / l, gz / l);
  }
  for (let j = 0; j + 1 < nz; j++) for (let i = 0; i + 1 < nx; i++) { const a = j * nx + i; index.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setIndex(index); geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, material); mesh.receiveShadow = true; mesh.renderOrder = 1; mesh.name = 'ground-mall';
  return mesh;
}

// surface: the baked walks and roads (walks.js). The core is drawn in squares of 256 m: far away each is the plain ground
// with its walks and roads painted on; `stream` builds the real ones when the camera comes within DETAIL metres.
const DETAIL = 450;
export function* buildTerrain(world, terrain, height, scene, surface = null, stream = null, mats = null) {
  const core = terrain.core, outer = terrain.outer;
  const coreBox = { x0: core.x0, z0: core.z0, x1: core.x0 + (core.nx - 1) * core.step, z1: core.z0 + (core.nz - 1) * core.step };
  const outerBox = { x0: outer.x0, z0: outer.z0, x1: outer.x0 + (outer.nx - 1) * outer.step, z1: outer.z0 + (outer.nz - 1) * outer.step };

  const patches = makePatches(coreBox, 5000, 99);
  const layers = { areas: world.areas, buildings: world.buildings,
    ways: [...walkways(world)].sort((a, b) => b.w - a.w), lines: [], crossings: crossings(world), slabs: surface };
  if (surface) { // near walks and roads come from the baked layout; their centre lines only carry the lane lines
    layers.lines = layers.ways.filter((w) => !w.far && w.c === 'r');
    layers.ways = layers.ways.filter((w) => w.far || !'fmtrs'.includes(w.c));
  }
  yield;
  const coreCanvas = paintGround(layers, coreBox, 4096, false, patches); yield;
  const outerCanvas = paintGround(layers, outerBox, 2048, true, makePatches(outerBox, 900, 77)); yield;
  const tex = (cv) => {
    const t = new THREE.CanvasTexture(cv);
    t.flipY = false; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
    return t;
  };
  const coreTex = tex(coreCanvas), outerTex = tex(outerCanvas);
  const near = makeNear(layers, patches, coreBox); yield;
  let mapCanvas = coreCanvas;
  if (surface) {
    mapCanvas = document.createElement('canvas'); mapCanvas.width = mapCanvas.height = coreCanvas.width;
    mapCanvas.getContext('2d').drawImage(coreCanvas, 0, 0); paintWalks(mapCanvas, layers, coreBox);
    yield;
  }

  // Surfaces are told apart by their painted colour (sRGB): lawn is green, asphalt dark grey, concrete pale and
  // unsaturated, brick paving terracotta. Each gets world-space detail that fades out once it is under a pixel.
  const groundMat = (map, box, nearUni) => litMaterial({
    uniforms: { uMap: { value: map }, uBox: { value: new THREE.Vector4(box.x0, box.z0, box.x1 - box.x0, box.z1 - box.z0) } },
    sharedUniforms: nearUni || {},
    defines: nearUni ? { NEAR: 1 } : {},
    fPars: /* glsl */ `uniform sampler2D uMap; uniform vec4 uBox;
      #ifdef NEAR
      uniform sampler2D uNear; uniform vec4 uNearBox; uniform float uNearOn, uNearSpan;
      #endif
      vec3 srgb2lin(vec3 c) { return pow(c, vec3(2.2)); }
      float detail(float fw, float period) { return 1.0 - smoothstep(0.35, 0.9, fw / period); }
      // 45-degree herringbone of 100 x 200 mm pavers: cell parity mod 4 pairs cells into horizontal or vertical bricks
      vec3 herring(vec3 base, vec2 wp) {
        vec2 q = vec2(wp.x + wp.y, wp.y - wp.x) * (0.70710678 / 0.1);
        vec2 c = floor(q), f = fract(q);
        float k = mod(c.x - c.y, 4.0);
        vec2 lo, o;
        if (k < 1.5) { float r = step(0.5, k); lo = vec2(f.x + r, f.y); o = c - vec2(r, 0.0); }
        else { float u = step(k, 2.5); lo = vec2(f.y + u, f.x); o = c - vec2(0.0, u); }
        float e = min(min(lo.x, 2.0 - lo.x), min(lo.y, 1.0 - lo.y));
        float h = noiseT(o * 1.37 + 0.5);
        vec3 brick = base * (0.8 + 0.4 * h);
        return mix(brick, vec3(0.3, 0.27, 0.23), 1.0 - smoothstep(0.04, 0.09, e));
      }`,
    fPre: /* glsl */ `
      vec2 wp = vWorld.xz;
      float fw = length(fwidth(wp));
      vec2 guv = (wp - uBox.xy) / uBox.zw;
      vec3 cs = texture2D(uMap, guv).rgb;
      #ifdef NEAR
      vec2 ne = min(wp - uNearBox.xy, uNearBox.zw - wp); // metres inside the painted rectangle
      vec3 csN = texture2D(uNear, wp / uNearSpan).rgb;   // repeating: the wrap-around tile window
      float resolved = 1.0 - smoothstep(0.16, 0.45, fw);
      cs = mix(cs, csN, resolved * uNearOn * smoothstep(0.0, ${NEAR.FADE_M.toFixed(1)}, min(ne.x, ne.y)));
      #endif
      vec3 g = srgb2lin(cs);
      float mxc = max(cs.r, max(cs.g, cs.b)), sat = (mxc - min(cs.r, min(cs.g, cs.b))) / max(mxc, 1e-3), lum = dot(cs, vec3(0.3, 0.55, 0.15));
      // is this pixel lawn? (green dominant) -> painterly variation at mid and fine scale
      float green = smoothstep(0.0, 0.06, g.g - max(g.r, g.b) * 0.92);
      float mid = fbm2(wp * 0.35);
      float fine = noiseT(wp * 3.1);
      vec3 lawnVar = g * (0.86 + 0.28 * mid) * (0.93 + 0.14 * fine);
      lawnVar *= uLawn; // season: fresh spring green, dormant winter straw
      lawnVar = mix(lawnVar, lawnVar * vec3(1.12, 1.02, 0.78), smoothstep(0.55, 0.8, fbm2(wp * 0.06 + 9.0)) * uDry); // dry patches
      float blades = noiseT(wp * 9.0) * 0.5 + noiseT(wp * 23.0 + 5.0) * 0.5;
      lawnVar *= mix(1.0, 0.8 + 0.4 * blades, detail(fw, 0.12));
      vec3 paveVar = g * (0.95 + 0.08 * fine);
      float notLawn = 1.0 - green;
      float asphalt = (1.0 - smoothstep(0.09, 0.13, sat)) * (1.0 - smoothstep(0.46, 0.56, lum)) * notLawn;
      float concrete = (1.0 - smoothstep(0.17, 0.24, sat)) * smoothstep(0.56, 0.64, lum) * notLawn;
      float gr = cs.g / max(cs.r, 1e-3);
      float brickW = smoothstep(0.58, 0.63, gr) * (1.0 - smoothstep(0.74, 0.8, gr)) * smoothstep(0.34, 0.4, sat) * (1.0 - smoothstep(0.52, 0.58, sat)) * notLawn;
      float grain = noiseT(wp * 31.0) * 0.6 + noiseT(wp * 73.0 + 3.0) * 0.4;
      paveVar = mix(paveVar, paveVar * (0.9 + 0.2 * fbm2(wp * 0.8)) * mix(1.0, 0.84 + 0.32 * grain, detail(fw, 0.05)), asphalt);
      paveVar = mix(paveVar, paveVar * (0.95 + 0.1 * fbm2(wp * 0.5)) * mix(1.0, 0.93 + 0.14 * noiseT(wp * 41.0), detail(fw, 0.04)), concrete);
      paveVar = mix(paveVar, mix(paveVar, herring(paveVar, wp), detail(fw, 0.1)), brickW);
      vec3 gcol = mix(paveVar, lawnVar, green);
      // snow lies on lawns and unpaved ground; walks and roads are cleared, with a little left along their edges
      float drift = smoothstep(0.3, 0.55, fbm2(wp * 0.12) * 0.6 + uSnow * 0.55);
      float cover = uSnow * mix(drift * (1.0 - 0.4 * asphalt) * 0.25 * (1.0 - concrete), drift, green);
      gcol = mix(gcol, vec3(0.8, 0.82, 0.86) * (0.95 + 0.05 * fine), cover);`,
    albedo: 'gcol', noSnow: true,
  });

  // Raised lawns use the same ground shader and patch map, without the
  // paths painted on the terrain underneath. Upload just their local crop.
  function lawnMaterial(bounds) {
    const { cv, box } = near.lawn;
    const scale = cv.width / (box.x1 - box.x0);
    const x = Math.floor((bounds.min.x - box.x0) * scale) - 1;
    const z = Math.floor((bounds.min.z - box.z0) * scale) - 1;
    const w = Math.ceil((bounds.max.x - box.x0) * scale) - x + 1;
    const h = Math.ceil((bounds.max.z - box.z0) * scale) - z + 1;
    const crop = document.createElement('canvas');
    crop.width = w; crop.height = h;
    crop.getContext('2d').drawImage(cv, x, z, w, h, 0, 0, w, h);
    const x0 = box.x0 + x / scale, z0 = box.z0 + z / scale;
    return groundMat(tex(crop), { x0, z0, x1: x0 + w / scale, z1: z0 + h / scale });
  }

  // the sunk roads and lots: the same asphalt the ground shader draws, without the painted map
  const roadMat = surface && litMaterial({
    fPars: 'float detail(float fw, float period) { return 1.0 - smoothstep(0.35, 0.9, fw / period); }',
    fPre: /* glsl */ `
      vec2 wp = vWorld.xz; float fw = length(fwidth(wp)), fine = noiseT(wp * 3.1);
      float grain = noiseT(wp * 31.0) * 0.6 + noiseT(wp * 73.0 + 3.0) * 0.4;
      vec3 acol = vec3(0.1064, 0.1163, 0.1274) * (0.95 + 0.08 * fine) * (0.9 + 0.2 * fbm2(wp * 0.8)) * mix(1.0, 0.84 + 0.32 * grain, detail(fw, 0.05));
      acol = mix(acol, vec3(0.8, 0.82, 0.86) * (0.95 + 0.05 * fine), uSnow * smoothstep(0.3, 0.55, fbm2(wp * 0.12) * 0.6 + uSnow * 0.55) * 0.15);`,
    albedo: 'acol', noSnow: true,
  });

  const paintMat = surface && litMaterial({ vertexColors: true, noSnow: true, albedo: 'vCol * (0.9 + 0.12 * noiseT(vWorld.xz * 7.0))' });
  if (paintMat) { paintMat.polygonOffset = true; paintMat.polygonOffsetFactor = -2; paintMat.polygonOffsetUnits = -8; }

  function* gridTiles(g, mat, skipInside, sink, name) {
    const nx = g.nx, nz = g.nz;
    const pos = new Float32Array(nx * nz * 3);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      if (!i) yield;
      const x = g.x0 + i * g.step, z = g.z0 + j * g.step, k = (j * nx + i) * 3;
      let y = height(x, z);
      if (skipInside && x > skipInside.x0 && x < skipInside.x1 && z > skipInside.z0 && z < skipInside.z1) y -= sink;
      pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
    }
    const group = new THREE.Group();
    group.name = name;
    const positions = new THREE.BufferAttribute(pos, 3);
    const tileCells = 64, bounds = new THREE.Box3(), vertex = new THREE.Vector3();
    for (let row = 0; row < nz - 1; row += tileCells) for (let col = 0; col < nx - 1; col += tileCells) {
      const indices = [];
      yield;
      bounds.makeEmpty();
      const endRow = Math.min(nz - 1, row + tileCells), endCol = Math.min(nx - 1, col + tileCells);
      const cuts = skipInside ? [] : (height.cutouts || []).filter(([x0, z0, x1, z1]) =>
        x0 < g.x0 + endCol * g.step && x1 > g.x0 + col * g.step &&
        z0 < g.z0 + endRow * g.step && z1 > g.z0 + row * g.step);
      for (let j = row; j <= endRow; j++) for (let i = col; i <= endCol; i++) {
        bounds.expandByPoint(vertex.fromBufferAttribute(positions, j * nx + i));
        if (j === endRow || i === endCol) continue;
        const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
        // Omit cells replaced by custom paving. Test centres to avoid rounding
        // the shared edges differently in the float32 vertex buffer.
        if (cuts.length) {
          const x = pos[3 * a] + g.step / 2, z = pos[3 * a + 2] + g.step / 2;
          if (cuts.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1)) continue;
        }
        if (skipInside && pos[3 * a] >= skipInside.x0 + 1 && pos[3 * d] <= skipInside.x1 - 1 &&
            pos[3 * a + 2] >= skipInside.z0 + 1 && pos[3 * d + 2] <= skipInside.z1 - 1) continue;
        indices.push(a, c, b, b, c, d); // same diagonal as the collision surface
      }
      if (!indices.length) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', positions);
      geo.setIndex(indices);
      geo.boundingSphere = bounds.getBoundingSphere(new THREE.Sphere());
      const tile = new THREE.Mesh(geo, mat);
      tile.receiveShadow = true;
      tile.renderOrder = 1; // skip expensive ground shading behind opaque buildings
      tile.name = name; tile.userData = { col, row };
      group.add(tile);
    }
    // Compute normals across tile boundaries, then share both vertex buffers between draws.
    const smooth = new THREE.BufferGeometry();
    smooth.setAttribute('position', positions);
    const indices = new Uint32Array(group.children.reduce((n, tile) => n + tile.geometry.index.count, 0));
    let offset = 0;
    for (const tile of group.children) {
      indices.set(tile.geometry.index.array, offset);
      offset += tile.geometry.index.count;
    }
    smooth.setIndex(new THREE.BufferAttribute(indices, 1)); yield;
    smooth.computeVertexNormals();
    for (const tile of group.children) tile.geometry.setAttribute('normal', smooth.attributes.normal);
    return group;
  }
  const nearMat = groundMat(coreTex, coreBox, near.uni);
  const coreMesh = yield* gridTiles(core, surface ? groundMat(tex(mapCanvas), coreBox) : nearMat, null, 0, 'ground-core');
  const outerMesh = yield* gridTiles(outer, groundMat(outerTex, outerBox), coreBox, 0.6, 'ground-outer');
  scene.add(coreMesh, outerMesh);
  if (surface) {
    const paint = roadPaint(surface, world);
    for (const far of [...coreMesh.children]) detail(far, far.userData.col / 64, far.userData.row / 64, paint);
  }
  // the real ground of one square: lawn opened up under its roads, the roads and their paint, and the walks
  function detail(far, bi, bj, paint) {
    const i0 = bi * BLOCK, j0 = bj * BLOCK, i1 = Math.min(surface.nx, i0 + BLOCK), j1 = Math.min(surface.nz, j0 + BLOCK), n = far.geometry.attributes.normal, meshes = [], jobs = [];
    const at = (i, j) => { const k = Math.min(core.nz - 1, j) * core.nx + Math.min(core.nx - 1, i); return [n.getX(k), n.getY(k), n.getZ(k)]; };
    const lawn = shape(), road = shape(), stone = shape(), brick = shape(), rails = new Kit(); let lines;
    for (let j = j0; j < j1; j++) jobs.push(() => {
      groundPieces(surface, core, at, i0, j, i1, j + 1, 'g', lawn); groundPieces(surface, core, at, i0, j, i1, j + 1, 'r', road);
      walkTops(surface, i0, j, i1, j + 1, { stone, brick, rails });
    });
    jobs.push(() => { lines = paint(bi, bj); }, () => {
      const geo = new THREE.BufferGeometry(), all = far.geometry.index.array, whole = []; // the cells that are left whole
      for (let k = 0; k < all.length; k += 6) if (!surface.cutCell(all[k] % core.nx, Math.floor(all[k] / core.nx))) for (let m = 0; m < 6; m++) whole.push(all[k + m]);
      geo.setAttribute('position', far.geometry.attributes.position); geo.setAttribute('normal', n); geo.setIndex(whole); geo.boundingSphere = far.geometry.boundingSphere;
      const plain = new THREE.Mesh(geo, nearMat); plain.receiveShadow = true; plain.name = 'ground-near'; meshes.push(plain);
      for (const m of [meshOf(lawn, nearMat, 'ground-pieces'), meshOf(road, roadMat, 'road'), meshOf(lines, paintMat, 'road-paint'), meshOf(stone, mats.concrete, 'walks-concrete'), meshOf(brick, mats.brick, 'walks-brick'), rails.parts.length ? rails.mesh('walk-rails') : null]) if (m) meshes.push(m);
      for (const m of meshes) { if (/^(ground|road$)/.test(m.name)) m.renderOrder = 1; m.visible = false; coreMesh.add(m); }
    });
    const x0 = core.x0 + i0 * TILE, z0 = core.z0 + j0 * TILE;
    stream.add({ x0, z0, x1: x0 + BLOCK * TILE, z1: z0 + BLOCK * TILE, reach: DETAIL, jobs, show(on) { far.visible = !on; for (const m of meshes) m.visible = on; } });
  }
  for (const patch of height.lawnPatches || []) scene.add(lawnPatch(patch, core, height, nearMat));
  function updateDetail(position, renderer, allowUpload = true) {
    const { x, y, z } = position;
    const outside = x < coreBox.x0 || x > coreBox.x1 || z < coreBox.z0 || z > coreBox.z1;
    near.update(x, z, outside ? Infinity : y - height(x, z), renderer, allowUpload);
  }
  // Upload the actual material textures (litMaterial clones its uniforms).
  const maps = new Set([nearMat, coreMesh.children[0]?.material, outerMesh.children[0]?.material].filter(Boolean).map(m => m.uniforms.uMap.value));
  return { coreMesh, outerMesh, coreBox, outerBox, coreCanvas: mapCanvas, updateDetail, lawnMaterial, maps };
}
