// Hand-written builders for the north-campus-east zone, used by specs with features: [{ type: 'custom', name }].
// Each export: (ctx) => void. See src/bldg/README.md for ctx.
import { HERITAGE } from '../../grades.js';

// Kim Engineering Building: the four-storey glazed rotunda on the plaza at the south-west of the courtyard.
// feature fields: at [x, z] (game metres), radius, height.
function kimRotunda(ctx) {
  const f = ctx.feature || {};
  const [x, z] = f.at;
  const r = f.radius, h = f.height;
  const y0 = ctx.base;
  const k = ctx.kit;
  const white = '#ece9df', glass = '#90aeb8';
  // plinth, glass drum, white piers, floor bands, cornice and a low flat cap
  k.cyl(r + 0.3, r + 0.3, 0.9, 20, '#c9c0b0', x, y0 + 0.45, z);
  k.cyl(r - 0.2, r - 0.2, h - 2.2, 20, glass, x, y0 + 0.9 + (h - 2.2) / 2, z);
  const piers = 12;
  for (let i = 0; i < piers; i++) {
    const a = ((i + 0.5) / piers) * Math.PI * 2;
    k.box(1.05, h - 1.3, 0.85, white, x + Math.sin(a) * r, y0 + (h - 1.3) / 2, z + Math.cos(a) * r, a);
  }
  for (let fl = 1; fl < 4; fl++) k.cyl(r - 0.08, r - 0.08, 0.28, 20, '#c0c8c7', x, y0 + 0.9 + fl * ((h - 2.2) / 4), z);
  // Double door and transom between the front pair of stone piers.
  const doorZ = z + r + 0.34;
  ctx.addDoor(x, doorZ, 0, 1, y0, 3.7);
  k.box(5.25, 0.18, 2.35, white, x, y0 + 3.72, doorZ + 0.82);
  k.box(3.7, 3.6, 0.68, '#d8d9d3', x, y0 + 1.8, doorZ - 0.25);
  for (const side of [-1, 1]) {
    k.box(1.61, 2.45, 0.12, '#596b73', x + side * 0.87, y0 + 1.35, doorZ + 0.12);
    k.box(0.05, 0.52, 0.11, '#d3d3cd', x + side * 0.20, y0 + 1.15, doorZ + 0.23);
  }
  k.box(3.35, 0.68, 0.12, glass, x, y0 + 3.07, doorZ + 0.12);
  k.cyl(r + 0.6, r + 0.6, 1.3, 20, white, x, y0 + h - 0.65, z);
  k.cyl(r - 0.4, r - 0.4, 0.5, 20, '#9a9ea3', x, y0 + h + 0.25, z);
  ctx.addCircle(x, z, r + 0.3, y0 + h + 0.5, y0);
}

// The sunshade wraps the corner above the glazed entry. The openings in its
// horizontal blades change width along the elevation, like the architect's DNA motif.
function clarkSunshade({ kit, edge, base, feature, addDoor, height }) {
  for (const frontage of feature.frontages) {
    const face = edge(frontage);
    const rotation = Math.atan2(face.nx, face.nz);
    const bays = Math.max(2, Math.round(face.L / 4));
    const width = (face.L - 1.0) / bays;
    for (let bay = 0; bay < bays; bay++) {
      const [x, z] = face.at((bay + 0.5) / bays);
      const box = (w, h, d, y, out, color) =>
        kit.box(w, h, d, color, x + out * face.nx, base + y, z + out * face.nz, rotation);
      box(0.12, 16.5, 0.55, 14.75, 0.31, '#5d504b');
      for (let row = 0; row < 8; row++) {   // 5 tall floors behind large louvre panels: fewer, wider-spaced blades
        const phase = (bay + 2 * Math.floor(row / 2)) % 7;
        const blade = phase === 0 || phase === 1 ? width * 0.62 : width - 0.06;
        box(blade, 0.3, 0.48, 6.9 + row * 2.05, 0.58, '#765347');
      }
    }
  }
  // The stair window turns down to the west entrance at the opposite end of the screen.
  const west = edge('facing:318,-613'), angle = Math.atan2(west.nx, west.nz);
  // Edge.at runs left to right as seen from outside, regardless of ring winding.
  const [x, z] = west.at(0.89);
  const y = height(x, z);
  const box = (s, h, out, w, bh, d, color) => kit.box(w, bh, d, color,
    x + s * west.rx + out * west.nx, h, z + s * west.rz + out * west.nz, angle);
  box(0, base + 12, 0.22, 5.3, 23.6, 0.4, '#63412e');
  box(0, base + 13.6, 0.46, 4.6, 18.6, 0.16, '#8da9b3');
  for (let i = 1; i <= 5; i++) box(0, base + 4.3 + i * 3.1, 0.57, 4.7, 0.12, 0.12, '#373a3b');
  for (const s of [-1.1, 0, 1.1]) box(s, base + 13.6, 0.57, 0.09, 18.6, 0.12, '#373a3b');
  box(0, y + 1.85, 0.55, 4.25, 3.7, 0.32, '#dbad47');
  for (const side of [-1, 1]) box(side * 0.91, y + 1.61, 0.74, 1.72, 3.22, 0.1, '#8da9b3');
  addDoor(x + 0.8 * west.nx, z + 0.8 * west.nz, west.nx, west.nz, y, 3.6);
}

