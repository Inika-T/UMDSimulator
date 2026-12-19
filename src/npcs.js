// Students on the real campus footpaths: one pooled, instanced mesh, limbs animated in the vertex shader.
// Busy around Stamp and McKeldin Mall, quiet at the edges. Walkers follow the OSM footway graph, sidestep each
// other and the player; some sit on the grass or stand talking in twos and threes (a group comes and goes as one).
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { litMaterial, lin } from './gfx.js';
import { makeCharacter } from './player.js';
import { paved } from './paths.js';

export const DENSITY = { off: 0, low: 0.45, normal: 1, high: 1.7 };
const R = 120, MAX = 360, BASE = 150, CELL = 40, STRIDE = 1.25;
const POSE = { walk: 0, sit: 1, phone: 2, talk: 3 };
const dist = (ax, az, bx, bz) => Math.sqrt((ax - bx) ** 2 + (az - bz) ** 2); // Math.hypot is slow in hot loops

// 0 at the quiet edge of campus, 1 at Stamp or on McKeldin Mall
const STAMP = [-241, -234];
export function busyness(x, z) {
  const stamp = Math.hypot(x - STAMP[0], z - STAMP[1]);
  const mx = Math.max(-240, Math.min(250, x)), mall = Math.hypot(x - mx, z);
  return Math.max(Math.exp(-stamp / 110), Math.exp(-mall / 70));
}

// footway graph: shared OSM nodes join ways
export function footGraph(ways, keep = () => true) {
  const id = new Map(), nx = [], nz = [], adj = [], adjW = [];
  const confined = new Map();
  function constrain(a, b) {
    if (!confined.has(a)) confined.set(a, new Set());
    confined.get(a).add(b);
  }
  const node = (x, z) => {
    const k = x + ',' + z; let i = id.get(k);
    if (i === undefined) { i = nx.length; id.set(k, i); nx.push(x / 10); nz.push(z / 10); adj.push([]); adjW.push([]); }
    return i;
  };
  for (const w of ways) {
    if (w.far || !(w.c === 'f' || w.c === 'm' || w.c === 't')) continue;
    const width = Math.max(1.4, (w.w || 20) / 10);
    let prev = -1;
    for (let k = 0; k < w.p.length; k += 2) {
      const i = node(w.p[k], w.p[k + 1]);
      if (prev >= 0 && prev !== i && (w.guided || keep((nx[prev] + nx[i]) / 2, (nz[prev] + nz[i]) / 2))) {
        adj[prev].push(i); adjW[prev].push(width); adj[i].push(prev); adjW[i].push(width);
        if (w.guided || w.c === 't') { constrain(prev, i); constrain(i, prev); }
      }
      prev = i;
    }
  }
  return { nx, nz, adj, adjW, confined: (a, b) => confined.get(a)?.has(b) ?? false };
}

function bodyGeometry() {
  const parts = [];
  const add = (g, slot, limb, x, y, z, sx = 1, sy = 1, sz = 1) => {
    g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.scale(sx, sy, sz); g.translate(x, y, z);
    const n = g.attributes.position.count;
    g.setAttribute('aSlot', new THREE.Float32BufferAttribute(new Float32Array(n).fill(slot), 1));
    g.setAttribute('aLimb', new THREE.Float32BufferAttribute(new Float32Array(n).fill(limb), 1));
    parts.push(g);
  };
  add(new THREE.CapsuleGeometry(0.2, 0.36, 1, 6), 1, 0, 0, 1.2, 0, 1.05, 1, 0.75); // torso
  add(new THREE.CapsuleGeometry(0.17, 0.1, 1, 6), 2, 0, 0, 0.92, 0, 1.1, 1, 0.8); // hips
  add(new THREE.SphereGeometry(0.15, 7, 5), 0, 0, 0, 1.62, 0, 1, 1.1, 1); // head
  add(new THREE.SphereGeometry(0.158, 7, 3, 0, Math.PI * 2, 0, Math.PI * 0.55), 3, 0, 0, 1.65, -0.01); // hair
  add(new THREE.BoxGeometry(0.32, 0.4, 0.16), 4, 0, 0, 1.22, -0.2); // backpack
  for (const [limb, x] of [[1, -0.1], [2, 0.1]]) {
    add(new THREE.CapsuleGeometry(0.075, 0.7, 1, 5), 2, limb, x, 0.5, 0);
    add(new THREE.BoxGeometry(0.12, 0.1, 0.24), 5, limb, x, 0.06, 0.04);
  }
  for (const [limb, x] of [[3, -0.27], [4, 0.27]]) {
    add(new THREE.CapsuleGeometry(0.055, 0.5, 1, 4), 1, limb, x, 1.12, 0);
    add(new THREE.SphereGeometry(0.06, 4, 3), 0, limb, x, 0.8, 0);
  }
  return mergeGeometries(parts);
}

