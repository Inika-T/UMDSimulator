// Jumping into water (the McKeldin fountain or a pool): a burst of droplets that arc up and fall back, and two
// ripple rings that spread over the surface where you landed. About 1.5 s. A new splash restarts it.
import * as THREE from 'three';

const DROPS = 140, RINGS = 3, GRAV = 9.8, LIFE = 1.6;

function dropPoints() {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DROPS * 3), 3));
  geo.setAttribute('aLife', new THREE.BufferAttribute(new Float32Array(DROPS), 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(DROPS), 1));
  const mat = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      attribute float aLife, aSize; varying float vLife;
      void main() { vLife = aLife; vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aLife > 0.0 ? aSize * 260.0 / max(-mv.z, 0.5) : 0.0; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `
      varying float vLife;
      void main() {
        vec2 c = gl_PointCoord - 0.5; float r = length(c);
        if (r > 0.5) discard;
        // a round drop with a bright top-left glint
        float glint = smoothstep(0.22, 0.0, length(c - vec2(-0.12, -0.12)));
        vec3 col = mix(vec3(0.72, 0.86, 0.95), vec3(1.0), glint);
        gl_FragColor = vec4(col, smoothstep(0.5, 0.3, r) * min(1.0, vLife * 2.5) * 0.9);
      }`,
    transparent: true, depthWrite: false,
  });
  const pts = new THREE.Points(geo, mat); pts.name = 'splash-drops'; pts.frustumCulled = false; pts.visible = false;
  return pts;
}

function ripple() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uK: { value: 0 }, uCentre: { value: new THREE.Vector2() }, uAxis: { value: new THREE.Vector2(1, 0) }, uHalf: { value: new THREE.Vector2(1e9, 1e9) } },
    vertexShader: /* glsl */ `varying vec2 vUv, vXZ; void main() { vUv = uv; vXZ = (modelMatrix * vec4(position, 1.0)).xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uK; uniform vec2 uCentre, uAxis, uHalf; varying vec2 vUv, vXZ;
      void main() {
        vec2 d = vXZ - uCentre; // stay on the water
        if (abs(dot(d, uAxis)) > uHalf.x || abs(dot(d, vec2(-uAxis.y, uAxis.x))) > uHalf.y) discard;
        float r = length(vUv - 0.5) * 2.0;
        // a thin bright crest with a soft trough inside it, fading as it spreads
        float crest = smoothstep(0.07, 0.0, abs(r - 0.92)) + 0.35 * smoothstep(0.2, 0.0, abs(r - 0.75));
        gl_FragColor = vec4(vec3(0.9, 0.97, 1.0), crest * (1.0 - uK) * 0.8);
      }`,
    transparent: true, depthWrite: false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  m.rotation.x = -Math.PI / 2; m.name = 'splash-ripple'; m.visible = false; m.frustumCulled = false;
  return m;
}

export function makeSplash({ scene }) {
  const drops = dropPoints(); scene.add(drops);
  const rings = Array.from({ length: RINGS }, () => { const r = ripple(); scene.add(r); return r; });
  const P = drops.geometry.attributes.position, L = drops.geometry.attributes.aLife, Z = drops.geometry.attributes.aSize;
  const vel = new Float32Array(DROPS * 3);
  let t = -1, water = 0;

  // at: where you hit the water (x, z), the surface height (y) and, optionally, the water's extent as a rectangle
  // area: { x, z (centre), ax, az (unit long axis), hu, hv (half length and width) }
  function burst(at) {
    water = at.y;
    for (let i = 0; i < DROPS; i++) {
      const a = Math.random() * Math.PI * 2, crown = i < DROPS * 0.6; // most drops form a crown, the rest a tall column
      const out = crown ? 1.2 + Math.random() * 1.8 : Math.random() * 0.6;
      const up = crown ? 2.2 + Math.random() * 2.2 : 4 + Math.random() * 2.5;
      const r0 = crown ? 0.35 + Math.random() * 0.15 : Math.random() * 0.2;
      P.setXYZ(i, at.x + Math.cos(a) * r0, water + 0.05, at.z + Math.sin(a) * r0);
      vel[i * 3] = Math.cos(a) * out; vel[i * 3 + 1] = up; vel[i * 3 + 2] = Math.sin(a) * out;
      L.setX(i, LIFE * (0.7 + Math.random() * 0.3));
      Z.setX(i, 0.03 + Math.random() * 0.05);
    }
    P.needsUpdate = L.needsUpdate = Z.needsUpdate = true;
    const A = at.area;
    for (const r of rings) {
      r.position.set(at.x, water + 0.03, at.z);
      const u = r.material.uniforms;
      u.uCentre.value.set(A?.x ?? 0, A?.z ?? 0); u.uAxis.value.set(A?.ax ?? 1, A?.az ?? 0); u.uHalf.value.set(A?.hu ?? 1e9, A?.hv ?? 1e9);
    }
    drops.visible = true; t = 0;
  }

  function update(dt) {
    if (t < 0) return;
    t += dt;
    for (let i = 0; i < DROPS; i++) {
      let l = L.getX(i); if (l <= 0) continue;
      vel[i * 3 + 1] -= GRAV * dt;
      const y = P.getY(i) + vel[i * 3 + 1] * dt;
      P.setXYZ(i, P.getX(i) + vel[i * 3] * dt, y, P.getZ(i) + vel[i * 3 + 2] * dt);
      l -= dt; if (y < water && vel[i * 3 + 1] < 0) l = 0; // back in the water
      L.setX(i, Math.max(0, l));
    }
    P.needsUpdate = L.needsUpdate = true;
    rings.forEach((r, i) => {
      const k = (t - i * 0.22) / 1.4; // each ring starts a little after the last and takes 1.4 s to fade out
      r.visible = k > 0 && k < 1;
      if (!r.visible) return;
      const s = 0.6 + (2.6 + i * 0.8) * (1 - (1 - k) ** 2); // fast at first, then slowing
      r.scale.set(s * 2, s * 2, 1);
      r.material.uniforms.uK.value = k;
    });
    if (t > LIFE + RINGS * 0.22) { t = -1; drops.visible = false; for (const r of rings) r.visible = false; }
  }

  return { burst, update };
}