function atlanticBay({ kit, THREE, mat, edge, feature, base, addCircle }) {
  base += feature.landingHeight;
  const e = edge(feature.edge, 1), [cx, cz] = e.at(0.5), rotation = Math.atan2(e.nx, e.nz);
  // The plaza arcade is set into the ground floor of the western pavilion.
  for (let i = 0; i < 7; i++) {
    if (i === 3) continue; // open route to the recessed central doors
    const [x, z] = e.at((i + 0.5) / 7);
    kit.box(0.78, 4.05, 0.82, '#a46a51', x - 0.45 * e.nx, base + 2, z - 0.45 * e.nz, rotation);
    addCircle(x - 0.45 * e.nx, z - 0.45 * e.nz, 0.55, base + 4.05, base - 0.3);
  }
  const radius = 2.75;
  const drum = (r, y, h, color) => kit.add(
    new THREE.CylinderGeometry(r, r, h, 10, 1, false, -Math.PI / 2, Math.PI),
    color, mat(cx, base + y, cz, rotation));
  drum(radius, 9.5, 10.9, '#77a4a4');
  for (const y of [4.3, 8.1, 11.8, 15]) drum(radius + 0.14, y, 0.45, '#d3cebf');
  for (let i = 1; i < 6; i++) {
    const a = Math.PI * i / 6;
    kit.box(0.11, 10.5, 0.11, '#c6ccc7',
      cx + radius * (Math.cos(a) * e.rx + Math.sin(a) * e.nx), base + 9.5,
      cz + radius * (Math.cos(a) * e.rz + Math.sin(a) * e.nz), rotation);
  }
}

// The west portico has three white-framed windows between the two door pairs.
function cambridgeEntry({ kit, edge, base, height }) {
  const white = '#eee9dd';
  for (const at of [0.13, 0.87]) {
    const e = edge('facing:-154,-693', 1), [x, z] = e.at(at);
    const y = height(x + e.nx * 0.5, z + e.nz * 0.5);
    const angle = Math.atan2(e.nx, e.nz);
    for (const side of [-1, 1]) {
      const dx = x + side * 0.44 * e.rx, dz = z + side * 0.44 * e.rz;
      kit.box(0.84, 2.45, 0.07, white, dx + 0.22 * e.nx, y + 1.225, dz + 0.22 * e.nz, angle);
      kit.box(0.63, 1.25, 0.05, '#9fb5bd', dx + 0.28 * e.nx, y + 1.56, dz + 0.28 * e.nz, angle);
    }
  }
  for (const z of [-695.4, -693, -690.6]) {
    kit.box(0.12, 2.5, 2.4, white, -141.03, base + 2.01, z);
    for (const side of [-1, 1]) {
      kit.box(0.08, 2.24, 0.98, '#9fb5bd', -141.13, base + 2.01, z + side * 0.54);
    }
    kit.box(0.08, 0.09, 2.3, white, -141.2, base + 2.24, z);
  }
}

function cambriaFront({ kit, edge, base, height, addDoor }) {
  const street = edge('facing:766,-793'), tower = edge('facing:798,-819');
  const panel = (e, at, y, out, w, h, d, color) => {
    const [x, z] = e.at(at);
    kit.box(w, h, d, color, x + out * e.nx, y, z + out * e.nz, Math.atan2(e.nx, e.nz));
  };
  // Repeated blue window stacks above the storefront, with dark spandrels.
  for (let bay = 0; bay < 9; bay++) {
    const at = (bay + 0.5) / 9;
    panel(street, at, base + 12.82, 0.16, 2.28, 15.5, 0.14, '#344757');
    for (let i = 0; i < 5; i++) {
      panel(street, at, base + 6.32 + i * 3.25, 0.26, 2.03, 2.35, 0.09, '#86a7b9');
    }
  }
  const [x, z] = tower.at(0.78);
  const px = x + 1.16 * tower.nx, pz = z + 1.16 * tower.nz;
  const y = height(px, pz);
  addDoor(px, pz, tower.nx, tower.nz, y, 4.2);
  panel(tower, 0.78, y + 1.55, 1.22, 4.6, 3.1, 0.18, '#e3d7be');
  for (const side of [-1, 1]) {
    panel(tower, 0.78 + side * 1.05 / tower.L, y + 1.42, 1.34, 1.94, 2.84, 0.1, '#849da9');
  }
  panel(tower, 0.78, y + 4.85, 2.14, 5.8, 0.2, 2.7, '#96b2b9');
}

