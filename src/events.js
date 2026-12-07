// Game days: an instanced crowd in the stands, two teams on the field and a scoreboard.
import * as THREE from 'three';
import { Kit, kitMaterial, signMaterial } from './kit.js';
import { litMaterial, lin } from './gfx.js';

function personKit(scale = 1) {
  const k = new Kit();
  k.box(0.36 * scale, 0.55 * scale, 0.24 * scale, '#ffffff', 0, 0.75 * scale, 0);
  k.sphere(0.13 * scale, '#e0ac85', 0, 1.15 * scale, 0);
  k.box(0.3 * scale, 0.5 * scale, 0.22 * scale, '#2b3442', 0, 0.25 * scale, 0);
  return k.mesh('person');
}

// a person material where the shirt (white vertices) takes the instance colour
function crowdMaterial() {
  return litMaterial({
    vertexColors: true,
    vPars: 'uniform float uBob;',
    vPre: /* glsl */ `
      #ifdef USE_INSTANCING
      float ph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 1.3;
      transformed.y += max(0.0, sin(uTime * 6.0 + ph)) * 0.18 * uBob;
      #endif`,
    uniforms: { uBob: { value: 1 } },
    albedo: 'vCol.r > 0.9 && vCol.g > 0.9 ? vInst : vCol',
  });
}

