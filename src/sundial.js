// The McKeldin Mall sundial (Class of 1965): a brick circle with a white concrete dial, a northern arm of month
// plaques and a verdigris bronze gnomon. Placed from the OSM ring path around it; see docs/landmarks.md.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { litMaterial } from './gfx.js';
import { RAISE, SUNDIAL_R } from './mall-plan.js';

export const SUNDIAL = { x: -59.1, z: 0.6, brickR: SUNDIAL_R, lat: 38.986 };
const CONCRETE = '#e9e6df', PLAQUE = '#3a3328', BRASS = '#b8933f', PATINA = '#517970';

// angle of the solar-hour line from the noon line (north), afternoon positive toward east, for a horizontal dial
export function hourAngle(h, lat = SUNDIAL.lat) {
  return Math.atan(Math.sin((lat * Math.PI) / 180) * Math.tan(((h - 12) * 15 * Math.PI) / 180));
}

// concentric brick courses, 0.1 m wide, with radial joints every 0.2 m
function brickTexture(R) {
  const S = 2048, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), px = S / (2 * R), c = S / 2;
  g.fillStyle = '#8f7f72'; g.fillRect(0, 0, S, S); // mortar
  let s = 9;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let r = 0.15; r < R; r += 0.1) {
    const n = Math.max(3, Math.round((2 * Math.PI * r) / 0.2)), off = rnd() * Math.PI * 2;
    for (let i = 0; i < n; i++) {
      const a0 = off + (i / n) * Math.PI * 2, a1 = off + ((i + 1) / n) * Math.PI * 2 - 0.012 / r;
      const v = 0.85 + rnd() * 0.3;
      g.fillStyle = `rgb(${(168 * v) | 0},${(92 * v) | 0},${(70 * v) | 0})`;
      g.beginPath(); g.arc(c, c, (r + 0.092) * px, a0, a1); g.arc(c, c, r * px, a1, a0, true); g.fill();
    }
  }
  g.fillStyle = '#a05844'; g.beginPath(); g.arc(c, c, 0.15 * px, 0, 7); g.fill();
  const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 8; tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

// North American Sundial Society, dial 260. Coordinates in the meridian
// plane are metres north from the foot of the style and metres above the dial.
export function buildGnomon(k, col, dx, top, fz) {
  const base = 0.026, height = 6.5 * 0.3048 - base, lat = SUNDIAL.lat * Math.PI / 180;
  const slope = Math.tan(lat), length = height / slope;
  const bronze = '#385950', edge = '#98a589';
  const point = (u, y, side = 0) => new THREE.Vector3(dx + side, top + y, fz - u);
  function rod(a, b, radius, color = PATINA) {
    const line = new THREE.LineCurve3(a, b);
    k.add(new THREE.TubeGeometry(line, 1, radius, 8, false), color);
  }
  function curve(a, b, c, d, radius) {
    const path = new THREE.CubicBezierCurve3(a, b, c, d);
    k.add(new THREE.TubeGeometry(path, 24, radius, 8, false), PATINA);
    return path;
  }
  // The circular frame touches the base, the inclined blade and the upright.
  const r = 0.31, u = r / Math.tan(lat / 2), y = base + r, post = u + r;
  const blade = u => point(u, base + u * slope);
  k.box(0.075, 0.035, 1.95, bronze, dx, top + 0.018, fz - 0.975);
  k.box(0.057, 0.034, Math.hypot(length, height), PATINA, dx, top + base + height / 2, fz - length / 2, 0, lat);
  k.cyl(0.11, 0.12, 0.045, 24, bronze, dx, top + 0.023, fz);
  rod(point(post, base), blade(post), 0.021);
  const arch = curve(point(post, y), point(post + 0.13, 1.04), blade(length * 0.68), blade(length * 0.82), 0.017);
  curve(point(post, y), point(post, 0.045), point(1.55, -0.06), point(1.78, 0.14), 0.017);
  rod(blade(post), arch.getPoint(0.3), 0.012);
  for (const side of [-1, 1]) {
    const foot = side * 0.48;
    curve(point(post, y), point(post, 0.13, side * 0.06), point(post, base, foot * 0.65), point(post, base, foot), 0.023);
    k.cyl(0.051, 0.057, 0.036, 12, bronze, dx + foot, top + 0.018, fz - post);
  }
  // Three narrow ties leave daylight around the oxidized seal on both faces.
  const ring = (radius, tube, offset, color) => {
    const geo = new THREE.TorusGeometry(radius, tube, 6, 48);
    geo.rotateY(Math.PI / 2).translate(dx + offset, top + y, fz - u);
    k.add(geo, color);
  };
  ring(r, 0.014, 0, PATINA);
  const seal = 0.25;
  for (const a of [0, -Math.PI / 2, Math.PI - lat]) {
    const radial = d => point(u + Math.cos(a) * d, y + Math.sin(a) * d);
    rod(radial(seal - 0.005), radial(r), 0.012);
  }
  k.cyl(seal, seal, 0.043, 48, PATINA, dx, top + y, fz - u, 0, 0, Math.PI / 2);
  for (const side of [-1, 1]) {
    ring(0.24, 0.008, side * 0.022, edge);
    ring(0.183, 0.006, side * 0.022, bronze);
    // Raised shield, quartered fields and crosses in shallow relief.
    const x = dx + side * 0.026;
    for (const i of [-1, 1]) for (const j of [-1, 1]) {
      const cy = top + y + i * 0.052, cz = fz - u + j * 0.048;
      k.box(0.014, 0.1, 0.092, bronze, x, cy, cz);
      if (i === j) {
        for (const d of [-0.026, 0.026]) k.box(0.012, 0.097, 0.018, edge, x + side * 0.01, cy, cz + d);
      } else {
        k.box(0.012, 0.08, 0.02, edge, x + side * 0.01, cy, cz);
        k.box(0.012, 0.02, 0.08, edge, x + side * 0.01, cy, cz);
      }
    }
  }
  // The projecting tip only blocks a player whose head reaches the blade.
  for (let i = 1; i <= 8; i++) {
    const d = length * i / 8;
    col.addCircle(dx, fz - d, 0.045, top + base + d * slope + 0.025, d > post ? top + d * slope - 0.15 : top);
  }
}

