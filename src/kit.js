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
    // every corner of every triangle, placed by m and coloured, straight into arrays of its own
    const P = geo.attributes.position.array, N = geo.attributes.normal?.array, ids = geo.index?.array, n = ids ? ids.length : P.length / 3, c = this.decodeColor(hex);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), e = (m || _one).elements, r = _n.getNormalMatrix(m || _one).elements;
    for (let i = 0; i < n; i++) {
      const s = (ids ? ids[i] : i) * 3, k = i * 3, x = P[s], y = P[s + 1], z = P[s + 2];
      pos[k] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      if (N) { const u = N[s], v = N[s + 1], w = N[s + 2], a = r[0] * u + r[3] * v + r[6] * w, b = r[1] * u + r[4] * v + r[7] * w, d = r[2] * u + r[5] * v + r[8] * w, l = Math.sqrt(a * a + b * b + d * d) || 1; nor[k] = a / l; nor[k + 1] = b / l; nor[k + 2] = d / l; }
      col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (!N) out.computeVertexNormals();
    this.parts.push(out);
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
const _sc = new THREE.Vector3(), _one = new THREE.Matrix4(), _n = new THREE.Matrix3();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3();
export function mat(x, y, z, ry = 0, rx = 0, rz = 0) {
  _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y, z);
  return _m.clone().compose(_p, _q, _s);
}

// Width of text in a CSS font. Every sign measures on this one context: measuring on each new sign
// canvas, after painting its background, took about nine times as long for the same widths. Each
// font size not used before costs a font lookup, so signs keep their font's size and scale the text.
let ruler = null;
export function textWidth(font, text) {
  ruler ??= document.createElement('canvas').getContext('2d');
  ruler.font = font;
  return ruler.measureText(text).width;
}

// text sign texture (canvas) -> material that still fogs and lights
const signCache = new Map();
export function signMaterial(text, { bg = '#f4efe4', fg = '#7d1b1b', font = '600 64px Georgia, serif', w = 1024, h = 160, glow = false, unlit = false } = {}) {
  const key = text + bg + fg + font + w + h + glow + unlit;
  if (signCache.has(key)) return signCache.get(key);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font;
  // Shrink long text to fit, down to 12 px.
  const start = parseInt(font.match(/(\d+)px/)[1]), scale = Math.max(Math.min(1, 12 / start), Math.min(1, w * 0.92 / textWidth(font, text)));
  ctx.setTransform(scale, 0, 0, scale, w / 2, h / 2 + 2);
  ctx.fillText(text, 0, 0);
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
