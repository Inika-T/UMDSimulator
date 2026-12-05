// Steam from the campus heating network: manholes and short vent stacks where OpenStreetMap tags them (manhole=steam,
// manhole=heat, man_made=chimney). Puffs rise, spread and drift with the shared wind, all on the GPU. More in winter.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { U, litMaterial } from './gfx.js';

// [x, z] in metres (projected OSM nodes); k: how much steam (stacks and steam manholes vent, heat manholes only lids)
export const VENTS = [
  { x: 655.0, z: 170.9, kind: 'manhole', k: 1 }, { x: 656.9, z: 171.0, kind: 'manhole', k: 1 }, // manhole=steam
  { x: 412.6, z: -216.3, kind: 'stack', k: 1 }, { x: 415.6, z: -219.1, kind: 'stack', k: 1 }, // vent stacks by heat manholes
  { x: 464.4, z: -109.2, kind: 'stack', k: 1 }, { x: 465.7, z: -109.9, kind: 'stack', k: 1 }, // height 0.5 m in OSM
  { x: 413.5, z: -219.6, kind: 'manhole', k: 0 }, { x: 414.4, z: -215.7, kind: 'manhole', k: 0 }, // manhole=heat
  { x: 465.2, z: -108.5, kind: 'manhole', k: 0 }, { x: 464.0, z: -106.9, kind: 'manhole', k: 0 },
  { x: 455.0, z: -109.4, kind: 'manhole', k: 0 }, { x: 458.0, z: -103.7, kind: 'manhole', k: 0 },
];
const PER = 40, STACK_H = 0.5;

export function makeSteam({ scene, height }) {
  // iron lids and stubby stacks
  const k = new Kit();
  for (const v of VENTS) {
    const y = height(v.x, v.z);
    if (v.kind === 'manhole') k.cyl(0.33, 0.33, 0.04, 14, '#3b3a37', v.x, y + 0.02, v.z);
    else k.cyl(0.11, 0.12, STACK_H, 10, '#6e6b66', v.x, y + STACK_H / 2, v.z);
  }
  const lids = k.mesh('steam-vents', false); scene.add(lids);
  lids.material = litMaterial({ vertexColors: true, noSnow: true, albedo: 'vCol' }); // warm lids stay clear of snow

  const src = VENTS.filter((v) => v.k > 0), n = src.length * PER;
  const pos = new Float32Array(n * 3), seed = new Float32Array(n * 2);
  let s = 11; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  src.forEach((v, i) => {
    const y = height(v.x, v.z) + (v.kind === 'stack' ? STACK_H : 0.02);
    for (let j = 0; j < PER; j++) { const q = i * PER + j; pos.set([v.x, y, v.z], q * 3); seed[q * 2] = (j + rnd()) / PER; seed[q * 2 + 1] = rnd(); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 2));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uWind: U.uWind, uSunTint: U.uSunTint, uNight: U.uNight, uAmount: { value: 0.6 } },
    vertexShader: /* glsl */ `
      uniform float uTime, uAmount; uniform vec2 uWind; attribute vec2 aSeed; varying float vA, vR;
      void main() {
        float t = fract(uTime * 0.2 + aSeed.x), sp = t * (0.5 + aSeed.y * 0.6);
        vec3 p = position + vec3(uWind.x * t * 3.5 + sin(aSeed.y * 40.0 + uTime * 0.8) * sp, t * (2.4 + aSeed.y * 1.6), uWind.y * t * 3.5 + cos(aSeed.y * 31.0 + uTime * 0.7) * sp);
        vA = uAmount * smoothstep(0.0, 0.12, t) * pow(1.0 - t, 1.6) * 0.5; vR = aSeed.y * 6.28;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = vA > 0.002 ? (0.5 + t * 2.6) * 720.0 / max(-mv.z, 0.5) : 0.0; // ~0.5 m puff growing to ~2.5 m
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunTint; uniform float uNight; varying float vA, vR;
      void main() {
        vec2 q = gl_PointCoord - 0.5; float d = length(q) * 2.0; if (d > 1.0) discard;
        float lumpy = 0.75 + 0.25 * sin(atan(q.y, q.x) * 3.0 + vR);
        float a = vA * smoothstep(1.0, 0.2, d / lumpy);
        vec3 c = vec3(0.9, 0.91, 0.93) * max(uSunTint, vec3(0.22)) * (1.0 - 0.5 * uNight);
        gl_FragColor = vec4(pow(c, vec3(1.0 / 2.2)), a);
      }`,
    transparent: true, depthWrite: false,
  });
  const puffs = new THREE.Points(g, mat); puffs.frustumCulled = false; puffs.name = 'steam';
  scene.add(puffs);
  return {
    lids, puffs, count: n,
    setSeason(cfg) { mat.uniforms.uAmount.value = cfg.steam ?? 0.6; },
  };
}
