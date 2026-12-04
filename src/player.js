// Player character, movement modes (walk, e-scooter, bike, skateboard, jetpack) and the third-person camera.
import * as THREE from 'three';
import { litMaterial, lin, PAL } from './gfx.js';

export const LOOKS = {
  skin: ['#f1c9a5', '#e0ac85', '#c68863', '#9a6345', '#6e452e', '#4a2e1f'],
  hair: ['#1d1611', '#3b2a1e', '#6b4a2e', '#a8783e', '#d9b46a', '#b8452a', '#e8e1d3', '#3a3f8f'],
  top: ['#e21833', '#ffd200', '#111111', '#f4f1ea', '#2d5a8a', '#3f6a3c', '#7a4a8a', '#d4702a'],
  bottom: ['#2b3442', '#4a5568', '#1c1c1c', '#7a6a55', '#3a4f6a'],
  hairStyle: ['short', 'long', 'bun', 'cap'],
};
export const DEFAULT_LOOK = { skin: 1, hair: 0, top: 0, bottom: 0, hairStyle: 0 };

function partMat(hex) {
  return litMaterial({ uniforms: { uCol: { value: lin(hex) } }, fPars: 'uniform vec3 uCol;', albedo: 'uCol' });
}
const setCol = (m, hex) => m.uniforms.uCol.value.copy(lin(hex));

function pivot(geo, mat, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m);
  g.mesh = m;
  return g;
}

export function makeCharacter() {
  const mats = { skin: partMat('#e0ac85'), hair: partMat('#1d1611'), top: partMat(PAL.red), bottom: partMat('#2b3442'), shoe: partMat('#f2f2f2'), pack: partMat('#2a2a2a') };
  const root = new THREE.Group(); root.name = 'player';
  const body = new THREE.Group(); root.add(body);
  // torso + hips
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.36, 3, 8), mats.top); torso.position.y = 1.2; torso.scale.set(1.05, 1, 0.75); torso.castShadow = true;
  const hips = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.1, 3, 8), mats.bottom); hips.position.y = 0.92; hips.scale.set(1.1, 1, 0.8); hips.castShadow = true;
  body.add(torso, hips);
  // backpack (it is college)
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.16), mats.pack); pack.position.set(0, 1.22, -0.2); pack.castShadow = true; body.add(pack);
  // head
  const head = new THREE.Group(); head.position.y = 1.62; body.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), mats.skin); skull.scale.set(1, 1.1, 1); skull.castShadow = true; head.add(skull);
  const hairs = {
    short: (() => { const g = new THREE.SphereGeometry(0.158, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55); const m = new THREE.Mesh(g, mats.hair); m.position.y = 0.02; m.rotation.x = -0.25; return m; })(),
    long: (() => { const grp = new THREE.Group(); const a = new THREE.Mesh(new THREE.SphereGeometry(0.162, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), mats.hair); a.position.y = 0.02; a.rotation.x = -0.3; const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.12), mats.hair); b.position.set(0, -0.14, -0.08); grp.add(a, b); return grp; })(),
    bun: (() => { const grp = new THREE.Group(); const a = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.hair); a.position.y = 0.02; a.rotation.x = -0.25; const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), mats.hair); b.position.set(0, 0.16, -0.08); grp.add(a, b); return grp; })(),
    cap: (() => { const grp = new THREE.Group(); const a = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.top); a.position.y = 0.03; const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.14), mats.top); b.position.set(0, 0.04, 0.17); grp.add(a, b); return grp; })(),
  };
  for (const h of Object.values(hairs)) { h.visible = false; h.traverse((o) => (o.castShadow = true)); head.add(h); }
  // eyes (tiny, dark)
  const eyeM = partMat('#1a1a1a');
  for (const sx of [-0.05, 0.05]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), eyeM); e.position.set(sx, 0.02, 0.138); head.add(e); }
  // limbs
  const legGeo = new THREE.CapsuleGeometry(0.075, 0.62, 3, 8); legGeo.translate(0, -0.38, 0);
  const armGeo = new THREE.CapsuleGeometry(0.06, 0.5, 3, 8); armGeo.translate(0, -0.3, 0);
  const shoeGeo = new THREE.BoxGeometry(0.12, 0.08, 0.24); shoeGeo.translate(0, -0.8, 0.04);
  const legL = pivot(legGeo, mats.bottom, -0.1, 0.9, 0), legR = pivot(legGeo, mats.bottom, 0.1, 0.9, 0);
  for (const l of [legL, legR]) { const s = new THREE.Mesh(shoeGeo, mats.shoe); s.castShadow = true; l.add(s); }
  const armL = pivot(armGeo, mats.top, -0.27, 1.42, 0), armR = pivot(armGeo, mats.top, 0.27, 1.42, 0);
  for (const a of [armL, armR]) { const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), mats.skin); hand.position.y = -0.62; a.add(hand); }
  body.add(legL, legR, armL, armR);

  function applyLook(look) {
    setCol(mats.skin, LOOKS.skin[look.skin]); setCol(mats.hair, LOOKS.hair[look.hair]);
    setCol(mats.top, LOOKS.top[look.top]); setCol(mats.bottom, LOOKS.bottom[look.bottom]);
    for (const [k, h] of Object.entries(hairs)) h.visible = k === LOOKS.hairStyle[look.hairStyle];
  }
  return { root, body, head, legL, legR, armL, armR, applyLook, mats };
}

