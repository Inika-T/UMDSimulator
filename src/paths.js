// Walkway geometry shared by the ground painter, street furniture and anything else that needs to know where the
// paths and roads are. walkways(world) returns ways in the baked format ({ c, w, p, n, far, s }, p in decimetres,
// w = width in decimetres; c: 'f' footway, 'm' pedestrian mall, 't' steps, 'r' road, 's' service).
// OSM often maps both edges of one wide walk, or a sidewalk beside a parallel path, a metre or two apart; those
// paint as two thin strips with a grass sliver between, so parallel footways are merged into one wide way here.
// crossings(world) lists where a footway crosses a road or service road (zebra crossings).
// Pure functions of the baked world, cached per world. NPCs keep the raw ways (their graph needs OSM topology).

const MERGE = {
  COS: Math.cos((12 * Math.PI) / 180), // directions within 12 degrees
  GAP: 2.5, // max grass gap between the two strips' edges, metres
  MAXSEP: 5, // max centre-line separation, metres
  MINPIECE: 1, // min overlap of a segment pair, metres
  MINLEN: 8, // min overlap of a whole chain, metres
};
const CROSS = { COS: 0.7, MINW: 3, SNAP: 1.5 }; // footway within ~45 deg of the road normal; min crossing width

const isFoot = (w) => w.c === 'f' || w.c === 'm';
const isRoad = (w) => w.c === 'r' || w.c === 's';

// segments of a set of ways as flat records, metres
function segments(ways, pick) {
  const out = [];
  ways.forEach((w, wi) => {
    if (!pick(w)) return;
    for (let k = 0; k + 3 < w.p.length; k += 2) {
      const x0 = w.p[k] / 10, z0 = w.p[k + 1] / 10, x1 = w.p[k + 2] / 10, z1 = w.p[k + 3] / 10, len = Math.hypot(x1 - x0, z1 - z0);
      if (len < 0.05) continue;
      out.push({ wi, k: k / 2, x0, z0, x1, z1, len, ux: (x1 - x0) / len, uz: (z1 - z0) / len, hw: w.w / 20 });
    }
  });
  return out;
}

// uniform grid over segment bounding boxes (padded), for neighbour queries
function grid(segs, cell, pad) {
  const g = new Map();
  segs.forEach((s, i) => {
    const i0 = Math.floor((Math.min(s.x0, s.x1) - pad) / cell), i1 = Math.floor((Math.max(s.x0, s.x1) + pad) / cell);
    const j0 = Math.floor((Math.min(s.z0, s.z1) - pad) / cell), j1 = Math.floor((Math.max(s.z0, s.z1) + pad) / cell);
    for (let j = j0; j <= j1; j++) for (let ii = i0; ii <= i1; ii++) {
      const key = ii + ',' + j; let a = g.get(key);
      if (!a) g.set(key, (a = []));
      a.push(i);
    }
  });
  return { near(x, z) { return g.get(Math.floor(x / cell) + ',' + Math.floor(z / cell)) || []; }, cells: g };
}

const segDist = (s, x, z) => { // distance from a point to a segment
  const t = Math.max(0, Math.min(s.len, (x - s.x0) * s.ux + (z - s.z0) * s.uz));
  return Math.hypot(s.x0 + s.ux * t - x, s.z0 + s.uz * t - z);
};

