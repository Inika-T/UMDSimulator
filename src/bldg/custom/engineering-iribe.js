// Local coordinates across a facade, above building grade, and out from the wall.
function facadeBox(ctx) {
  const e = ctx.edge(ctx.feature.edge), [x, z] = e.at(ctx.feature.at ?? 0.5);
  const rotation = Math.atan2(e.nx, e.nz);
  return (s, y, out, width, height, depth, color) => ctx.kit.box(width, height, depth, color,
    x + s * e.rx + out * e.nx, ctx.base + y, z + s * e.rz + out * e.nz, rotation);
}

function martinPortal(ctx) {
  const box = facadeBox(ctx), limestone = '#d9d0bd';
  box(0, 9.9, 0.3, 14, 19.8, 0.65, limestone);
  for (const s of [-4.2, 0, 4.2]) {
    for (const y of [2.3, 7.3, 12.2]) box(s, y, 0.7, 2.2, 2.8, 0.16, '#5e6562');
  }
  for (const s of [-6.3, -2.1, 2.1, 6.3]) box(s, 7.85, 1.15, 0.95, 15.7, 1.2, limestone);
  box(0, 15.9, 1.05, 13.7, 0.7, 1.65, '#e4dccc');
}

function libraryBalustrade(ctx) {
  const box = facadeBox(ctx), width = 24.2, y = ctx.feature.height;
  box(0, y, 3.9, width, 0.22, 0.45, '#e0d7c7');
  for (let i = 0; i <= 30; i++) box(width * (i / 30 - 0.5), y + 0.59, 3.9,
    i % 5 === 0 ? 0.55 : 0.16, 1.05, 0.28, '#e0d7c7');
  box(0, y + 1.18, 3.9, width + 0.35, 0.26, 0.48, '#eee8d9');
}

// Dichroic glazing on the upper lab. The slightly uneven mullions and changes
// from violet to turquoise approximate the colour shift of the real glass.
function ideaWindow(ctx) {
  const box = facadeBox(ctx), w = 8.5, bottom = 7.4, h = 14.7;
  const colors = ['#886bb3', '#897bc0', '#668dbc', '#69a5b7', '#58aaa8', '#70b5a6'];
  box(0, bottom + h / 2, 0.23, w + 0.15, h + 0.15, 0.36, '#374b59');
  for (let row = 0; row < 6; row++) {
    const n = row % 2 ? 5 : 4;
    for (let j = 0; j < n; j++) box(w * ((j + 0.5) / n - 0.5), bottom + h * (row + 0.5) / 6,
      0.44, w / n - 0.12, h / 6 - 0.11, 0.08, colors[Math.min(5, 5 - row + (j === n - 1 ? 1 : 0))]);
  }
  box(0, bottom - 0.35, 0.9, w + 1.1, 0.65, 2.1, '#e7e6dc');
  box(0, bottom + h + 0.55, 1, w + 1.25, 1.1, 2.3, '#ebe9df');
}

function labGlazing(ctx) {
  const box = facadeBox(ctx), face = ctx.edge(ctx.feature.edge);
  const width = Math.min(ctx.feature.width, face.L - 0.5), height = ctx.feature.height;
  // The service elevation at Mote and the curtain wall at Chemistry have
  // different bay widths and depths, measured in their respective spec.
  const n = Math.max(1, Math.round(width / ctx.feature.spacing));
  const y0 = ctx.feature.sill;
  box(0, y0 + height / 2, 0.14, width, height, 0.2, ctx.feature.color);
  for (let i = 0; i <= n; i++) {
    box(width * (i / n - 0.5), y0 + height / 2, 0.28, 0.18, height, ctx.feature.depth, '#bbc1be');
  }
  for (let floor = 1; floor < ctx.feature.floors; floor++)
    box(0, y0 + height * floor / ctx.feature.floors, 0.29, width, 0.16, 0.24, '#a4aeac');
}

