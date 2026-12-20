// Rubbing a Testudo's nose: the student steps up, reaches out and rubs, the worn nose flares and a few sparks of
// luck pop off it. About 1.7 s; any movement key or Esc skips it. The noses glint all the time.
import * as THREE from 'three';
import { U } from './gfx.js';

const DUR = 1.7, STAND = 1.72, SPARKS = 64;
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const span = (t, a, b) => ease((t - a) / (b - a));

// pose of the rub at time t (s): how far along the approach, the reach, the rub wiggle and the glint boost
export function rubPose(t) {
  const reach = span(t, 0.3, 0.7) * (1 - span(t, 1.35, DUR));
  const rub = span(t, 0.65, 0.8) * (1 - span(t, 1.2, 1.35));
  return { move: span(t, 0, 0.45), reach, wiggle: Math.sin(t * 2 * Math.PI * 4.5) * rub, boost: Math.exp(-(((t - 1.0) / 0.3) ** 2)), done: t >= DUR };
}

function glintMesh(testudos) {
  const pos = [], ids = [], idx = [];
  testudos.forEach((t, i) => {
    const g = new THREE.SphereGeometry(t.name === 'McKeldin' ? .055 : .082, 12, 8), p = g.attributes.position, base = pos.length / 3;
    for (let v = 0; v < p.count; v++) { pos.push(t.nose.x + p.getX(v), t.nose.y + p.getY(v), t.nose.z + p.getZ(v)); ids.push(i); }
    for (const k of g.index.array) idx.push(base + k);
    g.dispose();
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aId', new THREE.Float32BufferAttribute(ids, 1));
  geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uCamPos: U.uCamPos, uActive: { value: -1 }, uBoost: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float aId; varying float vId; varying vec3 vW;
      void main() { vId = aId; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uActive, uBoost; uniform vec3 uCamPos; varying float vId; varying vec3 vW;
      void main() {
        vec3 v = normalize(uCamPos - vW), n = normalize(cross(dFdx(vW), dFdy(vW)));
        float rim = pow(1.0 - abs(dot(n, v)), 2.0);
        // just a soft polished sheen at the edge (no sweeping highlight or flare: the sparks are the effect)
        float k = 0.04 + rim * 0.12;
        float fade = clamp(1.0 - length(uCamPos - vW) / 60.0, 0.0, 1.0);
        gl_FragColor = vec4(vec3(1.0, 0.86, 0.45) * k * fade, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const m = new THREE.Mesh(geo, mat); m.name = 'testudo-nose-glint'; m.frustumCulled = false;
  return m;
}

function sparkPoints() {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3));
  geo.setAttribute('aLife', new THREE.BufferAttribute(new Float32Array(SPARKS), 1));
  const mat = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      attribute float aLife; varying float vLife;
      void main() { vLife = aLife; vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aLife > 0.0 ? (14.0 + 10.0 * aLife) * 6.0 / max(-mv.z, 0.5) : 0.0; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `
      varying float vLife;
      void main() {
        vec2 p = abs(gl_PointCoord - 0.5) * 2.0;
        float star = max(1.0 - (p.x * 6.0 + p.y), 0.0) + max(1.0 - (p.y * 6.0 + p.x), 0.0) + max(1.0 - length(p) * 2.2, 0.0);
        gl_FragColor = vec4(mix(vec3(1.0, 0.7, 0.25), vec3(1.0, 0.97, 0.8), vLife) * star * vLife, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(geo, mat); pts.name = 'luck-sparks'; pts.frustumCulled = false; pts.visible = false;
  return pts;
}

export function makeNoseRub({ scene, lm, player, col }) {
  const glint = glintMesh(lm.testudos); scene.add(glint);
  const sparks = sparkPoints(); scene.add(sparks);
  const P = sparks.geometry.attributes.position, L = sparks.geometry.attributes.aLife;
  const vel = new Float32Array(SPARKS * 3);
  let cur = null, alive = 0;

  function burst(nose) {
    for (let i = 0; i < SPARKS; i++) {
      const a = Math.random() * Math.PI * 2, up = 0.6 + Math.random() * 1.6, out = 0.4 + Math.random() * 1.1;
      P.setXYZ(i, nose.x, nose.y + 0.05, nose.z);
      vel[i * 3] = Math.cos(a) * out; vel[i * 3 + 1] = up; vel[i * 3 + 2] = Math.sin(a) * out;
      L.setX(i, 0.6 + Math.random() * 0.4);
    }
    alive = 1.2; sparks.visible = true;
  }

  function start(i) {
    const t = lm.testudos[i], p = player.st.pos;
    const goal = Math.atan2(-Math.sin(t.ry), -Math.cos(t.ry)); // face the statue
    cur = { i, t: 0, burst: false, x0: p.x, z0: p.z, f0: player.st.facing, goal,
      x1: t.x + Math.sin(t.ry) * STAND, z1: t.z + Math.cos(t.ry) * STAND, yaw0: player.cam.yaw };
    glint.material.uniforms.uActive.value = i;
  }
  const stop = () => { cur = null; glint.material.uniforms.uBoost.value = 0; };
  addEventListener('keydown', (e) => { if (cur && e.code === 'Escape') stop(); });

  function update(dt, input) {
    if (alive > 0) {
      alive -= dt;
      for (let i = 0; i < SPARKS; i++) {
        let l = L.getX(i); if (l <= 0) continue;
        vel[i * 3 + 1] -= 3.2 * dt; // gentle gravity, they float more than fall
        P.setXYZ(i, P.getX(i) + vel[i * 3] * dt, P.getY(i) + vel[i * 3 + 1] * dt, P.getZ(i) + vel[i * 3 + 2] * dt);
        l -= dt * 0.9; L.setX(i, Math.max(0, l));
      }
      P.needsUpdate = L.needsUpdate = true;
      if (alive <= 0) sparks.visible = false;
    }
    if (!cur) return;
    if (input && (input.f || input.b || input.l || input.r || input.jump)) { stop(); return; }
    cur.t += dt;
    const k = rubPose(cur.t), st = player.st, ch = player.ch, t = lm.testudos[cur.i];
    const x = cur.x0 + (cur.x1 - cur.x0) * k.move, z = cur.z0 + (cur.z1 - cur.z0) * k.move;
    st.pos.set(x, col.groundAt(x, z, st.pos.y + 0.3), z); st.vel.set(0, 0, 0);
    let d = cur.goal - cur.f0; d = Math.atan2(Math.sin(d), Math.cos(d));
    st.facing = cur.f0 + d * k.move;
    ch.root.position.copy(st.pos); ch.root.rotation.y = st.facing;
    let dy = cur.goal + 0.9 - cur.yaw0; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    player.cam.yaw = cur.yaw0 + dy * span(cur.t, 0.1, 0.9); // swing round to a three-quarter view
    // The bronze at McKeldin holds its nose higher and closer to the plinth.
    const raised = t.name === 'McKeldin', wiggle = k.wiggle * (raised ? .42 : 1);
    ch.body.rotation.x = (raised ? .065 : .16) * k.reach;
    ch.armR.rotation.set((raised ? -1.5 : -1.05) * k.reach + .08 * wiggle, 0, -.08 - (raised ? .34 : .32) * k.reach + .12 * wiggle);
    ch.elbowR.rotation.x = -.2 - .28*k.reach + .1*wiggle;
    glint.material.uniforms.uBoost.value = k.boost;
    if (!cur.burst && cur.t >= 0.95) { cur.burst = true; burst(t.nose); }
    if (k.done) stop();
  }

  return { start, update, get active() { return !!cur; }, glint, sparks };
}
