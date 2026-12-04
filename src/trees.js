// Instanced trees: three species prototypes near the player, one cheap blob far away. Mid-October colours.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { litMaterial, lin } from './gfx.js';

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
  const limbs = [[1.6, 6.2, 0.4, 0.5], [-1.3, 6.6, -0.9, -0.4], [0.2, 7.0, 1.4, 0.3]];
  for (const [x, y, z, rz] of limbs) {
    const l = new THREE.CylinderGeometry(0.08, 0.16, 3, 5, 1, true); l.rotateZ(rz * 1.4); l.rotateX(z * 0.3); l.translate(x * 0.5, y, z * 0.5);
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

function treeMaterial() {
  return litMaterial({
    vPars: /* glsl */ `attribute float aLeaf; attribute float aAO; varying float vLeaf; varying float vAO;`,
    vPre: /* glsl */ `
      vLeaf = aLeaf; vAO = aAO;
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

export function buildTrees(world, height, scene) {
  const T = world.trees;
  const count = T.length / 4;
  const mats = new Float32Array(count * 16);
  const cols = new Float32Array(count * 3);
  const kinds = new Uint8Array(count);
  const xs = new Float32Array(count), zs = new Float32Array(count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  let seed = 77;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const fallCols = FALL.map(([h, w]) => [lin(h), w]);
  const conCols = CONIFER.map(lin);
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const x = T[i * 4] / 10, z = T[i * 4 + 1] / 10, kind = T[i * 4 + 2], sc = T[i * 4 + 3] / 100;
    xs[i] = x; zs[i] = z; kinds[i] = kind;
    p.set(x, height(x, z) - 0.2, z);
    q.setFromAxisAngle(up, rnd() * Math.PI * 2);
    const sv = sc * (kind === 2 ? 1 : 1.0);
    s.set(sv * (0.9 + rnd() * 0.2), sv, sv * (0.9 + rnd() * 0.2));
    m.compose(p, q, s).toArray(mats, i * 16);
    if (kind === 1) c.copy(conCols[Math.floor(rnd() * conCols.length)]);
    else {
      let r = rnd(), k = 0; while (k < fallCols.length - 1 && (r -= fallCols[k][1]) > 0) k++;
      c.copy(fallCols[k][0]);
      if (kind === 2 && rnd() < 0.5) c.copy(lin('#c8442e'));
    }
    const jit = 0.88 + rnd() * 0.24;
    cols[i * 3] = c.r * jit; cols[i * 3 + 1] = c.g * jit; cols[i * 3 + 2] = c.b * jit * (0.95 + rnd() * 0.1);
  }

  const mat = treeMaterial();
  const protos = [broadleaf(), conifer(), ornamental()];
  const near = protos.map((g, k) => {
    const im = new THREE.InstancedMesh(g, mat, count);
    im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; im.name = 'trees-near-' + k;
    scene.add(im); return im;
  });
  // mid tier: same prototypes, no shadow casting (the shadow box only covers ~95 m around the player)
  const mid = protos.map((g, k) => {
    const im = new THREE.InstancedMesh(g, mat, count);
    im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
    im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; im.name = 'trees-mid-' + k;
    scene.add(im); return im;
  });
  const far = new THREE.InstancedMesh(farBlob(), mat, count);
  far.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
  far.frustumCulled = false; far.count = 0; far.name = 'trees-far';
  scene.add(far);

  const NEAR = { r: 260, shadow: 100 };
  let lastX = 1e9, lastZ = 1e9;
  function update(px, pz, force) {
    if (!force && Math.hypot(px - lastX, pz - lastZ) < 15) return;
    lastX = px; lastZ = pz;
    const r2 = NEAR.r * NEAR.r, s2 = NEAR.shadow * NEAR.shadow;
    const nc = [0, 0, 0], mc = [0, 0, 0]; let fc = 0;
    for (let i = 0; i < count; i++) {
      const dx = xs[i] - px, dz = zs[i] - pz, d2 = dx * dx + dz * dz;
      if (d2 < r2) {
        const isNear = d2 < s2;
        const im = (isNear ? near : mid)[kinds[i]], k = (isNear ? nc : mc)[kinds[i]]++;
        im.instanceMatrix.array.set(mats.subarray(i * 16, i * 16 + 16), k * 16);
        im.instanceColor.array.set(cols.subarray(i * 3, i * 3 + 3), k * 3);
      } else {
        const k = fc++;
        far.instanceMatrix.array.set(mats.subarray(i * 16, i * 16 + 16), k * 16);
        far.instanceColor.array.set(cols.subarray(i * 3, i * 3 + 3), k * 3);
      }
    }
    near.forEach((im, k) => { im.count = nc[k]; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; });
    mid.forEach((im, k) => { im.count = mc[k]; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; });
    far.count = fc; far.instanceMatrix.needsUpdate = true; far.instanceColor.needsUpdate = true;
  }
  // collision: trunks as small circles on a grid
  const grid = new Map();
  for (let i = 0; i < count; i++) {
    const k = Math.floor(xs[i] / 20) + ',' + Math.floor(zs[i] / 20);
    if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i);
  }
  return { update, near, mid, far, NEAR, count, trunks: { grid, xs, zs } };
}
