// Hand-written builders for the athletics zone, used by specs with features: [{ type: 'custom', name }] or
// extras { kind: 'custom', name }. Each export: (ctx) => void. See src/bldg/README.md for ctx.
//
// shipleyGrandstand: the seating bowl of Shipley Field at Bob "Turtle" Smith Stadium (stepped red seats, the
//   colonnaded concourse roof behind home plate, the two barrel-roofed dugouts). Replaces OSM 612768251's solid
//   14.5 m block and the concourse-roof crescent 1499355469 (both hidden in specs/athletics.js).
// eppleyPoolDeck: the Outdoor Aquatic Center deck around the two pools (extras of kind 'pool'): concrete slab with
//   holes for the pools, black picket fence, green shade canopy, red umbrellas and loungers.

// ---------------------------------------------------------------- small geometry helpers
function quadGeo(THREE, tris) { // tris: [[ [x,y,z], [x,y,z], [x,y,z], want:[nx,ny,nz] ], ...] -> flat-shaded geometry
  const pos = [];
  for (const [a, b, c, w] of tris) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * w[0] + ny * w[1] + nz * w[2] < 0) pos.push(...a, ...c, ...b); else pos.push(...a, ...b, ...c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
const quad = (out, p0, p1, p2, p3, want) => { out.push([p0, p1, p2, want], [p0, p2, p3, want]); };
const cen = (r) => { let x = 0, z = 0; for (const p of r) { x += p[0]; z += p[1]; } return [x / r.length, z / r.length]; };
function pipXZ(x, z, r) {
  let ins = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, zi] = r[i], [xj, zj] = r[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
}
const bbOf = (r) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, z] of r) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } return [a, b, c, d]; };
const sArea = (r) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a / 2; };
// miter offset of a polygon outward by d (works for convex and L shapes)
function outset(r, d) {
  const s = sArea(r) > 0 ? 1 : -1, n = r.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = r[(i + n - 1) % n], b = r[i], c = r[(i + 1) % n];
    const e1 = [b[0] - a[0], b[1] - a[1]], e2 = [c[0] - b[0], c[1] - b[1]];
    const l1 = Math.hypot(...e1) || 1, l2 = Math.hypot(...e2) || 1;
    // outward normal for a ring of sign s: rotate the edge direction by -90deg * s
    const n1 = [(-e1[1] / l1) * -s, (e1[0] / l1) * -s], n2 = [(-e2[1] / l2) * -s, (e2[0] / l2) * -s];
    const k = 1 + n1[0] * n2[0] + n1[1] * n2[1];
    out.push([b[0] + ((n1[0] + n2[0]) / Math.max(k, 0.3)) * d, b[1] + ((n1[1] + n2[1]) / Math.max(k, 0.3)) * d]);
  }
  // make sure it grew (flip if the sign convention was wrong)
  if (Math.abs(sArea(out)) < Math.abs(sArea(r))) return r.map((p, i) => [2 * p[0] - out[i][0], 2 * p[1] - out[i][1]]);
  return out;
}
// prism: horizontal polygon `ring` (game x,z) from yBot to yTop; top colour + side colour
function prism(ctx, ring, yTop, yBot, top, side, kit = ctx.kit) {
  const { THREE } = ctx;
  const sh = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
  const tg = new THREE.ShapeGeometry(sh); tg.rotateX(-Math.PI / 2); tg.translate(0, yTop, 0);
  kit.add(tg, top);
  const [cx, cz] = cen(ring), tris = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length];
    const mx = (a[0] + c[0]) / 2 - cx, mz = (a[1] + c[1]) / 2 - cz;
    let nx = c[1] - a[1], nz = -(c[0] - a[0]); if (nx * mx + nz * mz < 0) { nx = -nx; nz = -nz; }
    quad(tris, [a[0], yBot, a[1]], [c[0], yBot, c[1]], [c[0], yTop, c[1]], [a[0], yTop, a[1]], [nx, 0, nz]);
  }
  kit.add(quadGeo(THREE, tris), side);
}
const ll2xz = (ctx, arr) => arr.map(([la, lo]) => ctx.toXZ(la, lo));