function merge(ways) {
  const fs = segments(ways, isFoot), rs = segments(ways, isRoad);
  const fg = grid(fs, 16, MERGE.MAXSEP), rg = grid(rs, 16, 8);
  // a road running along between the two (one crossing both is fine: the band crosses it too)
  const onRoad = (x, z, ux, uz) => rg.near(x, z).some((i) => Math.abs(rs[i].ux * ux + rs[i].uz * uz) > 0.9 && segDist(rs[i], x, z) < rs[i].hw);
  // 1. parallel, close, overlapping segment pairs from different ways -> pieces of a merged band
  const seen = new Set(), groups = new Map();
  for (const cell of fg.cells.values()) for (let a = 0; a < cell.length; a++) for (let b = a + 1; b < cell.length; b++) {
    let A = fs[cell[a]], B = fs[cell[b]];
    if (A.wi === B.wi) continue;
    if (A.wi > B.wi) [A, B] = [B, A];
    const key = Math.min(cell[a], cell[b]) * 1e6 + Math.max(cell[a], cell[b]);
    if (seen.has(key)) continue;
    seen.add(key);
    const dot = A.ux * B.ux + A.uz * B.uz;
    if (Math.abs(dot) < MERGE.COS) continue;
    const nx = -A.uz, nz = A.ux;
    const tb0 = (B.x0 - A.x0) * A.ux + (B.z0 - A.z0) * A.uz, tb1 = (B.x1 - A.x0) * A.ux + (B.z1 - A.z0) * A.uz;
    const db0 = (B.x0 - A.x0) * nx + (B.z0 - A.z0) * nz, db1 = (B.x1 - A.x0) * nx + (B.z1 - A.z0) * nz;
    const lo = Math.max(0, Math.min(tb0, tb1)), hi = Math.min(A.len, Math.max(tb0, tb1));
    if (hi - lo < MERGE.MINPIECE) continue;
    const d = (t) => db0 + ((db1 - db0) * (t - tb0)) / (tb1 - tb0);
    const dl = d(lo), dh = d(hi);
    if (dl * dh < 0 && Math.min(Math.abs(dl), Math.abs(dh)) > 0.3) continue; // B crosses A's line: an X, not a pair
    const maxSep = Math.min(MERGE.MAXSEP, A.hw + B.hw + MERGE.GAP);
    if (Math.abs(dl) > maxSep || Math.abs(dh) > maxSep) continue;
    // band edges across A's line at each end: from A's far edge to B's far edge
    const band = (dd) => { const e0 = Math.min(-A.hw, dd - B.hw), e1 = Math.max(A.hw, dd + B.hw); return [(e0 + e1) / 2, e1 - e0]; };
    const [c0, w0] = band(dl), [c1, w1] = band(dh);
    const x0 = A.x0 + A.ux * lo + nx * c0, z0 = A.z0 + A.uz * lo + nz * c0, x1 = A.x0 + A.ux * hi + nx * c1, z1 = A.z0 + A.uz * hi + nz * c1;
    // never bridge across a road (the gap between them must be off the carriageway)
    if (onRoad(A.x0 + A.ux * (lo + hi) / 2 + nx * (dl + dh) / 4, A.z0 + A.uz * (lo + hi) / 2 + nz * (dl + dh) / 4, A.ux, A.uz)) continue;
    // B's covered span, by projecting A's interval ends onto B
    const sb = (t) => (A.x0 + A.ux * t - B.x0) * B.ux + (A.z0 + A.uz * t - B.z0) * B.uz;
    const sl = Math.max(0, Math.min(sb(lo), sb(hi))), sh = Math.min(B.len, Math.max(sb(lo), sb(hi)));
    const gk = A.wi + ',' + B.wi;
    if (!groups.has(gk)) groups.set(gk, []);
    groups.get(gk).push({ A, B, lo, hi, sl, sh, x0, z0, x1, z1, w: Math.max(w0, w1), len: hi - lo });
  }
  // 2. chain pieces of the same way pair end to end; keep chains that overlap for a meaningful length
  const cover = new Map(); // way index -> segment index -> [[t0, t1]]
  const addCover = (S, t0, t1) => {
    let m = cover.get(S.wi); if (!m) cover.set(S.wi, (m = new Map()));
    let a = m.get(S.k); if (!a) m.set(S.k, (a = []));
    a.push([t0, t1]);
  };
  const merged = [];
  let pairs = 0, mergedLen = 0;
  for (const ps of groups.values()) {
    ps.sort((p, q) => p.A.k - q.A.k || p.lo - q.lo);
    const chains = [];
    for (const p of ps) {
      const c = chains[chains.length - 1], last = c && c[c.length - 1];
      if (last && Math.hypot(p.x0 - last.x1, p.z0 - last.z1) < 1.5) c.push(p); else chains.push([p]);
    }
    for (const c of chains) {
      const len = c.reduce((s, p) => s + p.len, 0);
      if (len < MERGE.MINLEN) continue;
      pairs++; mergedLen += len;
      for (const p of c) { addCover(p.A, p.lo, p.hi); addCover(p.B, p.sl, p.sh); }
      // output: split where the band width jumps, so one width per way still fits
      const wa = ways[c[0].A.wi], wb = ways[c[0].B.wi];
      const base = { c: wa.c === 'm' || wb.c === 'm' ? 'm' : 'f', far: !!(wa.far && wb.far), merged: true };
      if (wa.s && wa.s === wb.s) base.s = wa.s;
      if (wa.n || wb.n) base.n = wa.n || wb.n;
      let run = [];
      const flush = () => {
        if (!run.length) return;
        const p = [Math.round(run[0].x0 * 10), Math.round(run[0].z0 * 10)];
        for (let i = 0; i < run.length; i++) {
          const q = run[i], nq = run[i + 1];
          const x = nq ? (q.x1 + nq.x0) / 2 : q.x1, z = nq ? (q.z1 + nq.z0) / 2 : q.z1;
          p.push(Math.round(x * 10), Math.round(z * 10));
        }
        merged.push({ ...base, w: Math.round(Math.max(...run.map((q) => q.w)) * 10), p });
        run = [];
      };
      for (const p of c) { if (run.length && Math.abs(p.w - run[0].w) > 0.8) flush(); run.push(p); }
      flush();
    }
  }
  // 3. the source ways lose their covered stretches (the band and its round caps cover them)
  const out = [];
  ways.forEach((w, wi) => {
    const m = cover.get(wi);
    if (!m) { out.push(w); return; }
    let cur = null;
    const pieces = [];
    const pt = (x, z) => { if (!cur) pieces.push((cur = [])); const n = cur.length; if (n && cur[n - 2] === x && cur[n - 1] === z) return; cur.push(x, z); };
    for (let k = 0; k + 3 < w.p.length; k += 2) {
      const x0 = w.p[k], z0 = w.p[k + 1], x1 = w.p[k + 2], z1 = w.p[k + 3], len = Math.hypot(x1 - x0, z1 - z0) / 10;
      const iv = (m.get(k / 2) || []).filter((v) => v[1] > v[0]).sort((a, b) => a[0] - b[0]);
      let t = 0;
      const at = (s) => [Math.round(x0 + ((x1 - x0) * s) / len), Math.round(z0 + ((z1 - z0) * s) / len)];
      for (const [a, b] of iv) {
        if (a > t) { pt(...(t ? at(t) : [x0, z0])); pt(...at(a)); }
        if (b > t) { cur = null; t = b; }
      }
      if (t < len) { pt(...(t ? at(t) : [x0, z0])); pt(x1, z1); }
    }
    for (const p of pieces) {
      let L = 0;
      for (let k = 0; k + 3 < p.length; k += 2) L += Math.hypot(p[k + 2] - p[k], p[k + 3] - p[k + 1]) / 10;
      if (p.length >= 4 && L >= 0.5) out.push({ ...w, p });
    }
  });
  return { ways: out.concat(merged), stats: { pairs, mergedLen, mergedWays: merged.length } };
}

