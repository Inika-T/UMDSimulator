// Hand-written builders for the mckeldin-mall zone, used by specs with features: [{ type: 'custom', name }].
// Each export: (ctx) => void. See src/bldg/index.js for ctx.
import { ESJ_WEST } from '../../grades.js';

// axis-aligned box from x0..x1, y0..y1, z0..z1 (game metres)
const abox = (kit, x0, x1, y0, y1, z0, z1, hex) => kit.box(x1 - x0, y1 - y0, z1 - z0, hex, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0);
const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

// Facade coordinates are metres along the wall and metres out towards the viewer.
function facade(ctx, e, at = 0.5) {
  const [cx, cz] = e.at(at), yaw = Math.atan2(e.nx, e.nz);
  const point = (s, out) => [cx + s * e.rx + out * e.nx, cz + s * e.rz + out * e.nz];
  function box(s, y, out, w, h, d, color) {
    const [x, z] = point(s, out);
    ctx.kit.box(w, h, d, color, x, y, z, yaw);
  }
  function disc(s, y, out, radius, color, half = false) {
    const [x, z] = point(s, out);
    const geo = new ctx.THREE.CircleGeometry(radius, 16, 0, half ? Math.PI : 2 * Math.PI);
    ctx.kit.add(geo, color, ctx.mat(x, y, z, yaw));
  }
  return { point, box, disc };
}

function roundWindow(face, y, out, radius, half = false) {
  face.disc(0, y, out, radius, '#f5f0e6', half);
  face.disc(0, y, out + 0.025, radius * 0.78, '#445563', half);
  const h = radius * 0.76;
  face.box(0, half ? y + h / 2 : y, out + 0.05, 0.055, half ? h : 2 * h, 0.04, '#e9e5da');
  face.box(0, half ? y + h * 0.35 : y, out + 0.05, h * 1.7, 0.055, 0.04, '#e9e5da');
}

