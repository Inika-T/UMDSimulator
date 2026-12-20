// Instanced trees: three species prototypes near the player, one cheap blob far away. Colours by season
// (setSeason); mid-October by default.
import { TREE_ROWS, paving, LAMPS, TALL_LAMPS } from './mall-plan.js';
import * as THREE from 'three';
import { finish } from './steps.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { litMaterial, lin } from './gfx.js';
import { ESJ_WEST, ESJ_LOT } from './grades.js';

const FALL = [
  ['#5f8a3a', 0.26], ['#6f8f3a', 0.14], ['#8a9a3a', 0.1], ['#d9a62e', 0.17], ['#e0b84a', 0.06],
  ['#d4702a', 0.13], ['#b8402e', 0.09], ['#8f4a2a', 0.05],
];
const CONIFER = ['#3f6a3c', '#4a7442', '#36603a'];

function mark(geo, leaf) {
  const n = geo.attributes.position.count;
  geo.setAttribute('aLeaf', new THREE.Float32BufferAttribute(new Float32Array(n).fill(leaf), 1));
  return geo;
}
function crownAO(geo, cx, cy, cz, r) {
  // darker toward the crown's heart and underside
  const p = geo.attributes.position, ao = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const dx = p.getX(i) - cx, dy = p.getY(i) - cy, dz = p.getZ(i) - cz;
    ao[i] = Math.min(1, 0.55 + 0.45 * Math.hypot(dx, dy, dz) / r + 0.15 * (dy / r));
  }
  geo.setAttribute('aAO', new THREE.Float32BufferAttribute(ao, 1));
  return geo;
}
function prep(geo, leaf, ao) {
  geo = geo.index ? geo.toNonIndexed() : geo;
  geo.deleteAttribute('uv');
  mark(geo, leaf);
  if (ao) crownAO(geo, ...ao); else geo.setAttribute('aAO', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count).fill(1), 1));
  geo.computeVertexNormals();
  return geo;
}