function chemistryCrown({ block, base }) {
  block([[240.5,-444],[260.4,-446.2],[258.8,-430],[259.5,-380],[241,-377.6]], {
    base, height: 24.6, minHeight: 17.2, wall: '#a95e42',
    windows: { type: 'none' }, roof: { shape: 'flat', parapet: 0.7, color: '#b3b4ad' },
  });
}

// Pitched or glazed roof over one part of a flat-roofed building: a thin wall ring (minHeight..height, set just below
// the host parapet) with its own roof. feature: ring [[x,z]...], minHeight, height, wall, roof {...}.
function roofBlock({ block, base, feature: f }) {
  block(f.ring, { base, height: f.height, minHeight: f.minHeight, wall: f.wall,
    windows: f.windows || { type: 'none' }, roof: f.roof });
}

// Biosciences Research Building entrance court (Kerry, 2026-12-17): the U-shaped court open to Campus Drive between the
// west wing and Biology-Psychology, 7.8 m wide, widening to 15 m at the back where the doors are. Low brick-curbed
// bush beds on both sides of the walk, two bike racks parallel to the walls, cream stone-and-glass cladding beside the doors.
function bioCourt(ctx) {
  const { kit, THREE: T } = ctx, h = ctx.height;
  const BRICKC = '#8d4a36', SOIL = '#4a3a2c', GREENS = ['#3f6a38', '#4a7a40', '#365e32', '#527f44'];
  const bed = (x0, x1, z0, z1) => { // a bush bed over [x0,x1] x [z0,z1] (z0 < z1), curbed, stepped with the ground
    const n = Math.max(1, Math.round((z1 - z0) / 4)), dz = (z1 - z0) / n;
    for (let i = 0; i < n; i++) {
      const za = z0 + i * dz, zc = za + dz / 2, xc = (x0 + x1) / 2, g = Math.max(h(x0, zc), h(x1, zc), h(xc, zc));
      kit.box(x1 - x0, 0.45, dz, BRICKC, xc, g + 0.1, zc);
      kit.box(x1 - x0 - 0.3, 0.06, dz - 0.0, SOIL, xc, g + 0.35, zc);
      ctx.addSolid({ ring: [[x0, za], [x1, za], [x1, za + dz], [x0, za + dz]], base: g + 0.33, top: g + 0.33, bottomY: g - 1, name: ctx.name, id: ctx.b?.id });
      for (let k = 0; k < 2; k++) {
        const r = 0.5 + 0.1 * ((i + k) % 3), bz = za + dz * (k ? 0.75 : 0.28), bx = xc + (k ? -0.12 : 0.12);
        kit.sphere(r, GREENS[(i * 2 + k) % 4], bx, g + 0.38 + r * 0.55, bz, 1, 0.85, 1, 7, 5);
      }
    }
  };
  // walk strip x -102.8..-95: beds against both walls, the clear walk 5.3 m between them
  bed(-102.6, -101.4, -318, -296);
  bed(-96.4, -95.2, -318, -296);
  // back of the court: beds in the corners either side of the door
  bed(-102.6, -101.4, -346, -334);
  bed(-88.6, -87.4, -346, -334);
  // bike racks (wave hoops along the wall, some bikes parked), parallel to the walls
  const rack = (x, z, ry) => {
    const g = h(x, z), c = Math.cos(ry), s = Math.sin(ry), at = (lx) => [x + c * lx, z - s * lx];
    for (let i = 0; i < 5; i++) { const [hx, hz] = at(-1.6 + i * 0.8); kit.geo(new T.TorusGeometry(0.4, 0.035, 5, 10, Math.PI), '#7a8086', hx, g + 0.45, hz, ry); }
    for (const i of [0, 2, 3]) {
      const [bx, bz] = at(-1.6 + i * 0.8);
      for (const d of [-0.5, 0.5]) { const wx = bx - s * d * 1, wz = bz - c * d * 1; kit.geo(new T.TorusGeometry(0.32, 0.03, 5, 14), '#1c1c1c', wx, g + 0.34, wz, ry + Math.PI / 2); }
      kit.box(0.05, 0.05, 0.9, ['#2d5a8a', '#b8202e', '#3f6a3c'][i % 3], bx, g + 0.6, bz, ry + Math.PI / 2);
    }
    const hx = Math.abs(s) > 0.7 ? 0.85 : 1.8, hz = Math.abs(s) > 0.7 ? 1.8 : 0.85;
    ctx.addSolid({ ring: [[x - hx, z - hz], [x + hx, z - hz], [x + hx, z + hz], [x - hx, z + hz]], base: g + 0.9, top: g + 0.9, bottomY: g - 1, name: ctx.name, id: ctx.b?.id });
  };
  rack(-100.4, -341.5, Math.PI / 2); // along the wing wall, N-S
  rack(-89.6, -341.5, Math.PI / 2);  // along the east wall
  // cream stone-and-glass cladding either side of the back doors (three storeys of large grouped windows)
  const clad = (x0, x1) => ctx.block([[x0, -352], [x1, -352], [x1, -350.7], [x0, -350.7]], { base: ctx.base, height: 12.6, wall: '#e3d6b8',
    windows: { type: 'curtain', floors: 3, floorHeight: 4.2, width: 1.8, spacing: 2.2, frame: '#a8bcc4' }, roof: { shape: 'flat', parapet: 0.3 } });
  clad(-101.6, -97.6);
  clad(-92.2, -88.4);
}