export default {
  chapelSteeple(ctx) {
    const { kit, base, feature } = ctx, [x, z] = feature.at;
    const white = '#f5f1e6', shade = '#d2cdc0', dark = '#44505a';
    // Heights are measured from the building datum so the clock stage clears the nave ridge.
    function square(width, bottom, top, color) {
      kit.box(width, top - bottom, width, color, x, base + (bottom + top) / 2, z);
    }
    square(6.4, 10.5, 18.8, ctx.wall);
    square(6.9, 18.8, 19.25, white);
    square(5.55, 19.25, 22.65, white);
    square(5.85, 22.65, 23.0, shade);
    square(4.65, 23, 27.9, white);
    square(4.98, 27.9, 28.35, white);
    for (let side = 0; side < 4; side++) {
      const a = side * Math.PI / 2, nx = Math.sin(a), nz = Math.cos(a);
      const f = facade(ctx, { at: () => [x, z], nx, nz, rx: -nz, rz: nx });
      f.disc(0, base + 20.95, 2.80, 0.99, dark);
      f.disc(0, base + 20.95, 2.83, 0.76, white);
      f.box(0, base + 21.17, 2.86, 0.09, 0.54, 0.04, dark);
      f.box(0.20, base + 20.95, 2.86, 0.42, 0.09, 0.04, dark);
      f.box(0, base + 25.25, 2.34, 2.15, 3.9, 0.09, shade);
      for (let louver = 0; louver < 8; louver++) {
        f.box(0, base + 23.68 + louver * 0.42, 2.41, 1.93, 0.14, 0.12, '#888d87');
      }
      for (const s of [-1.7, 1.7]) f.box(s, base + 25.45, 2.38, 0.27, 4.5, 0.27, white);
    }
    // The octagonal lantern has glazed openings between the white corner piers.
    kit.cyl(2.15, 2.4, 0.75, 8, white, x, base + 28.72, z, Math.PI / 8);
    kit.cyl(1.2, 1.2, 4.5, 8, '#677886', x, base + 31.15, z, Math.PI / 8);
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) * Math.PI / 4;
      kit.cyl(0.14, 0.16, 4.55, 8, white, x + 1.3 * Math.sin(a), base + 31.15, z + 1.3 * Math.cos(a));
    }
    kit.cyl(1.5, 1.65, 0.52, 8, white, x, base + 33.64, z, Math.PI / 8);
    kit.cyl(1.25, 1.5, 1.0, 8, shade, x, base + 34.4, z, Math.PI / 8);
    kit.cyl(0.85, 1.4, 2.0, 8, '#646866', x, base + 35.9, z, Math.PI / 8);
    kit.cyl(0.06, 0.85, 14.5, 8, '#575f60', x, base + 44.15, z, Math.PI / 8);
    kit.sphere(0.24, '#776c51', x, base + 51.55, z);
    kit.cyl(0.025, 0.055, 0.80, 6, dark, x, base + 52.05, z);
    ctx.addSolid({ ring: rect(x - 3.2, x + 3.2, z - 3.2, z + 3.2), base: base + 10.5, top: base + 19.25, bottomY: base + 10.5 });
    ctx.addCircle(x, z, 1.9, base + 34.9, base + 19.25);
  },

  // Lettering and windows sit on the actual portico front, including its rise above sloping ground.
  porticoFront(ctx) {
    const f = ctx.feature, p = ctx.spec.features.find(v => v.type === 'portico' && v.edge === f.edge);
    const e = ctx.edge(p.edge, p.part), face = facade(ctx, e, p.at);
    const frontGround = ctx.height(...face.point(0, p.depth + p.steps * 0.34 + (p.landing || 0) + 0.6));
    const floor = Math.max(ctx.base, ctx.height(...face.point(0, 0.4)), frontGround) + p.steps * 0.17;
    const top = floor + p.height, depth = p.depth + 0.27;
    const width = Math.min(p.width, e.L + 2);
    if (f.backing) {
      const panelHeight = f.backingHeight || p.height;
      face.box(0, floor + panelHeight / 2, 0.11, width - 0.5, panelHeight, 0.22, f.backing);
      for (const s of [-width * 0.31, 0, width * 0.31]) {
        for (const y of [floor + 1.6, top - 2.15]) {
          face.box(s, y, 0.24, 1.65, 2.5, 0.08, '#d4ccbc');
          face.box(s, y, 0.30, 1.40, 2.22, 0.06, '#56616a');
          face.box(s, y, 0.35, 0.06, 2.22, 0.04, '#eee9de');
          face.box(s, y, 0.35, 1.40, 0.08, 0.04, '#eee9de');
        }
      }
    }
    const doors = f.doors || 1;
    for (let i = 0; i < doors; i++) {
      const s = (i - (doors - 1) / 2) * width * 0.31;
      face.box(s, floor + 1.52, 0.39, 2.12, 3.04, 0.18, '#d3caba');
      face.box(s, floor + 1.36, 0.50, 1.69, 2.72, 0.08, '#eee8dc');
      face.box(s, floor + 1.35, 0.56, 0.045, 2.7, 0.04, '#a09d93');
      face.box(s, floor + 3.04, 0.49, 2.45, 0.22, 0.30, ctx.trim);
      if (f.backing) {
        for (const side of [-1, 1]) {
          face.box(s + side * 0.38, floor + 1.75, 0.57, 0.52, 0.86, 0.05, '#586570');
          face.box(s + side * 0.38, floor + 1.75, 0.61, 0.52, 0.05, 0.04, ctx.trim);
          face.box(s + side * 0.38, floor + 1.75, 0.61, 0.045, 0.86, 0.04, ctx.trim);
        }
        face.box(s, floor + 2.82, 0.60, 1.55, 0.22, 0.05, '#626e75');
      }
    }
    if (f.inscription) ctx.sign(f.inscription, p.edge, { part: p.part, at: p.at, y: top - ctx.base + 0.48, offset: depth - 0.08, width: Math.min(width * 0.89, f.inscription.length * 0.35), color: '#554e46' });
    if (f.light) {
      const half = f.light === 'fan';
      roundWindow(face, top + 0.90 + width * (half ? 0.039 : 0.062), depth + 0.03, width * (half ? 0.082 : 0.052), half);
    }
    if (f.cartouche) {
      // Shallow ochre scrolls either side of Miller's round pediment light.
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const s = side * width * (0.082 + 0.031 * i);
          face.box(s, top + 1.72 + 0.22 * Math.cos(i * Math.PI / 2), depth + 0.055, width * 0.038, 0.22, 0.09, '#beab83');
        }
      }
    }
    if (f.wingWall) {
      const out = depth + p.steps * 0.34, span = f.wingWall;
      for (const side of [-1, 1]) {
        const s = side * (width / 2 + 0.8 + span / 2), grade = ctx.height(...face.point(s, out));
        face.box(s, grade + 0.39, out, span, 1.18, 0.52, f.wingWallColor || ctx.wall);
        face.box(s, grade + 0.99, out, span + 0.14, 0.13, 0.65, '#cfc5b0');
        const left = s - span / 2, right = s + span / 2;
        ctx.addSolid({ ring: [face.point(left, out - 0.26), face.point(left, out + 0.26), face.point(right, out + 0.26), face.point(right, out - 0.26)], base: grade - 0.20, top: grade + 1.055, bottomY: grade - 0.2 });
      }
    }
  },

  raisedPortico(ctx) {
    const f = ctx.feature, arcade = ctx.spec.features.find(v => v.type === 'arcade');
    const e = ctx.edge(arcade.edge, arcade.part), face = facade(ctx, e);
    const floor = Math.max(ctx.base, ctx.height(...face.point(0, arcade.depth))) + arcade.height + 1.25;
    const w = arcade.width, d = arcade.depth, top = floor + 7.4;
    const threshold = floor - arcade.height - 1.25;
    for (const bay of [-1, 0, 1]) {
      const s = bay * w / 3;
      if (bay !== 0) { face.box(s, threshold + 1.5, 0.12, 1.3, 1.5, 0.12, '#454c4e'); continue; }
      face.box(s, threshold + 1.42, 0.10, 1.88, 2.84, 0.20, '#cdc5b6');
      face.box(s, threshold + 1.35, 0.22, 1.62, 2.70, 0.08, '#454c4e');
      for (const side of [-1, 1]) {
        face.box(s + side * 0.40, threshold + 1.73, 0.28, 0.65, 1.35, 0.045, '#617078');
      }
      face.box(s, threshold + 1.35, 0.31, 0.055, 2.70, 0.04, '#9b9d96');
    }
    for (let i = 0; i < 4; i++) {
      const [x, z] = face.point((w - 1.0) * (i / 3 - 0.5), d - 0.42);
      ctx.kit.cyl(0.40, 0.48, 7.4, 10, ctx.trim, x, (floor + top) / 2, z);
      ctx.kit.cyl(0.58, 0.60, 0.28, 10, ctx.trim, x, floor + 0.14, z);
      ctx.kit.box(1.14, 0.25, 1.14, ctx.trim, x, top - 0.12, z);
      ctx.addCircle(x, z, 0.48, top, floor);
    }
    // brick recess behind the columns with a balcony rail at the upper floor
    face.box(0, (floor + top) / 2, 0.06, w - 1, 7.4, 0.12, ctx.wall);
    face.box(0, floor + 1.0, d - 0.42, w - 1, 0.08, 0.1, ctx.trim);
    face.box(0, floor + 0.55, d - 0.42, w - 1, 0.08, 0.1, ctx.trim);
    face.box(0, top + 0.35, d / 2, w + 0.5, 0.7, d + 0.32, ctx.trim);
    const gable = new ctx.THREE.Shape();
    gable.moveTo(-w / 2, 0); gable.lineTo(w / 2, 0); gable.lineTo(0, w * 0.21); gable.closePath();
    const [x, z] = face.point(0, 0);
    ctx.kit.add(new ctx.THREE.ExtrudeGeometry(gable, { depth: d + 0.13, bevelEnabled: false }), ctx.trim,
      ctx.mat(x, top + 0.70, z, Math.atan2(e.nx, e.nz)));
    const front = [face.point(-w / 2, 0), face.point(w / 2, 0), face.point(w / 2, d), face.point(-w / 2, d)];
    ctx.addSolid({ ring: front, base: top, top: top + 0.8, bottomY: top });
    ctx.sign(f.inscription, arcade.edge, { part: arcade.part, y: top - ctx.base + 0.42, offset: d + 0.12, width: w * 0.82, color: '#554e46' });
  },

  pattersonLantern(ctx) {
    const { kit, feature } = ctx, [x, z] = feature.at, floor = ctx.roofAt(x, z);
    const white = '#eeeae1';
    kit.box(11.5, 0.32, 5.8, white, x, floor + 0.14, z);
    for (const side of [-1, 1]) {
      kit.box(11.6, 0.15, 0.19, white, x, floor + 0.97, z + side * 2.80);
      kit.box(0.19, 0.15, 5.8, white, x + side * 5.65, floor + 0.97, z);
      for (let i = -5; i <= 5; i++) kit.box(0.12, 0.77, 0.12, white, x + i, floor + 0.59, z + side * 2.80);
      for (let i = -2; i <= 2; i++) kit.box(0.12, 0.77, 0.12, white, x + side * 5.65, floor + 0.59, z + i);
    }
    kit.box(4.4, 1.6, 4.4, white, x, floor + 1.03, z);
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      kit.cyl(0.17, 0.23, 3.1, 8, white, x + 1.75 * Math.cos(angle), floor + 3.36, z + 1.75 * Math.sin(angle));
    }
    kit.cyl(2.05, 2.24, 0.42, 8, white, x, floor + 5.09, z);
    kit.add(new ctx.THREE.SphereGeometry(2.02, 12, 5, 0, 2 * Math.PI, 0, Math.PI / 2), '#dddfd8', ctx.mat(x, floor + 5.26, z));
    kit.cyl(0.04, 0.12, 1.45, 6, '#626665', x, floor + 7.96, z);
    ctx.addCircle(x, z, 2.2, floor + 7.3, floor);
  },

  pattersonChimneys(ctx) {
    const { kit, feature: f } = ctx, brick = '#8a4a37', cap = '#d8d2c4';
    for (const edge of ['W', 'E']) {
      const e = ctx.edge(edge, f.part), [ex, ez] = e.at(0.5), x = ex - e.nx * 2.2, z = ez - e.nz * 2.2;
      const y0 = ctx.eave - 1, y1 = ctx.eave + 6.2;
      for (const dz of [-1.3, 1.3]) {
        kit.box(1.4, y1 - y0, 1.4, brick, x, (y0 + y1) / 2, z + dz);
        kit.box(1.7, 0.2, 1.7, cap, x, y1 + 0.1, z + dz);
      }
    }
  },

  entranceOculus(ctx) {
    const { feature: f } = ctx, face = facade(ctx, ctx.edge(f.edge));
    roundWindow(face, ctx.eave + 0.79, f.depth + 0.05, 0.57);
  },

  worcesterStair(ctx) {
    const f = ctx.feature, face = facade(ctx, ctx.edge(f.edge), f.at), width = 3.8, depth = 2.45, count = 13, tread = 0.34;
    const ground = ctx.height(...face.point(0, depth)), top = ground + 2.38, bottom = ground - 0.65;
    function treadBlock(s, w, y) {
      face.box(s, (bottom + y) / 2, depth / 2, w, y - bottom, depth, ctx.wall);
      face.box(s, y - 0.05, depth / 2, w, 0.1, depth + 0.08, '#d1c6b3');
      ctx.addSolid({ ring: [face.point(s - w / 2, 0), face.point(s + w / 2, 0), face.point(s + w / 2, depth), face.point(s - w / 2, depth)], base: bottom, top: y, bottomY: bottom });
    }
    treadBlock(0, width, top);
    for (const side of [-1, 1]) {
      const foot = ctx.height(...face.point(side * (width / 2 + count * tread), depth / 2));
      for (let i = 0; i < count; i++) {
        const s = side * (width / 2 + (i + 0.5) * tread);
        const y = top + (foot - top) * (i + 1) / count;
        treadBlock(s, tread, y);
        if (i % 3 === 0) face.box(s, y + 0.42, depth, 0.06, 0.84, 0.06, '#443e38');
      }
      const start = face.point(side * width / 2, depth), end = face.point(side * (width / 2 + count * tread), depth);
      const a = new ctx.THREE.Vector3(start[0], top + 0.85, start[1]), b = new ctx.THREE.Vector3(end[0], foot + 0.85, end[1]);
      const dir = b.clone().sub(a), center = a.clone().lerp(b, 0.5);
      const bar = new ctx.THREE.CylinderGeometry(0.045, 0.045, dir.length(), 6);
      bar.applyQuaternion(new ctx.THREE.Quaternion().setFromUnitVectors(new ctx.THREE.Vector3(0, 1, 0), dir.normalize()));
      ctx.kit.add(bar, '#443e38', ctx.mat(center.x, center.y, center.z));
    }
    for (const [y, out] of [[ground, depth + 0.06], [top, 0.14]]) {
      face.box(0, y + 1.15, out, 1.75, 2.3, 0.15, '#f3eee2');
      face.box(0, y + 1.18, out + 0.10, 1.32, 2.21, 0.08, '#adafa8');
      face.box(0, y + 2.03, out + 0.15, 1.04, 0.37, 0.06, '#65737a');
      face.box(0, y + 1.0, out + 0.16, 0.04, 1.88, 0.06, '#e2ddd0');
    }
    face.box(0, top + 2.47, 0.19, 2.24, 0.20, 0.32, ctx.trim);
    for (const side of [-1, 1]) face.disc(0.50 * side, top + 2.64, 0.36, 0.23, ctx.trim);
    roundWindow(face, top + 3.25, 0.14, 0.57);
    ctx.sign('WORCESTER HALL', f.edge, { at: f.at, y: top - ctx.base + 2.47, width: 1.55, offset: 0.31, color: '#494641' });
  },

  marshallScreens(ctx) {
    // Long lawn elevations meet at a shallow angle. Each run follows its own facade normal.
    for (const dir of ['facing:250,145']) {
      const e = ctx.edge(dir), face = facade(ctx, e), bays = Math.max(2, Math.round(e.L / 3.8));
      for (let i = 0; i <= bays; i++) {
        const s = e.L * (i / bays - 0.5);
        face.box(s, ctx.base + 11.2, 0.23, 0.23, 11.1, 0.55, '#eeede5');
        if (s < e.L * -0.15) { if (i % 2 === 0) face.box(s, ctx.base + 2.65, 0.14, 1.12, 5.3, 0.36, '#a95e47'); }
        else face.box(s, ctx.base + 2.25, 0.2, 0.3, 4.5, 0.3, '#f4f3ec');
      }
      face.box(0, ctx.base + 5.55, 0.17, e.L, 0.4, 0.48, '#dedfd8');
    }
    const west = ctx.edge('facing:216,109'), face = facade(ctx, west);
    const w = west.L, canopy = ctx.eave - 0.6; // pergola sits on the glass box top (about 13.4 m), not above the 16.3 m east block
    for (let i = 0; i < 5; i++) face.box(w * (i / 4 - 0.5), ctx.eave - 1.8, 0.2, 0.18, 2.2, 0.24, '#f1f0e8');
    face.box(0, canopy, -1.25, w + 1.5, 0.23, 4.8, '#f1f0e8');
  },
  esjWest(ctx) {
    const { kit, addSolid, addSurface } = ctx;
    const { facade: fx, west, north, portalNorth, southEdge, courtEnd, upper, lower, stairWidth } = ESJ_WEST;
    const stone = '#e6e2d9', paving = '#cfcac0', panel = '#a9adb0', steel = '#929a9d';
    const frame = '#ecebe6', glass = '#79939b', doorGlass = '#455c64';
    const box = (...args) => abox(kit, ...args);
    function solid(x0, x1, z0, z1, base, top) {
      addSolid({ ring: rect(x0, x1, z0, z1), base, bottomY: base, top });
    }

    // The plaza is one continuous slab from the brick gable to the portal doors.
    // Its exposed south face retains the sunken court, with a panel guard on top.
    const footing = lower - 0.65;
    box(west, fx, footing, upper - 0.22, north, southEdge, '#bcb5a8');
    box(west, fx, upper - 0.22, upper, north, southEdge, paving);
    solid(west, fx, north, southEdge, footing, upper);
    const stairInside = west + stairWidth, guardZ = southEdge - 0.12;
    const panels = Math.ceil((fx - stairInside) / 1.45);
    for (let i = 0; i < panels; i++) {
      const w = (fx - stairInside) / panels, x = stairInside + i * w;
      box(x, x + w - 0.018, upper + 0.04, upper + 1.09, guardZ - 0.055, guardZ + 0.055, panel);
    }
    box(stairInside, fx, upper + 1.09, upper + 1.13, guardZ - 0.075, guardZ + 0.075, steel);
    solid(stairInside, fx, guardZ - 0.055, guardZ + 0.055, upper, upper + 1.13);

    // The upper doors occupy the three deeply recessed glazed bays of the limestone portal.
    const pierTop = upper + 9.2, attic = pierTop + 2.6, pier = 1.1;
    const spacing = (southEdge - portalNorth - pier) / 3;
    function doubleDoor(x, z, floor, width, interiorFloor) {
      ctx.addDoor(x, z, -1, 0, floor, width, interiorFloor);
      box(x - 0.08, x, floor, floor + 2.35, z - width / 2, z + width / 2, frame);
      for (const side of [-1, 1]) {
        const center = z + side * width / 4;
        box(x - 0.1, x - 0.08, floor + 0.15, floor + 2.25, center - width / 4 + 0.055, center + width / 4 - 0.055, doorGlass);
        const handle = z + side * 0.14;
        box(x - 0.16, x - 0.1, floor + 0.88, floor + 1.27, handle - 0.023, handle + 0.023, frame);
      }
    }
    for (let i = 0; i <= 3; i++) {
      const z = portalNorth + i * spacing;
      box(fx - 1.2, fx, upper, pierTop, z, z + pier, stone);
      solid(fx - 1.2, fx, z, z + pier, upper, pierTop);
      if (i === 3) break;
      const left = z + pier, right = z + spacing, center = (left + right) / 2;
      box(fx - 0.3, fx, upper, pierTop, left, right, glass);
      box(fx - 0.35, fx - 0.3, upper, pierTop, center - 0.045, center + 0.045, frame);
      for (const y of [2.5, 4.8, 6.05]) box(fx - 0.36, fx - 0.3, upper + y, upper + y + 0.1, left, right, frame);
      doubleDoor(fx - 0.37, center, upper, 1.85);
    }
    box(fx - 1.35, fx, pierTop, attic, portalNorth - 0.1, southEdge + 0.1, stone);
    box(fx - 1.45, fx, attic - 0.15, attic, portalNorth - 0.16, southEdge + 0.16, frame);

    // The ground-level doors open from the glass atrium onto their own paved court.
    box(west, fx, footing, lower, southEdge, courtEnd, paving);
    addSurface({ bb: [west, southEdge, fx, courtEnd], at: () => lower });
    const atriumEnd = -121.2, front = fx - 1.65, sill = lower + 6.25;
    box(front, fx, lower, sill, southEdge + 0.1, atriumEnd, glass);
    solid(front, fx, southEdge + 0.1, atriumEnd, lower, sill);
    const bay = (atriumEnd - southEdge - 0.1) / 4;
    for (let i = 0; i <= 4; i++) {
      const z = southEdge + 0.1 + i * bay;
      box(front - 0.07, front, lower, sill, z - 0.045, z + 0.045, '#64767b');
    }
    for (const y of [lower + 2.6, upper, sill - 0.12]) box(front - 0.08, front, y, y + 0.1, southEdge, atriumEnd, steel);
    box(front - 0.28, fx, sill, sill + 0.14, southEdge, atriumEnd, '#a2b4b0');
    doubleDoor(front - 0.09, southEdge + 0.1 + bay * 1.5, lower, 2.05, 'esj-ground');

    // The level walk reaches the plaza from the west. At the west end of the guard a flight leaves the walk's south
    // edge going south, turns on a square landing, and then runs west down to a paved apron in the cut ground.
    // Collision samples the very same tread heights that are drawn.
    const total = (upper - lower), n1 = ESJ_WEST.stairDown1, n2 = ESJ_WEST.stairDown2, tread = ESJ_WEST.stairTread;
    const rise = total / (n1 + 1 + n2), landZ = southEdge + n1 * tread, landZ1 = landZ + stairWidth;
    const landY = upper - (n1 + 1) * rise, apronX = west - n2 * tread;
    for (let i = 0; i < n1; i++) {
      const z = southEdge + i * tread, y = upper - (i + 1) * rise;
      box(west, stairInside, footing, y, z, z + tread, paving);
      box(west, stairInside, y - 0.04, y, z + tread - 0.045, z + tread + 0.008, stone);
    }
    box(west, stairInside, footing, landY, landZ, landZ1, paving);
    solid(west, stairInside, landZ, landZ1, footing, landY);
    for (let j = 0; j < n2; j++) {
      const x1 = west - j * tread, y = landY - (j + 1) * rise;
      box(x1 - tread, x1, footing, y, landZ, landZ1, paving);
      box(x1 - tread - 0.008, x1 - tread + 0.045, y - 0.04, y, landZ, landZ1, stone);
    }
    // apron at the court level, west of the foot and south of the landing
    box(ESJ_WEST.apronWest, apronX, footing, lower, landZ, courtEnd, paving);
    box(apronX, west, footing, lower, landZ1, courtEnd, paving);
    addSurface({ bb: [ESJ_WEST.apronWest, landZ, apronX, courtEnd], at: () => lower });
    addSurface({ bb: [apronX, landZ1, west, courtEnd], at: () => lower });
    addSurface({ bb: [west, southEdge, stairInside, landZ], at: (x, z) =>
      Math.max(lower, upper - (Math.floor((z - southEdge) / tread) + 1) * rise) });
    addSurface({ bb: [west, landZ, stairInside, landZ1], at: () => landY });
    addSurface({ bb: [apronX, landZ, west, landZ1], at: (x) =>
      Math.max(lower, landY - (Math.floor((west - x) / tread) + 1) * rise) });
    // open metal rails (three bars and posts) along a descending line from (x0,z0,y0) to (x1,z1,y1)
    function rail(x0, z0, x1, z1, y0, y1) {
      const len = Math.hypot(x1 - x0, z1 - z0), drop = y0 - y1, yaw = Math.atan2(x1 - x0, z1 - z0);
      for (const offset of [0.38, 0.76, 1.04])
        kit.box(0.055, 0.055, Math.hypot(len, drop), steel, (x0 + x1) / 2, (y0 + y1) / 2 + offset, (z0 + z1) / 2, yaw, Math.atan2(drop, len));
      const spans = Math.max(1, Math.round(len / 1.3));
      for (let i = 0; i <= spans; i++) {
        const t = i / spans, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = y0 - drop * t;
        box(x - 0.036, x + 0.036, y - rise, y + 1.06, z - 0.036, z + 0.036, steel);
      }
      const xa = Math.min(x0, x1) - 0.04, xb = Math.max(x0, x1) + 0.04, za = Math.min(z0, z1) - 0.04, zb = Math.max(z0, z1) + 0.04;
      solid(xa, xb, za, zb, footing, Math.max(y0, y1) + 1.06);
    }
    const eastX = stairInside - 0.09, westX = west + 0.09, northZ = landZ + 0.09, southZ = landZ1 - 0.09;
    rail(westX, southEdge, westX, landZ, upper, upper - n1 * rise);
    rail(eastX, southEdge, eastX, landZ, upper, upper - n1 * rise);
    rail(eastX, landZ, eastX, landZ1, landY, landY);
    rail(westX, southZ, eastX, southZ, landY, landY);
    rail(west, northZ, apronX, northZ, landY, lower);
    rail(west, southZ, apronX, southZ, landY, lower);
  },
};
