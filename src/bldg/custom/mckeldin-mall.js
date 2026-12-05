// Hand-written builders for the mckeldin-mall zone, used by specs with features: [{ type: 'custom', name }].
// Each export: (ctx) => void. See src/bldg/index.js for ctx.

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
    kit.cyl(1.65, 1.65, 4.5, 8, '#677886', x, base + 31.15, z, Math.PI / 8);
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) * Math.PI / 4;
      kit.cyl(0.18, 0.21, 4.55, 8, white, x + 1.78 * Math.sin(a), base + 31.15, z + 1.78 * Math.cos(a));
    }
    kit.cyl(2, 2.17, 0.52, 8, white, x, base + 33.64, z, Math.PI / 8);
    kit.cyl(1.63, 1.94, 1.0, 8, shade, x, base + 34.4, z, Math.PI / 8);
    kit.cyl(1.12, 1.93, 2.0, 8, '#646866', x, base + 35.9, z, Math.PI / 8);
    kit.cyl(0.07, 1.12, 8.0, 8, '#575f60', x, base + 40.9, z, Math.PI / 8);
    kit.sphere(0.24, '#776c51', x, base + 45.05, z);
    kit.cyl(0.025, 0.055, 0.80, 6, dark, x, base + 45.55, z);
    ctx.addSolid({ ring: rect(x - 3.2, x + 3.2, z - 3.2, z + 3.2), base: base + 10.5, top: base + 19.25, bottomY: base + 10.5 });
    ctx.addCircle(x, z, 2.4, base + 34.9, base + 19.25);
  },

  // Lettering and windows sit on the actual portico front, including its rise above sloping ground.
  porticoFront(ctx) {
    const f = ctx.feature, p = ctx.spec.features.find(v => v.type === 'portico' && v.edge === f.edge);
    const e = ctx.edge(p.edge, p.part), face = facade(ctx, e, p.at);
    const frontGround = ctx.height(...face.point(0, p.depth + p.steps * 0.34 + 0.6));
    const floor = Math.max(ctx.base, ctx.height(...face.point(0, 0.4)), frontGround) + p.steps * 0.17;
    const top = floor + p.height, depth = p.depth + 0.27;
    const width = Math.min(p.width, e.L + 2);
    if (f.backing) {
      face.box(0, floor + p.height / 2, 0.11, width - 0.5, p.height, 0.22, f.backing);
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
        face.box(s, grade + 0.39, out, span, 1.18, 0.52, ctx.wall);
        face.box(s, grade + 0.99, out, span + 0.14, 0.13, 0.65, '#cfc5b0');
        const left = s - span / 2, right = s + span / 2;
        ctx.addSolid({ ring: [face.point(left, out - 0.26), face.point(left, out + 0.26), face.point(right, out + 0.26), face.point(right, out - 0.26)], base: grade - 0.20, top: grade + 1.055, bottomY: grade - 0.2 });
      }
    }
  },

  raisedPortico(ctx) {
    const f = ctx.feature, arcade = ctx.spec.features.find(v => v.type === 'arcade');
    const e = ctx.edge(arcade.edge), face = facade(ctx, e);
    const floor = Math.max(ctx.base, ctx.height(...face.point(0, arcade.depth))) + arcade.height + 1.25;
    const w = arcade.width, d = arcade.depth, top = floor + 7.4;
    for (let i = 0; i < 4; i++) {
      const [x, z] = face.point((w - 1.0) * (i / 3 - 0.5), d - 0.42);
      ctx.kit.cyl(0.40, 0.48, 7.4, 10, ctx.trim, x, (floor + top) / 2, z);
      ctx.kit.cyl(0.58, 0.60, 0.28, 10, ctx.trim, x, floor + 0.14, z);
      ctx.kit.box(1.14, 0.25, 1.14, ctx.trim, x, top - 0.12, z);
      ctx.addCircle(x, z, 0.48, top, floor);
    }
    face.box(0, top + 0.40, d / 2, w + 0.5, 0.8, d + 0.32, ctx.trim);
    const gable = new ctx.THREE.Shape();
    gable.moveTo(-w / 2, 0); gable.lineTo(w / 2, 0); gable.lineTo(0, w * 0.23); gable.closePath();
    const [x, z] = face.point(0, 0);
    ctx.kit.add(new ctx.THREE.ExtrudeGeometry(gable, { depth: d + 0.13, bevelEnabled: false }), ctx.trim,
      ctx.mat(x, top + 0.80, z, Math.atan2(e.nx, e.nz)));
    const front = [face.point(-w / 2, 0), face.point(w / 2, 0), face.point(w / 2, d), face.point(-w / 2, d)];
    ctx.addSolid({ ring: front, base: top, top: top + 0.8, bottomY: top });
    ctx.sign(f.inscription, arcade.edge, { y: top - ctx.base + 0.42, offset: d + 0.12, width: w * 0.82, color: '#554e46' });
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
    for (const dir of ['facing:250,145', 'facing:301,142', 'facing:295,59']) {
      const e = ctx.edge(dir), face = facade(ctx, e), bays = Math.max(2, Math.round(e.L / 3.8));
      for (let i = 0; i <= bays; i++) {
        const s = e.L * (i / bays - 0.5);
        face.box(s, ctx.base + 11.2, 0.23, 0.23, 11.1, 0.55, '#eeede5');
        if (i % 2 === 0) face.box(s, ctx.base + 2.65, 0.14, 1.12, 5.3, 0.36, '#a95e47');
      }
      face.box(0, ctx.base + 5.55, 0.17, e.L, 0.4, 0.48, '#dedfd8');
    }
    const west = ctx.edge('facing:216,109'), face = facade(ctx, west);
    const w = west.L, canopy = ctx.eave + 2.3;
    for (let i = 0; i < 5; i++) face.box(w * (i / 4 - 0.5), ctx.eave + 1.1, 0.2, 0.18, 2.2, 0.24, '#f1f0e8');
    face.box(0, canopy, -1.25, w + 1.5, 0.23, 4.8, '#f1f0e8');
  },
  // ESJ west entrance (photos: FAC 226, esj.umd.edu ESJ-Image10/14, the massing model ESJ-Image07). The west facade
  // is one plane (x = fx). From north to south: the brick gable wing with an upper terrace on a limestone plinth in
  // front of it; the limestone portal (4 tall square piers, 3 glazed bays, a solid attic carrying the name) standing
  // on the plinth; then the glass atrium (spec glassBox) and Holzapfel's west wing. The plinth face is a storey high
  // over the sunken court, with the glass vestibule of the lower entrance projecting from it under the portal. A
  // stair runs down from the terrace into the court along the plinth (stainless rails); a short flight on the
  // terrace's west side meets the plaza lawn.
  esjWest(ctx) {
    const { kit, height: H, addSolid, addSurface, feature: f } = ctx;
    const LIME = '#e6e1d6', LIME2 = '#d9d3c6', GLASS = '#a9c0c9', MULL = '#eef0f0', RAIL = '#c3c8cc', DOOR = '#5d6a70';
    const fx = f.fx ?? -34.5;                       // facade plane
    const [pz0, pz1] = f.portal ?? [-143, -130.4];  // portal span (north, south)
    const plinthZ1 = f.plinthTo ?? -121;            // plinth runs on under the atrium
    const top = f.plinthTop ?? 7.8;                 // upper (terrace / portal floor) level, absolute y
    const px = fx - (f.ledge ?? 2.2);               // plinth face
    const low = Math.min(H(px - 1, pz0), H(px - 1, plinthZ1), ctx.base) - 0.6;
    const rail = (x0, x1, z0, z1, y) => { // stainless rail: top bar + posts, with collision
      abox(kit, x0, x1, y + 0.98, y + 1.06, z0, z1, RAIL);
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.6));
      for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n; kit.box(0.06, 1.0, 0.06, RAIL, x, y + 0.5, z, 0); }
      addSolid({ ring: rect(Math.min(x0, x1) - 0.06, Math.max(x0, x1) + 0.06, Math.min(z0, z1) - 0.06, Math.max(z0, z1) + 0.06), base: y, top: y + 1.06, bottomY: y - 0.2 });
    };

    // 1. limestone plinth under the portal and atrium, with a walkable ledge and rail on top
    abox(kit, px, fx + 0.3, low, top, pz0, plinthZ1, LIME2);
    abox(kit, px - 0.15, fx, top - 0.25, top, pz0, plinthZ1, LIME); // coping
    addSolid({ ring: rect(px, fx + 0.3, pz0, plinthZ1), base: low, top, bottomY: low });
    rail(px + 0.15, px + 0.15, pz0 + 0.2, plinthZ1 - 0.2, top);

    // 2. the portal: 4 square piers on the plinth, glazed bays between them, solid attic with the name (spec sign)
    const pierTop = top + (f.pierH ?? 9.2), atticTop = pierTop + (f.atticH ?? 2.6), pd = 1.2, pw = 1.1, n = 4;
    const xF = fx - pd;                                // pier front face
    for (let i = 0; i < n; i++) {
      const zc = pz0 + pw / 2 + (i * (pz1 - pz0 - pw)) / (n - 1);
      abox(kit, xF, fx, top, pierTop, zc - pw / 2, zc + pw / 2, LIME);
      addSolid({ ring: rect(xF, fx, zc - pw / 2, zc + pw / 2), base: top, top: pierTop, bottomY: top });
    }
    abox(kit, xF - 0.15, fx, pierTop, atticTop, pz0 - 0.1, pz1 + 0.1, LIME);
    abox(kit, xF - 0.3, fx, atticTop - 0.25, atticTop, pz0 - 0.25, pz1 + 0.25, MULL); // cornice
    // glazing in the three bays, set just in front of the facade, with white mullions and floor transoms
    const gx = fx - 0.25;
    abox(kit, gx - 0.05, gx, top, pierTop, pz0 + pw, pz1 - pw, GLASS);
    for (let i = 0; i < n - 1; i++) {
      const za = pz0 + pw + (i * (pz1 - pz0 - pw)) / (n - 1), zb = za + (pz1 - pz0 - pw) / (n - 1) - pw;
      for (const t of [1 / 3, 2 / 3]) abox(kit, gx - 0.12, gx, top, pierTop, za + (zb - za) * t - 0.06, za + (zb - za) * t + 0.06, MULL);
    }
    for (const y of [top + 0.15, top + 4.6, top + 7.0]) abox(kit, gx - 0.12, gx, y - 0.08, y + 0.08, pz0 + pw, pz1 - pw, MULL);
    abox(kit, gx - 0.12, gx, top + 0.05, top + 2.9, (pz0 + pz1) / 2 - 1.0, (pz0 + pz1) / 2 + 1.0, DOOR); // upper doors

    // 3. glass vestibule of the lower (court-level) entrance, projecting from the plinth under the portal
    const vz = f.vestibuleZ ?? pz1 - 1.5, vw = 7, vd = 3.2;
    const vg = H(px - vd / 2, vz), vTop = Math.min(vg + 3.3, top - 0.4);
    abox(kit, px - vd, px, vg - 0.3, vTop - 0.3, vz - vw / 2, vz + vw / 2, GLASS);
    abox(kit, px - vd - 0.2, px, vTop - 0.3, vTop, vz - vw / 2 - 0.2, vz + vw / 2 + 0.2, MULL);       // roof slab
    for (const s of [-0.5, -0.17, 0.17, 0.5]) abox(kit, px - vd - 0.06, px - vd + 0.06, vg, vTop - 0.3, vz + s * vw - 0.07, vz + s * vw + 0.07, MULL);
    abox(kit, px - vd - 0.08, px - vd, vg, vg + 2.5, vz - 1.4, vz + 1.4, DOOR);                             // doors
    abox(kit, px - vd - 2.5, px - vd, vg - 0.3, vg + 0.04, vz - 3, vz + 3, LIME);                           // court paving
    addSolid({ ring: rect(px - vd, px, vz - vw / 2, vz + vw / 2), base: vg - 0.3, top: vTop, bottomY: vg - 0.3 });

    // 4. upper terrace in front of the brick gable wing (limestone walls, paved, walkable)
    const [tz0, tz1] = f.terraceZ ?? [-157, pz0], tx = fx - (f.terraceDepth ?? 11);
    const tLow = Math.min(H(tx, tz0), H(tx, tz1), H(fx, tz1)) - 0.6;
    abox(kit, tx, fx, tLow, top - 0.2, tz0, tz1, LIME2);
    abox(kit, tx - 0.15, fx, top - 0.2, top, tz0 - 0.15, tz1 + 0.15, LIME);
    addSolid({ ring: rect(tx, fx, tz0, tz1), base: tLow, top, bottomY: tLow });

    // 5. stair from the terrace down into the court, along the plinth (runs south), with rails
    // the stair runs just west of the vestibule so its foot lands in the open court
    const sw = 3.6, sx1 = px - vd - 0.4, sx0 = sx1 - sw, gC = H((sx0 + sx1) / 2, tz1 + 6);
    const ns = Math.max(2, Math.ceil((top - gC) / 0.17)), rise = (top - gC) / ns, run = 0.32, steps = [];
    for (let k = 0; k < ns; k++) {
      const y = top - rise * (k + 1), z0 = tz1 + run * k;
      abox(kit, sx0, sx1, Math.min(gC, y) - 0.6, y, z0, z0 + run, k % 2 ? LIME : LIME2);
      steps.push({ z0, z1: z0 + run, y });
    }
    const sEnd = tz1 + run * ns;
    addSurface({ bb: [sx0, tz1, sx1, sEnd], at: (x, z) => { if (x < sx0 || x > sx1) return null; for (const s of steps) if (z >= s.z0 && z <= s.z1) return s.y; return null; } });
    rail(sx0 - 0.05, sx0 - 0.05, tz1 + 0.1, sEnd, gC + 0.1);
    abox(kit, sx1, px, top - 0.25, top, tz1, tz1 + 0.6, LIME); // landing lip between stair and plinth
    // terrace rails: south edge west of the stair, and the west edge either side of the plaza flight
    rail(tx + 0.1, sx0 - 0.1, tz1 - 0.1, tz1 - 0.1, top);
    const wz = (tz0 + tz1) / 2, ww = 6;
    rail(tx + 0.1, tx + 0.1, tz0 + 0.2, wz - ww / 2, top); rail(tx + 0.1, tx + 0.1, wz + ww / 2, tz1 - 0.2, top);

    // 6. short flight from the terrace's west edge down to the plaza lawn
    const gW = H(tx - 2, wz);
    if (top - gW > 0.2) {
      const nw = Math.ceil((top - gW) / 0.17), rw = (top - gW) / nw, lv = [];
      for (let k = 0; k < nw; k++) { const y = top - rw * (k + 1), x1 = tx - run * k; abox(kit, x1 - run, x1, Math.min(gW, y) - 0.6, y, wz - ww / 2, wz + ww / 2, k % 2 ? LIME : LIME2); lv.push({ x0: x1 - run, x1, y }); }
      addSurface({ bb: [tx - run * nw, wz - ww / 2, tx, wz + ww / 2], at: (x, z) => { if (Math.abs(z - wz) > ww / 2) return null; for (const s of lv) if (x >= s.x0 && x <= s.x1) return s.y; return null; } });
    }
  },
};