// ---------------------------------------------------------------- Shipley Field grandstand
function shipleyGrandstand(ctx) {
  const f = ctx.feature, H = ctx.height, kit = ctx.kit;
  const F = ll2xz(ctx, f.front), B = ll2xz(ctx, f.back), N = f.rows ?? 8;
  const SEAT = f.seat || '#b9473c', CONC = '#bdb7ab', WHITE = '#f1ede3', ROOF = '#5b5f64';
  const n = F.length, yF = [], yB = [];
  let gLow = Infinity;
  for (let i = 0; i < n; i++) {
    const gf = H(F[i][0], F[i][1]), gb = H(B[i][0], B[i][1]);
    gLow = Math.min(gLow, gf, gb);
    yF.push(gf + 1.0); yB.push(Math.max(gb + 0.4, gf + 4.2));
  }
  const rows = []; // {ring, y}
  for (let i = 0; i < n - 1; i++) {
    for (let k = 0; k < N; k++) {
      const t0 = k / N, t1 = (k + 1) / N;
      const L = (P, Q, t) => [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t];
      const ring = [L(F[i], B[i], t0), L(F[i + 1], B[i + 1], t0), L(F[i + 1], B[i + 1], t1), L(F[i], B[i], t1)];
      const y = ((yF[i] + yF[i + 1]) / 2) + (((yB[i] + yB[i + 1]) / 2) - ((yF[i] + yF[i + 1]) / 2)) * t1;
      prism(ctx, ring, y, gLow - 1, k % 2 ? SEAT : '#a63f36', '#8f3a31');
      rows.push({ ring, y });
    }
    // aisle stair down the middle of each section (lighter concrete strip)
    const m0 = [(F[i][0] + F[i + 1][0]) / 2, (F[i][1] + F[i + 1][1]) / 2], m1 = [(B[i][0] + B[i + 1][0]) / 2, (B[i][1] + B[i + 1][1]) / 2];
    const len = Math.hypot(m1[0] - m0[0], m1[1] - m0[1]), ang = Math.atan2(m1[0] - m0[0], m1[1] - m0[1]);
    const yA = (yF[i] + yF[i + 1]) / 2, yZ = (yB[i] + yB[i + 1]) / 2;
    kit.box(1.1, 0.12, len, '#d6d0c4', (m0[0] + m1[0]) / 2, (yA + yZ) / 2 + 0.08, (m0[1] + m1[1]) / 2, ang, -Math.atan2(yZ - yA, len));
  }
  // green padded front wall cap along the field side
  for (let i = 0; i < n - 1; i++) {
    const a = F[i], c = F[i + 1], L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    kit.box(L, 0.25, 0.3, '#2e4b3c', (a[0] + c[0]) / 2, (yF[i] + yF[i + 1]) / 2 + 0.12, (a[1] + c[1]) / 2, Math.atan2(-(c[1] - a[1]), c[0] - a[0]));
  }
  ctx.addSurface({ bb: bbOf([...F, ...B]), at: (x, z) => { for (const r of rows) if (pipXZ(x, z, r.ring)) return r.y; return null; } });
  ctx.addSolid({ ring: [...F, ...B.slice().reverse()], base: gLow, top: Math.min(...yF) - 0.1, name: 'Shipley grandstand front wall' });

  // concourse behind the top row: floor, white Tuscan columns, dark roof with a white fascia
  const r0 = f.roofFrom ?? 0, r1 = f.roofTo ?? n - 1, depth = f.concourse ?? 4;
  const C = B.map((b, i) => { const dx = b[0] - F[i][0], dz = b[1] - F[i][1], l = Math.hypot(dx, dz) || 1; return [b[0] + (dx / l) * depth, b[1] + (dz / l) * depth]; });
  const floors = [];
  for (let i = r0; i < r1; i++) {
    const ring = [B[i], B[i + 1], C[i + 1], C[i]], y = (yB[i] + yB[i + 1]) / 2;
    prism(ctx, ring, y, gLow - 1, '#cfc9bd', CONC); floors.push({ ring, y });
    const ry = y + 3.3;
    // roof slab (two triangles, follows both stations' heights)
    const tris = [];
    const p = (P, yy) => [P[0], yy, P[1]];
    quad(tris, p(B[i], yB[i] + 3.3), p(B[i + 1], yB[i + 1] + 3.3), p(C[i + 1], yB[i + 1] + 3.5), p(C[i], yB[i] + 3.5), [0, 1, 0]);
    quad(tris, p(B[i], yB[i] + 3.0), p(B[i + 1], yB[i + 1] + 3.0), p(C[i + 1], yB[i + 1] + 3.2), p(C[i], yB[i] + 3.2), [0, -1, 0]);
    kit.add(quadGeo(ctx.THREE, tris), ROOF);
    const a = B[i], c = B[i + 1], L = Math.hypot(c[0] - a[0], c[1] - a[1]), ang = Math.atan2(-(c[1] - a[1]), c[0] - a[0]);
    kit.box(L + 0.2, 0.45, 0.25, WHITE, (a[0] + c[0]) / 2, ry - 0.1, (a[1] + c[1]) / 2, ang); // entablature
    // columns every ~4 m on the front (seat) line
    const nc = Math.max(1, Math.round(L / 4));
    for (let k = 0; k < nc; k++) {
      const t = (k + 0.5) / nc, x = a[0] + (c[0] - a[0]) * t, z = a[1] + (c[1] - a[1]) * t, yy = yB[i] + (yB[i + 1] - yB[i]) * t;
      kit.cyl(0.19, 0.24, 3.0, 8, WHITE, x, yy + 1.5, z); kit.box(0.6, 0.15, 0.6, WHITE, x, yy + 0.07, z); kit.box(0.55, 0.15, 0.55, WHITE, x, yy + 2.95, z);
      ctx.addCircle(x, z, 0.3, yy + 3.0, yy - 1);
    }
    // back wall: low white rail on the street side
    const a2 = C[i], c2 = C[i + 1], L2 = Math.hypot(c2[0] - a2[0], c2[1] - a2[1]);
    kit.box(L2, 1.0, 0.2, WHITE, (a2[0] + c2[0]) / 2, y + 0.5, (a2[1] + c2[1]) / 2, Math.atan2(-(c2[1] - a2[1]), c2[0] - a2[0]));
  }
  if (floors.length) ctx.addSurface({ bb: bbOf(floors.flatMap((q) => q.ring)), at: (x, z) => { for (const r of floors) if (pipXZ(x, z, r.ring)) return r.y; return null; } });

  // dugouts: block walls, dark opening toward the field, silver barrel roof with a red fascia
  const home = f.home ? ctx.toXZ(...f.home) : cen(F);
  for (const dl of f.dugouts || []) {
    const r = ll2xz(ctx, dl); let g = Infinity; for (const [x, z] of r) g = Math.min(g, H(x, z));
    const top = g + 2.1;
    prism(ctx, r, top, g - 1, '#9a9892', '#8d8a84');
    // long edges: 0-1 vs 1-2
    const e = (i) => [r[i], r[(i + 1) % 4]], len = (s) => Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]);
    const li = len(e(0)) >= len(e(1)) ? 0 : 1, A = e(li), Bk = e(li + 2);
    // which long side faces the field (the one closer to the infield)
    const field = f.field ? ctx.toXZ(...f.field) : home;
    const dA = Math.hypot((A[0][0] + A[1][0]) / 2 - field[0], (A[0][1] + A[1][1]) / 2 - field[1]);
    const dB = Math.hypot((Bk[0][0] + Bk[1][0]) / 2 - field[0], (Bk[0][1] + Bk[1][1]) / 2 - field[1]);
    const front = dA < dB ? A : Bk, back = dA < dB ? Bk : A;
    const fl = len(front), fang = Math.atan2(-(front[1][1] - front[0][1]), front[1][0] - front[0][0]);
    const [cx, cz] = cen(r), fm = [(front[0][0] + front[1][0]) / 2, (front[0][1] + front[1][1]) / 2];
    const ox = fm[0] - cx, oz = fm[1] - cz, ol = Math.hypot(ox, oz) || 1;
    kit.box(fl - 0.6, 1.3, 0.06, '#26282a', fm[0] + (ox / ol) * 0.04, g + 1.0, fm[1] + (oz / ol) * 0.04, fang); // opening
    // barrel roof across the short axis
    const S = 6, w = ol * 2, rise = 0.9, tris = [];
    const at = (P, s) => [P[0] + (cx - fm[0]) * 2 * s, P[1] + (cz - fm[1]) * 2 * s]; // s 0 = front edge, 1 = back edge
    const f0 = front[0], f1 = front[1];
    for (let k = 0; k < S; k++) {
      const s0 = k / S, s1 = (k + 1) / S, h0 = top + rise * Math.sin(Math.PI * s0), h1 = top + rise * Math.sin(Math.PI * s1);
      const p00 = at(f0, s0), p01 = at(f1, s0), p10 = at(f0, s1), p11 = at(f1, s1);
      quad(tris, [p00[0], h0 + 0.05, p00[1]], [p01[0], h0 + 0.05, p01[1]], [p11[0], h1 + 0.05, p11[1]], [p10[0], h1 + 0.05, p10[1]], [0, 1, 0]);
    }
    kit.add(quadGeo(ctx.THREE, tris), '#d5d8d8');
    kit.box(fl + 0.2, 0.45, 0.12, '#c8102e', fm[0] + (ox / ol) * 0.08, top + 0.15, fm[1] + (oz / ol) * 0.08, fang); // red fascia
    void back; void w;
    ctx.addSolid({ ring: r, base: g, top: top + rise, name: 'Shipley dugout' });
  }
  diamond(ctx, F, f.field ? ctx.toXZ(...f.field) : null);
}

