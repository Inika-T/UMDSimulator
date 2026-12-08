// Eastern gray squirrels: they forage around the trees, notice you, rear up and stare, and if you are carrying
// food they come for it. Catch you and the snack is gone up a tree. Without food they creep closer and bolt if
// you rush them. Eyes catch the light at night. Pooled and capped, one instanced mesh plus one point cloud.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { Kit } from './kit.js';
import { litMaterial, U } from './gfx.js';

export const SQ = { MAX: 16, R: 70, NOTICE: 8, CHASE: 4.6, CREEP: 0.8, HOP: 2.2, FLEE: 5.5, GIVEUP: 7, THIEF_T: 25, CATCH: 1.3, GRACE: 1.5, DASH: 2, DODGES: 2, DODGE_T: 0.8 };
// GRACE: after a steal, seconds it can't be caught while it dashes off at DASH x speed. The offering thief, cornered,
// darts past you DODGES times (DODGE_T s each, uncatchable) before it tires
// modes that belong to a quest: never scared off by a rush, never despawned for distance
const QUEST_MODES = new Set(['grab', 'thief', 'block', 'snatch', 'offeringThief', 'brawl']);
// a squirrel fight, in seconds: squaring up, the scuffle (dust cloud), then a beat of stillness before the result
export const BRAWL = { SQUARE: 0.8, SCUFFLE: 2.2, PAUSE: 0.5 };
const FUR = '#8b857e', BELLY = '#e6dfd2', TAIL = '#9c968e', DARK = '#5e5650';

function squirrelGeometry() {
  const tagged = (k, eye, tail) => {
    const g = k.mesh('sq', false).geometry, n = g.attributes.position.count;
    g.setAttribute('aEye', new THREE.Float32BufferAttribute(new Float32Array(n).fill(eye), 1));
    g.setAttribute('aTail', new THREE.Float32BufferAttribute(new Float32Array(n).fill(tail), 1));
    return g;
  };
  const body = new Kit();
  body.sphere(0.1, FUR, 0, 0.12, 0, 0.85, 0.8, 1.55, 10, 8); // ~25 cm body
  body.sphere(0.08, BELLY, 0, 0.1, 0.04, 0.8, 0.8, 1.2, 8, 6);
  body.sphere(0.058, FUR, 0, 0.2, 0.165, 1, 0.95, 1.1, 8, 6); // head
  body.sphere(0.03, DARK, 0, 0.19, 0.22, 1, 0.9, 1, 6, 4); // snout
  for (const x of [-0.03, 0.03]) body.cone(0.016, 0.045, 5, FUR, x, 0.262, 0.15);
  for (const x of [-0.06, 0.06]) { body.sphere(0.05, FUR, x, 0.08, -0.07, 0.8, 1, 1.2, 6, 5); body.box(0.03, 0.03, 0.05, DARK, x * 0.7, 0.018, 0.12); }
  const tail = new Kit(); // ~20 cm bushy tail curling up over the back
  for (const [y, z, r] of [[0.13, -0.16, 0.05], [0.2, -0.21, 0.062], [0.29, -0.22, 0.07], [0.37, -0.18, 0.068], [0.41, -0.11, 0.058]]) tail.sphere(r, TAIL, 0, y, z, 0.85, 1, 1, 8, 6);
  const eyes = new Kit();
  for (const x of [-0.034, 0.034]) eyes.sphere(0.013, '#0d0a08', x, 0.215, 0.205, 1, 1, 1, 6, 4);
  return mergeGeometries([tagged(body, 0, 0), tagged(tail, 0, 1), tagged(eyes, 1, 0)]);
}