// ------------------------------------------------------------------ vehicles (simple low-poly props)
function vehicleMeshes() {
  const red = partMat(PAL.red), black = partMat('#1c1c1c'), metal = partMat('#9aa1a6'), gold = partMat(PAL.gold), wood = partMat('#c49a63'), white = partMat('#f2f2f2');
  const mk = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; return m; };
  const wheel = (r, w) => new THREE.CylinderGeometry(r, r, w, 14).rotateZ(Math.PI / 2);
  const V = {};
  // e-scooter
  {
    const g = new THREE.Group();
    g.add(mk(new THREE.BoxGeometry(0.18, 0.06, 0.8), black, 0, 0.12, 0));
    g.add(mk(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 8), red, 0, 0.62, 0.38, -0.12));
    g.add(mk(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), black, 0, 1.12, 0.44, 0, 0, Math.PI / 2));
    g.add(mk(wheel(0.1, 0.05), black, 0, 0.1, 0.36)); g.add(mk(wheel(0.1, 0.05), black, 0, 0.1, -0.36));
    g.add(mk(new THREE.BoxGeometry(0.1, 0.1, 0.02), gold, 0, 1.0, 0.46));
    V.scooter = g;
  }
  // bike
  {
    const g = new THREE.Group();
    const w1 = mk(wheel(0.34, 0.04), black, 0, 0.34, 0.52), w2 = mk(wheel(0.34, 0.04), black, 0, 0.34, -0.52);
    g.add(w1, w2); g.wheels = [w1, w2];
    g.add(mk(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 6), red, 0, 0.62, 0.0, Math.PI / 2 - 0.35));
    g.add(mk(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 6), red, 0, 0.55, -0.28, 0.45));
    g.add(mk(new THREE.CylinderGeometry(0.025, 0.025, 0.65, 6), red, 0, 0.62, 0.42, -0.25));
    g.add(mk(new THREE.BoxGeometry(0.12, 0.05, 0.22), black, 0, 0.9, -0.2));
    g.add(mk(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), metal, 0, 0.98, 0.48, 0, 0, Math.PI / 2));
    V.bike = g;
  }
  // skateboard
  {
    const g = new THREE.Group();
    g.add(mk(new THREE.BoxGeometry(0.22, 0.03, 0.82), wood, 0, 0.1, 0));
    g.add(mk(new THREE.BoxGeometry(0.2, 0.005, 0.7), black, 0, 0.118, 0));
    for (const z of [-0.28, 0.28]) for (const x of [-0.08, 0.08]) g.add(mk(wheel(0.035, 0.03), white, x, 0.04, z));
    V.skate = g;
  }
  // jetpack (on the back)
  {
    const g = new THREE.Group();
    for (const x of [-0.11, 0.11]) {
      g.add(mk(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 10), metal, x, 1.2, -0.27));
      g.add(mk(new THREE.ConeGeometry(0.09, 0.14, 10), black, x, 0.9, -0.27, Math.PI));
    }
    g.add(mk(new THREE.BoxGeometry(0.1, 0.36, 0.06), red, 0, 1.24, -0.2));
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: 0.85, depthWrite: false });
    const flames = [];
    for (const x of [-0.11, 0.11]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.5, 8), flameMat); f.position.set(x, 0.6, -0.27); f.rotation.x = Math.PI; g.add(f); flames.push(f); }
    g.flames = flames;
    V.jetpack = g;
  }
  return V;
}