function animalScienceEntry({ kit, base, block }) {
  const stone = '#c9bfb6';
  // Keep the glass-block stair face outside the east projection, above the steps.
  block([[241,-589],[247.5,-589],[247.5,-582.8],[241,-582.8]], {
    minHeight: 9.4, height: 12.5, wall: stone, windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.2 },
  });
  for (const z of [-589, -582.8]) kit.box(0.94, 12.5, 0.62, stone, 247.68, base + 6.25, z);
  kit.box(0.24, 6.65, 5.65, '#88a3a4', 247.7, base + 8.35, -585.9);
  for (const h of [5, 8.3, 11.7]) kit.box(0.42, 0.44, 5.8, stone, 247.85, base + h, -585.9);
  for (const z of [-587.3, -585.9, -584.5]) kit.box(0.14, 6.45, 0.1, '#525f60', 247.88, base + 8.3, z);
  // copper-green lean-to on the left (south) shoulder of the tower
  kit.box(2.2, 5.2, 4.2, '#8fb3a2', 246.5, base + 2.6, -580.6);
  kit.box(2.6, 0.2, 4.4, '#7c9d8c', 246.4, base + 5.3, -580.6, 0, 0, 0.35);
}

function publicHealthEntry({ kit, edge, base, height, feature, addCircle }) {
  const e = edge(feature.edge), [x, z] = e.at(0.5), y = Math.max(base, height(x, z));
  const rotation = Math.atan2(e.nx, e.nz);
  const box = (s, h, out, w, bh, d, color, pitch = 0) => kit.box(w, bh, d, color,
    x + s * e.rx + out * e.nx, y + h, z + s * e.rz + out * e.nz, rotation, pitch);
  box(0, 4.1, 0.24, 8.6, 7.1, 0.15, '#8ca7ad');
  for (const s of [-4.2, -2.1, 0, 2.1, 4.2]) box(s, 4.1, 0.36, 0.12, 7.1, 0.14, '#d4d6ce');
  for (const h of [3.55, 5.6]) box(0, h, 0.36, 8.6, 0.12, 0.14, '#d4d6ce');
  for (const s of [-3.1, -1.05, 1.05, 3.1]) box(s, 2.08, 0.39, 1.78, 2.68, 0.12, '#465d67');
  // Flank the central path so the canopy supports don't block the stairs.
  for (const s of [-4, -1.95, 1.95, 4]) {
    if (Math.abs(s) > 3) box(s, 2.6, 3.9, 0.9, 5.2, 0.9, '#beb7a6');   // two stone piers at the front corners
    else box(s, 3.0, 3.9, 0.14, 6.0, 0.14, '#474e50');                 // thin steel columns between them
    if (Math.abs(s) > 3) box(s, 6.6, 3.9, 0.18, 3.1, 0.18, '#474e50');
    addCircle(x + s * e.rx + 3.9 * e.nx, z + s * e.rz + 3.9 * e.nz, 0.39, y + 7.9, y - 0.3);
  }
  box(0, 8.1, 2.4, 9.4, 0.22, 5.4, '#a4683c', -0.22);
  box(0, 8.26, 2.4, 9.52, 0.13, 5.5, '#52585a', -0.22);
}

// Use the baked courtyard ring so the glazing follows the actual void from
// ground level to the roof, including its rotated long axis.
function physicsEllipse({ kit, feature, base, eave, addCircle }) {
  const ring = feature.courtyard;
  // Match the bridge clearance rather than splitting the lobby into regular floors.
  const lobby = 5.3, upper = (eave - base - lobby) / 5;
  const glass = ['#7897a5', '#96adb4', '#b0242c', '#8fa5b5', '#829da8', '#bf2c32'];
  const cx = ring.reduce((sum, p) => sum + p[0], 0) / ring.length;
  const cz = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length];
    const length = Math.hypot(bx - ax, bz - az);
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    let nx = (bz - az) / length, nz = (ax - bx) / length;
    if ((cx - mx) * nx + (cz - mz) * nz < 0) { nx = -nx; nz = -nz; }
    const angle = Math.atan2(nx, nz), count = Math.max(1, Math.round(length / 1.65));
    const bridge = i === 0 || i >= 13 || (i >= 5 && i <= 7);
    for (let level = 0; level <= 5; level++) {
      const cap = level === 5;
      kit.box(length + 0.08, cap ? 0.42 : 0.2, cap ? 0.52 : 0.23, cap ? '#e4e1da' : '#394448',
        mx + nx * 0.17, base + lobby + level * upper - (cap ? 0.21 : 0), mz + nz * 0.17, angle);
    }
    // Keep both through routes open between the columns flanking the links.
    if ([1, 5, 8, 13].includes(i)) {
      const x = ax + nx * 0.48, z = az + nz * 0.48;
      kit.cyl(0.39, 0.39, lobby, 8, '#bdb9b0', x, base + lobby / 2, z);
      addCircle(x, z, 0.39, base + lobby, base);
    }
    for (let j = 0; j < count; j++) {
      const t = (j + 0.5) / count;
      const x = ax + (bx - ax) * t + nx * 0.1, z = az + (bz - az) * t + nz * 0.1;
      if (!bridge) {
        kit.box(length / count - 0.12, lobby + 0.8, 0.14, j % 2 ? '#899da0' : '#728e96', x, base + lobby / 2 - 0.4, z, angle);
        kit.box(0.09, lobby + 0.8, 0.14, '#353a3c', x + (bx - ax) / (2 * count), base + lobby / 2 - 0.4, z + (bz - az) / (2 * count), angle);
      }
      for (let floor = 0; floor < 5; floor++) {
        const color = glass[(i * 2 + j + Math.floor(floor / 3)) % glass.length];
        kit.box(length / count - 0.09, upper - 0.16, 0.14, color, x, base + lobby + (floor + 0.5) * upper, z, angle);
      }
    }
  }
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
    // The cap carries the upper walkway even beneath the dining hall entrance canopy.
    ctx.addSurface({ bb: [a, z1, b, z0], at: () => H.U });
  }
}