// The infield, laid on the grass in front of the grandstand: skinned basepaths and the arc behind them, a grass
// square inside, the mound, home plate, three bases and both foul lines. Home plate sits 13 m in front of the middle of
// the backstop, looking out toward `field`. Distances are the real ones (90 ft bases, 60 ft 6 in to the rubber).
function diamond(ctx, F, field) {
  if (!field) return;
  const H = ctx.height, kit = ctx.kit, n = F.length;
  const ax = (F[n / 2 - 1][0] + F[n / 2][0]) / 2, az = (F[n / 2 - 1][1] + F[n / 2][1]) / 2;
  let dx = field[0] - ax, dz = field[1] - az; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
  const hx = ax + dx * 13, hz = az + dz * 13;
  let rx = dz, rz = -dx; if ((F[n - 1][0] - hx) * rx + (F[n - 1][1] - hz) * rz < 0) { rx = -rx; rz = -rz; } // toward the first-base end
  const P = (u, w) => [hx + dx * u + rx * w, hz + dz * u + rz * w]; // u out from home, w toward first base
  const BASE = 27.43, MOUND = 18.44, D = BASE / Math.SQRT2, DIRT = '#b0845a', CHALK = '#f4f1ea';
  const drape = (tris, a, b, c, d, lift) => { const y = (p) => [p[0], H(p[0], p[1]) + lift, p[1]]; quad(tris, y(a), y(b), y(c), y(d), [0, 1, 0]); };
  // dirt, in cells
  const dirt = [], ST = 0.5;
  for (let u = -5; u < 50; u += ST) for (let w = -46; w < 46; w += ST) {
    const cu = u + ST / 2, cw = w + ST / 2, aw = Math.abs(cw);
    const skin = aw <= cu + 2.2 && Math.hypot(cu - MOUND, cw) < 29 && Math.abs(cu - D) + aw > D - 3.6;
    if (!(skin || Math.hypot(cu, cw) < 4 || Math.hypot(cu - MOUND, cw) < 2.74)) continue;
    drape(dirt, P(u, w), P(u + ST, w), P(u + ST, w + ST), P(u, w + ST), 0.07);
  }
  kit.add(quadGeo(ctx.THREE, dirt), DIRT);
  // chalk: both foul lines out to the fence, the bases, the plate and the rubber
  const chalk = [];
  for (const s of [-1, 1]) for (let t = 0; t < 98; t += 2) {
    const e = (q, o) => P((q + o) / Math.SQRT2, s * (q - o) / Math.SQRT2);
    drape(chalk, e(t, -0.07), e(t + 2, -0.07), e(t + 2, 0.07), e(t, 0.07), 0.1);
  }
  kit.add(quadGeo(ctx.THREE, chalk), CHALK);
  const yaw = Math.atan2(dx, dz), pad = (u, w, sz, h, ry) => { const [x, z] = P(u, w); kit.box(sz, h, sz, CHALK, x, H(x, z) + 0.07 + h / 2, z, ry); };
  pad(D, D, 0.4, 0.08, yaw + Math.PI / 4); pad(D, -D, 0.4, 0.08, yaw + Math.PI / 4); pad(D * 2, 0, 0.4, 0.08, yaw + Math.PI / 4); pad(0.1, 0, 0.44, 0.03, yaw);
  { const [x, z] = P(MOUND, 0); kit.box(0.61, 0.06, 0.15, CHALK, x, H(x, z) + 0.1, z, yaw); }
  ctx.note?.('diamond', { home: [hx, hz], out: [dx, dz], first: [rx, rz], base: BASE });
}