function broadleaf() {
  const parts = [];
  const trunk = new THREE.CylinderGeometry(0.22, 0.38, 7, 6, 1, true); trunk.translate(0, 3.5, 0);
  parts.push(prep(trunk, 0));
  // main limbs: thick end on the trunk, leaning out and up toward a crown lobe [direction x, z, start height, length]
  const limbs = [[1.6, 0.4, 5.0, 3.4], [-1.3, -0.9, 5.4, 3.2], [0.2, 1.4, 5.8, 3.0]];
  for (const [dx, dz, y, len] of limbs) {
    const l = new THREE.CylinderGeometry(0.08, 0.16, len, 5, 1, true);
    l.translate(0, len / 2, 0); // base at the origin
    l.rotateZ(-0.8); // lean the tip toward +x, about 46 degrees off vertical
    l.rotateY(Math.atan2(-dz, dx)); // then swing +x round to the limb's direction
    l.translate(0, y, 0);
    parts.push(prep(l, 0));
  }
  // finer limbs inside the crown: hidden by leaves, they are what you see of the tree in winter
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, tilt = 0.55 + (i % 3) * 0.18, len = 2.6 + (i % 2) * 0.9;
    const l = new THREE.CylinderGeometry(0.035, 0.09, len, 4, 1, true); l.translate(0, len / 2, 0); l.rotateZ(tilt); l.rotateY(a); l.translate(0, 6.6 + (i % 4) * 0.7, 0);
    parts.push(prep(l, 0));
  }
  const blobs = [[0, 9.6, 0, 4.2], [2.2, 8.6, 0.9, 3.0], [-2.1, 8.9, -0.7, 3.1], [0.4, 8.3, -2.2, 2.9], [-0.6, 11.4, 0.8, 2.8], [1.0, 8.0, 2.1, 2.6]];
  for (const [x, y, z, r] of blobs) {
    const b = new THREE.IcosahedronGeometry(r, r > 3.5 ? 1 : 0);
    // squash and jitter for a hand-made look
    const p = b.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 1 + 0.12 * Math.sin(p.getX(i) * 3.1 + p.getY(i) * 2.3 + p.getZ(i) * 1.7); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.82, p.getZ(i) * k); }
    b.translate(x, y, z);
    parts.push(prep(b, 1, [0, 9.3, 0, 6.2]));
  }
  return mergeGeometries(parts);
}
function conifer() {
  const parts = [];
  const trunk = new THREE.CylinderGeometry(0.18, 0.3, 4, 6, 1, true); trunk.translate(0, 2, 0); parts.push(prep(trunk, 0));
  const tiers = [[3.4, 3.2, 4.6], [2.7, 5.4, 4.0], [1.9, 7.6, 3.6], [1.1, 9.6, 3.0]];
  for (const [r, y, h] of tiers) { const c = new THREE.ConeGeometry(r, h, 8, 1, true); c.translate(0, y + h / 2 - 1, 0); parts.push(prep(c, 1, [0, 6.5, 0, 6])); }
  return mergeGeometries(parts);
}
function ornamental() {
  const parts = [];
  const trunk = new THREE.CylinderGeometry(0.12, 0.2, 3, 5, 1, true); trunk.translate(0, 1.5, 0); parts.push(prep(trunk, 0));
  for (let i = 0; i < 5; i++) { const l = new THREE.CylinderGeometry(0.03, 0.07, 2.2, 4, 1, true); l.translate(0, 1.1, 0); l.rotateZ(0.7); l.rotateY(i * 1.26); l.translate(0, 2.8, 0); parts.push(prep(l, 0)); }
  const blobs = [[0, 4.4, 0, 2.3], [1.1, 3.8, 0.4, 1.6], [-0.9, 4.0, -0.5, 1.7]];
  for (const [x, y, z, r] of blobs) { const b = new THREE.IcosahedronGeometry(r, 1); b.scale(1, 0.85, 1); b.translate(x, y, z); parts.push(prep(b, 1, [0, 4.2, 0, 3])); }
  return mergeGeometries(parts);
}
function farBlob() {
  const parts = [];
  const trunk = new THREE.CylinderGeometry(0.25, 0.35, 6, 3, 1, true); trunk.translate(0, 3, 0); parts.push(prep(trunk, 0));
  const b = new THREE.OctahedronGeometry(4.8, 0); b.scale(1, 0.9, 1); b.rotateY(0.4); b.translate(0, 9.4, 0); parts.push(prep(b, 1, [0, 8.4, 0, 5]));
  return mergeGeometries(parts);
}

// Keep the species silhouette and seasonal colour, dropping small branches
// and most of the facets once they are only a few pixels wide.
function middleTree(kind) {
  const pine = kind === 1, small = kind === 2;
  const trunk = new THREE.CylinderGeometry(0.15, small ? 0.2 : 0.35, small ? 3.5 : 7, 4, 1, true);
  trunk.translate(0, small ? 1.75 : 3.5, 0);
  const parts = [prep(trunk, 0)];
  if (pine) {
    for (const [r,y,h] of [[3.4,5.1,5.6],[2.4,8.5,5.6]]) {
      const g = new THREE.ConeGeometry(r, h, 6); g.translate(0,y,0);
      parts.push(prep(g, 1, [0,6.5,0,6]));
    }
  } else {
    const r = small ? 2.6 : 4.8, y = small ? 4.4 : 9.5;
    const g = new THREE.IcosahedronGeometry(r, 0); g.scale(1, 0.92, 1); g.translate(0, y, 0);
    parts.push(prep(g, 1, [0,y,0,r]));
  }
  return mergeGeometries(parts);
}