export const MODES = {
  walk: { label: 'Walk', speed: 3.0, run: 5.4, cam: 4.4 },
  scooter: { label: 'E-scooter', speed: 7.5, run: 9.5, cam: 5.4 },
  bike: { label: 'Bike', speed: 7, run: 10, cam: 5.6 },
  skate: { label: 'Skateboard', speed: 5.5, run: 7.5, cam: 5.0 },
  jetpack: { label: 'Jetpack', speed: 9, run: 15, cam: 7.5 },
};

export function makePlayer(scene, col, height) {
  const ch = makeCharacter();
  scene.add(ch.root);
  const V = vehicleMeshes();
  for (const v of Object.values(V)) { v.visible = false; ch.root.add(v); }

  const st = {
    pos: new THREE.Vector3(0, 0, 0), vel: new THREE.Vector3(), yaw: 0, facing: 0, onGround: true, mode: 'walk',
    phase: 0, speed: 0, fuel: 1, splash: 0, frozen: false, lean: 0, airTime: 0, inWater: false,
  };
  function setMode(m) {
    st.mode = m;
    for (const [k, v] of Object.entries(V)) v.visible = k === m;
    if (m !== 'jetpack') { /* stay in air if flying; gravity takes over */ }
  }
  function teleport(x, z, yaw = st.facing) {
    st.pos.set(x, col.groundAt(x, z, height(x, z) + 0.3), z); st.vel.set(0, 0, 0); st.facing = yaw;
  }

  const tmp = new THREE.Vector3();
  // input: {f, b, l, r, run, jump, down}, camYaw: radians
  function update(dt, input, camYaw) {
    const M = MODES[st.mode];
    let ix = (input.r ? 1 : 0) - (input.l ? 1 : 0), iz = (input.f ? 1 : 0) - (input.b ? 1 : 0);
    if (st.frozen) ix = iz = 0;
    const len = Math.hypot(ix, iz);
    const target = len > 0 ? (input.run ? M.run : M.speed) : 0;
    // camera-relative direction (forward is where the camera looks)
    let dirx = 0, dirz = 0;
    if (len > 0) {
      const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
      dirx = (fx * iz - fz * ix) / len; dirz = (fz * iz + fx * ix) / len;
      // NB: camera looks along +(sin yaw, cos yaw); right vector is (-cos, sin)
      const want = Math.atan2(dirx, dirz);
      let d = want - st.facing; d = Math.atan2(Math.sin(d), Math.cos(d));
      const turn = st.mode === 'walk' ? 12 : st.mode === 'jetpack' ? 6 : 4.2;
      st.facing += d * Math.min(1, dt * turn);
    }
    const accel = st.mode === 'walk' ? 10 : st.mode === 'jetpack' ? 4 : 3.2;
    st.speed += (target - st.speed) * Math.min(1, dt * accel);
    // vehicles go where they face; walking goes where you push
    let mx, mz;
    if (st.mode === 'walk' || st.mode === 'jetpack') { mx = len > 0 ? dirx : Math.sin(st.facing); mz = len > 0 ? dirz : Math.cos(st.facing); }
    else { mx = Math.sin(st.facing); mz = Math.cos(st.facing); }
    if (st.inWater) st.speed = Math.min(st.speed, 1.6);
    const prevX = st.pos.x, prevZ = st.pos.z;
    st.pos.x += mx * st.speed * dt; st.pos.z += mz * st.speed * dt;

    // vertical
    const ground = col.groundAt(st.pos.x, st.pos.z, st.pos.y);
    if (st.mode === 'jetpack') {
      if (input.jump && st.fuel > 0) { st.vel.y += 22 * dt; st.fuel = Math.max(0, st.fuel - dt * 0.06); }
      else if (input.down) st.vel.y -= 14 * dt;
      st.vel.y -= 9.8 * dt * (input.jump && st.fuel > 0 ? 0.55 : 0.75);
      st.vel.y *= 1 - Math.min(1, dt * 1.6);
      st.vel.y = Math.max(-12, Math.min(9, st.vel.y));
      if (st.onGround) st.fuel = Math.min(1, st.fuel + dt * 0.25);
    } else {
      if (input.jump && st.onGround && (st.mode === 'walk' || st.mode === 'skate')) { st.vel.y = st.mode === 'skate' ? 5.2 : 6.0; st.onGround = false; input.jump = false; }
      st.vel.y -= 9.8 * 1.8 * dt;
      if (st.onGround && st.mode !== 'walk') st.fuel = Math.min(1, st.fuel + dt * 0.25);
      if (st.onGround) st.fuel = Math.min(1, st.fuel + dt * 0.25);
    }
    st.pos.y += st.vel.y * dt;
    // indoors: bump your head on the ceiling
    const ceil = col.ceilingAt(st.pos.x, st.pos.z, st.pos.y - st.vel.y * dt);
    if (ceil != null && st.pos.y > ceil - 1.9) { st.pos.y = ceil - 1.9; if (st.vel.y > 0) st.vel.y = 0; }
    // step up small ledges (curbs, stairs) when grounded; otherwise land
    if (st.pos.y <= ground + 0.02) {
      if (ground - st.pos.y > 0.7 && st.onGround) { // wall-like step: undo horizontal move
        st.pos.x = prevX; st.pos.z = prevZ;
      }
      st.pos.y = Math.max(st.pos.y, col.groundAt(st.pos.x, st.pos.z, st.pos.y + 0.7));
      if (st.vel.y < 0) st.vel.y = 0;
      st.onGround = true;
    } else if (st.onGround && st.pos.y - ground < 0.45 && st.vel.y <= 0) {
      st.pos.y = ground; st.vel.y = 0; // stick to slopes and stairs going down
    } else st.onGround = false;
    if (st.onGround) st.airTime = 0; else st.airTime += dt;

    col.resolve(st.pos, st.mode === 'walk' ? 0.32 : 0.45);

    // ---- animation
    const moved = Math.hypot(st.pos.x - prevX, st.pos.z - prevZ);
    const realSpeed = moved / Math.max(dt, 1e-4);
    ch.root.position.copy(st.pos);
    ch.root.rotation.y = st.facing;
    const lean = st.mode === 'walk' ? 0 : Math.max(-0.35, Math.min(0.35, (len > 0 ? Math.atan2(Math.sin(st.facing - (st._lastFacing ?? st.facing)), 1) : 0) * 12));
    st._lastFacing = st.facing;
    st.lean += (lean - st.lean) * Math.min(1, dt * 6);
    ch.body.rotation.z = -st.lean * 0.6;
    const L = ch.legL.rotation, R = ch.legR.rotation, AL = ch.armL.rotation, AR = ch.armR.rotation;
    AL.set(0, 0, 0.08); AR.set(0, 0, -0.08); L.set(0, 0, 0); R.set(0, 0, 0);
    ch.body.position.y = 0; ch.body.rotation.x = 0;
    if (st.mode === 'walk') {
      // step phase advances by distance, so feet never slide
      const stride = realSpeed > 3.5 ? 1.7 : 1.25;
      if (st.onGround) st.phase += moved / stride * Math.PI;
      const amp = Math.min(1, realSpeed / 2.3) * (realSpeed > 3.5 ? 0.95 : 0.6);
      const s = Math.sin(st.phase);
      if (st.onGround) {
        L.x = s * amp; R.x = -s * amp; AL.x = -s * amp * 0.8; AR.x = s * amp * 0.8;
        ch.body.position.y = Math.abs(Math.cos(st.phase)) * 0.05 * amp;
        ch.body.rotation.x = realSpeed > 3.5 ? 0.12 : 0.03;
      } else { L.x = 0.5; R.x = -0.3; AL.x = -0.8; AR.x = -0.6; AL.z = 0.5; AR.z = -0.5; }
    } else if (st.mode === 'scooter') {
      ch.body.position.y = 0.15; L.x = -0.05; R.x = 0.25; AL.x = -1.1; AR.x = -1.1; AL.z = 0.1; AR.z = -0.1;
    } else if (st.mode === 'bike') {
      st.phase += moved / 2.1 * Math.PI * 2;
      ch.body.position.y = 0.05; ch.body.rotation.x = 0.35;
      L.x = -1.2 + Math.sin(st.phase) * 0.45; R.x = -1.2 - Math.sin(st.phase) * 0.45; AL.x = -1.25; AR.x = -1.25;
      for (const w of V.bike.wheels) w.rotation.x += moved / 0.34;
    } else if (st.mode === 'skate') {
      ch.body.position.y = 0.12; ch.body.rotation.y = 0;
      const pushing = st.speed < MODES.skate.speed * 0.95 && len > 0 && st.onGround;
      st.phase += dt * (pushing ? 7 : 0);
      L.x = pushing ? Math.sin(st.phase) * 0.6 : 0.1; R.x = -0.1; AL.z = 0.7; AR.z = -0.7;
    } else if (st.mode === 'jetpack') {
      const fly = !st.onGround;
      L.x = fly ? 0.15 : 0; R.x = fly ? 0.05 : 0; AL.z = fly ? 0.35 : 0.08; AR.z = fly ? -0.35 : -0.08;
      ch.body.rotation.x = fly ? Math.min(0.5, st.speed * 0.04) : 0;
      const on = input.jump && st.fuel > 0;
      for (const f of V.jetpack.flames) { f.visible = on || fly; f.scale.y = on ? 1 + Math.random() * 0.5 : 0.4; }
    }
    return { realSpeed };
  }

  // ---- camera rig
  const cam = { yaw: 0, pitch: 0.22, dist: MODES.walk.cam, cur: MODES.walk.cam, fov: 55 };
  const camPos = new THREE.Vector3(), look = new THREE.Vector3();
  function updateCamera(camera, dt) {
    const M = MODES[st.mode];
    const want = M.cam + (st.speed > M.speed * 1.05 ? 0.8 : 0);
    look.set(st.pos.x, st.pos.y + 1.55, st.pos.z);
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const dx = -Math.sin(cam.yaw) * cp, dy = sp, dz = -Math.cos(cam.yaw) * cp;
    // shoulder offset to the right
    const rx = -Math.cos(cam.yaw) * 0.45, rz = Math.sin(cam.yaw) * 0.45;
    const t = col.blocked(look.x, look.y, look.z, look.x + dx * want + rx, look.y + dy * want, look.z + dz * want + rz, 14);
    const target = Math.max(1.2, want * t - 0.3);
    cam.cur += (target - cam.cur) * Math.min(1, dt * (target < cam.cur ? 14 : 3));
    camPos.set(look.x + dx * cam.cur + rx * (cam.cur / want), look.y + dy * cam.cur, look.z + dz * cam.cur + rz * (cam.cur / want));
    const gy = height(camPos.x, camPos.z) + 0.4;
    if (camPos.y < gy) camPos.y = gy;
    camera.position.copy(camPos);
    camera.lookAt(look.x + rx * 0.6, look.y, look.z + rz * 0.6);
    const fovWant = cam.fov + (st.speed > 6 ? Math.min(8, (st.speed - 6) * 1.2) : 0);
    camera.fov += (fovWant - camera.fov) * Math.min(1, dt * 3);
    camera.updateProjectionMatrix();
  }

  setMode('walk');
  return { st, ch, V, setMode, teleport, update, cam, updateCamera };
}
