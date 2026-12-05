// Hand-written builders for the east-campus zone, used by specs with features: [{ type: 'custom', name }].
// Each export: (ctx) => void. See src/bldg/README.md for ctx.

function inside(ring, x, z) {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

// Vertical piers / fins proud of every facade edge at least `minLen` long (default 8 m).
// A.V. Williams: precast concrete strips, each holding a stack of paired windows, on plain brick.
// Zupnik Hall: thin white vertical fins over the curtain wall.
// feature fields: spacing (m), width, depth, color, margin (m kept clear at each edge end, default spacing/2),
// y0 (m above ground where the pier starts, default 0), top (m below the eave where it stops, default 0),
// win: { floors, floorHeight, y0 (first sill above ground), h, w, color, pair (two windows + mullion) }.
function piers(ctx) {
  const f = ctx.feature || {};
  const ring = ctx.ring;
  if (!ring || ring.length < 3) return;
  const k = ctx.kit;
  const sp = f.spacing || 6, w = f.width || 2, d = f.depth || 0.3, col = f.color || ctx.trim || '#cdc4b4';
  const margin = f.margin != null ? f.margin : sp / 2;
  const minLen = f.minLen || 8;
  const yb = ctx.base + (f.y0 || 0), yt = ctx.eave - (f.top || 0);
  const H = yt - yb;
  if (H <= 0.5) return;
  const n0 = ring.length - (ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1] ? 1 : 0);
  for (let i = 0; i < n0; i++) {
    const a = ring[i], b = ring[(i + 1) % n0];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    if (L < minLen) continue;
    const ux = dx / L, uz = dz / L;
    let nx = -uz, nz = ux;
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if (inside(ring, mx + nx * 0.5, mz + nz * 0.5)) { nx = -nx; nz = -nz; }
    const ry = Math.atan2(nx, nz);
    const span = L - 2 * margin;
    const n = span < 0 ? 1 : Math.floor(span / sp) + 1;
    const start = (L - (n - 1) * sp) / 2;
    for (let j = 0; j < n; j++) {
      const t = start + j * sp;
      const px = a[0] + ux * t, pz = a[1] + uz * t;
      k.box(w, H, d, col, px + nx * d / 2, yb + H / 2, pz + nz * d / 2, ry);
      const win = f.win;
      if (!win) continue;
      const fl = win.floors || 1, fh = win.floorHeight || 4, wh = win.h || 1.6, ww = win.w || w * 0.7;
      const gc = win.color || '#3a4148';
      for (let q = 0; q < fl; q++) {
        const y = ctx.base + (win.y0 != null ? win.y0 : 1) + q * fh + wh / 2;
        if (y + wh / 2 > yt) break;
        const ox = px + nx * (d + 0.03), oz = pz + nz * (d + 0.03);
        k.box(ww, wh, 0.06, gc, ox, y, oz, ry);
        if (win.pair) k.box(0.18, wh, 0.1, col, ox + nx * 0.02, y, oz + nz * 0.02, ry);
      }
    }
  }
}

// Rooftop boxes (mechanical penthouses) sitting on the eave.
// feature fields: boxes: [[x, z, w (along x before rotation), d, h, hex, ryDeg?], ...] in game metres.
function roofBoxes(ctx) {
  const f = ctx.feature || {};
  const k = ctx.kit;
  for (const bx of f.boxes || []) {
    const [x, z, w, d, h, hex, ryDeg] = bx;
    const y = ctx.eave;
    k.box(w, h, d, hex || '#d8d1c3', x, y + h / 2, z, ((ryDeg || 0) * Math.PI) / 180);
    k.box(w + 0.3, 0.35, d + 0.3, '#bdb6a8', x, y + h + 0.17, z, ((ryDeg || 0) * Math.PI) / 180);
    // The tall north mechanical room at AVW has banks of intake louvers
    // divided by light precast uprights along its east face.
    if (f.louveredNorth && bx === f.boxes[0]) {
      for (let bay = -2; bay <= 2; bay++) {
        k.box(0.12, h * 0.55, 4.2, '#737e7f', x + w / 2, y + h * 0.5, z + bay * 5.3);
        for (let row = 0; row < 5; row++)
          k.box(0.2, 0.1, 4.3, '#c3c4b9', x + w / 2 + 0.04, y + h * 0.28 + row * 0.55, z + bay * 5.3);
      }
    }
  }
}

function csicEntry({ edge, kit, base, feature }) {
  const e = edge(feature.edge), [cx, cz] = e.at(0.5), rotation = Math.atan2(e.nx, e.nz);
  const box = (s, y, out, w, h, d, color) =>
    kit.box(w, h, d, color, cx + s * e.rx + out * e.nx, base + y,
      cz + s * e.rz + out * e.nz, rotation);
  box(0, 8.8, 0.13, 6.4, 10.6, 0.18, '#8cabb4');
  for (const s of [-3.1, -1.55, 0, 1.55, 3.1]) box(s, 8.8, 0.25, 0.16, 10.7, 0.14, '#c7ccc9');
  for (const y of [4.6, 7.2, 9.8, 12.4, 14.1]) box(0, y, 0.26, 6.4, 0.12, 0.15, '#c7ccc9');
  for (const side of [-1, 1]) box(side * 3.7, 2.3, 0.5, 0.8, 4.6, 1.15, '#cec6b5');
  box(0, 4.8, 0.56, 8.25, 0.7, 1.3, '#dcd4c3');
}

function zupnikCrown({ edge, kit, base }) {
  for (const dir of ['N', 'S', 'E', 'W']) {
    const e = edge(dir, 1), rotation = Math.atan2(e.nx, e.nz);
    if (e.L < 9) continue;
    for (let row = 0; row < 8; row++) kit.box(e.L - 0.6, 0.19, 0.25, '#ac7450',
      e.mx + e.nx * 0.15, base + 23.4 + row * 0.68, e.mz + e.nz * 0.15, rotation);
  }
}

export default { piers, roofBoxes, csicEntry, zupnikCrown };
