// Shared look: palette, time-of-day table, sun, and the one lit-material factory every surface uses.
import * as THREE from 'three';

// Three.js decodes sRGB hex values when constructing a Color.
export const architecturalColor = (hex) => new THREE.Color(hex);
export const lin = (hex) => new THREE.Color(hex).convertSRGBToLinear(); // palette hexes are sRGB
export const linArr = (hex) => { const c = lin(hex); return [c.r, c.g, c.b]; };

export const PAL = {
  brick: '#a5523a', brickDark: '#7d3a2a', brickLight: '#b8664a', trim: '#efe6d6', slate: '#4e5560', glass: '#3d4a52',
  stone: '#c9c0b0', concrete: '#b9b2a6', brickPave: '#a8735e', path: '#cfc6b6', asphalt: '#5a5e62', lawn: '#7f9a4c',
  lawnDry: '#a39a5a', water: '#4e7f8a', red: '#e21833', gold: '#ffd200', black: '#111111',
};

// ------------------------------------------------------------------ shared uniforms (one object, referenced by all)
export const U = {
  uSunDir: { value: new THREE.Vector3(0.4, 0.5, 0.3).normalize() },
  uSunTint: { value: new THREE.Vector3(1, 0.95, 0.86) },
  uShadeMul: { value: new THREE.Vector3(0.45, 0.5, 0.62) },
  uBounce: { value: new THREE.Vector3(0.1, 0.07, 0.04) },
  uHorizon: { value: new THREE.Vector3() },
  uHorizonSun: { value: new THREE.Vector3() },
  uSkyTop: { value: new THREE.Vector3() },
  uSkyMid: { value: new THREE.Vector3() },
  uSunColor: { value: new THREE.Vector3(1, 0.9, 0.7) },
  uFog: { value: new THREE.Vector4(0.00022, 0.00008, 1 / 35, 0.9) },
  uFogDesat: { value: 0.18 },
  uCamPos: { value: new THREE.Vector3() },
  uNight: { value: 0 },
  uTime: { value: 0 },
  uExposure: { value: 1.0 },
  uNoise: { value: null },
  // season (set by seasons.js): snow cover 0..1, lawn tint, dry lawn patches, wind in m/s
  uSnow: { value: 0 },
  uLawn: { value: new THREE.Vector3(1, 1, 1) },
  uDry: { value: 0.6 },
  uWind: { value: new THREE.Vector2(1.2, 0.5) },
};

// sun declination (degrees) and how grey the sky is; seasons.js changes these. Defaults are mid-October.
export const SKY = { decl: -9, overcast: 0, sun: [1, 1, 1] };

// value-noise texture read with texelFetch (no sin() hashes in fragment shaders)
{
  const N = 256, data = new Uint8Array(N * N);
  let s = 12345;
  for (let i = 0; i < data.length; i++) { s = (s * 1664525 + 1013904223) >>> 0; data[i] = s >>> 24; }
  const tex = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  U.uNoise.value = tex;
}