export function buildSundial({ height, col, scene }) {
  const { x: cx, z: cz, brickR: R } = SUNDIAL;

  // brick disc as a polar grid, level with the concrete ring that meets its rim (mall-plan.js has the same 64 corners)
  const RINGS = 12, SEG = 64, pos = [], uv = [], idx = [];
  for (let i = 0; i <= RINGS; i++) for (let j = 0; j <= SEG; j++) {
    const r = (R * i) / RINGS, a = (j / SEG) * Math.PI * 2, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    pos.push(x, height(x, z) + RAISE, z); uv.push(0.5 + (x - cx) / (2 * R), 0.5 - (z - cz) / (2 * R));
  }
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SEG; j++) {
    const a = i * (SEG + 1) + j, b = a + SEG + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const brickMat = litMaterial({
    swept: true,
    uniforms: { uMap: { value: brickTexture(R) } },
    fPars: 'uniform sampler2D uMap; varying vec2 vUv;', vPars: 'varying vec2 vUv;', vMain: 'vUv = uv;',
    albedo: 'pow(texture2D(uMap, vUv).rgb, vec3(2.2))',
  });
  brickMat.polygonOffset = true; brickMat.polygonOffsetFactor = -2; brickMat.polygonOffsetUnits = -2;
  const disc = new THREE.Mesh(geo, brickMat); disc.name = 'sundial-bricks'; disc.receiveShadow = true;
  scene.add(disc);

  // white pedestal: round dial south of the plaza centre and an arm running north
  const k = new Kit();
  const dx = cx, dz = cz + 0.6, y0 = height(dx, dz) + RAISE, H = 0.45, DR = 2.2, ARM_W = 1.5, armEnd = cz - 7.4;
  k.cyl(DR, DR + 0.04, H, 40, CONCRETE, dx, y0 + H / 2, dz);
  const armLen = dz - armEnd;
  k.box(ARM_W, H, armLen, CONCRETE, dx, y0 + H / 2, dz - armLen / 2);
  k.cyl(ARM_W / 2, ARM_W / 2, H, 20, CONCRETE, dx, y0 + H / 2, armEnd);
  // dark hour plaques, 6 am to 6 pm solar time, on a ring around the gnomon foot
  for (let h = 6; h <= 18; h++) {
    const a = hourAngle(h), rr = 1.8, px = dx + Math.sin(a) * rr, pz = dz - Math.cos(a) * rr;
    k.box(0.22, 0.02, 0.3, PLAQUE, px, y0 + H + 0.01, pz, -a);
    k.box(0.03, 0.012, 0.42, PLAQUE, dx + Math.sin(a) * 1.36, y0 + H + 0.006, dz - Math.cos(a) * 1.36, -a);
  }
  // brass month plaques along the arm (spacing approximate)
  for (let i = 0; i < 12; i++) k.box(0.55, 0.015, 0.22, BRASS, dx, y0 + H + 0.008, dz - DR - 0.35 - i * ((armLen - DR - 0.9) / 11));

  buildGnomon(k, col, dx, y0 + H, dz + 1.0);
  const m = k.mesh('sundial'); if (m) scene.add(m);

  // the pedestal can be stood on; the gnomon blocks
  col.addCircle(dx, dz, DR, y0 + H);
  for (let t = 0; t <= armLen; t += ARM_W * 0.6) col.addCircle(dx, dz - t, ARM_W / 2, y0 + H);
  col.addCircle(dx, armEnd, ARM_W / 2, y0 + H);
  return { x: cx, z: cz, dial: { x: dx, z: dz, y: y0 + H } };
}