function npcMaterial() {
  return litMaterial({
    vPars: /* glsl */ `
      attribute float aSlot, aLimb; attribute vec4 aAnim, aPack; attribute vec3 aShirt, aPants, aSkin, aHair;
      varying vec3 vAlb;
      mat3 rotXZ(float rx, float rz) {
        float cx = cos(rx), sx = sin(rx), cz = cos(rz), sz = sin(rz);
        return mat3(1.0, 0.0, 0.0, 0.0, cx, sx, 0.0, -sx, cx) * mat3(cz, sz, 0.0, -sz, cz, 0.0, 0.0, 0.0, 1.0);
      }`,
    vPre: /* glsl */ `
      float ph = uTime * aAnim.y + aAnim.x, s = sin(ph) * aAnim.w, pose = aAnim.z;
      float rx = 0.0, rz = 0.0; vec3 piv = vec3(0.0);
      bool leg = aLimb > 0.5 && aLimb < 2.5, arm = aLimb > 2.5;
      float side = (aLimb == 1.0 || aLimb == 3.0) ? 1.0 : -1.0;
      if (leg) { piv = vec3(0.0, 0.92, 0.0); rx = side * s; }
      if (arm) { piv = vec3(0.0, 1.42, 0.0); rx = -side * s * 0.8; rz = 0.08 * -side; }
      if (pose == 1.0) { // sitting on the grass
        if (leg) rx = -1.45; if (arm) { rx = 0.45; rz = 0.25 * -side; }
      } else if (pose == 2.0) { // on the phone: one hand up in front of the chest, the other arm hanging (the arms have
        // no elbows, so raising both straight out read as a zombie reach)
        if (aLimb == 4.0) { rx = -0.7; rz = -0.45; }
      } else if (pose == 3.0) { // talking with their hands
        // (a group's phases are spread evenly, so they take turns)
        float say = smoothstep(-0.1, 0.5, sin(uTime * 0.6 + aAnim.x));
        if (aLimb == 4.0) rx = -0.15 - 0.1 * sin(uTime * 1.7 + aAnim.x) - say * (0.6 + 0.3 * sin(uTime * 4.1 + aAnim.x));
        if (aLimb == 3.0) rx = -say * (0.2 + 0.2 * sin(uTime * 3.3 + aAnim.x));
      }
      if (aLimb > 0.5) { mat3 R = rotXZ(rx, rz); transformed = piv + R * (transformed - piv); objectNormal = R * objectNormal; }
      if (pose > 0.5) { // nobody stands or sits stock still: the weight shifts over planted feet, the head nods
        float up = pose == 1.0 ? clamp((transformed.y - 0.9) / 0.6, 0.0, 1.0) : clamp(transformed.y / 1.3, 0.0, 1.0);
        transformed.x += 0.055 * sin(uTime * 0.9 + aAnim.x * 2.0) * up;
        transformed.z += 0.04 * sin(uTime * 1.9 + aAnim.x) * smoothstep(1.4, 1.65, transformed.y);
      }
      if (pose == 1.0) transformed.y -= 0.72;
      if (aSlot == 4.0) transformed *= aPack.w; // no backpack: collapse it
      vAlb = aSlot == 0.0 ? aSkin : aSlot == 1.0 ? aShirt : aSlot == 2.0 ? aPants : aSlot == 3.0 ? aHair : aSlot == 4.0 ? aPack.rgb : vec3(0.85);`,
    fPars: 'varying vec3 vAlb;',
    albedo: 'vAlb', noSnow: true,
  });
}

// clothing per season can be swapped later; colours are sRGB hexes
export const WARDROBE = {
  shirt: ['#e21833', '#e21833', '#ffd200', '#111111', '#f4f1ea', '#2d5a8a', '#3f6a3c', '#7a4a8a', '#d4702a', '#8a8f98', '#5a2a2a', '#1f3b5c'],
  pants: ['#2b3442', '#4a5568', '#1c1c1c', '#7a6a55', '#3a4f6a', '#2f4f7a', '#bba98a'],
  skin: ['#f1c9a5', '#e0ac85', '#c68863', '#9a6345', '#6e452e', '#4a2e1f'],
  hair: ['#1d1611', '#3b2a1e', '#6b4a2e', '#a8783e', '#d9b46a', '#1d1611', '#8a8a8a'],
  pack: ['#2a2a2a', '#1f3b5c', '#5a2a2a', '#3f4f3a', '#7a6a55', '#e21833', '#4a4a52'],
};

