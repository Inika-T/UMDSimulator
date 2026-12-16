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
      ctx.kit.cyl(0.36, 0.41, 8.8, 10, '#e5dece', x, y + 4.4, z);
      ctx.addCircle(x, z, 0.41, y + 8.8, y - 0.3);
    }
  }
  ctx.addSolid({ ring, base: y + 8.77, bottomY: y + 8.77, top: y + 9.63, name: ctx.name, id: ctx.b.id });
}

export default { martinPortal, libraryBalustrade, ideaWindow, labGlazing, chemistryCrown, biosciencePorch, roofBlock };