function treeMaterial() {
  return litMaterial({
    uniforms: { uBare: { value: 0 } },
    vPars: /* glsl */ `attribute float aLeaf; attribute float aAO; varying float vLeaf; varying float vAO; uniform float uBare;`,
    vPre: /* glsl */ `
      vLeaf = aLeaf; vAO = aAO;
      if (aLeaf > 0.5 && uBare > 0.5) transformed = vec3(0.0); // leaves have fallen: drop the crown
      #ifdef USE_INSTANCING
      vec3 ip = instanceMatrix[3].xyz;
      #else
      vec3 ip = vec3(0.0);
      #endif
      // wind: slow gusts over small flutter, stronger toward the top of the crown
      float gust = 0.5 + 0.5 * sin(uTime * 0.6 + ip.x * 0.013 + ip.z * 0.011);
      float sway = (sin(uTime * 1.7 + ip.x * 0.3 + ip.z * 0.2) * 0.6 + sin(uTime * 3.1 + position.y) * 0.25) * gust;
      float k = max(position.y - 4.0, 0.0) * 0.012 * aLeaf;
      transformed.x += sway * k * 6.0; transformed.z += sway * k * 3.0;`,
    fPars: /* glsl */ `varying float vLeaf; varying float vAO;`,
    fPre: /* glsl */ `
      vec3 leafC = vInst;
      // leaf dabs in world space: three painted tones, brighter rim where lit
      float dab = fbm2(vWorld.xz * 1.7 + vWorld.y * 1.3);
      leafC *= (0.8 + 0.35 * dab) * vAO;
      vec3 bark = vec3(0.12, 0.085, 0.065) * (0.85 + 0.3 * noiseT(vWorld.xy * 4.0));
      vec3 tcol = mix(bark, leafC, vLeaf);`,
    albedo: 'tcol',
  });
}

