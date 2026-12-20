// Hand-written builders for the mckeldin-mall zone, used by specs with features: [{ type: 'custom', name }].
// Each export: (ctx) => void. See src/bldg/index.js for ctx.
import { ESJ_WEST, ESJ_NORTH, ESJ_LOT } from '../../grades.js';
import { addCar } from '../../traffic.js';
import { SINK } from '../../walks.js';
import { PAL } from '../../gfx.js';
import { stepFoot } from '../../mall-plan.js';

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
    const frontGround = stepFoot(ctx.height, (s) => face.point(s, p.depth + p.steps * 0.34 + (p.landing || 0) + 0.6), (Math.min(p.width, e.L + 2) + 0.8) / 2);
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
  // Campus Drive: the ground floor disappears into the hill. The upper
  // paired lights meet a continuous clerestory under the slate eaves.
  esjCampusDrive(ctx) {
    const e = ctx.edge('N', 0), top = ctx.base + ctx.spec.parts[0].height;
    const frame = '#e1e4df', pane = '#476068', unit = new ctx.THREE.PlaneGeometry();
    // One-sided panes and trim in the existing kit; two triangles per strip.
    function strip(x, y, w, h, depth, color) {
      const m = ctx.mat(x, y, e.mz - depth, Math.PI);
      ctx.kit.add(unit, color, m.scale(new ctx.THREE.Vector3(w, h, 1)));
    }
    strip(e.mx, top / 2, e.L, top, 0.045, '#9c503b');
    strip(e.mx, top - 1.15, e.L, 1.96, 0.07, frame);
    const spacing = e.L / 16;
    for (let i = 0; i < 16; i++) {
      const x = e.mx + (i - 7.5) * spacing;
      for (const side of [-1, 1]) {
        strip(x + side * spacing / 4, top - 1.14, spacing / 2 - 0.17, 1.63, 0.09, '#62777b');
        strip(x + side * spacing / 4, top - 1.14, 0.055, 1.63, 0.11, frame);
      }
      for (const [y, h] of [[top - 3.95, 3.72], [top - 9.7, 4.12], [top - 14.8, 3.25]]) {
        if (y < 6 && x < -9) continue;
        const w = y === top - 9.7 && i >= 6 && i <= 10 ? spacing : 1.8;
        strip(x, y, w, h, 0.08, frame);
        strip(x, y, w - 0.18, h - 0.19, 0.105, pane);
        strip(x, y, 0.07, h, 0.13, frame);
        for (const f of [-0.16, 0.2]) strip(x, y + h * f, w, 0.05, 0.135, frame);
      }
    }
    strip(e.mx, top - 7.54, e.L, 0.12, 0.07, '#b4684c');
    strip(e.mx, top - 0.69, e.L, 0.065, 0.12, frame);
  },

  esjNorth(ctx) {
    const { kit, addSolid, addSurface } = ctx;
    const { x, width, head, foot, walk, drop, steps, edge } = ESJ_NORTH;
    const floor = walk - drop, rise = drop / steps, tread = (foot - head) / (steps - 1);
    const left = x - width / 2, right = x + width / 2;
    const wall = ctx.edge('N', 2).at(0.5)[1], face = wall - 0.24;
    const stone = '#dcd6c9', rail = '#48545a', frame = '#d4dbd9';
    const box = (...args) => abox(kit, ...args);
    // From the sidewalk the first step goes DOWN. Use the very same
    // intervals for the mesh, the player's feet and pedestrian routing.
    for (let i = 0; i <= steps; i++) {
      const z0 = i ? head + (i - 1) * tread : edge;
      const z1 = i === steps ? wall + 0.05 : head + i * tread;
      const y = i === steps ? floor : walk - i * rise;
      box(left, right, floor - 0.36, y, z0, z1, i % 2 ? '#c9c4ba' : '#d0ccc2');
      if (i < steps) box(left, right, y, y + 0.005, z1 - 0.065, z1, '#837e76');
      addSurface({ stairs: true, bb: [left, z0, right, z1], at: () => y });
    }
    for (const side of [-1, 1]) {
      const cx = x + side * (width / 2 + 0.15);
      const run = foot - head, pitch = Math.atan2(drop, run);
      for (const [a, b, y] of [[edge, head, walk], [foot, wall, floor]]) {
        box(cx - 0.15, cx + 0.15, floor - 0.4, y + 0.19, a, b, stone);
      }
      kit.box(0.3, 0.9, Math.hypot(run, drop), stone, cx, walk - drop / 2 + 0.19 - 0.45 / Math.cos(pitch),
        (head + foot) / 2, 0, pitch);
      // Continuous handrails with level returns onto both landings.
      for (const [z, y, dir] of [[head, walk, -1], [foot, floor, 1]]) {
        kit.box(0.055, 0.84, 0.055, rail, cx, y + 0.59, z + dir * 0.32);
        kit.box(0.056, 0.056, 0.36, rail, cx, y + 1, z + dir * 0.16);
      }
      kit.box(0.056, 0.056, Math.hypot(run, drop), rail, cx, walk - drop / 2 + 1, (head + foot) / 2, 0, pitch);
      addSolid({ ring: rect(cx - 0.15, cx + 0.15, edge, wall), base: floor, top: walk + 1 });
    }
    // Glazed vestibule in front of the curtain wall, with a transom,
    // sidelights and a shallow projecting metal canopy.
    box(left, right, floor, floor + 3.28, face, wall + 0.02, '#50696f');
    addSolid({ ring: rect(left, right, face - 0.11, wall + 0.02), base: floor, top: floor + 3.28 });
    for (let i = 0; i <= 8; i++) {
      const cx = left + width * i / 8;
      box(cx - 0.043, cx + 0.043, floor, floor + 3.28, face - 0.06, face, frame);
    }
    box(left, right, floor + 2.3, floor + 2.4, face - 0.08, face, frame);
    box(left - 0.2, right + 0.2, floor + 3.24, floor + 3.42, face - 1.85, wall, rail);
    box(left - 0.22, right + 0.22, floor + 3.32, floor + 3.47, face - 1.88, wall, frame);
    addSolid({ ring: rect(left - 0.2, right + 0.2, face - 1.85, wall), base: floor + 3.24,
      bottomY: floor + 3.24, top: floor + 3.47 });
    for (const side of [-1, 1]) {
      const pair = x + side * width / 8;
      ctx.addDoor(pair, face - 0.11, 0, -1, floor, width / 4, 'esj-ground');
      for (const leaf of [-1, 1]) {
        const cx = pair + leaf * width / 16, pull = pair + leaf * 0.14;
        box(cx - 0.47, cx + 0.47, floor, floor + 2.3, face - 0.09, face, frame);
        box(cx - 0.39, cx + 0.39, floor + 0.2, floor + 2.22, face - 0.11, face - 0.09, '#253e47');
        box(pull - 0.026, pull + 0.026, floor + 0.82, floor + 1.35, face - 0.18, face - 0.11, frame);
      }
    }
  },
  esjParking(ctx) {
    const { kit } = ctx, { north, south } = ESJ_LOT, height = (x, z) => ctx.height(x, z) - SINK; // the lot lies a curb below the lawn (walks.js)
    const roll = Math.atan2(height(71, north) - height(61, north), 10);
    const stripe = '#eeeadd', blue = '#3683bd';
    function mark(x, z, w, d, color) {
      kit.box(w, 0.012, d, color, x, height(x, z) + 0.014, z, 0, 0, roll);
    }
    // Leave the west drive open and the east stair approach clear.
    for (const [end, dir] of [[north + 0.55, 1], [south - 0.55, -1]]) {
      const z = end + dir * 2.6;
      for (let i = 0; i <= 6; i++) {
        const x = 63 + i * 2.85, accessible = dir === -1 && i < 3;
        mark(x, z, 0.12, 5.2, dir === -1 && i <= 3 ? blue : stripe);
        if (i === 6) break;
        if (accessible && i === 1) {
          for (let j = 1; j < 9; j++) mark(x + 1.425, end + dir * j * 0.57, 2.85, 0.12, blue);
          continue;
        }
        const cx = x + 1.425;
        kit.box(1.73, 0.14, 0.22, '#c6c2b8', cx, height(cx, z) + 0.07, end + dir * 0.77, 0, 0, roll);
        if (accessible) {
          const y = height(cx, end);
          kit.box(0.05, 1.62, 0.05, '#737a7c', cx, y + 0.81, end);
          kit.box(0.45, 0.52, 0.04, blue, cx, y + 1.55, end);
          // White wheelchair pictogram facing the aisle.
          const front = end - 0.025;
          kit.add(new ctx.THREE.RingGeometry(0.092, 0.116, 20), stripe, ctx.mat(cx + 0.04, y + 1.48, front, Math.PI));
          kit.cyl(0.042, 0.042, 0.012, 12, stripe, cx + 0.05, y + 1.71, front, 0, Math.PI / 2);
          kit.box(0.036, 0.15, 0.012, stripe, cx + 0.05, y + 1.58, front);
          kit.box(0.16, 0.036, 0.012, stripe, cx - 0.015, y + 1.52, front);
          kit.box(0.036, 0.14, 0.012, stripe, cx - 0.12, y + 1.47, front, 0, 0, -0.55);
          ctx.addCircle(cx, end, 0.075, y + 1.81, y);
          continue;
        }
        const color = (dir === 1 ? ['#b8c0c4', null, '#334759', null, '#823432'] : [null, null, null, null, '#eeeae0'])[i];
        if (!color) continue;
        const y = height(cx, z), car = addCar(new ctx.Kit(), color);
        const transform = ctx.mat(cx, y, z, 0, 0, roll);
        if (dir < 0) transform.multiply(new ctx.THREE.Matrix4().makeRotationY(Math.PI));
        for (const part of car.parts) kit.parts.push(part.applyMatrix4(transform));
        ctx.addSolid({ ring: rect(cx - 0.94, cx + 0.94, z - 2.3, z + 2.3), base: y, top: y + 1.49 });
      }
    }
  },
  esjWest(ctx) {
    const { kit, addSolid, addSurface } = ctx;
    const { facade: fx, west, east, north, portalNorth, southEdge, courtEnd, upper, lower, stairWidth } = ESJ_WEST;
    const stone = '#eeefec', paving = '#cfcac0', panel = '#d5dcdf', steel = '#929a9d';
    const frame = '#e2e8e7', glass = '#375258', doorGlass = '#243b40';
    const walkKit = ctx.pavedKit ?? kit; // the paving is kept clear of snow, like the Mall's walks that meet it
    const box = (...args) => abox(args.at(-1) === paving ? walkKit : kit, ...args);
    function solid(x0, x1, z0, z1, base, top) {
      addSolid({ ring: rect(x0, x1, z0, z1), base, bottomY: base, top });
    }

    // The plaza is one continuous slab from the brick gable to the portal doors.
    // Its exposed south face retains the sunken court, with a panel guard on top.
    const footing = lower - 0.65;
    box(west, east, footing, upper - 0.22, north, southEdge, '#bcb5a8');
    solid(west, fx, north, southEdge, footing, upper);

    // Inset a square lawn in the upper plaza. The diagonal walk and both
    // halves of the lawn share edges at slab height, with no raised trim.
    const size = 15.2, x0 = -54.5, z0 = -153.2, x1 = x0 + size, z1 = z0 + size;
    box(west, east, upper - 0.22, upper, north, z0, paving);
    box(west, east, upper - 0.22, upper, z1, southEdge, paving);
    box(west, x0, upper - 0.22, upper, z0, z1, paving);
    box(x1, east, upper - 0.22, upper, z0, z1, paving);
    function patch(points, y, grass = false) {
      const outline = new ctx.THREE.Shape(points.map(([x, z]) => new ctx.THREE.Vector2(x, -z)));
      const target = grass ? ctx.lawnKit : walkKit;
      target.add(new ctx.THREE.ShapeGeometry(outline), grass ? PAL.lawn : paving, ctx.mat(0, y, 0, 0, -Math.PI / 2));
    }
    // A 2.4 m wide path runs from the northeast corner to the southwest.
    const cut = 2.4 * Math.SQRT1_2;
    patch([[x1 - cut, z0], [x1, z0], [x1, z0 + cut], [x0 + cut, z1], [x0, z1], [x0, z1 - cut]], upper);
    patch([[x0, z0], [x1 - cut, z0], [x0, z1 - cut]], upper, true);
    patch([[x1, z1], [x0 + cut, z1], [x1, z0 + cut]], upper, true);
    const { wallX, wallEnd, wallWidth, stairDown1: n1, stairDown2: n2, stairTread: tread } = ESJ_WEST;
    const { stairInset, pier, portalWidth } = ESJ_WEST;
    const stairWest = wallX + stairInset, stairInside = stairWest + stairWidth, guardZ = southEdge - 0.12;
    const landZ = southEdge + n1 * tread, landEnd = landZ + stairWidth;
    const pierFace = fx - 1.6, panels = Math.ceil((pierFace - stairInside) / 1.45);
    for (let i = 0; i < panels; i++) {
      const w = (pierFace - stairInside) / panels, x = stairInside + i * w;
      box(x, x + w - (i === panels - 1 ? 0 : 0.018), upper + 0.04, upper + 1.09, guardZ - 0.055, guardZ + 0.055, panel);
    }
    box(stairInside, pierFace, upper + 1.09, upper + 1.13, guardZ - 0.075, guardZ + 0.075, steel);
    solid(stairInside, pierFace, guardZ - 0.055, guardZ + 0.055, upper, upper + 1.13);

    // The upper doors occupy the three deeply recessed glazed bays of the limestone portal.
    const attic = upper + 11.8, pierTop = attic - 2.05;
    const spacing = (portalWidth - pier) / 3;
    function doubleDoor(x, z, floor, width) {
      ctx.addDoor(x, z, -1, 0, floor, width);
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
      box(pierFace, fx, upper, pierTop, z, z + pier, stone);
      solid(pierFace, fx, z, z + pier, upper, pierTop);
      for (const h of [2.3, 4.75, 7.2]) box(pierFace - 0.009, pierFace, upper + h, upper + h + 0.018, z, z + pier, '#c4c9c9');
      if (i === 3) break;
      const left = z + pier, right = z + spacing, center = (left + right) / 2;
      box(fx - 0.3, fx, upper, pierTop, left, right, glass);
      for (const dz of [-0.9, 0, 0.9]) box(fx - 0.35, fx - 0.3, upper, pierTop, center + dz - 0.028, center + dz + 0.028, frame);
      for (const y of [2.35, 4.62, 5.8]) box(fx - 0.36, fx - 0.3, upper + y, upper + y + (y === 4.62 ? 0.38 : 0.065), left, right, frame);
      doubleDoor(fx - 0.37, center, upper, 1.85);
    }
    box(pierFace, fx, pierTop, attic, portalNorth, southEdge, stone);
    box(pierFace - 0.06, fx, attic - 0.12, attic, portalNorth - 0.04, southEdge + 0.04, frame);
    solid(pierFace, fx, portalNorth, southEdge, pierTop, attic);
    const westWall = ctx.edge('W', 1);
    const at = (portalNorth + portalWidth / 2 - westWall.lz) / westWall.L;
    for (const [text, below] of [['EDWARD ST. JOHN', 0.82], ['LEARNING AND TEACHING CENTER', 1.43]]) {
      ctx.sign(text, 'W', { part: 1, at, y: attic - below - ctx.base, width: 6.65, offset: 1.55, color: '#262c31', font: below > 1 ? 'sans' : 'serif' });
    }

    // UMD ESJ photos 10 and 14: one large window group in the brick gable,
    // then a narrow vertical light and a solid brick bay before the marble.
    const gable = ctx.edge('W', 0), gx = gable.mx - 0.055, seam = gable.lz + gable.L;
    const brick = '#a0553d';
    box(gx, gable.mx + 0.02, upper, attic, gable.lz, seam, brick);
    box(gx, fx, upper, attic, seam, seam + 0.06, stone);
    const pitch = ctx.spec.parts[0].roof.pitch * Math.PI / 180;
    for (const side of [-1, 1]) {
      kit.box(0.28, 0.19, gable.L / (2 * Math.cos(pitch)) + 0.14, stone,
        gx - 0.045, attic + Math.tan(pitch) * gable.L / 4, gable.mz + side * gable.L / 4, 0, side * pitch);
    }
    box(fx - 0.08, fx + 0.02, upper, attic, seam, portalNorth, brick);
    box(fx - 0.11, fx - 0.08, upper + 4.3, upper + 4.39, seam, portalNorth, '#ad6448');
    box(fx - 0.15, fx + 0.1, attic - 0.16, attic, seam, portalNorth, stone);
    function windowGroup(x, z, width, bottom, top, bays) {
      const l = z - width / 2, r = z + width / 2;
      box(x - 0.06, x, bottom, top, l, r, frame);
      for (let i = 0; i < bays; i++) {
        const a = l + i * width / bays, b = a + width / bays;
        box(x - 0.085, x - 0.06, bottom + 0.1, top - 0.1, a + 0.11, b - 0.11, '#41575c');
        const m = (a + b) / 2;
        box(x - 0.12, x - 0.085, bottom, top, m - 0.026, m + 0.026, frame);
      }
      for (const h of [0.26, 0.62, 0.83]) {
        const y = bottom + (top - bottom) * h;
        box(x - 0.13, x - 0.085, y, y + (h === 0.62 ? 0.17 : 0.045), l, r, frame);
      }
    }
    windowGroup(gx, gable.mz, 5.9, upper + 5.55, attic - 1.05, 3);
    windowGroup(gx, gable.mz, 5.9, upper, upper + 4.05, 3);
    windowGroup(fx - 0.08, seam + 0.95, 1.9, upper, attic, 1);
    for (const [a, b] of [[4.25, 6.15], [9.6, 11.78]])
      box(fx - 0.23, fx - 0.14, upper + a, upper + b, seam + 0.06, seam + 1.9, stone);
    // The first-floor plan shows a second bank of three pairs at the Campus
    // Drive lobby and a single pair at the stair beside the café.
    for (const dz of [-1.95, 0, 1.95]) {
      doubleDoor(gx - 0.14, gable.mz + dz, upper, 1.85);
      box(gx - 0.24, gx, upper + 4.34, upper + 4.54, gable.mz + dz - 0.12, gable.mz + dz + 0.12, '#353a39');
    }
    doubleDoor(fx - 0.22, seam + 0.95, upper, 1.75);
    // The roof screen and air-handling plant occupy the two large pads in the aerial.
    for (const [x, z, w, d, h] of [[-9, -141, 13, 10, 4.35], [17, -134, 10, 11, 2.85]]) {
      box(x - w / 2, x + w / 2, attic - 0.35, attic + h, z - d / 2, z + d / 2, '#656a70');
      solid(x - w / 2, x + w / 2, z - d / 2, z + d / 2, attic - 0.35, attic + h);
      for (let i = 1; i < 10; i++) {
        const y = attic + h * i / 10;
        box(x - w / 2 + 0.45, x + w / 2 - 0.45, y, y + 0.07, z + d / 2, z + d / 2 + 0.05, '#383e42');
      }
    }

    // The glass link and Holzapfel share one west face. The lower entrance
    // faces south under the plaza, perpendicular to this curtain wall.
    const linkEnd = -111.2, glassTop = upper + 4.15, mullion = '#172b2c';
    const bay = (linkEnd - southEdge) / 7;
    for (let i = 0; i < 7; i++) {
      const z = southEdge + i * bay;
      box(fx - 0.1, fx + 0.02, lower, lower + 2.75, z, z + bay, i % 3 ? '#293f40' : '#465a5b');
      box(fx - 0.1, fx + 0.02, lower + 2.75, upper, z, z + bay, '#617e81');
      box(fx - 0.1, fx + 0.02, upper, glassTop, z, z + bay, i % 3 ? '#57797a' : '#375457');
      box(fx - 0.19, fx - 0.1, lower, glassTop, z - 0.045, z + 0.045, mullion);
      kit.box(1.02, 0.08, bay - 0.025, '#9caeaa', fx - 0.34, glassTop + 0.23, z + bay / 2, 0, 0, 0.55);
    }
    box(fx - 0.16, fx - 0.1, lower, glassTop, linkEnd - 0.055, linkEnd, mullion);
    box(fx - 0.15, fx - 0.1, upper, upper + 0.28, southEdge, linkEnd, '#a5b5b7');
    for (const y of [lower, lower + 2.75, upper, upper + 0.28, glassTop - 0.45, glassTop]) {
      box(fx - 0.2, fx - 0.1, y, y + 0.085, southEdge, linkEnd, mullion);
    }
    box(fx - 0.05, fx + 0.04, glassTop, glassTop + 1.02, southEdge, linkEnd, stone);
    // The stone frame returns two bays around the corner (Facilities 226).
    // The low link hides the bottom of the second bay from the court.
    const south = westWall.lz + westWall.L, sill = glassTop + 1.02;
    const returnEnd = pierFace + 2 * spacing + pier;
    box(pierFace, returnEnd, pierTop, attic, southEdge, southEdge + 0.38, stone);
    for (let i = 0; i <= 2; i++) {
      const x = pierFace + i * spacing;
      box(x, x + pier, upper, pierTop, i ? south : southEdge, southEdge + 0.38, stone);
      if (i === 2) break;
      const l = x + pier, r = x + spacing, mid = (l + r) / 2;
      box(l, r, upper, pierTop, south, southEdge + 0.04, glass);
      box(mid - 0.035, mid + 0.035, upper, pierTop, southEdge + 0.04, southEdge + 0.1, frame);
      for (const h of [2.35, 4.62, 5.8])
        box(l, r, upper + h, upper + h + (h === 4.62 ? 0.38 : 0.065), southEdge + 0.04, southEdge + 0.11, frame);
    }
    // The high glass ribbon continues east over the green roof.
    box(returnEnd, 14.5, sill - 0.15, attic, south - 0.02, southEdge, '#64858b');
    for (let i = 0; i <= 33; i++) {
      const x = returnEnd + (14.5 - returnEnd) * i / 33;
      box(x - 0.04, x + 0.04, sill, attic, southEdge, southEdge + 0.09, frame);
    }
    for (const y of [sill, sill + 1.05, attic - 2])
      box(returnEnd, 14.5, y, y + 0.08, southEdge, southEdge + 0.1, frame);
    box(returnEnd, 14.5, attic - 0.24, attic, southEdge, southEdge + 0.1, stone);
    box(fx - 0.13, fx, lower + 3.85, lower + 4.05, linkEnd, -83.52, '#c9c2b2');

    // Glazed vestibule with two pairs of doors, sidelights and a thin canopy.
    const entryX = -41.3, entryZ = southEdge + 1.25, half = 2.68;
    // Limestone lintel and jambs set into the south face of the terrace.
    box(stairInside, fx, upper - 0.72, upper - 0.22, southEdge, southEdge + 0.1, '#d4cebf');
    for (const [a, b] of [[stairInside, entryX - 4.5], [entryX + 5.6, fx]]) {
      for (let row = 0; row < 7; row++) {
        const y = lower + row * (upper - 0.72 - lower) / 7;
        box(a, b, y, y + (upper - 0.72 - lower) / 7 - 0.012, southEdge, southEdge + 0.09, row % 3 ? '#d6d0c2' : '#cfc9bc');
      }
    }
    box(entryX - 4.5, entryX + 5.6, lower, upper - 0.72, southEdge, southEdge + 0.055, mullion);
    for (let i = 0; i < 10; i++) {
      const x = entryX - 4.5 + i * 1.01;
      box(x + 0.035, x + 0.975, lower + 0.04, upper - 0.78, southEdge + 0.055, southEdge + 0.08, doorGlass);
    }
    box(entryX - half, entryX + half, lower, lower + 2.78, southEdge + 0.08, entryZ, '#526764');
    solid(entryX - half, entryX + half, southEdge, entryZ + 0.1, lower, lower + 2.94);
    box(entryX - half - 0.14, entryX + half + 0.14, lower + 2.78, lower + 2.94, southEdge, entryZ + 0.28, steel);
    box(entryX - half - 0.14, entryX + half + 0.14, lower + 2.78, lower + 2.84, entryZ + 0.28, entryZ + 0.3, frame);
    for (const x of [-half, -1.97, 0, 1.97, half]) {
      box(entryX + x - 0.045, entryX + x + 0.045, lower, lower + 2.78, entryZ, entryZ + 0.09, frame);
    }
    box(entryX - half, entryX + half, lower + 2.32, lower + 2.4, entryZ, entryZ + 0.1, frame);
    for (const side of [-1, 1]) {
      const x = entryX + side * 0.98;
      ctx.addDoor(x, entryZ + 0.1, 0, 1, lower, 1.94, 'esj-ground');
      for (const leaf of [-1, 1]) {
        const cx = x + leaf * 0.48, handle = x + leaf * 0.16;
        box(cx - 0.48, cx + 0.48, lower, lower + 2.32, entryZ, entryZ + 0.08, frame);
        box(cx - 0.39, cx + 0.39, lower + 0.17, lower + 2.22, entryZ + 0.08, entryZ + 0.1, '#304748');
        box(handle - 0.035, handle + 0.035, lower + 0.8, lower + 1.32, entryZ + 0.1, entryZ + 0.18, steel);
      }
    }

    // ESJ Arboretum photos and Esri World Imagery (z20, tiles 300176/400792–3).
    // The diagonal walk continues along the stair axis. Its two edges set
    // the taper of both the lawn and the pollinator bed.
    const { apronWidth, apronDepth, returnWidth, returnAngle } = ESJ_WEST;
    const hx = wallX + apronWidth / 2, hz = wallEnd - apronDepth;
    const dx = Math.sin(returnAngle), dz = Math.cos(returnAngle), halfWidth = returnWidth / 2;
    const point = (run, side) => [hx + run * dx + side * dz, hz - run * dz + side * dx];
    const walkX = (z, side) => hx + ((hz - z) * dx + side) / dz;
    const lawnE = -38.8, lawnN = landEnd + 0.45, lawnS = courtEnd - 6;
    const lawnW = z => walkX(z, halfWidth);
    const bedEdge = z => walkX(z, -halfWidth);
    box(wallX, east, footing, lower - 0.1, southEdge, courtEnd, paving);
    box(wallX, east, lower - 0.1, lower, southEdge, lawnN, paving);
    box(wallX, east, lower - 0.1, lower, lawnS, courtEnd, paving);
    box(lawnE, east, lower - 0.1, lower, lawnN, lawnS, paving);
    patch([[wallX, lawnN], [lawnW(lawnN), lawnN], [lawnW(lawnS), lawnS], [wallX, lawnS]], lower);
    patch([[lawnW(lawnN), lawnN], [lawnE, lawnN], [lawnE, lawnS], [lawnW(lawnS), lawnS]], lower, true);
    for (let i = 0; i < 12; i++) {
      const z = lawnN + i * (lawnS - lawnN) / 12;
      box(lawnE, fx, lower - 0.01, lower + 0.002, z, z + 0.018, '#a9a59c');
      kit.box(returnWidth, 0.008, 0.018, '#aaa69c', walkX(z, 0), lower - 0.002, z, -returnAngle);
    }
    addSurface({ bb: [wallX, southEdge, east, courtEnd], at: () => lower });
    function planter(x0, x1, z0, z1, h) {
      const y = lower + h;
      box(x0, x1, lower, y - 0.1, z0, z1, '#bdb6a3');
      box(x0 - 0.03, x1 + 0.03, y - 0.1, y, z0 - 0.03, z1 + 0.03, stone);
      box(x0 + 0.14, x1 - 0.14, y, y + 0.02, z0 + 0.14, z1 - 0.14, '#687841');
      solid(x0, x1, z0, z1, lower, y);
      for (let i = 0; i < 2 * (z1 - z0); i++) {
        const x = x0 + 0.5 + (x1 - x0 - 1) * (0.5 + Math.sin(i * 7.2) * 0.47);
        kit.sphere(0.54, ['#708444', '#516936', '#92a055'][i % 3], x, y, z0 + 0.32 + i * 0.48, 1, 0.8, 1.3, 6, 4);
      }
    }
    planter(fx - 1.45, fx, linkEnd, courtEnd - 0.5, 0.52);

    // The upper sidewalk carries straight on past the stair. Its east face
    // retains the high ground all the way to the end of the lower lawn.
    box(west, wallX - wallWidth, footing, upper, southEdge, wallEnd, paving);
    box(wallX - wallWidth, wallX, footing, upper - 0.14, southEdge, wallEnd, '#bcb5a8');
    // its coping ends where the stair landing meets the sidewalk; from there the paving runs across
    const copingEnd = hz - apronWidth / 2 * dx / dz;
    box(wallX - wallWidth, wallX, upper - 0.14, upper, southEdge, copingEnd, stone);
    box(wallX - wallWidth, wallX, upper - 0.14, upper, copingEnd, wallEnd, paving);
    solid(west, wallX, southEdge, wallEnd, footing, upper);

    // Looking west from the first-floor doors, turn left (south), then left
    // again (east) on the square landing. The doors are then on your left.
    const rise = (upper - lower) / (n1 + 1 + n2);
    const landY = upper - (n1 + 1) * rise, footX = stairInside + n2 * tread;
    function step(x0, x1, z0, z1, y, east) {
      box(x0, x1, lower - 0.02, y, z0, z1, paving);
      if (east) box(x1 - 0.045, x1 + 0.006, y - 0.04, y + 0.003, z0, z1, stone);
      else box(x0, x1, y - 0.04, y + 0.003, z1 - 0.045, z1 + 0.006, stone);
      addSurface({ stairs: true, bb: [x0, z0, x1, z1], at: () => y });
    }
    for (let i = 0; i < n1; i++) {
      step(stairWest, stairInside, southEdge + i * tread, southEdge + (i + 1) * tread, upper - (i + 1) * rise, false);
    }
    box(stairWest, stairInside, lower, landY, landZ, landEnd, paving);
    solid(stairWest, stairInside, landZ, landEnd, lower, landY);
    addSurface({ stairs: true, bb: [stairWest, landZ, stairInside, landEnd], at: () => landY });
    for (let i = 0; i < n2; i++) {
      step(stairInside + i * tread, stairInside + (i + 1) * tread, landZ, landEnd, landY - i * rise, true);
    }

    // Round stainless handrails with a slim lower support. Set each end
    // against the same point as the adjoining landing or flight.
    function rail(x0, z0, x1, z1, y0, y1, mesh = false) {
      const length = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(x1 - x0, z1 - z0);
      const height = mesh ? 1.08 : 0.93;
      const span = Math.hypot(length, y1 - y0);
      const centre = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
      const bar = new ctx.THREE.CylinderGeometry(0.033, 0.033, span + 0.045, 8);
      kit.add(bar, '#c3c9ca', ctx.mat(centre[0], centre[1] + height, centre[2], yaw, Math.atan2(length, y1 - y0)));
      for (const h of mesh ? [0.13, 0.96] : [0.8]) {
        kit.box(0.035, 0.032, span, frame, centre[0], centre[1] + h, centre[2], yaw, Math.atan2(y0 - y1, length));
      }
      const spans = Math.ceil(length / 1.45);
      const at = t => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t];
      const nx = 0.04 * Math.cos(yaw), nz = -0.04 * Math.sin(yaw);
      for (let i = 0; i <= spans; i++) {
        const [x, z] = at(i / spans), y = y0 + (y1 - y0) * i / spans;
        box(x - 0.032, x + 0.032, y - rise, y + height, z - 0.032, z + 0.032, frame);
        if (!i) continue;
        const [a, b] = at((i - 1) / spans);
        const ring = [[a + nx, b + nz], [x + nx, z + nz], [x - nx, z - nz], [a - nx, b - nz]];
        addSolid({ ring, base: footing, bottomY: footing, top: y + height + Math.max(0, y0 - y1) / spans });
      }
      if (mesh) {
        // Crossed wires clipped to the two horizontal frame bars.
        for (const sign of [-1, 1]) {
          for (let p = -0.83; p < length; p += 0.16) {
            const a = Math.max(0, p), b = Math.min(length, p + 0.83);
            if (b <= a) continue;
            const [x, z] = at((a + b) / (2 * length));
            const y = y0 + 0.545 + sign * ((a + b) / 2 - p - 0.415);
            kit.box(0.012, 0.012, (b - a) * Math.SQRT2, steel, x, y, z, yaw, -sign * Math.PI / 4);
          }
        }
      }
    }
    const eastX = stairInside - 0.09, westX = stairWest + 0.09;
    const northZ = landZ + 0.09, southZ = landEnd - 0.09;
    rail(westX, guardZ, westX, northZ, upper, landY);
    rail(westX, northZ, westX, southZ, landY, landY);
    rail(westX, southZ, eastX, southZ, landY, landY);
    rail(eastX, guardZ, eastX, northZ, upper, landY);
    for (const z of [northZ, southZ]) {
      rail(eastX, z, footX, z, landY, lower);
      rail(footX, z, footX + 0.32, z, lower, lower);
    }

    // The return stair descends northeast, replacing the uphill footway.
    // Its diagonal head cuts across the corner of the high sidewalk.
    const apronZ = hz - apronWidth / 2 * dx / dz, apronX = wallX + apronWidth;
    const apron = [[wallX, apronZ], [apronX, hz + apronWidth / 2 * dx / dz], [apronX, wallEnd], [wallX, wallEnd]];
    const shape = new ctx.THREE.Shape(apron.map(([x, z]) => new ctx.THREE.Vector2(x, -z)));
    walkKit.add(new ctx.THREE.ExtrudeGeometry(shape, { depth: upper - footing, bevelEnabled: false }),
      paving, ctx.mat(0, footing, 0, 0, -Math.PI / 2));
    addSolid({ ring: apron, base: footing, bottomY: footing, top: upper });
    addSurface({ stairs: true, bb: [wallX, apronZ, apronX, wallEnd],
      at: (x, z) => z >= apronZ + (x - wallX) * dx / dz ? upper : null });

    const mid = n1 * tread, second = mid + 1.85, end = second + n2 * tread;
    function diagonalStep(from, to, y) {
      const [x, z] = point((from + to) / 2, 0);
      walkKit.box(to - from, y - footing, returnWidth, paving, x, (footing + y) / 2, z, Math.PI / 2 - returnAngle);
      const [nx, nz] = point(to - 0.02, 0);
      walkKit.box(0.05, 0.04, returnWidth, stone, nx, y - 0.017, nz, Math.PI / 2 - returnAngle);
    }
    for (let i = 0; i < n1; i++) diagonalStep(i * tread, (i + 1) * tread, upper - (i + 1) * rise);
    diagonalStep(mid, second, landY);
    for (let i = 0; i < n2; i++) diagonalStep(second + i * tread, second + (i + 1) * tread, landY - i * rise);
    // Project onto the stair axes so only the true tread footprint is raised.
    addSurface({ stairs: true, bb: [hx - halfWidth, hz - end - halfWidth, hx + end * dx + halfWidth, hz + halfWidth],
      at(x, z) {
        const run = (x - hx) * dx - (z - hz) * dz, side = (x - hx) * dz + (z - hz) * dx;
        if (run < 0 || run >= end || Math.abs(side) > halfWidth) return null;
        if (run < mid) return upper - (1 + Math.floor(run / tread)) * rise;
        return landY - Math.floor(Math.max(0, run - second) / tread) * rise;
      } });
    const guardX = wallX - wallWidth / 2;
    rail(guardX, guardZ, westX, guardZ, upper, upper, true);
    rail(guardX, guardZ, guardX, apronZ, upper, upper, true);
    rail(apronX, apron[1][1], apronX, wallEnd, upper, upper, true);
    for (const side of [-1, 1]) {
      const edge = run => point(run, side * (halfWidth - 0.09));
      const corner = side < 0 ? [guardX, apronZ] : apron[1];
      rail(...corner, ...edge(0), upper, upper);
      rail(...edge(0), ...edge(mid), upper, landY);
      rail(...edge(mid), ...edge(second), landY, landY);
      rail(...edge(second), ...edge(end), landY, lower);
      rail(...edge(end), ...edge(end + 0.35), lower, lower);
    }

    // The low limestone edging follows the same diagonal as the walk.
    // Continue its line up alongside the treads to meet the upper landing.
    const lowY = lower + 0.58;
    const start = (hz - halfWidth * dx - landEnd) / dz;
    function curb(from, to, y0, y1) {
      // Project slightly past the soil face so the stone covers its edge.
      const [x, z] = point((from + to) / 2, -halfWidth - 0.085);
      const len = Math.hypot(to - from, y1 - y0), pitch = Math.atan2(y0 - y1, to - from);
      const depth = 0.74;
      kit.box(0.21, depth, len, '#c9c1af', x, (y0 + y1 - depth) / 2, z, Math.PI - returnAngle, pitch);
      kit.box(0.25, 0.085, len, stone, x, (y0 + y1) / 2 + 0.04, z, Math.PI - returnAngle, pitch);
    }
    curb(end, start, lowY, lowY);
    curb(second, end, landY + 0.25, lowY);
    curb(mid, second, landY + 0.25, landY + 0.25);
    curb(0, mid, upper + 0.12, landY + 0.25);

    // At the entrance stair a second planted strip fills the space
    // between the first flight and the sidewalk retaining wall.
    box(wallX, stairWest, lower, landY, southEdge, landEnd, '#bfb59f');
    box(wallX, stairWest, landY, landY + 0.05, southEdge, landEnd, '#646d38');
    solid(wallX, stairWest, southEdge, landEnd, lower, landY);
    const [, tipZ] = point(0, -halfWidth);
    const [, footZ] = point(end, -halfWidth);
    const edgeX = bedEdge(landEnd);
    // Shape the soil against the curb, following each flight and landing.
    // The wall side stays at the first landing's elevation along the bed.
    const profile = [[landEnd, lowY], [footZ, lowY], [point(second, -halfWidth)[1], landY],
      [point(mid, -halfWidth)[1], landY], [tipZ, landY]];
    const outline = [[wallX, landEnd], ...profile.map(([z]) => [bedEdge(z), z]), [wallX, apronZ]];
    const soil = new ctx.THREE.BufferGeometry();
    const vertices = [], faces = [];
    for (const [z, y] of profile) {
      const x = bedEdge(z), i = vertices.length / 3;
      vertices.push(wallX, landY, Math.min(z, apronZ), x, y, z, x, lower, z);
      if (i) faces.push(i - 3, i, i + 1, i - 3, i + 1, i - 2, i - 2, i + 1, i + 2, i - 2, i + 2, i - 1);
    }
    const bottom = vertices.length / 3;
    vertices.push(wallX, lower, landEnd);
    faces.push(0, 1, 2, 0, 2, bottom);
    soil.setAttribute('position', new ctx.THREE.Float32BufferAttribute(vertices, 3));
    soil.setIndex(faces);
    kit.add(soil, '#727e40');
    // Match the two triangles in each strip, including the diagonal seam.
    const bedY = (x, z) => {
      for (let i = 1; i < profile.length; i++) {
        const [a, ya] = profile[i - 1], [b, yb] = profile[i];
        if (z > b) continue;
        const t = (z - a) / (b - a), seam = wallX + t * (bedEdge(b) - wallX);
        if (x <= seam) return landY + (yb - landY) * (x - wallX) / (bedEdge(b) - wallX);
        return landY + (yb - landY) * t + (ya - landY) * (x - seam) / (bedEdge(a) - wallX);
      }
      return landY;
    };
    addSolid({ ring: outline, base: lower, bottomY: lower, top: lowY });
    addSurface({ bb: [wallX, landEnd, edgeX, tipZ], at: (x, z) =>
      x <= bedEdge(z) && z <= apronZ + (x - wallX) * dx / dz ? bedY(x, z) : null });
    const foliage = ['#495f34', '#829348', '#617936', '#98a84a', '#576b35'];
    const blooms = ['#edc143', '#f5dc74', '#ede6cd', '#a48bb9', '#db9841'];
    let seed = 226;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    function clump(x, y, z, radius) {
      const h = radius * (0.65 + random() * 0.55);
      kit.sphere(radius, foliage[Math.floor(random() * foliage.length)], x, y + 0.08, z, 1, h / radius, 1.08, 6, 4);
      if (random() < 0.43) return;
      const color = blooms[Math.floor(random() * blooms.length)];
      for (let n = 0; n < 4; n++) {
        const a = n * 2.4, r = radius * (0.12 + random() * 0.5);
        kit.sphere(0.07 + random() * 0.046, color, x + r * Math.cos(a), y + h + 0.09 - r * 0.22,
          z + r * Math.sin(a), 1, 0.72, 1, 5, 3);
      }
    }
    for (let z = landEnd + 0.45; z < tipZ; z += 0.77) {
      for (let x = wallX + 0.58; x < bedEdge(z) - 0.55; x += 0.82) {
        const u = x + random() * 0.28 - 0.14, v = z + random() * 0.3;
        const r = Math.min(0.38 + random() * 0.52, (bedEdge(v) - u) * 0.8, u - wallX);
        clump(u, bedY(u, v), v, r);
      }
    }
    for (let z = southEdge + 0.65; z < landEnd - 0.4; z += 0.88) {
      for (let x = wallX + 0.7; x < stairWest - 0.4; x += 0.86) clump(x, landY, z, 0.52 + random() * 0.25);
    }
    // Planting between the limestone plinth and the inside of the turn.
    for (let i = 0; i < n2; i++) {
      const x = stairInside + i * tread, y = landY - i * rise;
      box(x, x + tread, lower, y + 0.17, southEdge, landZ, '#c8bfaa');
      box(x, x + tread, y + 0.17, y + 0.24, southEdge, landZ, stone);
      if (i % 2 === 0) {
        for (let z = southEdge + 0.6; z < landZ - 0.45; z += 0.88) {
          clump(x + tread, y + 0.28, z, 0.48 + random() * 0.15);
        }
      }
    }
    addSolid({ ring: rect(stairInside, footX, southEdge, landZ), base: lower, bottomY: lower, top: lower + 0.4 });
    addSurface({ bb: [stairInside, southEdge, footX, landZ], at: x =>
      landY + 0.24 - Math.min(n2 - 1, Math.floor((x - stairInside) / tread)) * rise });
  },
};