// ---------------------------------------------------------------- Eppley Outdoor Aquatic Center deck
function eppleyPoolDeck(ctx) {
  const f = ctx.feature, H = ctx.height, kit = ctx.kit;
  const deck = ll2xz(ctx, f.ring), pad = f.pad ?? 1.0;
  const holes = (f.pools || []).map((p) => outset(ll2xz(ctx, p), pad));
  // deck height: highest terrain over the deck (vertices + a coarse grid) + 0.1, so the terrain never pokes through
  const bb = bbOf(deck);
  let gmax = -Infinity, gmin = Infinity;
  for (const [x, z] of deck) { const g = H(x, z); gmax = Math.max(gmax, g); gmin = Math.min(gmin, g); }
  for (let x = bb[0]; x <= bb[2]; x += 4) for (let z = bb[1]; z <= bb[3]; z += 4) if (pipXZ(x, z, deck)) { const g = H(x, z); gmax = Math.max(gmax, g); gmin = Math.min(gmin, g); }
  const y = gmax + 0.1, DECK = f.deck || '#ddd6c8';
  const { THREE } = ctx;
  const sh = new THREE.Shape(deck.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
  const tg = new THREE.ShapeGeometry(sh); tg.rotateX(-Math.PI / 2); tg.translate(0, y, 0); kit.add(tg, DECK);
  // outer skirt down to the terrain + hole skirts down to the pools' own deck level
  const skirt = (r, y0, y1, inward) => {
    const [cx, cz] = cen(r), tris = [];
    for (let i = 0; i < r.length; i++) {
      const a = r[i], c = r[(i + 1) % r.length], mx = (a[0] + c[0]) / 2 - cx, mz = (a[1] + c[1]) / 2 - cz;
      let nx = c[1] - a[1], nz = -(c[0] - a[0]); if ((nx * mx + nz * mz < 0) !== inward) { nx = -nx; nz = -nz; }
      quad(tris, [a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]], [nx, 0, nz]);
    }
    kit.add(quadGeo(THREE, tris), '#cbc4b6');
  };
  skirt(deck, gmin - 0.5, y, false);
  for (const h of holes) skirt(h, y - 1.0, y, true); // a step down onto the pool's own (lower) deck if the terrain sloped
  ctx.addSurface({ bb, at: (x, z) => (pipXZ(x, z, deck) && !holes.some((h) => pipXZ(x, z, h)) ? y : null) });

  // black picket fence on every deck edge except the ones listed as open (bathhouse side)
  const open = new Set(f.openEdges || []), FENCE = '#1f2326', FH = 1.8;
  for (let i = 0; i < deck.length; i++) {
    if (open.has(i)) continue;
    const a = deck[i], c = deck[(i + 1) % deck.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 0.2) continue;
    const ang = Math.atan2(-(c[1] - a[1]), c[0] - a[0]), mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
    for (const yy of [0.15, FH - 0.1]) kit.box(L, 0.05, 0.05, FENCE, mx, y + yy, mz, ang);
    const np = Math.max(1, Math.round(L / 0.5));
    for (let k = 0; k <= np; k++) {
      const t = k / np, x = a[0] + (c[0] - a[0]) * t, z = a[1] + (c[1] - a[1]) * t;
      const post = k % 5 === 0;
      kit.box(post ? 0.08 : 0.03, FH, post ? 0.08 : 0.03, FENCE, x, y + FH / 2, z, ang);
    }
    const dx = (c[0] - a[0]) / L, dz = (c[1] - a[1]) / L, nx = -dz * 0.06, nz = dx * 0.06;
    ctx.addSolid({ ring: [[a[0] + nx, a[1] + nz], [c[0] + nx, c[1] + nz], [c[0] - nx, c[1] - nz], [a[0] - nx, a[1] - nz]], base: y, top: y + FH, name: 'Outdoor pool fence' });
  }
  // green shade canopy on four posts
  if (f.canopy) {
    const [cx, cz] = ctx.toXZ(...f.canopy.center), [w, d] = f.canopy.size || [14, 4.5], ry = ((f.canopy.rotation ?? 0) * Math.PI) / 180;
    kit.box(w, 0.12, d, '#3d7a55', cx, y + 3.2, cz, ry);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const px = cx + Math.cos(ry) * sx * (w / 2 - 0.3) + Math.sin(ry) * sz * (d / 2 - 0.3), pz = cz - Math.sin(ry) * sx * (w / 2 - 0.3) + Math.cos(ry) * sz * (d / 2 - 0.3);
      kit.cyl(0.07, 0.07, 3.2, 6, '#e6e6e2', px, y + 1.6, pz); ctx.addCircle(px, pz, 0.12, y + 3.2, y - 1);
    }
  }
  // red lifeguard / patio umbrellas and white loungers
  for (const u of f.umbrellas || []) {
    const [x, z] = ctx.toXZ(...u);
    kit.cyl(0.04, 0.04, 2.3, 6, '#e8e8e4', x, y + 1.15, z); kit.cone(1.3, 0.5, 8, '#c8202c', x, y + 2.45, z);
    ctx.addCircle(x, z, 0.1, y + 2.3, y - 1);
  }
  for (const l of f.loungers || []) {
    const [x, z] = ctx.toXZ(l[0], l[1]), ry = ((l[2] ?? 0) * Math.PI) / 180;
    kit.box(0.7, 0.35, 1.9, '#f4f4f0', x, y + 0.18, z, ry);
    kit.box(0.7, 0.6, 0.1, '#f4f4f0', x + Math.sin(ry) * -0.9, y + 0.55, z + Math.cos(ry) * -0.9, ry, -0.5);
  }
}