// footways crossing roads: segment intersections where the footway reaches well past the road centre on both sides
function findCrossings(ways) {
  const fs = segments(ways, isFoot), rs = segments(ways, isRoad);
  const fg = grid(fs, 16, 0);
  const hits = [];
  rs.forEach((R) => {
    const nx = -R.uz, nz = R.ux, rw = ways[R.wi];
    const cand = new Set();
    for (let t = 0; t <= R.len + 16; t += 16) for (const i of fg.near(R.x0 + R.ux * Math.min(t, R.len), R.z0 + R.uz * Math.min(t, R.len))) cand.add(i);
    for (const i of cand) {
      const F = fs[i];
      const ex = F.x1 - F.x0, ez = F.z1 - F.z0, den = R.ux * ez - R.uz * ex;
      if (Math.abs(den) < 1e-9) continue;
      const qx = F.x0 - R.x0, qz = F.z0 - R.z0;
      const t = (qx * ez - qz * ex) / den, s = (qx * R.uz - qz * R.ux) / den; // t along R (m), s along F (0..1)
      if (t < -0.01 || t > R.len + 0.01 || s < -0.001 || s > 1.001) continue;
      let fx = F.ux, fz = F.uz, cosN = fx * nx + fz * nz;
      if (Math.abs(cosN) < CROSS.COS) continue; // too shallow: a path running along the road, not across it
      if (cosN < 0) { fx = -fx; fz = -fz; cosN = -cosN; }
      const x = R.x0 + R.ux * t, z = R.z0 + R.uz * t;
      // how far the footway gets to each side of the road line, walking its polyline both ways from the hit
      const fw = ways[F.wi], P = fw.p, win = R.hw * 3 + 5;
      let pos = 0, neg = 0;
      const side = (px, pz) => { const d = (px - R.x0) * nx + (pz - R.z0) * nz; if (d > pos) pos = d; if (-d > neg) neg = -d; };
      for (const dir of [1, -1]) {
        let px = x, pz = z, run = 0, k = dir > 0 ? F.k + 1 : F.k;
        while (run < win && k >= 0 && k < P.length / 2) {
          const qx = P[2 * k] / 10, qz = P[2 * k + 1] / 10, l = Math.hypot(qx - px, qz - pz);
          if (run + l > win) { const f = (win - run) / l; side(px + (qx - px) * f, pz + (qz - pz) * f); break; }
          side(qx, qz); run += l; px = qx; pz = qz; k += dir;
        }
      }
      hits.push({ x, z, dx: R.ux, dz: R.uz, fx, fz, pos, neg, hw: R.hw, fwid: fw.w / 10, road: rw.c, far: !!rw.far, nx, nz });
    }
  });
  // one crossing per spot: hits on split road ways or split footways merge; it must reach both sides of the road
  const out = [], used = new Uint8Array(hits.length);
  hits.forEach((h, i) => {
    if (used[i]) return;
    const g = [h];
    for (let j = i + 1; j < hits.length; j++) {
      const o = hits[j];
      if (!used[j] && Math.hypot(o.x - h.x, o.z - h.z) < CROSS.SNAP && Math.abs(o.dx * h.dx + o.dz * h.dz) > 0.9) { used[j] = 1; g.push(o); }
    }
    let pos = 0, neg = 0;
    for (const o of g) { const same = o.nx * h.nx + o.nz * h.nz > 0; pos = Math.max(pos, same ? o.pos : o.neg); neg = Math.max(neg, same ? o.neg : o.pos); }
    const thr = Math.max(1.5, 0.6 * h.hw);
    if (pos < thr || neg < thr) return;
    const best = g.reduce((a, b) => (b.fwid > a.fwid ? b : a));
    out.push({
      x: h.x, z: h.z, dirx: h.dx, dirz: h.dz, // road direction
      width: Math.max(CROSS.MINW, best.fwid), // across the crossing band (measured along the footway's normal)
      length: h.hw * 2, // across the road
      crx: best.fx, crz: best.fz, // footway direction over the road (dot with road normal > 0)
      road: h.road, far: h.far,
    });
  });
  // crossings side by side on one road (two parallel footways a few metres apart) become one wide crossing
  for (let i = 0; i < out.length; i++) for (let j = out.length - 1; j > i; j--) {
    const a = out[i], b = out[j];
    if (a.road !== b.road || Math.abs(a.dirx * b.dirx + a.dirz * b.dirz) < 0.95 || Math.abs(a.crx * b.crx + a.crz * b.crz) < 0.95) continue;
    const ox = b.x - a.x, oz = b.z - a.z, along = ox * a.dirx + oz * a.dirz;
    if (Math.abs(ox * -a.dirz + oz * a.dirx) > 2 || Math.abs(along) > (a.width + b.width) / 2 + MERGE.GAP) continue;
    const lo = Math.min(-a.width / 2, along - b.width / 2), hi = Math.max(a.width / 2, along + b.width / 2), mid = (lo + hi) / 2;
    a.x += a.dirx * mid; a.z += a.dirz * mid; a.width = hi - lo; a.length = Math.max(a.length, b.length);
    out.splice(j, 1);
  }
  return out;
}

