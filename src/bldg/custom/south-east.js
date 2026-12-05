// Hand-written builders for the south-east zone, used by specs with features: [{ type: 'custom', name }].
// Each export: (ctx) => void. See src/bldg/README.md for ctx.

function inside(ring, x, z) {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

// Alternating cladding bays (Landmark College Park): on every outer edge at least `minLen` long (default 12 m),
// every other `spacing`-m bay gets a slightly proud panel of `width` m in one of `colors` (cycled), from `y0` above
// the ground to the eave, with a stack of dark windows (two per floor) drawn on it.
// feature fields: spacing, width, depth, colors[], y0, floors, floorHeight, minLen, glass.
function bays(ctx) {
  const f = ctx.feature || {};
  const ring = ctx.ring;
  if (!ring || ring.length < 3) return;
  const k = ctx.kit;
  const sp = f.spacing || 8, w = f.width || sp * 0.9, d = f.depth || 0.25;
  const cols = f.colors && f.colors.length ? f.colors : ['#dadbd7'];
  const glass = f.glass || '#38424d';
  const yb = ctx.base + (f.y0 ?? 4.5), yt = ctx.eave;
  const H = yt - yb;
  if (H <= 1) return;
  const fl = f.floors || Math.max(1, Math.round(H / 3.2)), fh = f.floorHeight || H / fl;
  const minLen = f.minLen || 12;
  let ci = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    if (L < minLen) continue;
    const ux = dx / L, uz = dz / L;
    let nx = -uz, nz = ux;
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if (inside(ring, mx + nx * 0.5, mz + nz * 0.5)) { nx = -nx; nz = -nz; }
    const ry = Math.atan2(nx, nz);
    const n = Math.floor(L / sp);
    if (n < 2) continue;
    const start = (L - n * sp) / 2;
    for (let j = 1; j < n; j += 2) {
      const t = start + (j + 0.5) * sp;
      const px = a[0] + ux * t, pz = a[1] + uz * t;
      const col = cols[ci++ % cols.length];
      k.box(w, H + 0.4, d, col, px + nx * d / 2, yb + H / 2 + 0.2, pz + nz * d / 2, ry);
      const ox = px + nx * (d + 0.03), oz = pz + nz * (d + 0.03);
      for (let q = 0; q < fl; q++) {
        const y = yb + q * fh + fh * 0.55;
        if (y + 0.8 > yt) break;
        for (const s of [-0.25, 0.25]) k.box(w * 0.3, 1.5, 0.06, glass, ox + ux * s * w, y, oz + uz * s * w, ry);
      }
    }
  }
}

export default { bays };
