// Hand-written builders for the north-campus-east zone, used by specs with features: [{ type: 'custom', name }].
// Each export: (ctx) => void. See src/bldg/README.md for ctx.
import { HERITAGE } from '../../grades.js';

// Kim Engineering Building: the four-storey glazed rotunda on the plaza at the south-west of the courtyard.
// feature fields: at [x, z] (game metres), radius, height.
function kimRotunda(ctx) {
  const f = ctx.feature || {};
  const [x, z] = Array.isArray(f.at) ? f.at : [339, -548];
  const r = f.radius || 8.5, h = f.height || 19;
  const y0 = ctx.base;
  const k = ctx.kit;
  const white = '#ebe7dd', glass = '#3d4a52';
  // plinth, glass drum, white piers, floor bands, cornice and a low flat cap
  k.cyl(r + 0.3, r + 0.3, 0.9, 20, '#c9c0b0', x, y0 + 0.45, z);
  k.cyl(r - 0.2, r - 0.2, h - 2.2, 20, glass, x, y0 + 0.9 + (h - 2.2) / 2, z);
  const piers = 16;
  for (let i = 0; i < piers; i++) {
    const a = (i / piers) * Math.PI * 2;
    k.box(0.55, h - 2.2, 0.55, white, x + Math.sin(a) * r, y0 + 0.9 + (h - 2.2) / 2, z + Math.cos(a) * r, a);
  }
  for (let fl = 1; fl < 4; fl++) k.cyl(r + 0.05, r + 0.05, 0.45, 20, white, x, y0 + 0.9 + fl * ((h - 2.2) / 4), z);
  k.cyl(r + 0.6, r + 0.6, 1.3, 20, white, x, y0 + h - 0.65, z);
  k.cyl(r - 0.4, r - 0.4, 0.5, 20, '#9a9ea3', x, y0 + h + 0.25, z);
  if (ctx.addCircle) ctx.addCircle(x, z, r + 0.3, y0 + h, y0);
}

// Heritage Community stair between Yahentamitsi and Johnson-Whittle (see src/grades.js, which cuts the walk down to
// street level): brick retaining blocks with a stone cap fill the walk on both sides of the flight, level with the
// plaza, and run north to the first terrain grid row so the plaza edge is crisp. The flight itself is the spec's
// `stairs` feature. Both blocks can be walked on.
function heritageStair(ctx) {
  const H = HERITAGE, k = ctx.kit, brick = '#a04a34', cap = '#cfc8bb';
  const z0 = H.zFoot, z1 = H.zCover - 0.3, zc = (z0 + z1) / 2, d = z0 - z1, base = H.L1 - 0.8;
  const sides = [[H.x0, H.stairX - H.stairW / 2], [H.stairX + H.stairW / 2, H.x1]];
  for (const [a, b] of sides) {
    const w = b - a, xc = (a + b) / 2;
    k.box(w, H.U - 0.1 - base, d, brick, xc, (H.U - 0.1 + base) / 2, zc);
    k.box(w + 0.1, 0.12, d + 0.15, cap, xc, H.U - 0.04, zc); // stone cap along the plaza edge
    ctx.addSolid({ ring: [[a, z1], [b, z1], [b, z0], [a, z0]], holes: [], base, top: H.U, bottomY: base - 1, name: 'Heritage stair wall' });
  }
}

export default { kimRotunda, heritageStair };