export const buildTrees = (...a) => finish(treeSteps(...a));
export function* treeSteps(world, height, scene, col, surface = null) {
  // a trunk on a walk or in a road moves to the nearest grass; with none close by it goes
  const onGrass = (x, z, r = 0.75) => { for (let k = 0; k < 8; k++) if (surface.kind(x + Math.cos(k * Math.PI / 4) * r, z + Math.sin(k * Math.PI / 4) * r)) return false; return !surface.kind(x, z); };
  const toGrass = (x, z) => { if (onGrass(x, z)) return [x, z]; for (let d = 0.5; d <= 3; d += 0.5) for (let k = 0; k < 12; k++) { const px = x + Math.cos(k * Math.PI / 6) * d, pz = z + Math.sin(k * Math.PI / 6) * d; if (onGrass(px, pz) && !col?.solidAt(px, pz)) return [px, pz]; } return null; };
  const T = world.trees;
  const eastLot = world.areas?.includes(ESJ_LOT);
  // on McKeldin Mall the oaks stand in the plan's rows, not where the map bake scattered them
  const hasMall = !!world.areas?.some((a) => a.n === 'McKeldin Mall');
  const onMall = (x, z) => hasMall && x > -233 && x < 138 && z > -73 && z < 73;
  const list = [];
  for (let j = 0; j < T.length; j += 4) list.push([T[j], T[j + 1], T[j + 2], T[j + 3], false]);
  if (hasMall) TREE_ROWS.forEach(([x, z], i) => { if (paving(x, z).d > 1.1 && ![...LAMPS, ...TALL_LAMPS].some(([lx, lz]) => Math.hypot(x - lx, z - lz) < 2.5)) list.push([Math.round(x * 10), Math.round(z * 10), 0, 108 + ((i * 37) % 30), true]); });
  const capacity = list.length;
  const mats = new Float32Array(capacity * 16);
  const cols = new Float32Array(capacity * 3);
  const kinds = new Uint8Array(capacity);
  const pickR = new Float32Array(capacity), ornR = new Float32Array(capacity), jitR = new Float32Array(capacity), jitB = new Float32Array(capacity);
  const xs = new Float32Array(capacity), zs = new Float32Array(capacity);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  let seed = 77;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const c = new THREE.Color();
  let count = 0;
  for (const [tx, tz, kind, size, planned] of list) {
    let x = tx / 10, z = tz / 10;
    const sc = size / 100, i = count;
    if (i % 200 === 0) yield;
    // Move the tree beside Stamp's plaza into the lawn, clear of the seats.
    if (tx === -2559 && tz === -1802) { x = -250; z = -184; }
    const spot = surface && !planned ? toGrass(x, z) : [x, z]; if (spot) [x, z] = spot;
    xs[i] = x; zs[i] = z; kinds[i] = kind;
    p.set(x, height(x, z) - 0.2, z);
    q.setFromAxisAngle(up, rnd() * Math.PI * 2);
    const sv = sc * (kind === 2 ? 1 : 1.0);
    s.set(sv * (0.9 + rnd() * 0.2), sv, sv * (0.9 + rnd() * 0.2));
    m.compose(p, q, s).toArray(mats, i * 16);
    pickR[i] = rnd();
    if (kind === 2) ornR[i] = rnd();
    jitR[i] = rnd(); jitB[i] = rnd();
    if (!spot) continue;
    if (!planned && (onMall(x, z) || (hasMall && paving(x, z).d < 1))) continue;
    // Drop trunks inside ESJ's paved entrance after consuming their seeded
    // draws so trees across the rest of campus keep their shape and colour.
    if (x >= ESJ_WEST.padWest - 2 && x <= ESJ_WEST.facade && z >= ESJ_WEST.north && z <= ESJ_WEST.courtEnd) continue;
    if (eastLot && x >= ESJ_LOT.west && x <= ESJ_LOT.east + 1 && z >= ESJ_LOT.north && z <= ESJ_LOT.south) continue;
    if (col) {
      const trunkHeight = kind === 0 ? 7 : kind === 1 ? 4 : 3;
      const trunkRadius = kind === 0 ? 0.38 : kind === 1 ? 0.3 : 0.2;
      col.addCrashProp(x, z, trunkRadius * Math.max(s.x, s.z), p.y, p.y + trunkHeight * s.y);
    }
    count++;
  }
  // colours for a season: {leaf: [[hex, weight]...], conifer: [hex...], ornamental: hex (half the small trees), blossoms: [{x, z, r, hex}]}
  const cherry = new Int16Array(count).fill(-1);
  function paint(cfg) {
    const leaf = cfg.leaf.map(([h, w]) => [lin(h), w]), con = cfg.conifer.map(lin), orn = cfg.ornamental ? lin(cfg.ornamental) : null;
    const bl = (cfg.blossoms || []).map((b) => ({ ...b, c: lin(b.hex) }));
    cherry.fill(-1);
    for (let i = 0; i < count; i++) {
      if (kinds[i] === 1) c.copy(con[Math.floor(pickR[i] * con.length)]);
      else {
        let r = pickR[i], k = 0; while (k < leaf.length - 1 && (r -= leaf[k][1]) > 0) k++;
        c.copy(leaf[k][0]);
        if (kinds[i] === 2 && orn && ornR[i] < 0.5) c.copy(orn);
        for (let b = 0; b < bl.length; b++) if ((xs[i] - bl[b].x) ** 2 + (zs[i] - bl[b].z) ** 2 < bl[b].r ** 2) { c.copy(bl[b].c); cherry[i] = b; break; }
      }
      const jit = 0.88 + jitR[i] * 0.24;
      cols[i * 3] = c.r * jit; cols[i * 3 + 1] = c.g * jit; cols[i * 3 + 2] = c.b * jit * (0.95 + jitB[i] * 0.1);
    }
  }
  paint({ leaf: FALL, conifer: CONIFER, ornamental: '#c8442e' });

  const mat = treeMaterial(), keep = treeMaterial(); // keep: evergreens and the far blobs never drop their crowns
  // shadows of bare trees: the shadow pass drops the crown too
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = (sh) => {
    sh.uniforms.uBare = mat.uniforms.uBare;
    sh.vertexShader = `attribute float aLeaf; uniform float uBare;
${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      if (aLeaf > 0.5 && uBare > 0.5) transformed = vec3(0.0);`);
  };
  const protos = [broadleaf(), conifer(), ornamental()];
  const near = protos.map((g, k) => {
    const im = new THREE.InstancedMesh(g, k === 1 ? keep : mat, count);
    im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; im.name = 'trees-near-' + k;
    if (k !== 1) im.customDepthMaterial = depth;
    scene.add(im); return im;
  });
  // The shadow box only covers ~95 m around the player.
  const mid = protos.map((_, k) => {
    const im = new THREE.InstancedMesh(middleTree(k), k === 1 ? keep : mat, count);
    im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
    im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; im.name = 'trees-mid-' + k;
    scene.add(im); return im;
  });
  const far = new THREE.InstancedMesh(farBlob(), keep, count);
  far.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
  far.frustumCulled = false; far.count = 0; far.name = 'trees-far';
  scene.add(far);

  const NEAR = { r: 260, shadow: 150 };
  // Group candidates once so crossing a block never scans the full campus tree list.
  const cellSize = 160, cells = new Map();
  for (let i = 0; i < count; i++) {
    const key = Math.floor(xs[i] / cellSize) + ',' + Math.floor(zs[i] / cellSize);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(i);
  }
  let lastX = 1e9, lastZ = 1e9, lastRadius = 0;
  function update(px, pz, force) {
    if (!force && lastRadius === NEAR.r && Math.hypot(px - lastX, pz - lastZ) < 15) return;
    lastX = px; lastZ = pz; lastRadius = NEAR.r;
    const r2 = NEAR.r * NEAR.r, s2 = NEAR.shadow * NEAR.shadow;
    const horizon = NEAR.r * 4, horizon2 = horizon * horizon;
    const nc = [0, 0, 0], mc = [0, 0, 0]; let fc = 0;
    for (let x = Math.floor((px - horizon) / cellSize); x <= Math.floor((px + horizon) / cellSize); x++) {
      for (let z = Math.floor((pz - horizon) / cellSize); z <= Math.floor((pz + horizon) / cellSize); z++) {
        const cell = cells.get(x + ',' + z);
        if (cell) for (const i of cell) addTree(i);
      }
    }
    function addTree(i) {
      const dx = xs[i] - px, dz = zs[i] - pz, d2 = dx * dx + dz * dz;
      if (d2 > horizon2) return;
      let mesh, slot;
      if (d2 < s2) { mesh = near[kinds[i]]; slot = nc[kinds[i]]++; }
      else if (d2 < r2) { mesh = mid[kinds[i]]; slot = mc[kinds[i]]++; }
      else { mesh = far; slot = fc++; }
      // Write into the persistent instance buffers without allocating two array views per tree.
      const matrix = mesh.instanceMatrix.array, color = mesh.instanceColor.array;
      for (let j = 0; j < 16; j++) matrix[slot * 16 + j] = mats[i * 16 + j];
      for (let j = 0; j < 3; j++) color[slot * 3 + j] = cols[i * 3 + j];
    }
    function upload(im, n) {
      im.count = n;
      for (const attr of [im.instanceMatrix, im.instanceColor]) {
        attr.clearUpdateRanges();
        if (n) { attr.addUpdateRange(0, n * attr.itemSize); attr.needsUpdate = true; }
      }
    }
    near.forEach((im, k) => upload(im, nc[k]));
    mid.forEach((im, k) => upload(im, mc[k]));
    upload(far, fc);
  }
  // collision: trunks as small circles on a grid
  const grid = new Map();
  for (let i = 0; i < count; i++) {
    const k = Math.floor(xs[i] / 20) + ',' + Math.floor(zs[i] / 20);
    if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i);
  }
  function setSeason(cfg) { paint(cfg); mat.uniforms.uBare.value = cfg.bare ? 1 : 0; update(lastX, lastZ, true); }
  return { update, near, mid, far, NEAR, count, trunks: { grid, xs, zs }, kinds, cherry, setSeason, FALL, CONIFER };
}
