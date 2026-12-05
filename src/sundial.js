// The McKeldin Mall sundial (Class of 1965): a brick circle with a white concrete dial, a northern arm of month
// plaques and a verdigris bronze gnomon. Placed from the OSM ring path around it; see docs/landmarks.md.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { litMaterial } from './gfx.js';

export const SUNDIAL = { x: -59.1, z: 0.6, brickR: 8.1, lat: 38.986 };
const CONCRETE = '#e9e6df', PLAQUE = '#3a3328', BRASS = '#b8933f', PATINA = '#6f9a80';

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

export function buildSundial({ height, col, scene }) {
  const { x: cx, z: cz, brickR: R } = SUNDIAL;

  // brick disc as a polar grid that follows the ground
  const RINGS = 12, SEG = 64, pos = [], uv = [], idx = [];
  for (let i = 0; i <= RINGS; i++) for (let j = 0; j <= SEG; j++) {
    const r = (R * i) / RINGS, a = (j / SEG) * Math.PI * 2, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    pos.push(x, height(x, z) + 0.03, z); uv.push(0.5 + (x - cx) / (2 * R), 0.5 - (z - cz) / (2 * R));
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
    uniforms: { uMap: { value: brickTexture(R) } },
    fPars: 'uniform sampler2D uMap; varying vec2 vUv;', vPars: 'varying vec2 vUv;', vMain: 'vUv = uv;',
    albedo: 'pow(texture2D(uMap, vUv).rgb, vec3(2.2))',
  });
  brickMat.polygonOffset = true; brickMat.polygonOffsetFactor = -2; brickMat.polygonOffsetUnits = -2;
  const disc = new THREE.Mesh(geo, brickMat); disc.name = 'sundial-bricks'; disc.receiveShadow = true;
  scene.add(disc);

  // white pedestal: round dial south of the plaza centre and an arm running north
  const k = new Kit();
  const dx = cx, dz = cz + 0.6, y0 = height(dx, dz), H = 0.45, DR = 2.2, ARM_W = 1.5, armEnd = cz - 7.4;
  k.cyl(DR, DR + 0.04, H, 40, CONCRETE, dx, y0 + H / 2, dz);
  const armLen = dz - armEnd;
  k.box(ARM_W, H, armLen, CONCRETE, dx, y0 + H / 2, dz - armLen / 2);
  k.cyl(ARM_W / 2, ARM_W / 2, H, 20, CONCRETE, dx, y0 + H / 2, armEnd);
  // dark hour plaques, 6 am to 6 pm solar time, on a ring around the gnomon foot
  for (let h = 6; h <= 18; h++) {
    const a = hourAngle(h), rr = 1.8, px = dx + Math.sin(a) * rr, pz = dz - Math.cos(a) * rr;
    k.box(0.22, 0.02, 0.3, PLAQUE, px, y0 + H + 0.01, pz, -a);
  }
  // brass month plaques along the arm (spacing approximate)
  for (let i = 0; i < 12; i++) k.box(0.55, 0.015, 0.22, BRASS, dx, y0 + H + 0.008, dz - DR - 0.35 - i * ((armLen - DR - 0.9) / 11));

  // gnomon: a solid bronze triangle in the meridian plane, the style rising toward true north at the latitude angle
  const GH = 2.4, lat = (SUNDIAL.lat * Math.PI) / 180, GL = GH / Math.tan(lat), fz = dz + 1.0, top = y0 + H;
  const T = 0.09; // a solid bronze plate in the meridian plane: base along the dial, post at the north end, style on top
  const tri = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(GL, 0), new THREE.Vector2(GL, GH)]);
  const plate = new THREE.ExtrudeGeometry(tri, { depth: T, bevelEnabled: false });
  plate.rotateY(Math.PI / 2); plate.translate(dx - T / 2, top, fz); // shape x runs north (to fz - GL), y up
  k.add(plate, PATINA, null);
  const hyp = Math.hypot(GH, GL);
  k.box(T + 0.05, 0.08, hyp, PATINA, dx, top + GH / 2, fz - GL / 2, 0, lat); // the style's raised edge
  k.cyl(0.45, 0.45, T + 0.12, 32, PATINA, dx, top + GH * 0.42, fz - GL * 0.62, 0, 0, Math.PI / 2); // disc, proud of both faces
  k.cyl(0.34, 0.34, T + 0.14, 32, '#5d8a70', dx, top + GH * 0.42, fz - GL * 0.62, 0, 0, Math.PI / 2);
  const m = k.mesh('sundial'); if (m) scene.add(m);

  // the pedestal can be stood on; the gnomon blocks
  col.addCircle(dx, dz, DR, y0 + H);
  for (let t = 0; t <= armLen; t += ARM_W * 0.6) col.addCircle(dx, dz - t, ARM_W / 2, y0 + H);
  col.addCircle(dx, armEnd, ARM_W / 2, y0 + H);
  for (const f of [0.15, 0.5, 0.85]) col.addCircle(dx, fz - GL * f, 0.12, top + GH * f + 0.1);
  return { x: cx, z: cz, dial: { x: dx, z: dz, y: y0 + H } };
}