export function makeSquirrels({ scene, trees, height, col, game, ui }) {
  const geo = squirrelGeometry();
  const stare = new THREE.InstancedBufferAttribute(new Float32Array(SQ.MAX), 1); stare.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aStare', stare);
  const mat = litMaterial({
    vertexColors: true, noSnow: true,
    vPars: 'attribute float aEye, aTail, aStare; varying float vEye;',
    vPre: /* glsl */ `
      vEye = aEye * (0.4 + 0.6 * aStare);
      #ifdef USE_INSTANCING
      float h = instanceMatrix[3].x * 3.1 + instanceMatrix[3].z * 1.7;
      #else
      float h = 0.0;
      #endif
      // nervous tail flicks
      float flick = (sin(uTime * 9.0 + h) * 0.5 + 0.5) * step(0.7, fract(uTime * 0.35 + h * 0.1)) * 0.5 + sin(uTime * 1.3 + h) * 0.08;
      if (aTail > 0.5) { vec3 p = transformed - vec3(0.0, 0.12, -0.14); float c = cos(flick), s = sin(flick);
        transformed = vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z) + vec3(0.0, 0.12, -0.14); }`,
    fPars: 'varying float vEye;',
    albedo: 'vCol',
    emission: 'vec3(1.5, 0.45, 0.12) * vEye * uNight', // eyeshine
  });
  const mesh = new THREE.InstancedMesh(geo, mat, SQ.MAX);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.count = 0; mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.name = 'squirrels';
  scene.add(mesh);

  // eyeshine as points, so it still reads from across the lawn at night
  const eg = new THREE.BufferGeometry(), ep = new Float32Array(SQ.MAX * 2 * 3), ea = new Float32Array(SQ.MAX * 2);
  eg.setAttribute('position', new THREE.BufferAttribute(ep, 3)); eg.setAttribute('aOn', new THREE.BufferAttribute(ea, 1));
  const eyeMat = new THREE.ShaderMaterial({
    uniforms: { uNight: U.uNight },
    vertexShader: /* glsl */ `attribute float aOn; uniform float uNight; varying float vA;
      void main() { vA = aOn * smoothstep(0.3, 0.8, uNight); vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = vA > 0.01 ? max(3.0, 0.08 * 900.0 / max(-mv.z, 0.3)) : 0.0; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `varying float vA;
      void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; gl_FragColor = vec4(vec3(1.0, 0.42, 0.12) * vA * pow(1.0 - d, 2.0), 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const eyePts = new THREE.Points(eg, eyeMat); eyePts.frustumCulled = false; eyePts.name = 'squirrel-eyes';
  scene.add(eyePts);

  let seed = 31;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const T = trees.trunks, pool = Array.from({ length: SQ.MAX }, () => ({})), list = [];

  function spawn(px, pz) {
    const gx = Math.floor(px / 20) + Math.floor((rnd() * 2 - 1) * 3.5), gz = Math.floor(pz / 20) + Math.floor((rnd() * 2 - 1) * 3.5);
    const cell = T.grid.get(gx + ',' + gz); if (!cell) return;
    const i = cell[Math.floor(rnd() * cell.length)], a = rnd() * Math.PI * 2, r = 1 + rnd() * 4;
    const x = T.xs[i] + Math.cos(a) * r, z = T.zs[i] + Math.sin(a) * r, d = Math.hypot(x - px, z - pz);
    if (d < 22 || d > SQ.R || col.solidAt(x, z)) return;
    const s = pool.pop(); if (!s) return;
    Object.assign(s, { x, z, y: height(x, z), gy: undefined, yaw: rnd() * 6.28, pitch: 0, mode: 'forage', bait: null, t: rnd() * 3, tree: i, tx: x, tz: z, phase: 0, calm: 0, stares: 0, loot: false });
    list.push(s);
  }
  const face = (s, x, z) => { s.yaw = Math.atan2(x - s.x, z - s.z); };
  function move(s, x, z, speed, dt) {
    const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz); if (d < 1e-3) return 0;
    const step = Math.min(d, speed * dt), nx = s.x + (dx / d) * step, nz = s.z + (dz / d) * step;
    if (col.solidAt(nx, nz)) return -1; // a wall: stop
    s.x = nx; s.z = nz; s.yaw = Math.atan2(dx, dz); s.phase += step * 9; // bounding gait
    return d - step;
  }

  // someone is setting down an offering at a Testudo: the nearest squirrels charge them for it. Only that offering,
  // and only until it is set down; offerings already on the statue are safe.
  function raid(x, z) {
    const near = list.filter((s) => !QUEST_MODES.has(s.mode) && s.mode !== 'climb' && s.mode !== 'flee' && (s.x - x) ** 2 + (s.z - z) ** 2 < 45 * 45)
      .sort((a, b) => ((a.x - x) ** 2 + (a.z - z) ** 2) - ((b.x - x) ** 2 + (b.z - z) ** 2)).slice(0, 1);
    for (const s of near) { s.mode = 'stare'; s.t = 0.3 + rnd() * 0.4; s.bait = true; s.calm = 0; }
    return near.length;
  }

  // the fight quest: a squirrel plants itself in your way, up on its hind legs, until the fight is over
  function spawnBlocker(x, z) {
    let s = pool.pop();
    if (!s) { s = list.find((q) => !QUEST_MODES.has(q.mode)); if (!s) return null; list.splice(list.indexOf(s), 1); }
    Object.assign(s, { x, z, y: height(x, z), gy: undefined, yaw: 0, pitch: -1.05, mode: 'block', bait: null, t: 0, tree: nearestTree(x, z), tx: x, tz: z, phase: 0, calm: 0, stares: 0, loot: false, item: null });
    list.push(s);
    return s;
  }
  // the scripted first theft: a squirrel already running off with the item, from (x,z), away from the player
  function spawnThief(x, z, item, px, pz) {
    let s = pool.pop();
    if (!s) { s = list.find((q) => !QUEST_MODES.has(q.mode)); if (!s) return null; list.splice(list.indexOf(s), 1); }
    Object.assign(s, { x, z, y: height(x, z), gy: undefined, yaw: 0, pitch: 0, mode: 'thief', item, t: SQ.THIEF_T * 1.4, grace: SQ.GRACE, head: Math.atan2(x - px, z - pz), turn: 0.6, bait: null, tree: nearestTree(x, z), tx: x, tz: z, phase: 0, calm: 0, stares: 0, loot: false });
    list.push(s);
    return s;
  }
  // Trace a continuous player-width path on the Mall side of Testudo. Use
  // the same path for the approach and both legs of the chase.
  function offeringRoute(statue) {
    let best = null;
    for (const off of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.5, -1.5]) {
      const dx = Math.sin(statue.ry + off), dz = Math.cos(statue.ry + off);
      let near = null, y = statue.y;
      for (let r = 1.75; r <= 18; r += 0.25) {
        const x = statue.x + dx * r, z = statue.z + dz * r;
        const ground = col.groundAt(x, z, y + 0.3);
        if (col.solidAt(x, z) || col.hollowAt(x, z, ground) || Math.abs(ground - y) > 0.45) break;
        const pos = { x, y: ground, z };
        col.resolve(pos, 0.55);
        if (Math.hypot(pos.x - x, pos.z - z) > 0.001) break;
        y = ground;
        near ??= { x, z };
        if (!best || r > best.radius) best = { near, far: { x, z }, radius: r };
        if (r === 18) return best;
      }
    }
    return best;
  }
  let offeringRunner = null;
  function spawnOfferingRunner(statue, item = null) {
    if (offeringRunner) return offeringRunner;
    const route = offeringRoute(statue);
    if (!route) return null;
    const { near, far } = route, start = item ? near : far;
    const s = spawnThief(start.x, start.z, item, statue.x, statue.z);
    if (!s) return null;
    Object.assign(s, { mode: item ? 'offeringThief' : 'snatch', route, target: item ? far : near, t: SQ.GRACE, dodges: 0 });
    offeringRunner = s;
    return s;
  }
  function clearOfferingRunner() {
    if (offeringRunner) release(offeringRunner);
    offeringRunner = null;
  }
  function release(s) { if (s && list.includes(s)) { s.mode = 'flee'; s.lift = 0; s.tree = nearestTree(s.x, s.z); } }
  // the fight: it squares up to you at (px,pz), the two of you vanish into a cartoon dust cloud, then it freezes
  function brawl(s, px, pz) { if (s && list.includes(s)) Object.assign(s, { mode: 'brawl', t: 0, hx: s.x, hz: s.z, px, pz, lift: 0 }); }
  function nearestTree(x, z) {
    const gx = Math.floor(x / 20), gz = Math.floor(z / 20); let best = 0, bd = Infinity;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const t of T.grid.get(gx + i + ',' + (gz + j)) || []) { const d = (T.xs[t] - x) ** 2 + (T.zs[t] - z) ** 2; if (d < bd) { bd = d; best = t; } }
    return best;
  }

  // what a squirrel says when it starts doing something (spatial: only when near enough to hear)
  function squirrelSound(s) {
    const fx = { stare: Math.random() < 0.5 ? 'chitter' : null, flee: 'squeak', forage: Math.random() < 0.6 ? 'nibble' : null, brawl: 'chitter', chase: 'chitter', thief: 'chitter', grab: 'chitter', raid: 'nibble' }[s.mode];
    if (fx) ui.soundAt?.(fx, s.x, s.z, { ref: 7, range: 40 });
  }

  // indoors (a room, or McKeldin's first floor): the squirrels outside leave you alone, and you don't hear them
  function update(dt, px, pz, playerSpeed, density = 1, indoors = false) {
    const want = Math.round(SQ.MAX * density);
    for (let n = 0; n < 2 && list.length < want; n++) spawn(px, pz);
    const snack = indoors ? null : game.snack, wanted = !indoors && game.thiefWanted;
    // the thief quest: with something in your bag, the nearest squirrel comes for it
    if (wanted && !list.some((s) => s.mode === 'grab' || s.mode === 'thief')) {
      const c = list.filter((s) => !QUEST_MODES.has(s.mode) && s.mode !== 'climb' && s.mode !== 'flee' && (s.x - px) ** 2 + (s.z - pz) ** 2 < 30 * 30)
        .sort((a, b) => ((a.x - px) ** 2 + (a.z - pz) ** 2) - ((b.x - px) ** 2 + (b.z - pz) ** 2))[0];
      if (c) { c.mode = 'grab'; c.t = 12; c.calm = 0; }
    }
    for (let k = list.length - 1; k >= 0; k--) {
      const s = list[k], d = Math.hypot(px - s.x, pz - s.z);
      let speed = 0, gone = false;
      s.calm = Math.max(0, s.calm - dt);
      if (s.mode !== s._m) { s._m = s.mode; if (d < 26 && !indoors) squirrelSound(s); } // a new behaviour: a little noise, if it is near
      const canNotice = !indoors && s.calm <= 0 && d < SQ.NOTICE && rnd() < dt * (snack ? 0.3 : 0.05); // even a snack is not noticed at once
      const rushed = d < 2.4 && playerSpeed > 0.5 && s.mode !== 'chase' && !QUEST_MODES.has(s.mode);
      if (rushed && s.mode !== 'flee' && s.mode !== 'climb') { s.mode = 'flee'; s.bait = null; } // run at it to save your offering
      switch (s.mode) {
        case 'forage': // nose to the ground, then hop on
          s.pitch = 0.3; s.t -= dt;
          if (canNotice) { s.mode = 'stare'; s.t = 1.2 + rnd() * 1.2; break; }
          if (s.t <= 0) { const a = rnd() * 6.28, r = 1 + rnd() * 5; s.tx = T.xs[s.tree] + Math.cos(a) * r; s.tz = T.zs[s.tree] + Math.sin(a) * r; s.mode = 'roam'; }
          break;
        case 'roam':
          s.pitch = 0; speed = SQ.HOP;
          if (canNotice) { s.mode = 'stare'; s.t = 1.2 + rnd() * 1.2; break; }
          if (move(s, s.tx, s.tz, speed, dt) <= 0.05) { s.mode = 'forage'; s.t = 1 + rnd() * 3; }
          break;
        case 'stare': // up on the hind legs, dead still, watching you
          s.pitch = -1.05; face(s, px, pz); s.t -= dt;
          if (s.t <= 0) {
            s.stares++;
            if (s.bait) { s.mode = 'raid'; s.t = 12; }
            else if (snack) { s.mode = 'chase'; s.t = SQ.GIVEUP; }
            else if (d > 3.5 && s.stares < 3) { s.mode = 'creep'; s.t = 2 + rnd() * 2; }
            else { s.mode = 'roam'; s.calm = 12; s.stares = 0; }
          }
          break;
        case 'creep': // low and slow toward you
          s.pitch = 0.12; speed = SQ.CREEP; s.t -= dt;
          move(s, px, pz, speed, dt);
          if (snack) { s.mode = 'chase'; s.t = SQ.GIVEUP; }
          else if (d < 3.2 || s.t <= 0) { s.mode = 'stare'; s.t = 0.8 + rnd(); }
          break;
        case 'raid': { // after the person setting down an offering, until it is down
          s.pitch = 0; speed = SQ.CHASE; s.t -= dt;
          const left = move(s, px, pz, speed, dt);
          if (!game.freshOffering || s.t <= 0 || left < 0) { s.bait = null; s.mode = 'roam'; s.calm = 10; s.tx = T.xs[s.tree]; s.tz = T.zs[s.tree]; break; }
          if (d < 0.6) {
            const name = game.takeOffering?.();
            if (name) { ui.toast('Squirrel!', `A squirrel snatched ${name} before you could set it down for Testudo.`, 'bad'); s.loot = true; }
            s.bait = null; s.mode = 'flee';
          }
          break;
        }
        case 'chase': {
          s.pitch = 0; speed = SQ.CHASE; s.t -= dt;
          const left = move(s, px, pz, speed, dt);
          if (!snack || s.t <= 0 || left < 0) { s.mode = 'roam'; s.calm = 10; s.stares = 0; s.tx = T.xs[s.tree]; s.tz = T.zs[s.tree]; break; }
          if (d < 0.55) {
            const name = game.stealSnack();
            if (name) { ui.toast('Squirrel!', `A squirrel snatched ${name} right out of your hand and bolted for a tree.`, 'bad'); s.loot = true; }
            s.mode = 'flee';
          }
          break;
        }
        case 'grab': { // straight at you for whatever is in your bag
          s.pitch = 0; speed = SQ.CHASE; s.t -= dt;
          const left = move(s, px, pz, speed, dt);
          if (!wanted || s.t <= 0 || left < 0) { s.mode = 'roam'; s.calm = 8; s.tx = T.xs[s.tree]; s.tz = T.zs[s.tree]; break; }
          if (d < 0.6) {
            const id = game.stealItem?.();
            if (id) { s.mode = 'thief'; s.item = id; s.t = SQ.THIEF_T; s.grace = SQ.GRACE; s.head = Math.atan2(s.x - px, s.z - pz); s.turn = 0; }
            else s.mode = 'roam';
          }
          break;
        }
        case 'snatch': {
          speed = SQ.CHASE;
          if (move(s, s.target.x, s.target.z, speed, dt) <= 0.05) {
            const item = game.onSnatch();
            if (offeringRunner === s && item) {
              s.mode = 'offeringThief'; s.item = item; s.target = s.route.far; s.t = SQ.GRACE; s.dodges = 0; // the getaway: past you, can't be caught yet
            }
          }
          break;
        }
        case 'offeringThief': { // runs along its route, to whichever end is away from you; corner it to catch it
          s.t -= dt;
          if (s.t <= 0) {
            if (d < SQ.CATCH) { game.recoverItem(s.item, true); clearOfferingRunner(); break; }
            const { near, far } = s.route, ux = far.x - near.x, uz = far.z - near.z;
            const along = (x, z) => (x - near.x) * ux + (z - near.z) * uz;
            const away = along(px, pz) < along(s.x, s.z) ? far : near;
            const cornered = Math.hypot(s.x - away.x, s.z - away.z) < 0.6 && d < 3.5;
            if (cornered && s.dodges < SQ.DODGES) { s.dodges++; s.t = SQ.DODGE_T; s.target = away === far ? near : far; } // darts past you
            else s.target = away;
          }
          speed = (game.thiefSpeed || SQ.CHASE) * (s.t > 0 ? SQ.DASH : 1);
          move(s, s.target.x, s.target.z, speed, dt);
          break;
        }
        case 'thief': { // zig-zag away from you with the loot; it tires after a while. Get close and you grab it back
          s.pitch = 0; s.t -= dt; s.turn -= dt; s.grace = Math.max(0, (s.grace || 0) - dt);
          if (s.grace > 0) s.head = Math.atan2(s.x - px, s.z - pz); // the getaway: straight away from you, no zig-zag yet
          else if (s.turn <= 0) {
            s.turn = 0.5 + rnd() * 0.5;
            s.head = Math.atan2(s.x - px, s.z - pz) + (rnd() - 0.5) * 1.8;
          }
          speed = (game.thiefSpeed || 4.4) * (s.grace > 0 ? SQ.DASH : s.t < SQ.THIEF_T - 15 ? 0.8 : 1);
          // something in the way (the statue's base, a wall): swing round it, to whichever side is open first
          if (col.solidAt(s.x + Math.sin(s.head) * 0.6, s.z + Math.cos(s.head) * 0.6)) {
            for (const off of [0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1, 2.8]) {
              const h = s.head + off;
              if (!col.solidAt(s.x + Math.sin(h) * 0.6, s.z + Math.cos(h) * 0.6)) { s.head = h; s.turn = Math.max(s.turn, 0.35); break; }
            }
          }
          if (move(s, s.x + Math.sin(s.head) * 4, s.z + Math.cos(s.head) * 4, speed, dt) < 0) s.turn = 0; // a wall: turn
          if (d < SQ.CATCH && s.grace <= 0) { game.recoverItem?.(s.item); s.item = null; s.mode = 'flee'; s.tree = nearestTree(s.x, s.z); }
          else if (s.t <= 0) { game.thiefEscaped?.(s.item); s.item = null; s.mode = 'flee'; s.tree = nearestTree(s.x, s.z); }
          break;
        }
        case 'block': // in your way, staring you down
          s.pitch = -1.05; face(s, px, pz);
          break;
        case 'brawl': {
          s.t += dt;
          const t = s.t, dx = s.px - s.hx, dz = s.pz - s.hz, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
          if (t < BRAWL.SQUARE) { // up on its hind legs, bouncing side to side, chattering
            const side = Math.sin(t * 11) * 0.22;
            s.x = s.hx - uz * side; s.z = s.hz + ux * side; s.lift = Math.abs(Math.sin(t * 11)) * 0.12;
            s.pitch = -1.05 + Math.sin(t * 30) * 0.08; face(s, s.px, s.pz);
          } else if (t < BRAWL.SQUARE + BRAWL.SCUFFLE) { // lunges in and out, circles, flips about
            const u = t - BRAWL.SQUARE, lunge = Math.max(0, Math.sin(u * 9)) * Math.max(0, L - 0.7);
            const side = Math.sin(u * 6.5) * 0.55;
            s.x = s.hx + ux * lunge - uz * side; s.z = s.hz + uz * lunge + ux * side;
            s.lift = Math.abs(Math.sin(u * 13)) * 0.3; s.pitch = Math.sin(u * 17) * 0.9 - 0.3;
            s.yaw = Math.atan2(ux, uz) + Math.sin(u * 23) * 1.2;
          } else { // dust settles: it holds its ground, staring, as you both catch your breath
            s.x += (s.hx - s.x) * Math.min(1, dt * 8); s.z += (s.hz - s.z) * Math.min(1, dt * 8);
            s.lift = 0; s.pitch = -1.05; face(s, s.px, s.pz);
          }
          break;
        }
        case 'flee': // sprint for its tree, then up
          s.pitch = 0; speed = SQ.FLEE;
          if (move(s, T.xs[s.tree], T.zs[s.tree], speed, dt) <= 0.25) { s.mode = 'climb'; s.climb = 0; }
          break;
        case 'climb':
          s.pitch = -1.5; s.climb += dt * 2.5; if (s.climb > 7) gone = true;
          break;
      }
      if (d > SQ.R + 12 && s.mode !== 'chase' && s.mode !== 'raid' && !QUEST_MODES.has(s.mode)) gone = true;
      if (gone) { list[k] = list[list.length - 1]; list.pop(); pool.push(s); continue; }
      // stand on whatever is walkable there (McKeldin's terrace and steps, decks), not just the terrain under it
      s.gy = col.groundAt ? col.groundAt(s.x, s.z, (s.gy ?? height(s.x, s.z)) + 0.6) : height(s.x, s.z);
      s.y = s.gy + (speed > 0 ? Math.abs(Math.sin(s.phase)) * 0.09 : 0) + (s.mode === 'climb' ? s.climb : 0) + (s.mode === 'brawl' ? s.lift : 0);
    }
    write();
    dustTick();
    // a gold marker bobbing over the squirrel you're after
    const q = offeringRunner || list.find((s) => s.mode === 'thief');
    marker.visible = !!q;
    if (q) {
      const d = Math.hypot(px - q.x, pz - q.z), sc = Math.max(1.6, d / 9);
      marker.position.set(q.x, q.y + 0.9 + 0.45 * sc + Math.sin(U.uTime.value * 4) * 0.12 * sc, q.z);
      marker.rotation.y += dt * 2.5; marker.scale.setScalar(sc);
    }
  }
  // the fight's dust cloud: tan puffs churning between you and the squirrel during the scuffle
  const dust = new THREE.Group(); dust.visible = false; dust.name = 'brawl-dust';
  const puffMat = new THREE.MeshBasicMaterial({ color: 0xd8ccb4, transparent: true, opacity: 0.8, depthWrite: false });
  const puffGeo = new THREE.IcosahedronGeometry(0.22, 1);
  for (let i = 0; i < 12; i++) dust.add(new THREE.Mesh(puffGeo, puffMat));
  scene.add(dust);
  function dustTick() {
    const b = list.find((s) => s.mode === 'brawl' && s.t > BRAWL.SQUARE && s.t < BRAWL.SQUARE + BRAWL.SCUFFLE);
    dust.visible = !!b; if (!b) return;
    const u = b.t - BRAWL.SQUARE, grow = Math.min(1, u / 0.25) * Math.min(1, (BRAWL.SCUFFLE - u) / 0.3);
    const cx = (b.x + b.px) / 2, cz = (b.z + b.pz) / 2, cy = b.gy ?? height(cx, cz);
    dust.children.forEach((m, i) => {
      const a = i / 12 * Math.PI * 2 + u * (i % 2 ? 5 : -4), r = 0.35 + 0.25 * Math.sin(u * 7 + i);
      m.position.set(cx + Math.sin(a) * r, cy + 0.25 + (i % 4) * 0.18 + Math.sin(u * 11 + i) * 0.08, cz + Math.cos(a) * r);
      m.scale.setScalar(grow * (0.9 + 0.5 * Math.abs(Math.sin(u * 9 + i * 1.7))));
    });
  }
  // an upside-down gold pyramid, drawn over everything so it shows through trees
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.45, 4), new THREE.MeshBasicMaterial({ color: 0xffd200, depthTest: false, transparent: true, opacity: 0.95, fog: false }));
  marker.rotation.x = Math.PI; marker.renderOrder = 10; marker.visible = false; marker.name = 'thief-marker'; marker.frustumCulled = false;
  scene.add(marker);

  const M = new THREE.Matrix4(), R = new THREE.Matrix4(), P = new THREE.Matrix4(), V = new THREE.Vector3(), PIV = new THREE.Vector3(0, 0.05, -0.1);
  function write() {
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      // yaw, then pitch about the hind feet (rearing up), then place
      M.makeRotationY(s.yaw).setPosition(s.x, s.y, s.z);
      P.makeTranslation(PIV.x, PIV.y, PIV.z).multiply(R.makeRotationX(s.pitch)).multiply(R.makeTranslation(-PIV.x, -PIV.y, -PIV.z));
      if (s.mode === 'climb') P.premultiply(R.makeTranslation(0, 0, -0.2)); // hug the trunk
      M.multiply(P); mesh.setMatrixAt(i, M);
      const st = s.mode === 'stare' || s.mode === 'creep' || s.mode === 'chase' || QUEST_MODES.has(s.mode) ? 1 : 0;
      stare.setX(i, st);
      for (const [e, ex] of [[0, -0.034], [1, 0.034]]) {
        V.set(ex, 0.215, 0.215).applyMatrix4(M); ep.set([V.x, V.y, V.z], (i * 2 + e) * 3); ea[i * 2 + e] = 0.5 + 0.5 * st;
      }
    }
    for (let i = list.length * 2; i < SQ.MAX * 2; i++) ea[i] = 0;
    mesh.count = list.length; mesh.instanceMatrix.needsUpdate = true; stare.needsUpdate = true;
    eg.attributes.position.needsUpdate = true; eg.attributes.aOn.needsUpdate = true;
  }

  return { update, raid, spawnBlocker, spawnThief, spawnOfferingRunner, clearOfferingRunner, get offeringRunner() { return offeringRunner; }, release, brawl, marker, dust, mesh, list, get count() { return list.length; }, get thief() { return offeringRunner || list.find((s) => s.mode === 'thief') || null; } };
}
