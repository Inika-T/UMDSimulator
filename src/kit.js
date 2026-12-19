// Kit: accumulate coloured primitives, merge to one vertex-coloured mesh (one draw call per landmark).
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { litMaterial, lin } from './gfx.js';

let _mat = null;
export function kitMaterial() {
  if (!_mat) _mat = litMaterial({ vertexColors: true, albedo: 'vCol * (0.95 + 0.08 * noiseT(vWorld.xz * 2.0 + vWorld.y))' });
  return _mat;
}

let _swept = null;
export function sweptMaterial() { // the same, for paving that is kept clear of snow
  return (_swept ||= litMaterial({ swept: true, vertexColors: true, albedo: 'vCol * (0.95 + 0.08 * noiseT(vWorld.xz * 2.0 + vWorld.y))' }));
}

export class Kit {
  constructor(decodeColor = lin, parts = []) { this.decodeColor = decodeColor; this.parts = parts; }
  add(geo, hex, m) {
    geo = geo.index ? geo.toNonIndexed() : geo.clone();
    if (geo.attributes.uv) geo.deleteAttribute('uv');
    if (geo.attributes.uv1) geo.deleteAttribute('uv1');
    if (m) geo.applyMatrix4(m);
    const c = this.decodeColor(hex), n = geo.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    if (!geo.attributes.normal) geo.computeVertexNormals();
    this.parts.push(geo);
    return this;
  }
  box(w, h, d, hex, x, y, z, ry = 0, rx = 0, rz = 0) { return this.add(UNIT_BOX, hex, mat(x, y, z, ry, rx, rz).scale(_sc.set(w || 1e-4, h || 1e-4, d || 1e-4))); } // scaled shared unit box (fast)
  cyl(rt, rb, h, seg, hex, x, y, z, ry = 0, rx = 0, rz = 0) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), hex, mat(x, y, z, ry, rx, rz)); }
  sphere(r, hex, x, y, z, sx = 1, sy = 1, sz = 1, ws = 10, hs = 8) { const g = new THREE.SphereGeometry(r, ws, hs); g.scale(sx, sy, sz); return this.add(g, hex, mat(x, y, z)); }
  cone(r, h, seg, hex, x, y, z, ry = 0, rx = 0) { return this.add(new THREE.ConeGeometry(r, h, seg), hex, mat(x, y, z, ry, rx)); }
  geo(g, hex, x = 0, y = 0, z = 0, ry = 0) { return this.add(g, hex, mat(x, y, z, ry)); }
  mesh(name, shadow = true) {
    if (!this.parts.length) return null;
    const g = mergeGeometries(this.parts);
    const m = new THREE.Mesh(g, kitMaterial());
    m.castShadow = shadow; m.receiveShadow = true; m.name = name;
    return m;
  }
}
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(); UNIT_BOX.deleteAttribute('uv');
const _sc = new THREE.Vector3();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3();
export function mat(x, y, z, ry = 0, rx = 0, rz = 0) {
  _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y, z);
  return _m.clone().compose(_p, _q, _s);
}

// text sign texture (canvas) -> material that still fogs and lights
const signCache = new Map();
export function signMaterial(text, { bg = '#f4efe4', fg = '#7d1b1b', font = '600 64px Georgia, serif', w = 1024, h = 160, glow = false, unlit = false } = {}) {
  const key = text + bg + fg + font + w + h + glow + unlit;
  if (signCache.has(key)) return signCache.get(key);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = fg; ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let size = parseInt(font.match(/(\d+)px/)[1]);
  while (ctx.measureText(text).width > w * 0.92 && size > 12) { size -= 2; ctx.font = font.replace(/\d+px/, size + 'px'); }
  ctx.fillText(text, w / 2, h / 2 + 2);
  const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
  const m = litMaterial({
    uniforms: { uMap: { value: tex }, uGlow: { value: glow ? 1 : 0 } },
    fPars: 'uniform sampler2D uMap; uniform float uGlow; varying vec2 vUv;',
    vPars: 'varying vec2 vUv;', vMain: 'vUv = uv;',
    albedo: 'pow(texture2D(uMap, vUv).rgb, vec3(2.2))', unlit, noShadow: unlit,
    emission: 'pow(texture2D(uMap, vUv).rgb, vec3(2.2)) * uGlow * uNight * 1.4',
  });
  signCache.set(key, m);
  return m;
}
