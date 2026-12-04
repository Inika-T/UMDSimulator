// Terrain meshes (core 4 m grid + coarse outer ring) and the painted ground textures.
import * as THREE from 'three';
import { litMaterial, PAL } from './gfx.js';
import { decodeRing } from './data.js';

const AREA_COL = {
  grass: '#7f9a4c', wood: '#6b7c3e', pitch: '#5e9a45', court: '#4f7a6a', track: '#a6503c', parking: '#62666a',
  water: '#4e7f8a', sand: '#c9b38f', plaza: '#c7bcaa', construction: '#a08e72', stadium: '#7f9a4c',
};
const WAY_COL = { r: '#5a5e62', s: '#676b6e', m: '#c7bcaa', f: '#cfc6b6', t: '#bdb4a4', l: '#7d746a', w: '#4e7f8a' };

function paintGround(world, box, size, far) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  const sx = size / (box.x1 - box.x0), sz = size / (box.z1 - box.z0);
  const X = (x) => (x - box.x0) * sx, Z = (z) => (z - box.z0) * sz;
  // base lawn with macro patches
  ctx.fillStyle = PAL.lawn; ctx.fillRect(0, 0, size, size);
  let s = 99;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const patchR = 18 * sx;
  for (let i = 0; i < (far ? 900 : 5000); i++) {
    const x = r() * size, y = r() * size, rad = patchR * (0.6 + r() * 2.2);
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const c = r() < 0.5 ? 'rgba(163,154,90,' : r() < 0.5 ? 'rgba(96,128,58,' : 'rgba(140,150,70,';
    g.addColorStop(0, c + (0.18 + r() * 0.2) + ')'); g.addColorStop(1, c + '0)');
    ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const path = (p) => { ctx.beginPath(); for (let k = 0; k < p.length; k += 2) { const x = X(p[k] / 10), y = Z(p[k + 1] / 10); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } };
  const poly = (a) => { path(a.p); ctx.closePath(); for (const h of a.hl || []) { const pts = h; ctx.moveTo(X(pts[0] / 10), Z(pts[1] / 10)); for (let k = 2; k < pts.length; k += 2) ctx.lineTo(X(pts[k] / 10), Z(pts[k + 1] / 10)); ctx.closePath(); } };
  for (const a of world.areas) {
    if (!far && a.far) continue;
    ctx.fillStyle = AREA_COL[a.t] || PAL.lawn;
    poly(a); ctx.fill('evenodd');
    if (a.t === 'parking') { ctx.strokeStyle = 'rgba(120,124,128,1)'; ctx.lineWidth = Math.max(1, 1.2 * sx); poly(a); ctx.stroke(); }
    if (a.t === 'pitch' && !far) { ctx.strokeStyle = 'rgba(240,240,230,0.85)'; ctx.lineWidth = Math.max(1, 0.25 * sx); poly(a); ctx.stroke(); }
  }
  // building aprons: a little paving hugging every footprint so walls meet the ground cleanly
  ctx.fillStyle = '#bfb5a4';
  ctx.strokeStyle = '#bfb5a4'; ctx.lineWidth = 2.2 * sx; ctx.lineJoin = 'round';
  for (const b of world.buildings) { if (b.far && !far) continue; if (!far && b.t === 'house') continue; path(b.p); ctx.closePath(); ctx.stroke(); }
  // roads, widest first so footpaths draw over road shoulders
  const ways = world.ways.filter((w) => far || !w.far).sort((a, b) => b.w - a.w);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const w of ways) {
    if (w.c === 'r' || w.c === 's') { // curbs
      ctx.strokeStyle = '#a9a297'; ctx.lineWidth = (w.w / 10 + 1.2) * sx; path(w.p); ctx.stroke();
    }
  }
  for (const w of ways) {
    ctx.strokeStyle = w.s === 'b' ? PAL.brickPave : WAY_COL[w.c] || '#cfc6b6';
    ctx.lineWidth = Math.max(far ? 1 : 1.5, (w.w / 10) * sx);
    path(w.p); ctx.stroke();
  }
  if (!far) {
    // centre lines on through roads
    ctx.setLineDash([3 * sx, 4 * sx]); ctx.strokeStyle = 'rgba(232,196,80,0.9)'; ctx.lineWidth = Math.max(1, 0.18 * sx);
    for (const w of ways) if (w.c === 'r' && w.w >= 80) { path(w.p); ctx.stroke(); }
    ctx.setLineDash([]);
  }
  return cv;
}

