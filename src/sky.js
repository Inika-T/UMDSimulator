// Painted sky dome: horizon -> mid -> top gradient, sun halo, soft fall clouds, stars at night.
import * as THREE from 'three';
import { U, COMMON_GLSL } from './gfx.js';

export function makeSky() {
  const geo = new THREE.SphereGeometry(1, 48, 24);
  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    depthWrite: false,
    side: THREE.BackSide,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0);
        gl_Position = p.xyww; // always at the far plane
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON_GLSL}
      uniform vec3 uSkyTop, uSkyMid, uSunColor;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, -0.2, 1.0);
        vec3 hor = horizonColor(d);
        vec3 sky = h < 0.16 ? mix(hor, uSkyMid, smoothstep(0.0, 0.16, h)) : mix(uSkyMid, uSkyTop, smoothstep(0.16, 0.85, h));
        if (h < 0.0) sky = mix(hor, hor * 0.85, smoothstep(0.0, -0.2, h));
        float away = 0.5 - 0.5 * dot(normalize(d.xz + 1e-4), normalize(uSunDir.xz + 1e-4));
        sky *= 1.0 - 0.1 * away * smoothstep(0.0, 0.5, h);
        float c = max(dot(d, uSunDir), 0.0);
        float day = 1.0 - uNight;
        sky += uSunColor * (0.22 * pow(c, 8.0) + 0.35 * pow(c, 64.0)) * day;
        sky += uSunColor * smoothstep(0.9993, 0.9996, c) * 3.0 * day;
        // moon
        sky += vec3(0.8, 0.85, 1.0) * smoothstep(0.9994, 0.9997, c) * uNight * 1.5;
        // clouds: flattened projection of the view ray onto a cloud deck, painted from value noise
        if (h > 0.02) {
          vec2 uv = d.xz / (h + 0.12) * 2.2 + vec2(uTime * 0.004, uTime * 0.0015);
          float n = fbm2(uv * 9.0) * 0.55 + fbm2(uv * 3.1 + 40.0) * 0.55;
          float cov = smoothstep(0.58, 0.82, n) * smoothstep(0.02, 0.25, h);
          vec3 lit = mix(mix(vec3(1.0, 0.97, 0.92), uSunColor, 0.35), sky * 1.35 + vec3(0.02, 0.025, 0.04), uNight);
          vec3 shade = mix(sky, vec3(luma(sky)), 0.2) * mix(1.15, 0.8, uNight);
          vec3 cc = mix(shade, lit, smoothstep(0.62, 0.9, n) * 0.8 + 0.2 * c);
          sky = mix(sky, cc, cov * 0.85);
        }
        // stars
        if (uNight > 0.3 && h > 0.05) {
          vec2 sp = floor(d.xz / (h + 0.3) * 700.0);
          float s = texture2D(uNoise, sp / 256.0).r;
          sky += vec3(step(0.985, s) * (uNight - 0.3) * 1.2);
        }
        gl_FragColor = vec4(toneOut(sky), 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2; // opaque geometry has already filled depth, so only shade visible sky
  mesh.name = 'sky';
  return mesh;
}