function ritchieFront(ctx) {
  const e = ctx.edge('W'), yaw = Math.atan2(e.nx, e.nz);
  const floor = Math.max(ctx.base, ctx.height(e.mx, e.mz)) + 0.19;
  for (const s of [-4.7, 0, 4.7]) {
    const x = e.mx + s * e.rx, z = e.mz + s * e.rz;
    ctx.kit.box(2.4, 3.1, 0.2, '#f1eee5', x + 0.2 * e.nx, floor + 1.55, z + 0.2 * e.nz, yaw);
    // Fanlights above the three white double doors look out on Route 1.
    ctx.kit.cyl(1.18, 1.18, 0.14, 12, '#667e88', x + 0.22 * e.nx, floor + 3.06, z + 0.22 * e.nz, yaw, Math.PI / 2);
    ctx.kit.box(2.42, 1.2, 0.12, '#f1eee5', x + 0.34 * e.nx, floor + 2.5, z + 0.34 * e.nz, yaw);
  }
  const [cx, cz] = cen(ctx.ring), ridge = ctx.roofAt(cx, cz);
  const corners = [[-2.2,-12], [2.2,-12], [2.2,12], [-2.2,12]].map(([s, o]) => [cx + s * e.rx + o * e.nx, cz + s * e.rz + o * e.nz]);
  ctx.block(corners, { base: ridge - 0.1, low: ridge - 0.3, height: 0.9, wall: '#c9d1cf',
    windows: { type: 'curtain', floorHeight: 0.9 }, roof: { shape: 'gable', pitch: 12, color: '#c9cfcb' } });
}