// ------------------------------------------------------------------ time of day (hour keys, sRGB hexes)
// Mid-October, College Park. Warm morning is the hero hour.
const KEYS = [
  { h: 0, top: '#0d1a33', mid: '#16284a', hor: '#2a3b5c', horSun: '#2f4063', sun: [0.12, 0.15, 0.27], shade: [0.08, 0.1, 0.2], fog: 0.00035, night: 1 },
  { h: 5.9, top: '#1b2b4f', mid: '#3a4a72', hor: '#8a7a8a', horSun: '#b8857a', sun: [0.3, 0.28, 0.36], shade: [0.18, 0.2, 0.32], fog: 0.0004, night: 0.85 },
  { h: 7.2, top: '#4a74b0', mid: '#8fa9cc', hor: '#f0c7a0', horSun: '#ffb27a', sun: [1.05, 0.78, 0.55], shade: [0.42, 0.44, 0.58], fog: 0.00042, night: 0.2 },
  { h: 9.0, top: '#6f9fd0', mid: '#a9c8e2', hor: '#f1dcc0', horSun: '#f8d9b0', sun: [1.08, 0.97, 0.82], shade: [0.46, 0.5, 0.62], fog: 0.00028, night: 0 },
  { h: 12.5, top: '#5f95d2', mid: '#a3c6e6', hor: '#e6e4d8', horSun: '#f2e6cc', sun: [1.1, 1.04, 0.94], shade: [0.47, 0.52, 0.64], fog: 0.00022, night: 0 },
  { h: 16.0, top: '#6795cc', mid: '#accae2', hor: '#efdcbc', horSun: '#f9d29e', sun: [1.1, 0.95, 0.76], shade: [0.46, 0.49, 0.6], fog: 0.00026, night: 0 },
  { h: 17.6, top: '#5b7fb5', mid: '#b2b8c8', hor: '#f4c290', horSun: '#ffa45e', sun: [1.15, 0.78, 0.5], shade: [0.42, 0.42, 0.56], fog: 0.00032, night: 0.05 },
  { h: 18.5, top: '#344c80', mid: '#7d7a98', hor: '#e8957a', horSun: '#ff8650', sun: [0.8, 0.5, 0.4], shade: [0.34, 0.34, 0.5], fog: 0.00036, night: 0.4 },
  { h: 19.4, top: '#17264a', mid: '#2e3d66', hor: '#5d5778', horSun: '#7a5a72', sun: [0.2, 0.2, 0.32], shade: [0.13, 0.15, 0.28], fog: 0.00036, night: 0.9 },
  { h: 24, top: '#0d1a33', mid: '#16284a', hor: '#2a3b5c', horSun: '#2f4063', sun: [0.12, 0.15, 0.27], shade: [0.08, 0.1, 0.2], fog: 0.00035, night: 1 },
];
for (const k of KEYS) for (const f of ['top', 'mid', 'hor', 'horSun']) k[f] = lin(k[f]);

// Solar position for College Park on 15 October (EDT), so shadows fall the real way.
export function sunDirection(hour, out) {
  const lat = (38.986 * Math.PI) / 180;
  const decl = (SKY.decl * Math.PI) / 180;
  const solar = hour - 1 + 0.1; // EDT -> solar time (longitude + equation of time)
  const H = ((solar - 12) * 15 * Math.PI) / 180;
  const sinAlt = Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(H);
  const alt = Math.asin(sinAlt);
  const cosAz = (Math.sin(decl) - Math.sin(alt) * Math.sin(lat)) / (Math.cos(alt) * Math.cos(lat));
  let az = Math.acos(Math.max(-1, Math.min(1, cosAz)));
  if (H > 0) az = 2 * Math.PI - az; // azimuth from north, clockwise
  out.set(Math.cos(alt) * Math.sin(az), Math.sin(alt), -Math.cos(alt) * Math.cos(az));
  return out;
}

const tmpC = new THREE.Color(), tmpV = new THREE.Vector3();
export function applyTimeOfDay(hour) {
  hour = ((hour % 24) + 24) % 24;
  let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1].h <= hour) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = (hour - a.h) / (b.h - a.h);
  const s = t * t * (3 - 2 * t);
  const mixC = (f, uni) => { tmpC.copy(a[f]).lerp(b[f], s); uni.value.set(tmpC.r, tmpC.g, tmpC.b); };
  mixC('top', U.uSkyTop); mixC('mid', U.uSkyMid); mixC('hor', U.uHorizon); mixC('horSun', U.uHorizonSun);
  const m3 = (f, uni) => uni.value.set(a[f][0] + (b[f][0] - a[f][0]) * s, a[f][1] + (b[f][1] - a[f][1]) * s, a[f][2] + (b[f][2] - a[f][2]) * s);
  m3('sun', U.uSunTint); m3('shade', U.uShadeMul);
  U.uSunTint.value.multiply(tmpV.fromArray(SKY.sun));
  if (SKY.overcast) for (const u of [U.uSkyTop, U.uSkyMid, U.uHorizon, U.uHorizonSun]) { const v = u.value, l = v.x * 0.2126 + v.y * 0.7152 + v.z * 0.0722; v.lerp(tmpV.set(l, l, l * 1.04), SKY.overcast); }
  U.uFog.value.x = a.fog + (b.fog - a.fog) * s;
  U.uNight.value = a.night + (b.night - a.night) * s;
  sunDirection(hour, U.uSunDir.value);
  // at night the "sun" is the moon: keep a dim cool key light from above
  if (U.uSunDir.value.y < 0.05) {
    const k = Math.min(1, (0.05 - U.uSunDir.value.y) / 0.15);
    U.uSunDir.value.lerp(new THREE.Vector3(-0.3, 0.75, 0.45).normalize(), k).normalize();
  }
  U.uSunColor.value.set(U.uSunTint.value.x, U.uSunTint.value.y * 0.92, U.uSunTint.value.z * 0.8);
  U.uBounce.value.set(0.1, 0.07, 0.04).multiplyScalar(1 - U.uNight.value * 0.8);
}