function biosciencePorch(ctx) {
  const e = ctx.edge(ctx.feature.edge), [cx, cz] = e.at(0.5);
  const angle = Math.atan2(e.nx, e.nz), radius = 5.6;
  const y = Math.max(ctx.base, ctx.height(cx + radius * e.nx, cz + radius * e.nz));
  const point = (a, r) => [cx + r * (Math.cos(a) * e.rx + Math.sin(a) * e.nx),
    cz + r * (Math.cos(a) * e.rz + Math.sin(a) * e.nz)];
  const cornice = new ctx.THREE.CylinderGeometry(radius, radius, 0.85, 12, 1, false, -Math.PI / 2, Math.PI);
  ctx.kit.add(cornice, '#d9d0bd', ctx.mat(cx, y + 9.2, cz, angle));
  const ring = [];
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI * i / 12, [x, z] = point(a, radius - 0.25);
    ring.push(point(a, radius));
    ctx.kit.box(0.09, 0.85, 0.09, '#555857', x, y + 10.0, z);
    if (i < 12) {
      const [bx, bz] = point(Math.PI * (i + 1) / 12, radius - 0.25);
      ctx.kit.box(Math.hypot(bx - x, bz - z), 0.11, 0.11, '#525655',
        (bx + x) / 2, y + 10.42, (bz + z) / 2, Math.atan2(z - bz, bx - x));
    }
    if (i % 3 === 0) {
      // Plant each column on its own patch of ground (the courtyard slopes); keep the capital at the common top.
      const r = 0.41, foot = Math.min(ctx.height(x, z), ctx.height(x + r, z), ctx.height(x - r, z), ctx.height(x, z + r), ctx.height(x, z - r)) - 0.15;
      const top = y + 8.8;
      ctx.kit.cyl(0.36, r, top - foot, 10, '#e5dece', x, (top + foot) / 2, z);
      ctx.addCircle(x, z, r, top, foot - 0.1);
    }
  }
  ctx.addSolid({ ring, base: y + 8.77, bottomY: y + 8.77, top: y + 9.63, name: ctx.name, id: ctx.b.id });
}