// stadiumGarage: Stadium Drive Garage (open-deck brick garage). Adds the two-tone parapet round the top deck (brick course
// under a tan precast band), the brick stair towers with a glazed lantern and a teal pyramid roof, and a few light poles.
// feature fields: towers [{ at:[lat,lon], bearing (deg, along the wall), w }], parapet { brick, tan, h }, lampsEvery.
function stadiumGarage(ctx) {
  const f = ctx.feature || {}, { kit, ring } = ctx, deck = ctx.eave, par = f.parapet || {};
  const brick = par.brick || '#9a4b38', tan = par.tan || '#cdbf9f', hb = par.hb ?? 1.0, ht = par.ht ?? 1.4;
  const towers = (f.towers || []).map((t) => { const [x, z] = ctx.toXZ(...t.at), b = (t.bearing * Math.PI) / 180; return { x, z, ax: Math.sin(b), az: -Math.cos(b), w: t.w ?? 7.4, top: t.top ?? 23.5 }; });
  // parapet walls on every outline edge that is not hidden inside a stair tower
  const sgn = sArea(ring) > 0 ? 1 : -1;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length], dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz);
    if (L < 1.6) continue;
    const tx = dx / L, tz = dz / L, mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
    if (towers.some((t) => Math.hypot(mx - t.x, mz - t.z) < t.w * 0.75 + 0.5)) continue;
    let nx = tz, nz = -tx; if (!pipXZ(mx + nx * 0.3, mz + nz * 0.3, ring)) { nx = -nx; nz = -nz; } // nx,nz points inward
    const px = mx + nx * 0.25, pz = mz + nz * 0.25, ry = Math.atan2(nx, nz);
    kit.box(L + 0.1, hb, 0.5, brick, px, deck + hb / 2, pz, ry);
    kit.box(L + 0.1, ht, 0.5, tan, px, deck + hb + ht / 2, pz, ry);
    const q = (d) => [mx + nx * d - tx * (L / 2), mz + nz * d - tz * (L / 2)];
    ctx.addSolid({ ring: [q(0), q(0.5), [q(0.5)[0] + tx * L, q(0.5)[1] + tz * L], [q(0)[0] + tx * L, q(0)[1] + tz * L]], base: deck, top: deck + hb + ht, bottomY: deck - 0.1 });
  }
  // stair towers: brick shaft, glazed lantern, teal pyramid roof
  for (const t of towers) {
    const R = (w) => [[-w / 2, -w / 2], [w / 2, -w / 2], [w / 2, w / 2], [-w / 2, w / 2]].map(([u, v]) => [t.x + u * t.ax - v * t.az, t.z + u * t.az + v * t.ax]);
    const lanternH = 3.2, shaftH = t.top - lanternH - ctx.base;
    ctx.block(R(t.w), { base: ctx.base, low: ctx.base - 0.5, height: shaftH, wall: brick, windows: { type: 'slit', floorHeight: 4.2 }, roof: { shape: 'flat', parapet: 0.05, color: tan } });
    ctx.block(R(t.w - 0.5), { base: ctx.base + shaftH, low: ctx.base + shaftH - 0.2, height: lanternH, wall: '#9fb0b5', windows: { type: 'curtain', floorHeight: 3.2, frame: '#4d5b60', glass: '#a9bcc2' }, roof: { shape: 'hip', pitch: 24, overhang: 0.55, color: '#4a8f8a' } });
    kit.box(t.w + 0.4, 0.3, t.w + 0.4, tan, t.x, ctx.base + shaftH - 0.02, t.z, Math.atan2(t.ax, -t.az));
  }
  // light poles on the top deck, every so often along the middle of the crescent (offset in from the outline)
  const every = f.lampsEvery ?? 22; let acc = every * 0.5;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (L < 6) continue; acc += L;
    if (acc < every) continue; acc = 0;
    const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2; let nx = (c[1] - a[1]) / L, nz = -(c[0] - a[0]) / L;
    if (!pipXZ(mx + nx * 0.3, mz + nz * 0.3, ring)) { nx = -nx; nz = -nz; }
    const x = mx + nx * 6, z = mz + nz * 6; if (!pipXZ(x, z, ring)) continue;
    kit.cyl(0.07, 0.09, 6, 6, '#4a4f54', x, deck + 3, z); kit.box(1.2, 0.18, 0.3, '#4a4f54', x, deck + 6, z, Math.atan2(nx, nz));
    ctx.addCircle(x, z, 0.15, deck + 6, deck);
  }
}

export default { shipleyGrandstand, eppleyPoolDeck, ritchieFront, stadiumGarage };