const CACHE = new WeakMap();
function processed(world) {
  let r = CACHE.get(world);
  if (!r) {
    // with the baked sidewalks in (walks.js) the campus walks are already one tidy network: only the far streets need this
    const near = world.slabs ? world.ways.filter((w) => !w.far) : [], m = merge(world.slabs ? world.ways.filter((w) => w.far) : world.ways);
    r = { ways: near.concat(m.ways), stats: m.stats };
    r.crossings = (world.slabs?.crossings || []).concat(findCrossings(m.ways));
    CACHE.set(world, r);
  }
  return r;
}

export function walkways(world) { return processed(world).ways; }
// [{ x, z, dirx, dirz (road direction), width (crossing band, m), length (road width, m), crx, crz, road, far }]
export function crossings(world) { return processed(world).crossings; }
export function pathStats(world) { return processed(world).stats; }

// Is (x, z) on a road or a path? paved(world)(x, z, margin, roadsOnly): true within margin metres of the edge of any
// way (roads and service roads only with roadsOnly). Used to keep people from sitting or standing around in the street.
const _paved = new WeakMap();
export function paved(world) {
  let test = _paved.get(world); if (test) return test;
  const CELL = 24, PAD = 8, grid = new Map(), segs = [];
  for (const w of walkways(world)) {
    const hw = (w.w || 20) / 20, road = w.c === 'r' || w.c === 's';
    for (let i = 0; i + 3 < w.p.length; i += 2) {
      const s = { ax: w.p[i] / 10, az: w.p[i + 1] / 10, bx: w.p[i + 2] / 10, bz: w.p[i + 3] / 10, hw, road }, k = segs.push(s) - 1;
      const x0 = Math.floor((Math.min(s.ax, s.bx) - hw - PAD) / CELL), x1 = Math.floor((Math.max(s.ax, s.bx) + hw + PAD) / CELL);
      const z0 = Math.floor((Math.min(s.az, s.bz) - hw - PAD) / CELL), z1 = Math.floor((Math.max(s.az, s.bz) + hw + PAD) / CELL);
      for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) { const key = cx + ',' + cz; let c = grid.get(key); if (!c) grid.set(key, c = []); c.push(k); }
    }
  }
  test = (x, z, margin = 0, roadsOnly = false) => {
    if (world.surface) for (let i = margin ? 0 : 8; i < 9; i++) { // lots, plazas and corners that no centre line shows
      const a = i * Math.PI / 4, r = i < 8 ? margin : 0, k = world.surface.kind(x + Math.cos(a) * r, z + Math.sin(a) * r);
      if (k && (!roadsOnly || 'rkap'.includes(k))) return true;
    }
    const c = grid.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)); if (!c) return false;
    for (const k of c) {
      const s = segs[k]; if (roadsOnly && !s.road) continue;
      const dx = s.bx - s.ax, dz = s.bz - s.az, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / l2));
      if (Math.hypot(x - s.ax - dx * t, z - s.az - dz * t) < s.hw + Math.min(margin, PAD)) return true;
    }
    return false;
  };
  _paved.set(world, test);
  return test;
}
