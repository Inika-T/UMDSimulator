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
// wheel fire for hustling: an orange cone around a yellow core, 1 m long, trailing toward -z; scaled by heat
const fireGeo = new THREE.ConeGeometry(1, 1, 8, 1, true).translate(0, 0.5, 0).rotateX(-Math.PI / 2);
const fireOuter = new THREE.MeshBasicMaterial({ color: 0xff5a1a, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
const fireInner = new THREE.MeshBasicMaterial({ color: 0xffd04a, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
function wheelFire(x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.visible = false;
  const o = new THREE.Mesh(fireGeo, fireOuter), i = new THREE.Mesh(fireGeo, fireInner); i.scale.set(0.5, 0.5, 0.75);
  g.add(o, i);
  return g;
}

export function vehicleMeshes() {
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
    g.fires = [wheelFire(0, 0.1, -0.45)]; g.add(...g.fires);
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
    g.fires = [wheelFire(0, 0.12, -0.8), wheelFire(0, 0.12, 0.25)]; g.add(...g.fires);
    V.bike = g;
  }
  // skateboard
  {
    const g = new THREE.Group();
    g.add(mk(new THREE.BoxGeometry(0.22, 0.03, 0.82), wood, 0, 0.1, 0));
    g.add(mk(new THREE.BoxGeometry(0.2, 0.005, 0.7), black, 0, 0.118, 0));
    for (const z of [-0.28, 0.28]) for (const x of [-0.08, 0.08]) g.add(mk(wheel(0.035, 0.03), white, x, 0.04, z));
    g.fires = [wheelFire(-0.08, 0.04, -0.3), wheelFire(0.08, 0.04, -0.3)]; g.add(...g.fires);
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
    // flame geometry hangs down from its origin, so scaling it keeps the top pinned to the nozzle exit (y 0.83)
    const flameGeo = new THREE.ConeGeometry(0.07, 0.5, 8).rotateX(Math.PI).translate(0, -0.25, 0);
    for (const x of [-0.11, 0.11]) { const f = new THREE.Mesh(flameGeo, flameMat); f.position.set(x, 0.83, -0.27); g.add(f); flames.push(f); }
    g.flames = flames;
    V.jetpack = g;
  }
  return V;
}

// Each huss adds speed up to the mode's cap. Holding R repeats at the bike's pedalling cadence.
//   cap: top speed, gain: m/s one push adds from rest, drag + dragK * v^2: loss in m/s^2 (bites hard at speed)
//   hold: no pushes; holding R throttles at accel m/s^2 (the e-scooter's motor), letting go coasts down
// top speeds, slowest to fastest: walk 3, sprint 5.4, huss run 7, e-scooter 13, skateboard 15, bike 17
export const MODES = {
  // On foot, hussing stacks a boost on top of walking speed.
  walk: { label: 'Walk', speed: 3.0, run: 5.4, cam: 4.4, huss: { cap: 7, gain: 1.2 } },
  scooter: { label: 'E-scooter', speed: 7.5, run: 9.5, cam: 5.4, push: { cap: 13, hold: true, accel: 4.5, drag: 1.6, dragK: 0.032 } },
  bike: { label: 'Bike', speed: 7, run: 10, cam: 5.6, push: { cap: 17, gain: 3.2, drag: 1.6, dragK: 0.024 } },
  skate: { label: 'Skateboard', speed: 8, run: 11, cam: 5.0, push: { cap: 15, gain: 3.4, drag: 1.4, dragK: 0.02 } },
  jetpack: { label: 'Jetpack', speed: 9, run: 15, cam: 7.5 },
};
// Per-second net costs of sustained R at speed. The band allows for drag between strokes.
export const STAMINA = { MAX: 100, FAST_FRACTION: 0.9, RUN: 6.5, RIDE: 6.4, RECOVERY: 25, WINDED_UNTIL: 20, SNACK: 35, SWIM: 20 };
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const HUSS_INTERVAL = 1 / 7;
const NO_INPUT = { f: false, b: false, l: false, r: false, run: false, jump: false, push: false, throttle: false };

export function makePlayer(scene, col, height) {
  const ch = makeCharacter();
  scene.add(ch.root);
  const V = vehicleMeshes();
  for (const v of Object.values(V)) { v.visible = false; ch.root.add(v); }
  ch.body.add(V.jetpack); // strapped on: tilts and leans with the body

  const st = {
    pos: new THREE.Vector3(0, 0, 0), vel: new THREE.Vector3(), yaw: 0, facing: 0, onGround: true, mode: 'walk',
    phase: 0, speed: 0, fuel: 1, splash: 0, frozen: false, lean: 0, airTime: 0, inWater: false, swim: false, sprintMul: 1,
    // hustle builds with every R press and cools off; heat 0..1 drives wheel fire; shake = camera kick
    hustle: 0, pushT: 0, pushN: 0, heat: 0, shake: 0, time: 0, runBoost: 0,
    // jetpack boom (R): horizontal dash velocity that decays, cooldown, and a 1 -> 0 flare timer
    dashX: 0, dashZ: 0, boomCd: 0, boomT: 0, autoT: 0, jetGround: 0, boomN: 0,
    // crash: knock = horizontal fling velocity, rag = ragdoll state while you tumble, lie there and get up (no control)
    knockX: 0, knockZ: 0, rag: null,
    caffeine: 0, // seconds of Footnotes coffee left: faster on foot
    stamina: STAMINA.MAX, winded: false, drain: 0, // drain: extra stamina lost per second (set by quests, e.g. cold)
  };
  // add (or take away, with a negative n) stamina
  function addStamina(n) {
    st.stamina = Math.max(0, Math.min(STAMINA.MAX, st.stamina + n));
    if (st.stamina <= 0) st.winded = true;
    else if (st.winded && st.stamina >= STAMINA.WINDED_UNTIL) st.winded = false;
  }
  function setMode(m) {
    if (st.mode !== m) { st.autoT = 0; st.runBoost = 0; st.pushT = 0; }
    if (MODES[m].push && st.mode !== m) { st.hustle = 0; st.heat = 0; }
    st.mode = m;
    for (const [k, v] of Object.entries(V)) v.visible = k === m;
  }
  // switching the jetpack on: a hop so you're airborne (it takes itself off once you're back on the ground)
  // thrown off your ride or bounced off something: tumble, land, lie there stunned for `stun` seconds, get up
  function crash(vx, vy, vz, stun = 1.6) {
    if (st.rag) return;
    const crashMode = st.mode;
    setMode('walk');
    st.knockX = vx; st.knockZ = vz; st.vel.y = Math.max(st.vel.y, vy); st.onGround = false;
    st.speed = 0; st.runBoost = 0; st.hustle = 0; st.heat = 0; st.dashX = st.dashZ = 0;
    const ax = Math.random() - 0.5, az = Math.random() - 0.5, l = Math.hypot(ax, az) || 1;
    st.rag = { crashMode, phase: 'fly', t: 0, stun, q: new THREE.Quaternion(), w: new THREE.Vector3(ax / l, 0.15, az / l).normalize(), spin: 7 + Math.hypot(vx, vz) * 0.6 };
    st.shake += 0.6;
  }
  function liftoff() { st.vel.y = Math.max(st.vel.y, 7); st.onGround = false; st.jetGround = 0; }
  function teleport(x, z, yaw = st.facing) {
    st.pos.set(x, col.groundAt(x, z, height(x, z) + 0.3), z); st.vel.set(0, 0, 0); st.facing = yaw; st.speed = 0; st.dashX = st.dashZ = 0; st.knockX = st.knockZ = 0;
  }

  // Each stroke adds less speed as you approach the cap.
  function push(P) {
    st.speed = Math.min(P.cap, st.speed + P.gain * (0.6 + 0.4 * Math.max(0, 1 - st.speed / P.cap)));
    st.hustle = Math.min(12, st.hustle + 1);
    if (st.pushT < 0.4) st.pushT = 1; // finish the current kick before starting another
  }

  // ---- jetpack boom: a flash at the nozzles and a cloud of smoke puffs that billow out behind and drift up
  const puffGeo = new THREE.IcosahedronGeometry(0.5, 1);
  const puffs = [];
  for (let i = 0; i < 30; i++) {
    const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: 0xd9d3c9, transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false; m.frustumCulled = false; scene.add(m);
    puffs.push({ m, v: new THREE.Vector3(), t: 0, life: 0, s0: 0, s1: 0 });
  }
  const flash = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  flash.visible = false; scene.add(flash);
  let flashT = 1, nextPuff = 0;
  function boom(fx, fz) {
    const ox = st.pos.x - fx * 0.45, oy = st.pos.y + 0.8, oz = st.pos.z - fz * 0.45;
    flash.position.set(ox, oy, oz); flashT = 0; flash.visible = true;
    for (let i = 0; i < 14; i++) {
      const p = puffs[nextPuff++ % puffs.length], r = () => Math.random() * 2 - 1;
      p.m.position.set(ox + r() * 0.25, oy + r() * 0.25, oz + r() * 0.25);
      p.v.set(-fx * (3 + Math.random() * 4) + r() * 2.5, r() * 1.8 - 0.6, -fz * (3 + Math.random() * 4) + r() * 2.5);
      p.t = 0; p.life = 1.1 + Math.random() * 0.8; p.s0 = 0.25 + Math.random() * 0.2; p.s1 = 1.4 + Math.random() * 1.2;
      p.m.material.color.setScalar(0.7 + Math.random() * 0.2); p.m.visible = true;
    }
  }
  function updateFx(dt) {
    if (flash.visible) {
      flashT += dt / 0.22;
      if (flashT >= 1) flash.visible = false;
      else { flash.scale.setScalar(0.5 + flashT * 3.2); flash.material.opacity = 1 - flashT; }
    }
    for (const p of puffs) {
      if (!p.m.visible) continue;
      p.t += dt; const k = p.t / p.life;
      if (k >= 1) { p.m.visible = false; continue; }
      p.v.multiplyScalar(Math.exp(-dt * 2.2)); p.v.y += 0.7 * dt;
      p.m.position.addScaledVector(p.v, dt);
      p.m.scale.setScalar(p.s0 + (p.s1 - p.s0) * (1 - (1 - k) * (1 - k)));
      p.m.material.opacity = 0.6 * Math.pow(1 - k, 1.5);
    }
  }

  // ---- ragdoll: the body spins about its middle while you fly, then lies on its back, then stands back up.
  // body.position keeps the body's centre (0, 0.95, 0 in body space) at height cy above your feet.
  const UPQ = new THREE.Quaternion(), LIEQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  const _dq = new THREE.Quaternion(), _c = new THREE.Vector3();
  function ragdoll(dt) {
    const r = st.rag, b = ch.body, L = ch.legL.rotation, R = ch.legR.rotation, AL = ch.armL.rotation, AR = ch.armR.rotation;
    r.t += dt;
    let cy = 0.95, flail = 0;
    if (r.phase === 'fly') {
      r.q.premultiply(_dq.setFromAxisAngle(r.w, r.spin * dt)); flail = 1;
      if (st.onGround && r.t > 0.15) { r.phase = 'lie'; r.t = 0; st.shake += 0.35; }
    } else if (r.phase === 'lie') {
      r.q.slerp(LIEQ, Math.min(1, dt * 12)); cy = 0.2; flail = Math.max(0, 0.4 - r.t);
      if (r.t > r.stun) { r.phase = 'up'; r.t = 0; }
    } else {
      const k = Math.min(1, r.t / 0.6); r.q.slerp(UPQ, Math.min(1, dt * 8)); cy = 0.2 + 0.75 * k;
      if (k >= 1) { st.rag = null; b.quaternion.identity(); b.position.set(0, 0, 0); return; }
    }
    b.quaternion.copy(r.q);
    _c.set(0, 0.95, 0).applyQuaternion(r.q); b.position.set(-_c.x, cy - _c.y, -_c.z);
    const T = st.time * 15;
    L.set(-0.3 + Math.sin(T) * 0.9 * flail, 0, -0.15); R.set(-0.3 - Math.sin(T + 1) * 0.9 * flail, 0, 0.15);
    AL.set(-1.2 + Math.sin(T * 1.3) * flail, 0, -0.9); AR.set(-1.2 - Math.sin(T * 1.1) * flail, 0, 0.9);
    if (r.phase === 'lie') { L.set(-0.1, 0, -0.3); R.set(-0.1, 0, 0.3); AL.set(-0.2, 0, -1.4); AR.set(-0.2, 0, 1.4); } // splayed out
    else if (r.phase === 'up') { L.set(0, 0, 0); R.set(0, 0, 0); AL.set(0, 0, 0.08); AR.set(0, 0, -0.08); }
  }

  function walkAnim(moved, realSpeed, L, R, AL, AR, running = false) {
    // step phase advances by distance, so feet never slide
    const stride = realSpeed > 3.5 ? 1.7 : 1.25;
    if (st.onGround) {
      const previous = st.phase;
      st.phase += moved / stride * Math.PI;
      // Alternating feet land at the low points of the animated body's bob.
      if (running && Math.floor(st.phase / Math.PI + 0.5) > Math.floor(previous / Math.PI + 0.5)) st.pushN++;
    }
    const amp = Math.min(1, realSpeed / 2.3) * (realSpeed > 3.5 ? 0.95 : 0.6);
    const s = Math.sin(st.phase);
    if (st.onGround) {
      L.x = s * amp; R.x = -s * amp; AL.x = -s * amp * 0.8; AR.x = s * amp * 0.8;
      ch.body.position.y = Math.abs(Math.cos(st.phase)) * 0.05 * amp;
      ch.body.rotation.x = realSpeed > 3.5 ? 0.12 + Math.min(0.16, (realSpeed - 5.4) * 0.035) : 0.03; // lean into a huss sprint
    } else { L.x = 0.5; R.x = -0.3; AL.x = -0.8; AR.x = -0.6; AL.z = 0.5; AR.z = -0.5; }
  }

  // input: {f, b, l, r, run, jump, push (R pressed this frame), throttle (R held)}, camYaw: radians
  function update(dt, input, camYaw) {
    st.time += dt;
    if (st.rag) input = NO_INPUT; // no control while you're ragdolled
    const M = MODES[st.mode], P = M.push;
    // winded: no sprint, no R (the e-scooter's motor still works: holding R there is throttle, not legs)
    if (st.winded) input = { ...input, run: false, push: false, throttle: input.throttle && !!P?.hold };
    // jetpack on the ground: you're just walking with it on
    const jetWalk = st.mode === 'jetpack' && st.onGround && !input.jump;
    const footed = st.mode === 'walk' || jetWalk;
    // on a board or bike S brakes instead of turning you around
    let ix = (input.r ? 1 : 0) - (input.l ? 1 : 0), iz = (input.f ? 1 : 0) - (input.b && !P ? 1 : 0);
    if (st.frozen) ix = iz = 0;
    const len = Math.hypot(ix, iz);
    // camera-relative direction (forward is where the camera looks)
    let dirx = 0, dirz = 0;
    if (len > 0) {
      const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
      dirx = (fx * iz - fz * ix) / len; dirz = (fz * iz + fx * ix) / len;
      // NB: camera looks along +(sin yaw, cos yaw); right vector is (-cos, sin)
      const want = Math.atan2(dirx, dirz);
      let d = want - st.facing; d = Math.atan2(Math.sin(d), Math.cos(d));
      const turn = footed ? 12 : st.mode === 'jetpack' ? 6 : 4.2;
      st.facing += d * Math.min(1, dt * turn);
    }
    // vehicles go where they face; walking goes where you push
    let mx, mz;
    if (st.mode === 'walk' || st.mode === 'jetpack') { mx = len > 0 ? dirx : Math.sin(st.facing); mz = len > 0 ? dirz : Math.cos(st.facing); }
    else { mx = Math.sin(st.facing); mz = Math.cos(st.facing); }

    const wantsBoost = input.push || input.throttle;
    const canHuss = st.onGround && !st.frozen && (M.huss ? len > 0 : P && !P.hold);
    let stroke = false;
    if (canHuss && wantsBoost) {
      if (input.push) st.autoT = 0; // a fresh tap always responds immediately
      if (st.autoT <= 0) { stroke = true; st.autoT += HUSS_INTERVAL; }
      st.autoT -= dt;
    } else st.autoT = 0;

    if (P) {
      const throttle = P.hold && wantsBoost && st.onGround && !st.frozen;
      if (throttle) st.speed = Math.min(P.cap, st.speed + P.accel * dt);
      else if (stroke) push(P);
      st.speed -= ((throttle ? 0 : P.drag + P.dragK * st.speed * st.speed) + (input.b ? 7 : 0)) * dt;
      if (st.onGround) { // roll faster downhill, slower uphill
        const slope = (height(st.pos.x + mx, st.pos.z + mz) - height(st.pos.x - mx, st.pos.z - mz)) / 2;
        st.speed -= 9.8 * Math.max(-0.25, Math.min(0.25, slope)) * 0.6 * dt;
      }
      st.speed = Math.max(0, Math.min(P.cap * 1.15, st.speed));
    } else {
      const S = jetWalk ? MODES.walk : M;
      if (S.huss && !jetWalk) {
        // R while on foot: huss into a run; the boost fades if you stop
        const H = S.huss;
        if (stroke) {
          st.runBoost = Math.min(H.cap - S.speed, st.runBoost + H.gain * (0.6 + 0.4 * Math.max(0, 1 - (S.speed + st.runBoost) / H.cap)));
          st.hustle = Math.min(12, st.hustle + 1);
        }
        st.runBoost = Math.max(0, st.runBoost - (2 + 0.6 * st.runBoost) * dt);
        if (len === 0) st.runBoost = 0;
      }
      const caf = st.caffeine > 0 && !jetWalk && st.mode === 'walk' ? 1.3 : 1;
      const target = len > 0 ? Math.max(input.run ? S.run : S.speed, S.speed + st.runBoost) * caf : 0;
      const accel = footed ? 10 : st.mode === 'jetpack' ? 4 : 3.2;
      st.speed += (target - st.speed) * Math.min(1, dt * accel);
    }
    st.caffeine = Math.max(0, st.caffeine - dt);
    st.hustle = Math.max(0, st.hustle - dt * 2.5); // stop hussing and it cools off
    // heat: how hard you're hustling, scaled by how close to the top you are
    // (the e-scooter has no hustle: its fire comes from holding full throttle near top speed)
    const heatWant = P ? (P.hold ? (input.throttle ? 1 : 0) : clamp01(st.hustle / 8)) * clamp01((st.speed - P.cap * 0.4) / (P.cap * 0.5)) : 0;
    st.heat += (heatWant - st.heat) * Math.min(1, dt * (heatWant > st.heat ? 3 : 1.5));
    const previousKick = st.pushT;
    st.pushT = Math.max(0, st.pushT - dt / 0.5);

    if (st.inWater) st.speed = Math.min(st.speed, 1.6);
    // jetpack boom: R blasts you horizontally the way the camera faces
    st.boomCd -= dt; st.boomT = Math.max(0, st.boomT - dt / 0.35);
    if (st.mode === 'jetpack' && wantsBoost && st.boomCd <= 0 && st.fuel > 0.05 && !st.frozen) {
      const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
      st.dashX += fx * 52; st.dashZ += fz * 52; st.facing = camYaw;
      st.boomCd = 0.5; st.boomT = 1; st.shake += 0.5; st.boomN++;
      boom(fx, fz);
    }
    if (st.mode !== 'jetpack') st.dashX = st.dashZ = 0;
    const dashDecay = Math.exp(-dt * (st.onGround ? 3 : 0.8)); // the ground scrubs it off fast
    st.dashX *= dashDecay; st.dashZ *= dashDecay;

    const prevX = st.pos.x, prevY = st.pos.y, prevZ = st.pos.z;
    const knockDecay = Math.exp(-dt * (st.onGround ? 5 : 0.3)); // a fling carries in the air, the ground stops it
    st.knockX *= knockDecay; st.knockZ *= knockDecay;
    st.pos.x += (mx * st.speed + st.dashX + st.knockX) * dt; st.pos.z += (mz * st.speed + st.dashZ + st.knockZ) * dt;

    // vertical
    if (st.mode === 'jetpack') {
      const thrust = input.jump && st.fuel > 0;
      if (thrust) st.vel.y += 22 * dt; // unlimited fuel
      if (st.fuel <= 0 && !st.onGround) {
        // out of fuel: nothing holding you up, drop like a rock
        st.vel.y -= 9.8 * 2.2 * dt;
        st.vel.y = Math.max(-60, st.vel.y);
      } else if (!thrust && !st.onGround) {
        // off the throttle: fall for real (just a little air drag)
        st.vel.y -= 9.8 * 1.7 * dt;
        st.vel.y *= 1 - Math.min(1, dt * 0.3);
        st.vel.y = Math.max(-35, Math.min(9, st.vel.y));
      } else {
        st.vel.y -= 9.8 * dt * (thrust ? 0.55 : 0.75);
        st.vel.y *= 1 - Math.min(1, dt * 1.6);
        st.vel.y = Math.max(-12, Math.min(9, st.vel.y));
      }
      if (st.onGround) st.fuel = Math.min(1, st.fuel + dt * 0.25);
    } else {
      if (input.jump && st.onGround && (st.mode === 'walk' || st.mode === 'skate')) { st.vel.y = st.mode === 'skate' ? 5.2 : 6.0; st.onGround = false; input.jump = false; }
      st.vel.y -= 9.8 * 1.8 * dt;
      if (st.onGround) st.fuel = Math.min(1, st.fuel + dt * 0.25);
    }
    st.pos.y += st.vel.y * dt;
    const radius = st.mode === 'walk' ? 0.32 : 0.45;
    const propHit = st.rag ? null : col.propImpact(prevX, prevY, prevZ, st.pos, radius, dt);
    if (propHit) {
      st.pos.x = prevX + (st.pos.x - prevX) * propHit.t;
      st.pos.z = prevZ + (st.pos.z - prevZ) * propHit.t;
    }
    const ground = col.groundAt(st.pos.x, st.pos.z, prevY);
    // indoors: bump your head on the ceiling
    const ceil = col.ceilingAt(st.pos.x, st.pos.z, st.pos.y - st.vel.y * dt);
    if (ceil != null && st.pos.y > ceil - 1.9) { st.pos.y = ceil - 1.9; if (st.vel.y > 0) st.vel.y = 0; }
    // step up small ledges (curbs, stairs) when grounded; otherwise land
    if (st.pos.y <= ground + 0.02) {
      if (ground - st.pos.y > 0.7 && st.onGround) { // wall-like step: undo horizontal move
        st.pos.x = prevX; st.pos.z = prevZ;
      }
      st.pos.y = Math.max(st.pos.y, col.groundAt(st.pos.x, st.pos.z, st.pos.y + 0.7));
      if (!st.onGround && st.vel.y < -12) st.shake += Math.min(0.6, (-st.vel.y - 10) * 0.015); // hard landing
      if (st.vel.y < 0) st.vel.y = 0;
      st.onGround = true;
    } else if (st.onGround && st.pos.y - ground < 0.45 && st.vel.y <= 0) {
      st.pos.y = ground; st.vel.y = 0; // stick to slopes and stairs going down
    } else st.onGround = false;
    if (st.onGround) st.airTime = 0; else st.airTime += dt;
    // jetpack: once you've been standing on the ground a moment (not thrusting), you're back on foot
    if (st.mode === 'jetpack') {
      st.jetGround = st.onGround && !input.jump ? st.jetGround + dt : 0;
      if (st.jetGround > 0.15) setMode('walk');
    }

    col.resolve(st.pos, radius);

    // ---- animation
    const moved = Math.hypot(st.pos.x - prevX, st.pos.z - prevZ);
    const realSpeed = moved / Math.max(dt, 1e-4);
    const working = wantsBoost && canHuss && st.onGround;
    if (st.swim) addStamina(STAMINA.SWIM * dt);
    else if (working && realSpeed >= (M.huss || P).cap * STAMINA.FAST_FRACTION) {
      addStamina(-dt * (M.huss ? STAMINA.RUN * st.sprintMul : STAMINA.RIDE));
    } else if (!st.drain && (!working || (M.huss && realSpeed <= M.speed))) {
      addStamina(STAMINA.RECOVERY * dt);
    }
    if (st.drain) addStamina(-st.drain * dt);
    // ran into something: the momentum is gone
    if (P && st.speed > 2 && realSpeed < st.speed * 0.6) { if (!P.hold) st.shake += Math.min(0.3, (st.speed - realSpeed) * 0.02); st.speed = realSpeed; st.hustle = 0; }
    ch.root.position.copy(st.pos);
    ch.root.rotation.y = st.facing;
    if (st.rag) { ragdoll(dt); updateFx(dt); return { realSpeed }; }
    const lean = st.mode === 'walk' ? 0 : Math.max(-0.35, Math.min(0.35, (len > 0 ? Math.atan2(Math.sin(st.facing - (st._lastFacing ?? st.facing)), 1) : 0) * 12));
    st._lastFacing = st.facing;
    st.lean += (lean - st.lean) * Math.min(1, dt * 6);
    ch.body.rotation.z = -st.lean * 0.6;
    const L = ch.legL.rotation, R = ch.legR.rotation, AL = ch.armL.rotation, AR = ch.armR.rotation;
    AL.set(0, 0, 0.08); AR.set(0, 0, -0.08); L.set(0, 0, 0); R.set(0, 0, 0);
    ch.body.position.set(0, 0, 0); ch.body.rotation.x = 0; ch.body.rotation.y = 0;
    // push stroke: 0 -> 1 -> 0 over half a second
    const ps = st.pushT > 0 ? Math.sin(Math.PI * (1 - st.pushT)) : 0;
    if (st.mode === 'walk') {
      walkAnim(moved, realSpeed, L, R, AL, AR, len > 0 && realSpeed > 3.5 && (input.run || st.runBoost > 0));
    } else if (st.mode === 'scooter') {
      ch.body.position.y = 0.15; L.x = -0.05; R.x = 0.25; AL.x = -1.1; AR.x = -1.1; AL.z = 0.1; AR.z = -0.1;
    } else if (st.mode === 'bike') {
      if (stroke) st.pushN++;
      st.phase += moved / 2.1 * Math.PI * 2 + ps * dt * 6; // a push spins the cranks a bit faster
      // stand on the pedals for each push; tuck lower as it heats up
      ch.body.position.y = 0.05 + ps * 0.1; ch.body.rotation.x = 0.35 + ps * 0.12 + st.heat * 0.12;
      ch.body.rotation.z += Math.sin(Math.PI * 2 * (1 - st.pushT)) * ps * 0.14;
      L.x = -1.2 + Math.sin(st.phase) * 0.45; R.x = -1.2 - Math.sin(st.phase) * 0.45; AL.x = -1.25; AR.x = -1.25;
      for (const w of V.bike.wheels) w.rotation.x += moved / 0.34;
    } else if (st.mode === 'skate') {
      // front foot planted on the deck, back foot kicks off the ground behind
      if (st.onGround && previousKick > 0.5 && st.pushT <= 0.5) st.pushN++;
      ch.body.position.y = 0.12 - ps * 0.1;
      ch.body.rotation.x = 0.06 + ps * 0.22 + st.heat * 0.18;
      L.x = -0.3 * ps; R.x = 0.85 * ps - 0.05;
      AL.set(-0.25 * ps, 0, -0.2);
      AR.set(0.25 * ps, 0, 0.2);
      if (!st.onGround) { L.x = -0.4; R.x = -0.4; ch.body.position.y = 0.05; }
    } else if (st.mode === 'jetpack') {
      const fly = !st.onGround;
      if (fly) {
        L.x = 0.15; R.x = 0.05; AL.z = 0.35; AR.z = -0.35;
        ch.body.rotation.x = Math.min(0.8, st.speed * 0.04 + Math.hypot(st.dashX, st.dashZ) * 0.02);
      } else walkAnim(moved, realSpeed, L, R, AL, AR);
      const on = input.jump && st.fuel > 0;
      for (const f of V.jetpack.flames) {
        f.visible = on || st.boomT > 0 || (fly && st.fuel > 0);
        f.scale.y = (on ? 1 + Math.random() * 0.5 : 0.4) + st.boomT * (2 + Math.random()); // boom flares them out
        f.scale.x = f.scale.z = 1 + st.boomT * 0.8;
      }
    }
    // wheel fire
    if (P) {
      const show = st.heat > 0.04 && st.onGround;
      for (const f of V[st.mode].fires) {
        f.visible = show; if (!show) continue;
        const flick = 0.8 + Math.random() * 0.4, r = 0.03 + 0.07 * st.heat;
        f.scale.set(r * flick, r * flick, (0.25 + 1.8 * st.heat) * flick);
      }
    }
    updateFx(dt);
    return { realSpeed, propHit };
  }

  // ---- camera rig
  const cam = { yaw: 0, pitch: 0.22, dist: MODES.walk.cam, cur: MODES.walk.cam, fov: 55, speed: 0 };
  const camPos = new THREE.Vector3(), look = new THREE.Vector3();
  function updateCamera(camera, dt) {
    const M = MODES[st.mode];
    // every camera effect follows a smoothed speed, so the per-push speed spikes on a board or bike don't pulse it
    cam.speed += (st.speed - cam.speed) * Math.min(1, dt * 2);
    const vs = cam.speed;
    const want = M.cam + clamp01((vs - M.speed) / 2) * 0.8;
    look.set(st.pos.x, st.pos.y + 1.55, st.pos.z);
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const dx = -Math.sin(cam.yaw) * cp, dy = sp, dz = -Math.cos(cam.yaw) * cp;
    // shoulder offset to the right
    const rx = -Math.cos(cam.yaw) * 0.45, rz = Math.sin(cam.yaw) * 0.45;
    const t = col.blocked(look.x, look.y, look.z, look.x + dx * want + rx, look.y + dy * want, look.z + dz * want + rz, 14);
    // Clamp on the frame the camera hits a wall. Easing through it exposes the backs of adjoining rooms.
    const target = Math.max(0.02, want * t - camera.near);
    cam.cur += (target - cam.cur) * Math.min(1, dt * (target < cam.cur ? 14 : 3));
    if (t < 1) cam.cur = Math.min(cam.cur, target);
    camPos.set(look.x + dx * cam.cur + rx * (cam.cur / want), look.y + dy * cam.cur, look.z + dz * cam.cur + rz * (cam.cur / want));
    // looking up from low down: the camera slides up over the ground instead of being pulled in toward your head
    const gy = height(camPos.x, camPos.z) + 0.4;
    if (camPos.y < gy) camPos.y = gy;
    const shoulder = Math.min(1, cam.cur / 1.2);
    const T = st.time;
    let amp = 0;
    if (st.mode === 'skate' || st.rag?.crashMode === 'skate') {
      st.shake = 0;
    } else {
      st.shake = Math.min(1.1, st.shake * Math.exp(-dt * 6));
      const P = M.push, H = M.huss;
      const fast = P?.hold ? 0 : P ? clamp01((vs - P.cap * 0.35) / (P.cap * 0.65)) : H ? clamp01((vs - M.run) / (H.cap - M.run)) * 0.6 : 0;
      amp = (fast * fast * 0.2 + st.shake) * 0.5 * shoulder;
    }
    const sx = amp * (Math.sin(T * 41) * 0.6 + Math.sin(T * 67 + 1.3) * 0.4);
    const sy = amp * (Math.sin(T * 53 + 0.7) * 0.6 + Math.sin(T * 79 + 2.1) * 0.4);
    const sz = amp * (Math.sin(T * 47 + 2.4) * 0.6 + Math.sin(T * 71 + 0.4) * 0.4);
    camera.position.set(camPos.x + sx, camPos.y + sy, camPos.z + sz);
    camera.lookAt(look.x + rx * 0.6 * shoulder + sx * 0.4, look.y + sy * 0.4, look.z + rz * 0.6 * shoulder + sz * 0.4);
    const fovWant = cam.fov + (vs > 6 ? Math.min(10, (vs - 6) * 1.2) : 0) + Math.min(12, Math.hypot(st.dashX, st.dashZ) * 0.5);
    camera.fov += (fovWant - camera.fov) * Math.min(1, dt * 3);
    camera.updateProjectionMatrix();
  }

  setMode('walk');
  return { st, ch, V, setMode, teleport, liftoff, crash, update, cam, updateCamera, addStamina };
}