function yahentamitsiPorch(ctx) {
  const k = ctx.kit, floor = HERITAGE.U;
  // Stadium Drive balcony. Both rails follow the outside of the L-shaped slab.
  const deck = ctx.base + 4.65, soffit = ctx.base + 10.95;
  for (const [x, z] of [[-266.6,-517.4],[-266.6,-527.6],[-253.4,-517.4]]) {
    k.box(0.38, soffit - ctx.base, 0.38, '#555c60', x, (soffit + ctx.base) / 2, z);
    ctx.addCircle(x, z, 0.25, soffit, ctx.base);
  }
  k.box(5, 0.12, 11, '#a77c55', -264.5, soffit - 0.06, -522.5);
  k.box(9, 0.12, 2.5, '#a77c55', -257.5, soffit - 0.06, -518.25);
  for (const y of [0.5, 1.04]) {
    k.box(13.6, 0.08, 0.08, '#aab4b7', -260, deck + y, -517.19);
    k.box(0.08, 0.08, 10.6, '#aab4b7', -266.8, deck + y, -522.49);
  }
  for (let i = 0; i <= 6; i++) {
    k.box(0.08, 1.08, 0.08, '#788589', -266.8 + 2.25 * i, deck + 0.54, -517.19);
    if (i) k.box(0.08, 1.08, 0.08, '#788589', -266.8, deck + 0.54, -517.19 - 1.76 * i);
  }
  const edge = ctx.edge('facing:-264.2,-574');
  const [doorX, doorZ] = edge.at(0.5);
  const east = doorX + edge.L / 2, west = doorX - 4.8;
  const north = doorZ - 10.8, south = doorZ + 0.3;
  const roofY = floor + 6.45, centerZ = (north + south) / 2;
  const roof = [[west,north],[east,north],[east,south],[west,south]];
  // The paved apron runs straight from the upper plaza under the canopy.
  const paving = floor + 0.04, plazaWest = west - 6.4;
  k.box(east - plazaWest, 0.18, south - north + 2.4, '#bcb7ac', (east + plazaWest) / 2, paving - 0.09, centerZ - 1.2);
  ctx.addSurface({ bb: [plazaWest, north - 2.4, east, south], at: () => paving });
  for (let z = north - 1.4; z < south; z += 1.65) k.box(east - plazaWest, 0.012, 0.035, '#9f9b90', (east + plazaWest) / 2, paving + 0.004, z);
  k.box(east - west, 0.55, south - north, '#353c42', (east + west) / 2, roofY, centerZ);
  ctx.addSolid({ ring: roof, base: roofY - 0.27, bottomY: roofY - 0.27, top: roofY + 0.28 });
  for (let z = north + 0.2; z < south; z += 0.42) k.box(east - west - 0.2, 0.09, 0.4, '#a77c55', (east + west) / 2, roofY - 0.29, z);
  // Brick wraps the tall wall backing the porch; the glazed pavilion stays exposed on the other side.
  const face = east - 0.24, top = roofY + 0.78;
  k.box(0.48, top - floor, south - north, '#994f3e', face, (floor + top) / 2, centerZ);
  for (let y = floor + 0.19; y < top; y += 0.2) k.box(0.015, 0.014, south - north, '#ad7664', face - 0.245, y, centerZ);
  // Every vertical mortar joint is a flat quad in the same facade mesh.
  const joints = [], x = face - 0.252;
  for (let row = 0; floor + (row + 1) * 0.2 < top; row++) {
    const y = floor + 0.2 * row, end = y + 0.19;
    for (let z = north + (row % 2 ? 0.19 : 0.45); z < south; z += 0.53) {
      joints.push(x,y,z, x,y,z+0.016, x,end,z+0.016, x,y,z, x,end,z+0.016, x,end,z);
    }
  }
  const mortar = new ctx.THREE.BufferGeometry();
  mortar.setAttribute('position', new ctx.THREE.Float32BufferAttribute(joints, 3));
  k.add(mortar, '#a26753');
  k.box(0.56, 0.12, south - north + 0.12, '#393d40', face, top, centerZ);
  ctx.addSolid({ ring: [[east-0.48,north],[east,north],[east,south],[east-0.48,south]], base: floor, top });
  const wall = ctx.edge('facing:-263,-580');
  const at = (centerZ - wall.lz) / (wall.rz * wall.L);
  ctx.sign('YAHENTAMITSI', 'facing:-263,-580', { at, y: floor + 2.9 - ctx.base, offset: 0.53, width: 3.7, color: '#f0dfcb' });
  ctx.sign('Dining Hall', 'facing:-263,-580', { at, y: floor + 2.48 - ctx.base, offset: 0.53, width: 1.7, color: '#f0dfcb' });
  // Two glazed door leaves and pull handles in the return, behind the glass corner.
  for (const side of [-1, 1]) {
    k.box(1.56, 2.53, 0.08, '#799296', doorX + side * 0.84, floor + 1.38, doorZ - 0.2);
    k.box(0.09, 0.5, 0.13, '#d3cebf', doorX + side * 0.19, floor + 1.16, doorZ - 0.28);
  }
}