export function makeNPCs({ world, height, col, scene }) {
  const G = footGraph(world.pedestrianWays ?? world.ways, (x, z) => !col.solidAt(x, z));
  // Spawn and walk on individual treads, including flights high above the terrain.
  const floorAt = (x, z) => col.groundAt(x, z, height(x, z) + 0.4, true);
  // edges bucketed on a grid for spawning near the player
  const cells = new Map();
  G.adj.forEach((ns, a) => ns.forEach((b, k) => {
    if (b < a) return;
    const x = (G.nx[a] + G.nx[b]) / 2, z = (G.nz[a] + G.nz[b]) / 2, key = Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push({ a, b, w: G.adjW[a][k], x, z, busy: busyness(x, z), len: Math.hypot(G.nx[b] - G.nx[a], G.nz[b] - G.nz[a]) });
  }));

  const geo = bodyGeometry();
  const inst = (n, size) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * size), size); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, a); return a; };
  const A = { anim: inst('aAnim', 4), pack: inst('aPack', 4), shirt: inst('aShirt', 3), pants: inst('aPants', 3), skin: inst('aSkin', 3), hair: inst('aHair', 3) };
  const mesh = new THREE.InstancedMesh(geo, npcMaterial(), MAX);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true; mesh.name = 'npcs';
  scene.add(mesh);

  let seed = 21;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  let wardrobe = WARDROBE, density = DENSITY.normal, seasonMul = 1;
  const pool = [], active = [];
  for (let i = 0; i < MAX; i++) pool.push({ id: i });

  let cache = null; // candidate edges near the player
  let closedAt = () => false; // fenced-off areas (work zones), set by block()
  const wall = (x, z) => col.solidAt(x, z) || closedAt(x, z);
  const onPaved = paved(world);
  function candidates(px, pz) {
    const cx = Math.floor(px / CELL), cz = Math.floor(pz / CELL);
    if (cache && cache.cx === cx && cache.cz === cz) return cache;
    const list = [], cum = []; let tot = 0, busy = 0;
    const r = Math.ceil(R / CELL);
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
      const c = cells.get(cx + i + ',' + (cz + j)); if (!c) continue;
      for (const e of c) { if (Math.hypot(e.x - px, e.z - pz) > R) continue; list.push(e); tot += e.len * (0.03 + e.busy * e.busy); cum.push(tot); busy += e.busy; }
    }
    cache = { cx, cz, list, cum, tot, busy: list.length ? busy / list.length : 0 };
    return cache;
  }
  const weighted = (c) => { const r = rnd() * c.tot; let lo = 0, hi = c.cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (c.cum[m] < r) lo = m + 1; else hi = m; } return c.list[lo]; };

  function dress(n) {
    n.slot = -1;
    n.shirt = lin(pick(wardrobe.shirt)); n.pants = lin(pick(wardrobe.pants)); n.skin = lin(pick(wardrobe.skin));
    n.hair = lin(pick(wardrobe.hair)); n.pack = lin(pick(wardrobe.pack)); n.hasPack = rnd() < 0.82 ? 1 : 0;
  }
  function spawnAt(e, px, pz, minD) {
    const t = rnd(), x = G.nx[e.a] + (G.nx[e.b] - G.nx[e.a]) * t, z = G.nz[e.a] + (G.nz[e.b] - G.nz[e.a]) * t;
    if (Math.hypot(x - px, z - pz) < minD) return 0;
    const dx = G.nx[e.b] - G.nx[e.a], dz = G.nz[e.b] - G.nz[e.a], len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len;
    const confined = G.confined(e.a, e.b);
    const idle = !confined && rnd() < 0.21 * e.busy + 0.035;
    if (!idle) {
      const n = pool.pop(); if (!n) return 0;
      const fwd = rnd() < 0.5;
      Object.assign(n, { confined, stuck: 0, pass: 0, turning: false, pose: POSE.walk, a: fwd ? e.a : e.b, b: fwd ? e.b : e.a,
        t: fwd ? t * len : (1 - t) * len, lat: (rnd() - 0.5) * (e.w - 0.6), w: e.w,
        speed: 1.15 + rnd() * 0.45, slow: 1, yaw: 0, off: rnd() * 6.3, ox: 0, oz: 0, group: null, life: undefined });
      dress(n); active.push(n); place(n); n.yaw = n.tyaw; return 1;
    }
    // idle: a sitter on the grass, or a small group talking at the path edge
    const kind = rnd(), side = rnd() < 0.5 ? 1 : -1;
    if (kind < 0.57 && e.busy > 0.45) {
      const o = e.w / 2 + 2.5 + rnd() * 4, sx = x - uz * o * side, sz = z + ux * o * side;
      if (wall(sx, sz) || onPaved(sx, sz, 1.2)) return 0; // on the grass: never on a road or across a path
      return room(sx, sz) && pool.length ? (idler(sx, sz, rnd() * 6.3, POSE.sit), 1) : 0;
    }
    const o = e.w / 2 + 0.5, gx = x - uz * o * side, gz = z + ux * o * side;
    if (wall(gx, gz) || onPaved(gx, gz, 0.8, true)) return 0; // a sidewalk's edge can be the road next to it
    // the whole group or nobody: one student talking to thin air looks broken
    const k = 2 + (rnd() < 0.4 ? 1 : 0), spots = [];
    for (let i = 0; i < k; i++) { const a = (i / k) * Math.PI * 2 + rnd() * 0.4; spots.push([gx + Math.sin(a) * 0.6, gz + Math.cos(a) * 0.6, a + Math.PI]); }
    if (pool.length < k || !spots.every(([sx, sz]) => room(sx, sz))) return 0;
    const group = spots.map(([sx, sz, yaw]) => idler(sx, sz, yaw, POSE.talk)), phase = rnd() * 6.3;
    group.forEach((n, i) => { n.group = group; n.off = phase + (i / k) * Math.PI * 2; });
    return k;
  }
  const room = (x, z) => !wall(x, z) && !active.some((o) => dist(x, z, o.x, o.z) < 0.68);
  function idler(x, z, yaw, pose) {
    const n = pool.pop();
    Object.assign(n, { pose, a: -1, x, z, y: floorAt(x, z), yaw, tyaw: yaw, speed: 0, off: rnd() * 6.3, group: null, life: 40 + rnd() * 80 });
    dress(n); active.push(n); return n;
  }
  // someone left standing on their own walks on, easing over to the nearest path. False if there's none they can reach.
  function walkOn(n) {
    const cx = Math.floor(n.x / CELL), cz = Math.floor(n.z / CELL); let best = null, near = 10;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const e of cells.get(cx + i + ',' + (cz + j)) || []) {
      if (G.confined(e.a, e.b)) continue;
      const ux = (G.nx[e.b] - G.nx[e.a]) / (e.len || 1), uz = (G.nz[e.b] - G.nz[e.a]) / (e.len || 1), rx = n.x - G.nx[e.a], rz = n.z - G.nz[e.a];
      const t = Math.max(0, Math.min(e.len, rx * ux + rz * uz)), d = Math.hypot(rx - ux * t, rz - uz * t);
      if (d < near) { near = d; best = { e, t, lat: rz * ux - rx * uz }; }
    }
    if (!best) return false;
    const { e, t } = best, side = Math.max(0, e.w / 2 - 0.3), lat = Math.max(-side, Math.min(side, best.lat)), fwd = rnd() < 0.5, { x, z } = n;
    const to = { a: fwd ? e.a : e.b, b: fwd ? e.b : e.a, t: fwd ? t : e.len - t, lat: fwd ? lat : -lat, w: e.w, ox: 0, oz: 0, turning: false };
    const probe = { ...to }; place(probe);
    const ox = x - probe.x, oz = z - probe.z, steps = Math.ceil(Math.hypot(ox, oz) / 0.4);
    for (let i = 0; i < steps; i++) if (wall(probe.x + (ox * i) / steps, probe.z + (oz * i) / steps)) return false;
    Object.assign(n, to, { ox, oz, confined: false, stuck: 0, pass: 0, pose: POSE.walk, speed: 1.15 + rnd() * 0.45, slow: 0, group: null, life: undefined });
    place(n);
    return true;
  }
  // n has gone from its group: the others turn to face each other, and the last one walks on
  function leaveGroup(n) {
    const g = n.group; if (!g) return;
    n.group = null; g.splice(g.indexOf(n), 1);
    if (g.length === 2) g.forEach((m, i) => { const o = g[1 - i]; m.tyaw = Math.atan2(o.x - m.x, o.z - m.z); m.off = g[0].off + i * Math.PI; });
    else if (g.length === 1 && !walkOn(g[0])) { g[0].group = null; g[0].pose = POSE.phone; }
  }

  function place(n) {
    const ax = G.nx[n.a], az = G.nz[n.a], dx = G.nx[n.b] - ax, dz = G.nz[n.b] - az, len = Math.sqrt(dx * dx + dz * dz) || 1;
    n.len = len; n.ux = dx / len; n.uz = dz / len;
    n.x = ax + n.ux * n.t - n.uz * n.lat; n.z = az + n.uz * n.t + n.ux * n.lat;
    // Carry the incoming lane around corners instead of snapping sideways
    // when the path turns at a landing.
    if (n.turning) {
      const blend = Math.max(0, 1 - n.t / Math.min(1.25, len));
      n.x += (n.turnX + n.uz * n.lat) * blend;
      n.z += (n.turnZ - n.ux * n.lat) * blend;
      n.turning = blend > 0;
    }
    const o = Math.sqrt(n.ox * n.ox + n.oz * n.oz); // still easing over to their lane
    n.x += n.ox; n.z += n.oz;
    n.y = floorAt(n.x, n.z);
    n.tyaw = o > 0.05 ? Math.atan2(n.ux * n.speed - n.ox / o, n.uz * n.speed - n.oz / o) : Math.atan2(n.ux, n.uz);
  }
  function advance(n) {
    const prev = n.a; n.a = n.b; n.t -= n.len;
    const ns = G.adj[n.a];
    let k = ns.length > 1 ? Math.floor(rnd() * ns.length) : 0;
    if (ns.length > 1 && ns[k] === prev) k = (k + 1) % ns.length;
    n.b = ns[k]; n.w = G.adjW[n.a][k];
    n.turning = n.confined || G.confined(n.a, n.b);
    n.turnX = -n.uz * n.lat;
    n.turnZ = n.ux * n.lat;
    n.confined = G.confined(n.a, n.b);
    const lat = n.lat;
    n.lat = Math.max(-(n.w / 2 - 0.3), Math.min(n.w / 2 - 0.3, n.lat));
    // the lane is measured from the segment, so it swings round with a corner: ease across rather than jump
    const dx = G.nx[n.b] - G.nx[n.a], dz = G.nz[n.b] - G.nz[n.a], len = Math.sqrt(dx * dx + dz * dz) || 1;
    if (len < 1.25) n.turning = false; // too short to finish the blend below
    if (!n.turning) {
      n.ox += (dz / len) * n.lat - n.uz * lat;
      n.oz += n.ux * lat - (dx / len) * n.lat;
    }
  }

  // ---- knockdowns: a student hit by a ride, a crashing player or a jetpack boom leaves the crowd mesh and becomes a
  // full character (pooled) that tumbles, lies on the ground, gets up and walks on from where they landed
  const RAGS = 8, rigs = [], ragdolls = [];
  const UPQ = new THREE.Quaternion(), _dq = new THREE.Quaternion(), _c = new THREE.Vector3(), _e = new THREE.Euler();
  for (let i = 0; i < RAGS; i++) { // built up front so the first knockdown doesn't hitch
    const ch = makeCharacter(); ch.applyLook({ skin: 0, hair: 0, top: 0, bottom: 0, hairStyle: 0 });
    ch.root.visible = false; scene.add(ch.root); rigs.push(ch);
  }
  function knock(n, vx, vy, vz) {
    const i = active.indexOf(n); if (i < 0) return false;
    active[i] = active[active.length - 1]; active.pop();
    leaveGroup(n);
    if (!rigs.length) finish(ragdolls[0]); // all in use: the oldest one gets up early
    const ch = rigs.pop(), m = ch.mats;
    m.top.uniforms.uCol.value.copy(n.shirt); m.bottom.uniforms.uCol.value.copy(n.pants); m.skin.uniforms.uCol.value.copy(n.skin);
    m.hair.uniforms.uCol.value.copy(n.hair); m.pack.uniforms.uCol.value.copy(n.pack);
    const ax = Math.random() - 0.5, az = Math.random() - 0.5;
    const r = { ch, n, x: n.x, y: n.y + 0.95, z: n.z, vx, vy, vz, yaw: n.yaw, q: new THREE.Quaternion(), w: new THREE.Vector3(ax, 0.2, az).normalize(),
      spin: 6 + Math.hypot(vx, vz) * 0.7, phase: 'fly', t: 0, bounced: false, lieQ: new THREE.Quaternion() };
    ch.root.visible = true; ragdolls.push(r);
    return true;
  }
  function finish(r) {
    ragdolls.splice(ragdolls.indexOf(r), 1);
    r.ch.root.visible = false; rigs.push(r.ch);
    const n = r.n; // back into the crowd: off to the nearest path, or on their phone if they landed somewhere shut in
    Object.assign(n, { pose: POSE.phone, a: -1, x: r.x, z: r.z, y: floorAt(r.x, r.z), yaw: r.yaw, tyaw: r.yaw, speed: 0, group: null, life: 20 + rnd() * 30, slot: -1 });
    walkOn(n); active.push(n);
  }
  function updateRagdolls(dt) {
    for (let k = ragdolls.length - 1; k >= 0; k--) {
      const r = ragdolls[k], ch = r.ch, b = ch.body; r.t += dt;
      const ground = col.groundAt(r.x, r.z, r.y + 0.3);
      let cy = 0.95, flail = 0;
      if (r.phase === 'fly') {
        r.vy -= 9.8 * 1.6 * dt;
        const nx = r.x + r.vx * dt, nz = r.z + r.vz * dt;
        if (col.solidAt(nx, nz)) { r.vx *= -0.35; r.vz *= -0.35; } else { r.x = nx; r.z = nz; } // bounce off walls
        r.y += r.vy * dt;
        r.q.premultiply(_dq.setFromAxisAngle(r.w, r.spin * dt)); flail = 1;
        if (r.y - 0.3 <= ground && r.vy < 0) {
          if (!r.bounced && r.vy < -6) { r.bounced = true; r.vy *= -0.3; r.vx *= 0.5; r.vz *= 0.5; r.spin *= 0.5; r.y = ground + 0.3; }
          else { r.phase = 'lie'; r.t = 0; r.yaw = _e.setFromQuaternion(r.q, 'YXZ').y; r.lieQ.setFromEuler(_e.set(-Math.PI / 2, r.yaw, 0, 'YXZ')); UPQ.setFromAxisAngle(_c.set(0, 1, 0), r.yaw); }
        }
        cy = r.y - ground;
      } else if (r.phase === 'lie') {
        r.q.slerp(r.lieQ, Math.min(1, dt * 12)); cy = 0.2; flail = Math.max(0, 0.4 - r.t);
        if (r.t > 2.4) { r.phase = 'up'; r.t = 0; }
      } else {
        const f = Math.min(1, r.t / 0.7); r.q.slerp(UPQ.setFromAxisAngle(_c.set(0, 1, 0), r.yaw), Math.min(1, dt * 8)); cy = 0.2 + 0.75 * f;
        if (f >= 1) { finish(r); continue; }
      }
      // the rig's root sits on the ground under the body's centre; the body turns about its middle
      ch.root.position.set(r.x, ground, r.z); ch.root.quaternion.identity();
      b.quaternion.copy(r.q); _c.set(0, 0.95, 0).applyQuaternion(r.q); b.position.set(-_c.x, cy - _c.y, -_c.z);
      const T = (r.t + r.n.off) * 15;
      ch.legL.rotation.set(-0.3 + Math.sin(T) * 0.9 * flail, 0, -0.15); ch.legR.rotation.set(-0.3 - Math.sin(T + 1) * 0.9 * flail, 0, 0.15);
      ch.armL.rotation.set(-1.2 + Math.sin(T * 1.3) * flail, 0, -0.9); ch.armR.rotation.set(-1.2 - Math.sin(T * 1.1) * flail, 0, 0.9);
      if (r.phase === 'lie') { ch.legL.rotation.set(-0.1, 0, -0.3); ch.legR.rotation.set(-0.1, 0, 0.3); ch.armL.rotation.set(-0.2, 0, -1.4); ch.armR.rotation.set(-0.2, 0, 1.4); } // splayed out
      else if (r.phase === 'up') { ch.legL.rotation.set(0, 0, 0); ch.legR.rotation.set(0, 0, 0); ch.armL.rotation.set(0, 0, 0.08); ch.armR.rotation.set(0, 0, -0.08); }
    }
  }
  // everyone (standing, walking, sitting or knocked down) within r of x, z, into out
  function near(x, z, r, out = []) {
    out.length = 0;
    for (const n of active) if (Math.abs(n.x - x) < r && Math.abs(n.z - z) < r) out.push(n);
    for (const g of ragdolls) if (Math.abs(g.x - x) < r && Math.abs(g.z - z) < r) out.push(g);
    return out;
  }

  // neighbours on a 2 m hash for sidestepping
  const hash = new Map();
  const hkey = (x, z) => (Math.floor(x / 2) * 73856093) ^ (Math.floor(z / 2) * 19349663);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
  let frame = 0;

  // buses: the Shuttle-UM buses ([{ st: { x, z, yaw }, v }]); walkers keep out of the way of a moving one
  function update(dt, px, pz, buses = []) {
    frame++;
    updateRagdolls(dt);
    const c = candidates(px, pz);
    const want = Math.min(MAX, Math.round(BASE * density * seasonMul * (0.25 + 0.75 * Math.min(1, c.busy * 2.2))));
    if (!want) { while (active.length) pool.push(active.pop()); } // crowds switched off
    // despawn far ones, or extras when density drops
    for (let i = active.length - 1; i >= 0; i--) {
      const n = active[i], g = n.group;
      if (g && g[0] !== n) continue; // the first of a group decides for all of it
      const d = dist(n.x, n.z, px, pz);
      if (d > R + 15 || (d > 60 && (active.length > want + 8 || (n.life !== undefined && (n.life -= dt) < 0)))) {
        for (const m of g || [n]) { active[active.indexOf(m)] = active[active.length - 1]; active.pop(); pool.push(m); }
        i = Math.min(i, active.length);
      }
    }
    // fill: everywhere at first, later only out past 70 m so nobody pops in close
    const first = frame < 3;
    for (let tries = 0; active.length < want && c.list.length && tries < (first ? 4000 : 6); tries++) spawnAt(weighted(c), px, pz, first ? 0 : 70);

    hash.clear();
    for (const n of active) { const k = hkey(n.x, n.z); let b = hash.get(k); if (!b) hash.set(k, (b = [])); b.push(n); }
    for (const n of active) {
      if (n.pose !== POSE.walk || dt <= 0) continue;
      const far = dist(n.x, n.z, px, pz) > 80;
      if (far && (frame + n.off * 10 | 0) % 3) continue; // far walkers update every third frame
      const step = far ? dt * 3 : dt;
      // Choose a passing side in the walker's own frame. Oncoming walkers
      // keep right. A stable tie-break splits even coincident, parallel walkers.
      const lim = n.w / 2 - 0.25, bound = n.confined ? lim : lim + 0.6;
      let push = 0, slow = 1, back = 0, nearest = Infinity, escape = 0;
      const look = o => {
        if (Math.abs(o.y - n.y) > 1.25) return;
        const rx = o.x - n.x, rz = o.z - n.z;
        const ahead = rx * n.ux + rz * n.uz, side = -rx * n.uz + rz * n.ux;
        if (ahead < -0.5 || ahead > 1.7 || Math.abs(side) >= 0.7) return;
        const otherWalking = o.pose === POSE.walk;
        const oncoming = otherWalking && n.ux * o.ux + n.uz * o.uz < -0.5;
        const tie = oncoming || n.id < o.id ? 1 : -1;
        let direction = Math.abs(side) < 0.08 ? tie : -Math.sign(side);
        if (direction * n.lat > bound - 0.08 && Math.abs(side) < 0.3) direction *= -1;
        const distance = Math.sqrt(rx * rx + rz * rz);
        if (distance < 0.62) {
          // Back out of a contact while stepping aside, without crossing
          // a route endpoint or pushing a neighbour through a guardrail.
          if (ahead > 0.02) back = Math.max(back, (0.62 - distance) * ahead / distance);
          push += direction * 2;
        }
        if (ahead < -0.05) return;
        if (distance < nearest) { nearest = distance; escape = direction; }
        push += direction;
        if (ahead < 0.8) slow = Math.min(slow, ahead < 0.45 ? 0 : 0.4);
      };
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const b = hash.get(hkey(n.x + i * 2, n.z + j * 2)); if (b) for (const o of b) if (o !== n) look(o);
      }
      // A crowd can cancel the sidesteps above. Commit to one clear side
      // long enough to pass, even if the closest neighbour changes.
      n.stuck = slow < 1 ? n.stuck + step : 0;
      if (n.stuck > 0.65 && !n.pass) {
        n.pass = 0.95;
        n.passSide = escape * n.lat > bound - 0.55 ? -escape : escape;
        n.stuck = 0;
      }
      if (n.pass > 0) {
        push = n.passSide;
        n.pass = Math.max(0, n.pass - step);
      }
      // the player: no stepping around you, they just stop when you're in the way (you move, not them)
      { const rx = px - n.x, rz = pz - n.z, ahead = rx * n.ux + rz * n.uz;
        if (ahead > 0 && ahead < 0.8 && Math.abs(-rx * n.uz + rz * n.ux) < 0.62) slow = 0; }
      // a bus coming: don't step out in front of it, and if you're already in its lane, hurry across
      let hurry = 1;
      for (const b of buses) {
        if (!(b.v > 0.5) || dist(b.st.x, b.st.z, n.x, n.z) > 45) continue;
        const fx = Math.sin(b.st.yaw), fz = Math.cos(b.st.yaw), reach = 7 + b.v * 2.5;
        const inLane = (x, z) => { const rx = x - b.st.x, rz = z - b.st.z, ahead = rx * fx + rz * fz; return ahead > -6 && ahead < reach && Math.abs(rx * fz - rz * fx) < 2.4; };
        if (inLane(n.x, n.z)) hurry = 2;
        else if (inLane(n.x + n.ux * 2, n.z + n.uz * 2)) slow = 0;
      }
      const sidestep = Math.max(-1.8, Math.min(1.8, push * 1.1));
      n.lat = Math.max(-bound, Math.min(bound, n.lat + sidestep * step));
      if (!push && Math.abs(n.lat) > lim) n.lat -= Math.sign(n.lat) * step * 0.3;
      n.slow += (slow - n.slow) * Math.min(1, step * 5);
      if (n.ox || n.oz) { const o = Math.sqrt(n.ox * n.ox + n.oz * n.oz), k = Math.max(0, 1 - (step * n.slow) / o); n.ox *= k; n.oz *= k; }
      n.t = Math.max(0, n.t + n.speed * (hurry > 1 ? hurry : n.slow) * step - Math.min(back, step * 1.5));
      let guard = 0; while (n.t > n.len && guard++ < 4) { advance(n); place(n); }
      place(n);
      if (!n.confined && n.lat && (frame + (n.off * 10 | 0)) % 8 === 0 && wall(n.x, n.z)) { n.lat *= 0.5; place(n); }
    }
    // write instances
    let dirty = false;
    for (let i = 0; i < active.length; i++) {
      const n = active[i];
      let d = n.tyaw - n.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); n.yaw += d * Math.min(1, dt * 6);
      Q.setFromAxisAngle(UP, n.yaw); P.set(n.x, n.y, n.z); mesh.setMatrixAt(i, M.compose(P, Q, S1));
      const walk = n.pose === POSE.walk;
      A.anim.setXYZW(i, n.off, walk ? (n.speed / STRIDE) * Math.PI : 1, n.pose, walk ? 0.6 * n.slow : 0);
      if (n.slot !== i) { // clothes only change when a student lands in a new slot
        n.slot = i; dirty = true;
        A.pack.setXYZW(i, n.pack.r, n.pack.g, n.pack.b, n.pose === POSE.sit ? 0 : n.hasPack);
        A.shirt.setXYZ(i, n.shirt.r, n.shirt.g, n.shirt.b); A.pants.setXYZ(i, n.pants.r, n.pants.g, n.pants.b);
        A.skin.setXYZ(i, n.skin.r, n.skin.g, n.skin.b); A.hair.setXYZ(i, n.hair.r, n.hair.g, n.hair.b);
      }
    }
    mesh.count = active.length;
    mesh.instanceMatrix.needsUpdate = true;
    A.anim.needsUpdate = true;
    if (dirty) for (const a of Object.values(A)) a.needsUpdate = true;
  }

  return {
    update, mesh, graph: G, knock, near,
    get count() { return active.length; },
    get people() { return active; },
    // close off fenced areas: footpath pieces through them are dropped (walkers turn back at the gap), and nobody
    // spawns, idles or sidesteps into them
    block(fn) {
      closedAt = fn;
      const cut = (a, b) => { const k = G.adj[a].indexOf(b); if (k >= 0) { G.adj[a].splice(k, 1); G.adjW[a].splice(k, 1); } };
      for (const [key, list] of cells) cells.set(key, list.filter((e) => {
        const ax = G.nx[e.a], az = G.nz[e.a], dx = G.nx[e.b] - ax, dz = G.nz[e.b] - az, len = Math.hypot(dx, dz) || 1, steps = Math.ceil(len / 0.5);
        for (let i = 0; i <= steps; i++) for (const o of [-e.w / 2, 0, e.w / 2]) {
          const t = i / steps, x = ax + dx * t - (dz / len) * o, z = az + dz * t + (dx / len) * o;
          if (fn(x, z)) { cut(e.a, e.b); cut(e.b, e.a); return false; }
        }
        return true;
      }));
      cache = null;
    },
    setDensity(k) { density = DENSITY[k] ?? DENSITY.normal; },
    setSeason({ crowd = 1, wardrobe: w } = {}) { seasonMul = crowd; if (w) wardrobe = { ...WARDROBE, ...w }; for (const n of active) dress(n); },
  };
}