// ------------------------------------------------------------------ shader chunks
export const COMMON_GLSL = /* glsl */ `
uniform vec3 uSunDir, uSunTint, uShadeMul, uBounce, uHorizon, uHorizonSun, uCamPos;
uniform vec4 uFog;
uniform float uFogDesat, uNight, uTime, uExposure;
uniform sampler2D uNoise;
uniform float uSnow, uDry; uniform vec3 uLawn; uniform vec2 uWind;
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float noiseT(vec2 p) { return texture2D(uNoise, p / 256.0).r; }
float fbm2(vec2 p) { return noiseT(p) * 0.6 + noiseT(p * 2.7 + 17.0) * 0.4; }
vec3 horizonColor(vec3 dir) {
  vec2 a = normalize(dir.xz + 1e-5), b = normalize(uSunDir.xz + 1e-5);
  float toSun = pow(max(dot(a, b), 0.0), 4.0) * (1.0 - uNight);
  return mix(uHorizon, uHorizonSun, toSun);
}
vec3 twoTone(vec3 albedo, vec3 n, float shadow) {
  float ndl = dot(n, uSunDir);
  float lit = smoothstep(-0.04, 0.14, ndl) * shadow;
  float wall = 1.0 - abs(n.y);
  vec3 sun = albedo * uSunTint;
  vec3 form = albedo * mix(uShadeMul, vec3(0.8, 0.8, 0.86) * (1.0 - 0.6 * uNight), 0.55) + albedo * uBounce * wall;
  vec3 castS = albedo * uShadeMul + albedo * uBounce * wall * 0.5;
  vec3 shade = ndl < 0.0 ? form : castS;
  float cap = 0.62 * luma(sun) / max(luma(shade), 1e-4);
  shade *= min(1.0, cap);
  sun *= mix(1.0, mix(0.84, 1.0, clamp(ndl, 0.0, 1.0)), wall);
  return mix(shade, sun, lit);
}
vec3 applyFog(vec3 col, vec3 wp) {
  vec3 v = wp - uCamPos; float d = length(v);
  float fd = 1.0 - exp(-uFog.x * d);
  float k = uFog.z, dy = v.y;
  float hInt = abs(dy) > 0.01 ? (exp(-k * uCamPos.y) - exp(-k * wp.y)) / (k * dy) * d : exp(-k * uCamPos.y) * d;
  float fh = 1.0 - exp(-uFog.y * max(hInt, 0.0));
  float f = min(1.0 - (1.0 - fd) * (1.0 - fh), uFog.w);
  col = mix(col, vec3(luma(col)), uFogDesat * f);
  return mix(col, horizonColor(v / max(d, 1e-3)), f);
}
vec3 toneOut(vec3 c) {
  c *= uExposure;
  // soft shoulder above 0.75; colours pale toward white as they burn
  vec3 over = max(c - 0.75, 0.0);
  c = min(c, 0.75) + 0.25 * (1.0 - exp(-over * 4.0));
  float l = luma(c); c = mix(c, vec3(l), clamp(l - 0.9, 0.0, 1.0));
  return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
}
`;