// Chemical & Nuclear Engineering Building south entrance, after the UMD Facilities photo of building 090 and Kerry's
// notes: a deep limestone beam on two brick piers between the wings; a concrete floor under all of it; a two-storey
// glass entrance wall with limestone fins on the west SIDE wall of the porch; a raised brick wall, benches and a bike rack
// in each outer bay; low spreading junipers from the porch out to the sidewalk either side of the walk; a small tree; a
// columnar evergreen by the west wing.
function chePortico(ctx) {
  const { kit, THREE: T } = ctx, h = ctx.height;
  const e = ctx.edge('S'), P = e.at(0.5), ry = Math.atan2(e.nx, e.nz);
  const W = (s, o) => [P[0] + s * e.rx + o * e.nx, P[1] + s * e.rz + o * e.nz];
  const box = (s, y, o, w, ht, d, color) => { const [x, z] = W(s, o); kit.box(w, ht, d, color, x, y, z, ry); };
  const solid = (s0, s1, o0, o1, top, bottom) => ctx.addSolid({ ring: [W(s0, o0), W(s1, o0), W(s1, o1), W(s0, o1)],
    base: top, top, bottomY: bottom, name: ctx.name, id: ctx.b?.id });
  const leaves = new ctx.Kit((hex) => new T.Color(hex), ctx.kit.parts); // plants: single sRGB decode, as at McKeldin
  const BRICKC = '#9c5a44', JOINT = '#6e3628', LIME = '#c6bfb0', COPING = '#8f9396', PAVE = '#c4bdb0';
  const g = Math.max(ctx.base, h(...W(0, 0.2))), soffit = g + 9.4, top = ctx.base + 11.95;

  // limestone beam (lettering is the spec's 'sign' feature), shallow panel joints and a metal coping
  box(0, (soffit + top) / 2, -0.35, 22.2, top - soffit, 1.2, LIME);
  box(0, top + 0.09, -0.35, 22.35, 0.18, 1.35, COPING);
  for (const s of [-8.3, -5.55, 5.55, 8.3]) box(s, (soffit + top) / 2, 0.253, 0.035, top - soffit, 0.01, '#a39d90');
  ctx.addSolid({ ring: [W(-11.1, -0.95), W(11.1, -0.95), W(11.1, 0.25), W(-11.1, 0.25)], base: soffit, top: top + 0.18, bottomY: soffit, name: ctx.name, id: ctx.b?.id });

  // two brick piers, each with the vertical joint down its face
  for (const s of [-3.6, 3.6]) {
    const foot = h(...W(s, -0.35)) - 0.5;
    box(s, (soffit + foot) / 2, -0.35, 1.05, soffit - foot, 1.0, BRICKC);
    box(s, (soffit + foot) / 2, 0.153, 0.09, soffit - foot, 0.012, JOINT);
    solid(s - 0.53, s + 0.53, -0.85, 0.15, soffit, foot);
  }

  // glass entrance wall on the west side wall of the porch, facing east (u runs along the wall, out from the beam line)
  const wall = -10.7, mid = -4.1, f = h(...W(wall + 0.5, mid));
  const side = (u, y, proud, width, ht, d, color) => box(wall + proud, y, u, d, ht, width, color);
  side(mid, f + 4.3, 0.06, 5.8, 8.6, 0.2, '#aebbb8');
  side(mid, f + 9.55, 0.08, 6.0, 1.9, 0.3, LIME);
  side(mid, f + 4.55, 0.2, 5.8, 1.25, 0.14, LIME);
  for (const du of [-2.9, -0.97, 0.97, 2.9]) side(mid + du, f + 4.3, 0.3, 0.24, 8.6, 0.3, LIME);
  for (const du of [-1.93, 0, 1.93]) {
    side(mid + du, f + 6.9, 0.18, 0.07, 3.4, 0.05, '#e4e6e2');
    side(mid + du, f + 3.05, 0.18, 1.7, 0.09, 0.05, '#e4e6e2');
  }
  for (const du of [-1.93, 1.93]) side(mid + du, f + 1.55, 0.18, 0.07, 3.0, 0.05, '#e4e6e2');
  side(mid, f + 1.4, 0.19, 1.7, 2.8, 0.06, '#e4e6e2');
  for (const sd of [-1, 1]) {
    side(mid + sd * 0.4, f + 1.33, 0.23, 0.7, 2.55, 0.04, '#27313a');
    side(mid + sd * 0.11, f + 1.15, 0.27, 0.05, 0.6, 0.05, '#c9ccce');
  }
  side(mid, f + 3.55, 0.18, 1.7, 0.9, 0.05, '#47535a');
  const [dx, dz] = W(wall + 0.35, mid);
  ctx.addDoor(dx, dz, e.rx, e.rz, f, 1.6);

  // concrete under the whole porch, and the walk from it out to the sidewalk; small slabs following the ground
  const paving = (s0, s1, o0, o1) => {
    const n = Math.ceil((s1 - s0) / 1.2), m = Math.ceil((o1 - o0) / 1.2), w = (s1 - s0) / n, d = (o1 - o0) / m;
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
      const s = s0 + w * (i + 0.5), o = o0 + d * (k + 0.5);
      box(s, h(...W(s, o)), o, w, 0.1, d, PAVE);
    }
  };
  paving(-10.75, 10.8, -7.4, 0.3);
  paving(-2.7, 2.7, 0.3, 6.9);

  // spreading junipers: many low, flat, overlapping clumps, ragged in outline
  const NEEDLE = ['#56752f', '#668634', '#48682c', '#749440'];
  const junipers = (s0, s1, o0, o1) => {
    const nx = Math.round((s1 - s0) / 0.75), nz = Math.round((o1 - o0) / 0.7);
    for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) {
      const j = (i * 7 + k * 13) % 11, s = s0 + ((s1 - s0) * i) / nx + (j % 3 - 1) * 0.18, o = o0 + ((o1 - o0) * k) / nz + (j % 4 - 1.5) * 0.12;
      const r = 0.42 + (j % 5) * 0.06, [x, z] = W(s, o), y = h(x, z);
      leaves.sphere(r, NEEDLE[j % 4], x, y + r * 0.4 + (j % 3) * 0.07, z, 1.15, 0.7, 1.15, 7, 4);
      for (const a of [j, j + 2.6]) leaves.cone(0.13, 0.65, 5, NEEDLE[(j + 1) % 4], x + Math.cos(a) * r, y + r * 0.6, z + Math.sin(a) * r, a, 1.05);
    }
    solid(s0, s1, o0, o1, h(...W((s0 + s1) / 2, (o0 + o1) / 2)) + 0.6, g - 1);
  };
  junipers(-10.1, -3.5, 0.9, 5.9);
  junipers(3.5, 10.1, 0.9, 5.9);

  // each outer bay, mirrored (the middle bay stays clear): a raised brick wall in line with the piers, from the pier to
  // the wing wall; benches just in front of it, facing the bike rack on the back building wall
  // (the Veo bikes and scooters parked in it are the rideable ones, placed by props.js)
  for (const sd of [-1, 1]) {
    const range = (a, b, o0, o1, top, bottom) => solid(Math.min(sd * a, sd * b), Math.max(sd * a, sd * b), o0, o1, top, bottom);
    const wy = h(...W(sd * 7.4, -0.35));
    box(sd * 7.45, wy + 0.4, -0.35, 6.7, 1.6, 0.4, BRICKC);
    box(sd * 7.45, wy + 1.25, -0.35, 6.7, 0.1, 0.52, JOINT);
    range(4.1, 10.8, -0.55, -0.15, wy + 1.3, wy - 1);

    for (let i = 0; i < 6; i++) {
      const s = sd * (4.9 + i * 0.95), y = h(...W(s, -6.25));
      const [x, z] = W(s, -6.25);
      kit.geo(new T.TorusGeometry(0.42, 0.035, 5, 10, Math.PI), '#7a8086', x, y + 0.5, z, ry);
      for (const d of [-0.42, 0.42]) box(s + d, y + 0.28, -6.25, 0.07, 0.5, 0.07, '#7a8086');
    }

    for (const a of [5.8, 8.9]) {
      const s = sd * a, y = h(...W(s, -1.35)) + 0.05;
      box(s, y + 0.46, -1.33, 2.1, 0.07, 0.5, '#8a5f3c');
      for (const hy of [0.7, 0.9]) box(s, y + hy, -1.09, 2.1, 0.13, 0.07, '#8a5f3c');
      for (const d of [-0.9, 0.9]) {
        box(s + d, y + 0.22, -1.33, 0.08, 0.44, 0.46, '#2b2e31');
        box(s + d, y + 0.68, -1.09, 0.08, 0.6, 0.07, '#2b2e31');
      }
      solid(s - 1.05, s + 1.05, -1.6, -1.05, y + 0.5, y - 1);
    }
  }

  // the small tree in the middle of the porch, in a circle of dirt
  const [tx, tz] = W(0, -5.55), ty = h(tx, tz);
  kit.cyl(1.25, 1.25, 0.06, 24, '#6a4f38', tx, ty + 0.06, tz);
  kit.cyl(0.11, 0.17, 2.0, 7, '#5a4636', tx, ty + 1.0, tz);
  for (const [a, y, b, r, i] of [[0, 3.1, 0, 1.3, 0], [-0.8, 2.6, 0.3, 0.9, 2], [0.85, 2.7, -0.2, 0.95, 1], [0.2, 4.0, 0.1, 0.85, 1], [-0.3, 2.3, -0.6, 0.75, 0]])
    leaves.sphere(r, ['#3f6a38', '#4a7a40', '#365e32'][i], tx + a, ty + y, tz + b, 1, 0.9, 1, 8, 6);
  ctx.addCircle(tx, tz, 0.25, ty + 2.2, ty - 0.5);

  // the blue emergency-phone post and its sign, by the west end of the bushes
  const [px, pz] = W(-12.0, 4.6), py = h(px, pz), BLUE = '#1f3fa6';
  kit.cyl(0.07, 0.07, 3.3, 8, BLUE, px, py + 1.65, pz);
  kit.box(0.4, 1.45, 0.26, BLUE, px, py + 1.3, pz, ry);
  kit.sphere(0.16, '#5f8dff', px, py + 3.42, pz);
  const face = ctx.signMaterial('EMERGENCY', { bg: BLUE, fg: '#ffffff', font: '700 72px Helvetica, Arial, sans-serif', w: 512, h: 96 });
  for (const side of [1, -1]) {
    const m = new T.Mesh(new T.PlaneGeometry(1.3, 0.25), face);
    m.position.set(px + e.nx * 0.135 * side, py + 1.3, pz + e.nz * 0.135 * side);
    m.rotation.set(0, side > 0 ? ry : ry + Math.PI, -Math.PI / 2, 'YXZ');
    ctx.scene.add(m);
  }
  ctx.addCircle(px, pz, 0.25, py + 3.5, py - 0.5);

  // the columnar evergreen in front of the west wing
  const [cx, cz] = W(-15.5, 1.3), cy = h(cx, cz);
  kit.cyl(0.18, 0.24, 1.4, 7, '#4d3b2e', cx, cy + 0.7, cz);
  for (let i = 0; i < 7; i++) leaves.cone(1.45 - i * 0.15, 3.0, 9, i % 2 ? '#2f4f2c' : '#355a31', cx, cy + 2.2 + i * 1.35, cz, i * 0.9);
  ctx.addCircle(cx, cz, 0.6, cy + 8, cy - 0.5);
}

export default { martinPortal, libraryBalustrade, ideaWindow, labGlazing, chemistryCrown, biosciencePorch, bioCourt, roofBlock, chePortico };