// ---- Route 1 apartments (round 3): The Varsity, Tempo, Alloy by Alta ----
const sArea = (r) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
const ccw = (r) => (sArea(r) < 0 ? r.slice().reverse() : r);
// ring of a thin skin along a polyline (game metres): outward = right-hand perpendicular (-dz, dx), `flip` for the other side
function skinRing(pts, out, flip = false) {
  const n = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    return flip ? [dz / L, -dx / L] : [-dz / L, dx / L];
  });
  return ccw([...pts.map((p, i) => [p[0] + n[i][0] * out, p[1] + n[i][1] * out]), ...pts.slice().reverse()]);
}
const rectAt = (cx, cz, ux, uz, hw, hd) => { const vx = -uz, vz = ux; return ccw([[cx - ux * hw - vx * hd, cz - uz * hw - vz * hd], [cx + ux * hw - vx * hd, cz + uz * hw - vz * hd], [cx + ux * hw + vx * hd, cz + uz * hw + vz * hd], [cx - ux * hw + vx * hd, cz - uz * hw + vz * hd]]); };

// The Varsity: bowed glass lobby between two red-brick piers at the SW/S tip (OSM vertices 14-22), steel-and-glass canopy,
// VARSITY sign, and the bays that rise one storey above the roof round the two courts.
function varsityLobby(ctx) {
  const { kit, base } = ctx;
  const P = [[635.4, -533.9], [641.1, -531.9], [647.1, -528.9], [650.3, -531.85], [654.1, -533.3], [658.5, -534.1], [661.8, -534.0], [664.9, -533.2]];
  ctx.block(skinRing(P, 0.5), { height: 21.4, wall: '#3a3d42', windows: { type: 'curtain', floors: 8, floorHeight: 2.67, frame: '#3a3d42', glass: '#9ab3c4' } });
  // red brick piers flush with the glass (no cap above it); black base course to 2.5 m; tan precast foot on the right pier only
  const pier = (cx, cz, ux, uz, foot) => {
    ctx.block(rectAt(cx, cz, ux, uz, 2.1, 1.5), { height: 21.4, wall: '#a8452c', trim: '#a8452c', windows: { type: 'none' } });
    ctx.block(rectAt(cx, cz, ux, uz, 2.15, 1.55), { height: foot ? 3 : 2.5, wall: foot ? '#d3bf98' : '#2b2a2c', windows: { type: 'none' } });
  };
  pier(634.3, -533.9, 0.94, -0.34, false); pier(666.0, -533.0, 1, 0, true);
  ctx.block(skinRing(P, 0.62), { height: 2.5, wall: '#2b2a2c', windows: { type: 'none' } }); // black masonry plinth under the glass
  // vertical VARSITY banner on the left pier: dark green strip, white lettering stack
  const bn = [0.34, 0.94], bry = Math.atan2(bn[0], bn[1]);
  kit.box(1.2, 10, 0.2, '#2f6b4f', 634.3 + bn[0] * 1.6, base + 14, -533.9 + bn[1] * 1.6, bry);
  for (let k = 0; k < 7; k++) kit.box(0.7, 0.9, 0.06, '#f2f2f0', 634.3 + bn[0] * 1.74, base + 18.2 - k * 1.2, -533.9 + bn[1] * 1.74, bry);
  // louvred steel canopy (24 x 3.4 m slab at 4.5 m) over the stepped entrance
  kit.box(24, 0.35, 3.4, '#4a4d50', 654, base + 4.7, -536.2, 0);
  for (let i = -10; i <= 10; i++) kit.box(0.08, 0.28, 3.4, '#6d7176', 654 + i * 1.1, base + 4.95, -536.2, 0);
  for (const x of [643, 665]) kit.cyl(0.08, 0.08, 4.5, 6, '#4a4d50', x, base + 2.4, -537.6);
  // west run and SW arc (OSM vertices 3-14): exposed garage levels make it about 25 m from grade, Route 1 and the north stay 22
  const W = [[614.21, -682.47], [594.17, -624.89], [603.62, -621.64], [585.6, -569.85], [595.44, -566.44], [602.05, -563.14], [607.43, -559.77], [612.32, -555.42], [616.55, -551.22], [620.66, -544.58], [629.73, -537.79], [635.41, -533.87]];
  ctx.block(skinRing(W, 14, true), { height: 25, minHeight: 22, wall: '#d7bf92', trim: '#e8e0cf', windows: { type: 'georgian', floors: 1, floorHeight: 3, width: 1.2, spacing: 3.6, frame: '#7a6a5c' }, roof: { shape: 'flat', parapet: 0.6, color: '#d0d0cc' } });
  ctx.sign('VARSITY', 'facing:657,-520', { at: 0.5, y: 6.5, width: 7, offset: 0.9, font: 'sans', color: '#f2f2f0', panel: '#2b2a2c' });
  // bays rising above the roofline on the court faces
  const court = [[615.8, -627.1], [625.8, -654.4], [663.8, -640.5], [653.7, -613.3], [623.2, -624.4]];
  const bay = (side, ts) => {
    const cx = court.reduce((s, p) => s + p[0], 0) / court.length, cz = court.reduce((s, p) => s + p[1], 0) / court.length;
    const a = court[side], b = court[(side + 1) % court.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    let nx = -uz, nz = ux; if ((a[0] - cx) * nx + (a[1] - cz) * nz < 0) { nx = -nx; nz = -nz; }
    for (const t of ts) ctx.block(rectAt(a[0] + ux * t + nx * 1.8, a[1] + uz * t + nz * 1.8, ux, uz, 3.2, 1.8), { height: 24.4, minHeight: 20.9, wall: '#bf9f68', trim: '#5a4a3f', windows: { type: 'georgian', floors: 1, floorHeight: 3.3, width: 1.2, spacing: 3, frame: '#7a6a5c' }, roof: { shape: 'flat', parapet: 0.3, color: '#5a4a3f' } });
  };
  bay(3, [5, 14, 23]);
  bay(1, [8, 20, 32]);
}

// Tempo: SE corner tower (red-brown wood-look cladding, glazed lantern, TEMPO sign), dark recessed strips on the Route 1
// facade, plum-brown south end wall over a storefront base.
function tempoCorner(ctx) {
  const { kit, base } = ctx;
  const e = [-0.292, 0.956], ds = [-0.956, -0.292], wd = [0.956, 0.292]; // e: south outward normal, wd: east outward normal
  const cx = 800.5, cz = -944.9;
  ctx.block(rectAt(cx, cz, e[0], e[1], 4.9, 4.9), { height: 33.2, wall: '#8a4a38', trim: '#6a6f6e', windows: { type: 'georgian', floors: 10, floorHeight: 3.32, width: 1.3, spacing: 2.4, frame: '#3b4558' }, roof: { shape: 'flat', parapet: 0.4, color: '#6a6f6e' } });
  const ry = Math.atan2(e[0], e[1]);
  kit.box(11, 0.4, 11, '#6a6f6e', cx, base + 33.4, cz, ry);
  ctx.block(rectAt(cx, cz, e[0], e[1], 3.4, 3.4), { height: 36.8, minHeight: 33.6, wall: '#6a4a38', trim: '#6a6f6e', windows: { type: 'curtain', floors: 1, floorHeight: 3.8, frame: '#6a4a38', glass: '#8fb0c0' }, roof: { shape: 'flat', parapet: 0.3, color: '#6a6f6e' } });
  kit.box(9, 0.3, 9, '#9b7a5a', cx, base + 37.0, cz, ry);
  ctx.sign('TEMPO', 'facing:900,-945', { at: 0.955, y: 13, width: 6, offset: 0.55, font: 'sans', color: '#f2f2f0', panel: '#2a2420' });
  // dark recessed strips along Route 1 (OSM v2 -> v4)
  const A = [836.2, -1047.1], B = [806.0, -948.5], L = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
  const rE = Math.atan2(wd[0], wd[1]);
  for (let k = 0; k < 6; k++) {
    const s = 7 + k * 14.5, x = A[0] + d[0] * s + wd[0] * 0.08, z = A[1] + d[1] * s + wd[1] * 0.08;
    kit.box(3, 23.4, 0.16, '#3b4558', x, base + 4.1 + 11.7, z, rE);
    kit.box(0.9, 8.5, 0.18, '#aab8c6', x, base + 9, z, rE);
    kit.box(0.9, 8.5, 0.18, '#aab8c6', x, base + 20, z, rE);
  }
  // storefront glass on Route 1 for the 25 m next to the tower, over a red-orange panel base
  { const bx = B[0] - d[0] * 25, bz = B[1] - d[1] * 25;
    ctx.block(skinRing([[bx, bz], [B[0], B[1]]], 0.3, true), { height: 4, wall: '#b5553a', windows: { type: 'curtain', floors: 1, floorHeight: 4, frame: '#3a3d42', glass: '#8fb0c0' } }); }
  // south end: plum-brown wall with tall slit windows above a glazed storefront base
  const S0 = [803.3, -939.7], S1 = [736.2, -960.5], SL = Math.hypot(S1[0] - S0[0], S1[1] - S0[1]);
  const along = (s) => [S0[0] + ds[0] * s, S0[1] + ds[1] * s];
  const line = [along(10.2), along(30), along(50), along(SL)];
  ctx.block(skinRing(line, 0.3, true), { height: 27.2, minHeight: 4.2, wall: '#5b3a3a', trim: '#e8e0e0', windows: { type: 'slit', floors: 7, floorHeight: 3.3, width: 0.8, spacing: 2.4, frame: '#3a2a2a' } });
  ctx.block(skinRing(line, 0.25, true), { height: 4.1, wall: '#2a2a2c', windows: { type: 'curtain', floors: 1, floorHeight: 4.1, frame: '#1e1e20', glass: '#5a6a78' } });
}

// Alloy by Alta: pool terrace on the podium deck in the SW notch: pergola, plunge pool, glazed clubroom wall.
function alloyTerrace(ctx) {
  const { kit } = ctx;
  const ring = [[861.3, -681.3], [866.9, -688.7], [874.2, -691.0], [880.4, -688.2], [884.8, -689.2], [893.2, -682.8], [900.1, -680.3], [887.1, -663.0]];
  let gmax = -Infinity; for (const [x, z] of ring) gmax = Math.max(gmax, ctx.height(x, z));
  const y = gmax + 8; // deck on a two-floor podium
  const n = [-0.588, 0.809], ry = Math.atan2(n[0], n[1]);
  kit.box(10.6, 0.1, 4.6, '#d6cfbf', 878.5, y + 0.05, -678.5, ry); // pool coping and water
  kit.box(10, 0.14, 4, '#5aa6c8', 878.5, y + 0.07, -678.5, ry);
  const A = [868.5, -687.6], B = [888.0, -685.4]; // pergola along the NE side of the deck
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
  for (let s = 0; s <= L + 0.1; s += L / 4) kit.cyl(0.1, 0.1, 3.2, 6, '#4a5a58', A[0] + u[0] * s + n[0] * 2.5, y + 1.6, A[1] + u[1] * s + n[1] * 2.5);
  kit.box(L, 0.2, 0.3, '#4a5a58', (A[0] + B[0]) / 2 + n[0] * 2.5, y + 3.25, (A[1] + B[1]) / 2 + n[1] * 2.5, Math.atan2(u[1], -u[0]) + Math.PI / 2);
  ctx.block(skinRing([[880.4, -688.2], [884.8, -689.2]], 0.3, true), { height: y - ctx.base + 7.6, minHeight: y - ctx.base, wall: '#4a5a58', windows: { type: 'curtain', floors: 2, floorHeight: 3.8, frame: '#2b2b2d', glass: '#8fb0c0' } });
}

// Limestone entrance pavilion of the North Campus dorms: a one-storey solid limestone block with tall arched
// windows, pedimented dark-green doors at its ends and a thin cornice. Feature: edge, at, width, depth, height,
// doors (offsets along the face from its centre, metres).
function limePavilion(ctx) {
  const f = ctx.feature, e = ctx.edge(f.edge, f.part), P = e.at(f.at ?? 0.5);
  const w = f.width ?? 16, dep = f.depth ?? 3, h = f.height ?? 4.2, lime = f.color || '#d6cfc0';
  const W = (s, o) => [P[0] + e.rx * s + e.nx * o, P[1] + e.rz * s + e.nz * o];
  const ring = [W(-w / 2, -0.3), W(w / 2, -0.3), W(w / 2, dep), W(-w / 2, dep)];
  let a = 0; for (let i = 0; i < 4; i++) { const p = ring[i], q = ring[(i + 1) % 4]; a += p[0] * q[1] - q[0] * p[1]; }
  if (a < 0) ring.reverse();
  ctx.block(ring, { height: h, wall: lime, windows: { type: 'arched', floors: 1, floorHeight: h, width: 1.3, spacing: 3.2 }, roof: { shape: 'flat', parapet: 0.35, color: '#c9c2b2' } });
  const ry = Math.atan2(e.nx, e.nz), k = ctx.kit;
  for (const s of f.doors ?? [-w / 2 + 1.8, w / 2 - 1.8]) {
    const [x, z] = W(s, dep + 0.06), g = ctx.height(x, z);
    k.box(1.9, 2.6, 0.1, '#2f4a3c', x, g + 1.3, z, ry);
    k.box(2.5, 0.35, 0.3, '#ece6d6', x, g + 3.0, z - 0.05 * 0, ry);
    ctx.addDoor(x + e.nx * 0.4, z + e.nz * 0.4, e.nx, e.nz, g, 2.0);
    // brick-walled stair down to the lower ground in front of the door (only where the ground falls away)
    const run = 0.34, g0 = ctx.height(...W(s, dep + 5)), drop = ctx.base - g0;
    const n = Math.min(f.steps ?? 12, Math.ceil(drop / 0.17));
    if (n >= 2) {
      const rise = drop / n, hw = 1.3, pts = [W(s - hw, dep), W(s + hw, dep), W(s + hw, dep + n * run), W(s - hw, dep + n * run)];
      for (let i = 0; i < n; i++) {
        const t = ctx.base - rise * (i + 1), [bx, bz] = W(s, dep + run * (i + 0.5));
        k.box(hw * 2, t - g0 + 0.5, run, i % 2 ? '#c9c2b2' : '#d6cfc0', bx, (t + g0 - 0.5) / 2, bz, ry);
      }
      for (const sd of [-1, 1]) { const [bx, bz] = W(s + sd * (hw + 0.2), dep + n * run / 2); k.box(0.4, drop + 0.6, n * run, '#8a4a38', bx, ctx.base - drop / 2 + 0.3 - 0.3, bz, ry); }
      const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
      ctx.addSurface({ bb: [Math.min(...xs) - 0.2, Math.min(...zs) - 0.2, Math.max(...xs) + 0.2, Math.max(...zs) + 0.2], at: (px, pz) => {
        const dx = px - P[0], dz = pz - P[1], u = dx * e.rx + dz * e.rz - s, o = dx * e.nx + dz * e.nz - dep;
        if (Math.abs(u) > hw || o < 0 || o > n * run) return null;
        return ctx.base - rise * (Math.floor(o / run) + 1);
      } });
    }
  }
}

// Oakland Hall entrance tower: cream precast, set square to the courtyard (turned 45 deg to the two wings) in the
// inner corner where they meet, a glazed stair bay up its left side, a glass entrance canopy and the grey
// metal-clad penthouse behind. feature: at [x, z] (the corner vertex), bearing (deg, outward), height, penthouse.
function oaklandTower(ctx) {
  const f = ctx.feature, [vx, vz] = f.at, a = (f.bearing ?? 164) * Math.PI / 180;
  const n = [Math.sin(a), -Math.cos(a)], t = [Math.cos(a), Math.sin(a)];
  const F = [vx + n[0] * 4.6, vz + n[1] * 4.6];
  const P = (s, o) => [F[0] + t[0] * s + n[0] * o, F[1] + t[1] * s + n[1] * o];
  const g = ctx.base, H = f.height ?? 32.6, k = ctx.kit, ry = Math.atan2(n[0], n[1]);
  ctx.block([P(-4.5, -9), P(4.5, -9), P(4.5, 0), P(-4.5, 0)], { height: H, wall: '#e2dac8', windows: { type: 'slit', floorHeight: 3.2, width: 0.5 }, roof: { shape: 'flat', parapet: 0.5, color: '#b9b2a2' } });
  ctx.block([P(-7, -16), P(7, -16), P(7, -8), P(-7, -8)], { height: H + 3.4, wall: '#6d747a', windows: { type: 'none' }, roof: { shape: 'flat', parapet: 0.2, color: '#5f666b' } });
  const box = (w, h, d, c, s, y, o) => { const [x, z] = P(s, o); k.box(w, h, d, c, x, y, z, ry); };
  box(2.7, H - 5.6, 0.14, '#2f3d45', -2.2, g + 4.2 + (H - 5.6) / 2, 0.06);          // stacked stair glazing
  for (let y = g + 7.4; y < g + H - 1.5; y += 3.2) box(2.8, 0.14, 0.2, '#cfc8b8', -2.2, y, 0.1);
  box(2.2, 0.5, 0.14, '#4a555b', 1.8, g + H - 2, 0.06); box(1.6, 5.6, 0.14, '#2f3d45', 3.2, g + H - 7, 0.06);
  box(5.5, 0.2, 2.6, '#4e5a50', 0, g + 3.7, 1.3);                                      // glass entrance canopy
  box(3.4, 2.6, 0.12, '#243238', 0, g + 1.3, 0.08);
  ctx.addDoor(...P(0, 0.6), n[0], n[1], g, 3.0);
}

export default { oaklandTower, limePavilion, kimRotunda, clarkSunshade, physicsEllipse, atlanticBay, cambridgeEntry, cambriaFront, animalScienceEntry, publicHealthEntry, heritageStair, yahentamitsiPorch, varsityLobby, tempoCorner, alloyTerrace };