// Lit material: hooks are GLSL snippets.
//   vPars / vMain: vertex declarations / code (may edit 'transformed', 'objectNormal'; 'worldPosition' after).
//   fPars / albedo / emission / alpha: fragment declarations and expressions.
// Snow (uSnow) settles on anything facing up: roofs, ledges, branches, conifers. Opt out with noSnow;
// swept: paving people keep clear, like the Mall's walks, with only patches left on it.
// Nothing up at the rooms' height (interiors.js ROOM_Y = 400) gets any: people and furniture indoors stay dry.
export function litMaterial(o = {}) {
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.lights, o.uniforms || {}]);
  Object.assign(uniforms, U, o.sharedUniforms || {}); // shared objects by reference, so one update reaches all
  const mat = new THREE.ShaderMaterial({
    uniforms,
    lights: true,
    side: o.side ?? THREE.FrontSide,
    transparent: !!o.transparent,
    depthWrite: o.depthWrite ?? true,
    vertexColors: !!o.vertexColors,
    defines: o.defines || {},
    vertexShader: /* glsl */ `
      #include <common>
      #include <shadowmap_pars_vertex>
      varying vec3 vWorld; varying vec3 vNormalW;
      #ifdef USE_COLOR
      varying vec3 vCol;
      #endif
      varying vec3 vInst;
      uniform float uTime;
      ${o.vPars || ''}
      void main() {
        vec3 transformed = position;
        vec3 objectNormal = normal;
        #ifdef USE_COLOR
        vCol = color;
        #endif
        #ifdef USE_INSTANCING_COLOR
        vInst = instanceColor;
        #else
        vInst = vec3(1.0);
        #endif
        ${o.vPre || ''}
        #ifdef USE_INSTANCING
          mat4 mm = modelMatrix * instanceMatrix;
        #else
          mat4 mm = modelMatrix;
        #endif
        vec4 worldPosition = mm * vec4(transformed, 1.0);
        vec3 nW = normalize(mat3(mm) * objectNormal);
        ${o.vMain || ''}
        vWorld = worldPosition.xyz; vNormalW = nW;
        vec3 transformedNormal = normalize(mat3(viewMatrix) * nW);
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
        #include <shadowmap_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <packing>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      #include <shadowmask_pars_fragment>
      ${COMMON_GLSL}
      varying vec3 vWorld; varying vec3 vNormalW;
      #ifdef USE_COLOR
      varying vec3 vCol;
      #endif
      varying vec3 vInst;
      ${o.fPars || ''}
      void main() {
        vec3 n = normalize(vNormalW);
        ${o.side === THREE.DoubleSide ? 'if (!gl_FrontFacing) n = -n;' : ''}
        ${o.fPre || ''}
        vec3 albedo = ${o.albedo || 'vec3(0.5)'};
        ${o.unlit || o.noSnow ? '' : 'albedo = mix(albedo, vec3(0.82, 0.84, 0.88), uSnow * step(vWorld.y, 350.0) * smoothstep(0.4, 0.85, n.y) * ' + (o.swept ? 'smoothstep(0.55, 0.9, fbm2(vWorld.xz * 0.6))' : '(0.8 + 0.2 * noiseT(vWorld.xz * 3.0 + vWorld.y))') + ');'}
        float alpha = ${o.alpha || '1.0'};
        ${o.alphaTest ? `if (alpha < ${o.alphaTest.toFixed(3)}) discard;` : ''}
        float shadow = ${o.noShadow ? '1.0' : 'getShadowMask()'};
        ${o.fShadow || ''}
        vec3 col = ${o.unlit ? 'albedo' : 'twoTone(albedo, n, shadow)'};
        ${o.fPost || ''}
        col = applyFog(col, vWorld) + ${o.emission || 'vec3(0.0)'};
        gl_FragColor = vec4(toneOut(col), alpha);
      }`,
  });
  return mat;
}
