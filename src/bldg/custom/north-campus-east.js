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
  const white = '#ece9df', glass = '#7694a0';
  // plinth, glass drum, white piers, floor bands, cornice and a low flat cap
  k.cyl(r + 0.3, r + 0.3, 0.9, 20, '#c9c0b0', x, y0 + 0.45, z);
  k.cyl(r - 0.2, r - 0.2, h - 2.2, 20, glass, x, y0 + 0.9 + (h - 2.2) / 2, z);
  const piers = 12;
  for (let i = 0; i < piers; i++) {
    const a = ((i + 0.5) / piers) * Math.PI * 2;
    k.box(0.85, h - 2.2, 0.65, white, x + Math.sin(a) * r, y0 + 0.9 + (h - 2.2) / 2, z + Math.cos(a) * r, a);
  }
  for (let fl = 1; fl < 4; fl++) k.cyl(r + 0.05, r + 0.05, 0.45, 20, white, x, y0 + 0.9 + fl * ((h - 2.2) / 4), z);
  // Double door and transom between the front pair of stone piers.
  const doorZ = z + r + 0.34;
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
function clarkSunshade({ kit, edge, base, feature }) {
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
      for (let row = 0; row < 15; row++) {
        const phase = (bay + 2 * Math.floor(row / 3)) % 7;
        const blade = phase === 0 || phase === 1 ? width * 0.62 : width - 0.06;
        box(blade, 0.22, 0.68, 6.9 + row * 1.12, 0.64, '#8e533b');
      }
    }
  }
}

function atlanticBay({ kit, THREE, mat, edge, feature, base, addCircle }) {
  const e = edge(feature.edge), [cx, cz] = e.at(0.5), rotation = Math.atan2(e.nx, e.nz);
  // The plaza arcade is set into the ground floor of the western pavilion.
  for (let i = 0; i < 7; i++) {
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

function publicHealthEntry({ kit, edge, base, height, feature, addCircle }) {
  const e = edge(feature.edge), [x, z] = e.at(0.5), y = Math.max(base, height(x, z));
  const rotation = Math.atan2(e.nx, e.nz);
  const box = (s, h, out, w, bh, d, color, pitch = 0) => kit.box(w, bh, d, color,
    x + s * e.rx + out * e.nx, y + h, z + s * e.rz + out * e.nz, rotation, pitch);
  box(0, 5.7, 0.13, 8.6, 3.9, 0.18, '#8ca7ad');
  for (const s of [-4, 0, 4]) {
    box(s, 2.4, 3.9, 0.55, 4.8, 0.55, '#beb7a6');
    box(s, 6.35, 3.9, 0.18, 3.1, 0.18, '#474e50');
    addCircle(x + s * e.rx + 3.9 * e.nx, z + s * e.rz + 3.9 * e.nz, 0.39, y + 7.9, y - 0.3);
  }
  box(0, 7.83, 2.4, 9.4, 0.22, 5.4, '#a4683c', -0.08);
  box(0, 7.99, 2.4, 9.52, 0.13, 5.5, '#52585a', -0.08);
}

// Use the baked courtyard ring so the glazing follows the actual void from
// ground level to the roof, including its rotated long axis.
function physicsEllipse({ kit, feature, base, eave }) {
  const ring = feature.courtyard;
  const cx = ring.reduce((sum, p) => sum + p[0], 0) / ring.length;
  const cz = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length];
    const length = Math.hypot(bx - ax, bz - az);
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    let nx = (bz - az) / length, nz = (ax - bx) / length;
    if ((cx - mx) * nx + (cz - mz) * nz < 0) { nx = -nx; nz = -nz; }
    const angle = Math.atan2(nx, nz), count = Math.max(1, Math.round(length / 1.65));
    for (let j = 0; j < count; j++) {
      const t = (j + 0.5) / count;
      const x = ax + (bx - ax) * t + nx * 0.1, z = az + (bz - az) * t + nz * 0.1;
      for (let floor = 0; floor < 4; floor++) {
        // Leave the north and south pedestrian entrances open under the bridges.
        if (floor === 0 && (i === 0 || i >= 13 || (i >= 5 && i <= 7))) continue;
        const floorH = (eave - base) / 4;
        const colors = ['#648897', '#7f9ba4', '#a33432', '#9db1b5', '#9c3031'];
        const color = floor === 0 ? '#879da0' : colors[(i * 2 + j + Math.floor(floor / 2)) % colors.length];
        kit.box(length / count - 0.09, floorH - 0.16, 0.14, color, x, base + (floor + 0.5) * floorH, z, angle);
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

export default { kimRotunda, clarkSunshade, physicsEllipse, atlanticBay, publicHealthEntry, heritageStair, yahentamitsiPorch };