export function buildTerrain(world, terrain, height, scene) {
  const core = terrain.core, outer = terrain.outer;
  const coreBox = { x0: core.x0, z0: core.z0, x1: core.x0 + (core.nx - 1) * core.step, z1: core.z0 + (core.nz - 1) * core.step };
  const outerBox = { x0: outer.x0, z0: outer.z0, x1: outer.x0 + (outer.nx - 1) * outer.step, z1: outer.z0 + (outer.nz - 1) * outer.step };

  const coreCanvas = paintGround(world, coreBox, 4096, false);
  const outerCanvas = paintGround(world, outerBox, 2048, true);
  const tex = (cv) => {
    const t = new THREE.CanvasTexture(cv);
    t.flipY = false; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
    return t;
  };
  const coreTex = tex(coreCanvas), outerTex = tex(outerCanvas);

  const groundMat = (map, box) => litMaterial({
    uniforms: { uMap: { value: map }, uBox: { value: new THREE.Vector4(box.x0, box.z0, box.x1 - box.x0, box.z1 - box.z0) } },
    fPars: /* glsl */ `uniform sampler2D uMap; uniform vec4 uBox;
      vec3 srgb2lin(vec3 c) { return pow(c, vec3(2.2)); }`,
    fPre: /* glsl */ `
      vec2 guv = (vWorld.xz - uBox.xy) / uBox.zw;
      vec3 g = srgb2lin(texture2D(uMap, guv).rgb);
      // is this pixel lawn? (green dominant) -> painterly variation at mid and fine scale
      float green = smoothstep(0.0, 0.06, g.g - max(g.r, g.b) * 0.92);
      float mid = fbm2(vWorld.xz * 0.35);
      float fine = noiseT(vWorld.xz * 3.1);
      vec3 lawnVar = g * (0.86 + 0.28 * mid) * (0.93 + 0.14 * fine);
      lawnVar = mix(lawnVar, lawnVar * vec3(1.12, 1.02, 0.78), smoothstep(0.55, 0.8, fbm2(vWorld.xz * 0.06 + 9.0)) * 0.6); // dry fall patches
      vec3 paveVar = g * (0.95 + 0.08 * fine);
      vec3 gcol = mix(paveVar, lawnVar, green);`,
    albedo: 'gcol',
  });

  // core mesh
  function gridMesh(g, box, mat, skipInside, sink) {
    const nx = g.nx, nz = g.nz;
    const pos = new Float32Array(nx * nz * 3);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = g.x0 + i * g.step, z = g.z0 + j * g.step, k = (j * nx + i) * 3;
      let y = height(x, z);
      if (skipInside && x > skipInside.x0 && x < skipInside.x1 && z > skipInside.z0 && z < skipInside.z1) y -= sink;
      pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
    }
    const idx = [];
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      if (skipInside) {
        const xa = g.x0 + i * g.step, xb = xa + g.step, za = g.z0 + j * g.step, zb = za + g.step;
        if (xa >= skipInside.x0 + 1 && xb <= skipInside.x1 - 1 && za >= skipInside.z0 + 1 && zb <= skipInside.z1 - 1) continue;
      }
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      idx.push(a, c, b, b, c, d); // diagonal c-b, matches makeHeight's split
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setIndex(idx.length > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    return m;
  }
  const coreMesh = gridMesh(core, coreBox, groundMat(coreTex, coreBox), null, 0);
  coreMesh.name = 'ground-core';
  const outerMesh = gridMesh(outer, outerBox, groundMat(outerTex, outerBox), coreBox, 0.6);
  outerMesh.name = 'ground-outer';
  scene.add(coreMesh, outerMesh);
  return { coreMesh, outerMesh, coreBox, outerBox, coreCanvas };
}
