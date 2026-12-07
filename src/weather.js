// Things falling through the air, by season: leaves from the trees around you in fall, petals from the cherry trees
// in spring, snow in winter. Two point clouds, moved entirely on the GPU (positions wrap around the camera).
import * as THREE from 'three';
import { U, lin } from './gfx.js';

const SNOW = 2600, LEAVES = 420, BOX = 70; // snow box edge (m) around the camera

export function makeWeather({ scene, trees, height }) {
  // ---- snow: a box of flakes that wraps around the camera
  const sg = new THREE.BufferGeometry(), sp = new Float32Array(SNOW * 3), sr = new Float32Array(SNOW);
  let seed = 5; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < SNOW; i++) { sp[i * 3] = rnd() * BOX; sp[i * 3 + 1] = rnd() * 40; sp[i * 3 + 2] = rnd() * BOX; sr[i] = rnd(); }
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('aR', new THREE.BufferAttribute(sr, 1));
  const snowMat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uCamPos: U.uCamPos, uWind: U.uWind, uAmount: { value: 0 }, uNight: U.uNight },
    vertexShader: /* glsl */ `
      uniform float uTime, uAmount; uniform vec3 uCamPos; uniform vec2 uWind; attribute float aR; varying float vA;
      void main() {
        float fall = 0.9 + aR * 0.5;
        vec3 p = position + vec3(uWind.x * uTime * 0.6 + sin(uTime * 0.7 + aR * 30.0) * 0.6, -uTime * fall, uWind.y * uTime * 0.6 + cos(uTime * 0.5 + aR * 20.0) * 0.6);
        vec3 o = uCamPos - vec3(${(BOX / 2).toFixed(1)}, 15.0, ${(BOX / 2).toFixed(1)});
        p = o + mod(p - o, vec3(${BOX.toFixed(1)}, 40.0, ${BOX.toFixed(1)}));
        vec4 mv = viewMatrix * vec4(p, 1.0);
        vA = aR < uAmount ? 1.0 : 0.0;
        gl_PointSize = vA * 70.0 / max(-mv.z, 1.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uNight; varying float vA;
      void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5 || vA < 0.5) discard;
        gl_FragColor = vec4(vec3(0.95, 0.96, 1.0) * (1.0 - 0.6 * uNight), (1.0 - d * 2.0) * 0.9); }`,
    transparent: true, depthWrite: false,
  });
  const snow = new THREE.Points(sg, snowMat); snow.frustumCulled = false; snow.visible = false; snow.name = 'snowfall';
  scene.add(snow);

  // ---- leaves / petals: each drifts down from the crown of one nearby tree, over and over
  const lg = new THREE.BufferGeometry(), lp = new Float32Array(LEAVES * 3), la = new Float32Array(LEAVES * 4), lc = new Float32Array(LEAVES * 3);
  lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
  lg.setAttribute('aSeed', new THREE.BufferAttribute(la, 4));
  lg.setAttribute('color', new THREE.BufferAttribute(lc, 3));
  const leafMat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uWind: U.uWind, uSunTint: U.uSunTint, uNight: U.uNight, uSize: { value: 1 } },
    vertexColors: true,
    vertexShader: /* glsl */ `
      uniform float uTime, uSize; uniform vec2 uWind; attribute vec4 aSeed; varying vec3 vC; varying float vRot, vA;
      void main() {
        // aSeed: phase, fall height, crown radius, on/off
        float h = aSeed.y, t = mod(uTime * 0.75 + aSeed.x * h, h);
        float drift = t / 0.75;
        vec3 p = position + vec3(sin(drift * 1.9 + aSeed.x * 6.3) * 0.7 + uWind.x * drift * 0.35, h - t, cos(drift * 1.4 + aSeed.x * 4.1) * 0.7 + uWind.y * drift * 0.35);
        vA = aSeed.w * smoothstep(0.0, 0.6, t) * smoothstep(0.0, 0.8, h - t + 0.3);
        vRot = drift * 3.0 + aSeed.x * 10.0; vC = color;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = vA > 0.0 ? uSize * 150.0 / max(-mv.z, 0.5) : 0.0; // about a 12 cm leaf
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunTint; uniform float uNight; varying vec3 vC; varying float vRot, vA;
      void main() {
        vec2 q = gl_PointCoord - 0.5; float c = cos(vRot), s = sin(vRot); q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
        if ((q.x * q.x) / 0.2 + (q.y * q.y) / 0.06 > 0.25 || vA < 0.01) discard; // a tumbling leaf-shaped ellipse
        vec3 col = vC * max(uSunTint, vec3(0.15)) * (1.0 - 0.5 * uNight);
        gl_FragColor = vec4(pow(col, vec3(1.0 / 2.2)), vA);
      }`,
    transparent: true, depthWrite: false,
  });
  const leaves = new THREE.Points(lg, leafMat); leaves.frustumCulled = false; leaves.visible = false; leaves.name = 'falling-leaves';
  scene.add(leaves);

  let mode = null, palette = [], lastX = 1e9, lastZ = 1e9;
  const T = trees.trunks;
  // pick the nearest trees that can shed (deciduous, or the cherries in spring) and hang leaves off them
  function hang(px, pz) {
    lastX = px; lastZ = pz;
    const cands = [];
    for (let gx = Math.floor(px / 20) - 3; gx <= Math.floor(px / 20) + 3; gx++) for (let gz = Math.floor(pz / 20) - 3; gz <= Math.floor(pz / 20) + 3; gz++) {
      const list = T.grid.get(gx + ',' + gz); if (!list) continue;
      for (const i of list) {
        if (trees.kinds[i] === 1) continue;
        if (mode === 'petals' && trees.cherry[i] < 0) continue;
        cands.push(i);
      }
    }
    cands.sort((a, b) => (T.xs[a] - px) ** 2 + (T.zs[a] - pz) ** 2 - ((T.xs[b] - px) ** 2 + (T.zs[b] - pz) ** 2));
    const use = cands.slice(0, 60);
    for (let k = 0; k < LEAVES; k++) {
      if (!use.length) { la[k * 4 + 3] = 0; continue; }
      const i = use[k % use.length], a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 3.5, small = trees.kinds[i] === 2;
      lp[k * 3] = T.xs[i] + Math.cos(a) * r; lp[k * 3 + 2] = T.zs[i] + Math.sin(a) * r;
      lp[k * 3 + 1] = height(lp[k * 3], lp[k * 3 + 2]);
      la[k * 4] = rnd(); la[k * 4 + 1] = (small ? 3.5 : 7.5) + rnd() * 2.5; la[k * 4 + 2] = r; la[k * 4 + 3] = 1;
      const c = palette[Math.floor(rnd() * palette.length)];
      lc[k * 3] = c.r; lc[k * 3 + 1] = c.g; lc[k * 3 + 2] = c.b;
    }
    lg.attributes.position.needsUpdate = lg.attributes.aSeed.needsUpdate = lg.attributes.color.needsUpdate = true;
  }

  let wantSnow = false, indoors = false, snowAmt = 0;
  return {
    // cfg.fall: 'leaves' | 'petals' | 'snow' | null, cfg.fallColors: [hex], cfg.snowfall: 0..1
    setSeason(cfg) {
      mode = cfg.fall || null;
      palette = (cfg.fallColors || ['#d9a62e']).map(lin);
      leafMat.uniforms.uSize.value = mode === 'petals' ? 0.7 : 1;
      leaves.visible = mode === 'leaves' || mode === 'petals';
      snowMat.uniforms.uAmount.value = cfg.snowfall || 0; wantSnow = !!cfg.snowfall; snowAmt = cfg.snowfall || 0; snow.visible = wantSnow && !indoors;
      lastX = 1e9;
    },
    update(px, pz) { if (leaves.visible && (px - lastX) ** 2 + (pz - lastZ) ** 2 > 400) hang(px, pz); },
    // no snow inside a building's interior (src/interiors.js)
    setIndoors(b) { indoors = !!b; snow.visible = wantSnow && !indoors; },
    snow, leaves,
    get snowfall() { return snowAmt; }, // for the sound: how much it is snowing (0..1)
    get fall() { return mode; }, // 'leaves' | 'petals' | 'snow' | null
  };
}