export function makeEvents({ lm, scene }) {
  const events = {};
  let seed = 9;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const person = personKit();
  const mat = crowdMaterial();
  const fans = ['#e21833', '#e21833', '#e21833', '#ffd200', '#111111', '#f4f1ea'].map(lin);

  for (const [key, cfg] of Object.entries({ secu: { n: 2600, players: 22, kind: 'football' }, ludwig: { n: 500, players: 22, kind: 'soccer' } })) {
    const s = lm.stands[key]; if (!s) continue;
    const seats = s.st.seats(cfg.n, rnd);
    const crowd = new THREE.InstancedMesh(person.geometry, mat, seats.length);
    crowd.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(seats.length * 3), 3);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
    seats.forEach(([x, y, z, th], i) => {
      q.setFromAxisAngle(up, Math.atan2(-Math.cos(th), -Math.sin(th))); // face the field
      p.set(x, y, z); crowd.setMatrixAt(i, m.compose(p, q, sc));
      const c = fans[Math.floor(rnd() * fans.length)]; crowd.setColorAt(i, c);
    });
    crowd.visible = false; crowd.castShadow = false; crowd.name = 'crowd-' + key;
    crowd.computeBoundingSphere();
    scene.add(crowd);
    // players
    const team = new THREE.InstancedMesh(person.geometry, mat, cfg.players);
    team.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cfg.players * 3), 3);
    for (let i = 0; i < cfg.players; i++) team.setColorAt(i, lin(i < cfg.players / 2 ? '#e21833' : '#f4f1ea'));
    team.visible = false; team.castShadow = true; team.frustumCulled = false; team.name = 'players-' + key;
    scene.add(team);
    const ball = new THREE.Mesh(cfg.kind === 'football' ? new THREE.SphereGeometry(0.16, 8, 6).scale(1, 0.7, 1.5) : new THREE.SphereGeometry(0.12, 8, 6), litMaterial({ albedo: cfg.kind === 'football' ? 'vec3(0.25, 0.12, 0.06)' : 'vec3(0.9)' }));
    ball.visible = false; scene.add(ball);
    const players = Array.from({ length: cfg.players }, (_, i) => ({ u: (rnd() - 0.5) * s.len * 0.8, v: (rnd() - 0.5) * s.wid * 0.8, tu: 0, tv: 0, side: i < cfg.players / 2 ? 1 : -1 }));
    let board = null;
    if (s.scoreboard) {
      const k = new Kit(); k.box(0.6, 12, 0.6, '#3a3a3a', -6, 6, 0); k.box(0.6, 12, 0.6, '#3a3a3a', 6, 6, 0); k.box(16, 7, 1, '#1c1c1c', 0, 14, 0);
      const bm = k.mesh('scoreboard'); bm.position.set(s.scoreboard.x, s.base, s.scoreboard.z); bm.rotation.y = s.scoreboard.ry; scene.add(bm);
      board = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 6), signMaterial('TERPS 0   VISITORS 0', { bg: '#111111', fg: '#ffd200', font: '700 92px Arial, sans-serif', glow: true }));
      board.position.set(s.scoreboard.x + Math.sin(s.scoreboard.ry) * 0.55, s.base + 14, s.scoreboard.z + Math.cos(s.scoreboard.ry) * 0.55);
      board.rotation.y = s.scoreboard.ry; board.visible = true; scene.add(board);
    }
    events[key] = { s, crowd, team, ball, players, kind: cfg.kind, board, score: [0, 0], on: false, t: 0, rate: 0.02, terps: 0.62 };
  }

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  let onScore = null; // (event key, team 0 = Terps / 1 = visitors)
  const key = (e) => Object.keys(events).find((k) => events[k] === e);
  // In a lobby the goals are the same for everyone (Fear the Turtle is a race): each whole second of the shared clock
  // is one roll, decided by a hash of the lobby's seed, the field and the second, not by Math.random per frame.
  let clock = null, lobbySeed = 0;
  function setClock(fn, s = 0) { clock = fn || null; lobbySeed = s >>> 0; for (const e of Object.values(events)) e.k = null; }
  for (const [k, e] of Object.entries(events)) e.id = [...k].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
  function goal(e, team, pts) {
    e.score[team] += pts;
    onScore?.(key(e), team);
    e.board.material = signMaterial(`TERPS ${e.score[0]}   VISITORS ${e.score[1]}`, { bg: '#111111', fg: '#ffd200', font: '700 92px Arial, sans-serif', glow: true });
  }
  function sharedGoals(e) {
    const k = Math.floor(clock());
    if (e.k == null || k < e.k || k - e.k > 10) { e.k = k; return; } // first look, or the clock jumped: start from here
    while (e.k < k) {
      const n = ++e.k * 4;
      if (roll(lobbySeed, e.id, n) >= e.rate) continue;
      const team = roll(lobbySeed, e.id, n + 1) < e.terps ? 0 : 1;
      goal(e, team, e.kind === 'football' ? (roll(lobbySeed, e.id, n + 2) < 0.8 ? 7 : 3) : 1);
    }
  }
  // how often someone scores (per second) and how often it's the Terps
  function setRate(k, rate = 0.02, terps = 0.62) { const e = events[k]; if (e) { e.rate = rate; e.terps = terps; } }
  function setOn(key, on) {
    const e = events[key]; if (!e || e.on === on) return;
    e.on = on; e.crowd.visible = on; e.team.visible = on; e.ball.visible = on;
  }
  // someone ran onto the field (pos: a Vector3 to chase, or null): every player goes for them and they have the ball
  function rushAt(k, pos) { const e = events[k]; if (e) e.rush = pos; }
  function update(dt) {
    for (const e of Object.values(events)) {
      if (!e.on) continue;
      e.t += dt;
      const { s } = e;
      // drift players toward a moving point of play; the ball follows the action
      let playU = Math.sin(e.t * 0.13) * s.len * 0.35, playV = Math.sin(e.t * 0.21) * s.wid * 0.25;
      if (e.rush) { const dx = e.rush.x - s.cx, dz = e.rush.z - s.cz; playU = dx * s.lx + dz * s.lz; playV = -dx * s.lz + dz * s.lx; }
      e.players.forEach((pl, i) => {
        if (e.rush) { pl.tu = playU + Math.sin(i * 2.4) * 1.5; pl.tv = playV + Math.cos(i * 2.4) * 1.5; }
        else if (Math.random() < dt * 0.6) { pl.tu = playU + (Math.random() - 0.5) * 30 + pl.side * 6; pl.tv = playV + (Math.random() - 0.5) * 22; }
        const du = pl.tu - pl.u, dv = pl.tv - pl.v, d = Math.hypot(du, dv);
        if (d > 0.3) { const sp = Math.min(d, (e.rush ? 6.5 : 5.5) * dt); pl.u += (du / d) * sp; pl.v += (dv / d) * sp; }
        const x = s.cx + s.lx * pl.u - s.lz * pl.v, z = s.cz + s.lz * pl.u + s.lx * pl.v;
        q.setFromAxisAngle(up, Math.atan2(s.lx * du - s.lz * dv, s.lz * du + s.lx * dv));
        p.set(x, s.base, z); e.team.setMatrixAt(i, m.compose(p, q, sc));
      });
      e.team.instanceMatrix.needsUpdate = true;
      const bu = playU, bv = playV;
      if (e.rush) e.ball.position.set(e.rush.x + 0.3, e.rush.y + 1.1, e.rush.z); // tucked under your arm
      else e.ball.position.set(s.cx + s.lx * bu - s.lz * bv, s.base + 0.3 + Math.abs(Math.sin(e.t * 2.2)) * 3, s.cz + s.lz * bu + s.lx * bv);
      if (!e.board) continue;
      if (clock) sharedGoals(e);
      else if (Math.random() < dt * e.rate) {
        const team = Math.random() < e.terps ? 0 : 1;
        goal(e, team, e.kind === 'football' ? (Math.random() < 0.8 ? 7 : 3) : 1);
      }
    }
  }
  return { setOn, setRate, rushAt, update, setClock, events, set onScore(f) { onScore = f; } };
}
// a small integer hash (murmur3's finaliser) of three ints -> [0, 1): the same in every browser
function roll(a, b, c) {
  let h = (a ^ Math.imul(b, 0x9e3779b1) ^ Math.imul(c, 0x85ebca77)) >>> 0;
  h ^= h >>> 16; h = Math.imul(h, 0x7feb352d); h ^= h >>> 15; h = Math.imul(h, 0x846ca68b); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
void kitMaterial;
