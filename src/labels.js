// Building name labels: every named building gets a sphere around it (centred on the middle of the building, its radius
// the building's half-size plus MARGIN), so you see its name walking past, riding by or flying over on the jetpack.
// Of the spheres you're in, the label goes to the building whose outline is nearest (one at a time). The current one
// holds until you leave its sphere (with a little slack) or another building is clearly nearer, so it doesn't flicker.
// main.js shows the name in the place banner (ui.banner), like the names at the doors of Stamp and Iribe.
import { decodeRing } from './data.js';
import { doorName } from './doors.js';

export const LABELS = { MARGIN: 20, SLACK: 1.15, SWITCH: 4, CELL: 100 };

export function makeBuildingLabels(world) {
  const list = [], grid = new Map();
  for (const b of world.buildings || []) {
    if (!b.n) continue;
    const r = decodeRing(b.p); if (r.length < 3) continue;
    let cx = 0, cz = 0; for (const [x, z] of r) { cx += x / r.length; cz += z / r.length; }
    const half = Math.max(...r.map(([x, z]) => Math.hypot(x - cx, z - cz))), h = (b.h || 0) / 10, base = (b.b || 0) / 100;
    const s = { n: doorName(b.n) || b.n, r, cx, cz, cy: base + h / 2, top: base + h, R: Math.hypot(half, h / 2) + LABELS.MARGIN };
    list.push(s);
    // every grid cell the sphere touches, so a lookup only checks the buildings around you
    const c0x = Math.floor((cx - s.R) / LABELS.CELL), c1x = Math.floor((cx + s.R) / LABELS.CELL), c0z = Math.floor((cz - s.R) / LABELS.CELL), c1z = Math.floor((cz + s.R) / LABELS.CELL);
    for (let i = c0x; i <= c1x; i++) for (let j = c0z; j <= c1z; j++) { const k = i + ',' + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s); }
  }
  const sphere = (s, x, y, z) => Math.hypot(x - s.cx, y - s.cy, z - s.cz);
  // how far you are from the building itself: 0 inside its outline and below its roof
  function gap(s, x, y, z) {
    const flat = inRing(s.r, x, z) ? 0 : ringDist(s.r, x, z);
    return Math.hypot(flat, Math.max(0, y - s.top));
  }
  let cur = null;
  // the building to label at (x, y, z), or null
  function at(x, y, z) {
    const near = grid.get(Math.floor(x / LABELS.CELL) + ',' + Math.floor(z / LABELS.CELL)) || [];
    let best = null, bd = Infinity;
    for (const s of near) { if (sphere(s, x, y, z) > s.R) continue; const d = gap(s, x, y, z); if (d < bd) { bd = d; best = s; } }
    if (cur && sphere(cur, x, y, z) <= cur.R * LABELS.SLACK && (!best || best === cur || gap(cur, x, y, z) - bd < LABELS.SWITCH)) return cur;
    cur = best;
    return cur;
  }
  return { at, list, reset() { cur = null; } };
}

function inRing(r, x, z) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; }
function ringDist(r, x, z) { let m = Infinity; for (let i = 0; i < r.length; i++) { const [ax, az] = r[i], [bx, bz] = r[(i + 1) % r.length], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return m; }
