// Game days: an instanced crowd in the stands, two teams on the field and a scoreboard.
import * as THREE from 'three';
import { Kit, signMaterial } from './kit.js';
import { litMaterial } from './gfx.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { LOOKS, randomLook } from './looks.js';
import { studentRig, resetPose } from './student.js';
import { dyeShader, distantParts, studentParts, studentBatch, studentColors } from './student-model.js';
import { students } from './npcs.js';

// Bake each cheering pose once and give every fan their own palette. Only
// rebuild the instance lists when the camera moves through the stands.
function stands(seats,rnd,mat) {
  const group = new THREE.Group(), rig = studentRig(), last = new THREE.Vector3(Infinity,0,0);
  const bake = pieces => mergeGeometries(pieces.map(({joint,geo}) => geo.clone().applyMatrix4(rig[joint].matrixWorld)));
  const count = Math.min(LOOKS.hairStyle.length,seats.length);
  const types = Array.from({length:count},(_,i) => {
    const look = randomLook(rnd);
    look.hairStyle = i;
    resetPose(rig);
    if (i%3 === 0) { rig.armL.rotation.z = -2.45; rig.armR.rotation.z = 2.45; }
    rig.root.updateMatrixWorld();
    const batch = pieces => {
      const b = studentBatch(bake(pieces),Math.ceil(seats.length/count),mat);
      group.add(b.mesh);
      return b;
    };
    return { near:batch(studentParts(look).pieces), far:batch(distantParts(look)), fans:[] };
  });
  seats.forEach(([x,y,z,th],i) => {
    const look = randomLook(rnd);
    look.top = [0,0,0,1,2,3][Math.floor(rnd()*6)];
    const matrix = new THREE.Matrix4().makeRotationY(Math.atan2(-Math.cos(th),-Math.sin(th))).setPosition(x,y,z);
    types[i%types.length].fans.push({matrix,colors:studentColors(look),pos:new THREE.Vector3(x,y,z)});
  });
  function update(eye) {
    if (last.distanceToSquared(eye) < 2) return;
    last.copy(eye);
    for (const {near,far,fans} of types) {
      near.mesh.count = far.mesh.count = 0;
      for (const {matrix,colors,pos} of fans) {
        const b = eye.distanceToSquared(pos) < 18*18 ? near : far;
        b.set(b.mesh.count++,matrix,colors);
      }
      near.upload(); far.upload();
      for (const b of [near,far]) if (b.mesh.visible) {
        b.mesh.computeBoundingSphere(); b.mesh.frustumCulled = true;
      }
    }
  }
  return {group,update};
}

function crowdMaterial() {
  return litMaterial({
    vertexColors: true, noSnow:true, vPars:dyeShader.vPars,
    vPre: dyeShader.vPre + /* glsl */ `
      #ifdef USE_INSTANCING
      float ph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 1.3;
      transformed.y += max(0.0, sin(uTime * 6.0 + ph)) * 0.18;
      #endif`,
    albedo: 'vCol',
  });
}

export function makeEvents({ lm, scene }) {
  const events = {};
  let seed = 9;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const mat = crowdMaterial();
  // the crowd, the two teams and the ball, made for the first game there
  function fill(e) {
    const { s, cfg, name: key } = e;
    const seats = s.st.seats(cfg.n, rnd);
    const fans = stands(seats,rnd,mat), athletes = students(cfg.players);
    const crowd = fans.group, team = athletes.group;
    crowd.visible = team.visible = false;
    crowd.name = 'crowd-' + key; team.name = 'players-' + key;
    scene.add(crowd,team);
    const ball = new THREE.Mesh(cfg.kind === 'football' ? new THREE.SphereGeometry(0.16, 8, 6).scale(1, 0.7, 1.5) : new THREE.SphereGeometry(0.12, 8, 6), litMaterial({ albedo: cfg.kind === 'football' ? 'vec3(0.25, 0.12, 0.06)' : 'vec3(0.9)' }));
    ball.visible = false; scene.add(ball);
    const players = Array.from({length:cfg.players},(_,i) => {
      const side = i < cfg.players/2 ? 1 : -1;
      const look = {...randomLook(rnd), top:side > 0 ? 0 : 3, topStyle:LOOKS.topStyle.indexOf('Jersey'),
        bottom:2, bottomStyle:LOOKS.bottomStyle.indexOf('Gym shorts'), bag:1, glasses:0};
      return {u:(rnd()-.5)*s.len*.8,v:(rnd()-.5)*s.wid*.8,tu:0,tv:0,side,
        look,model:studentParts(look),y:s.base,pose:0,slow:1,phase:i,off:i};
    });
    Object.assign(e, { crowd, team, fans, athletes, ball, players });
  }

  for (const [key, cfg] of Object.entries({ secu: { n: 2600, players: 22, kind: 'football' }, ludwig: { n: 500, players: 22, kind: 'soccer' } })) {
    const s = lm.stands[key]; if (!s) continue;
    let board = null;
    if (s.scoreboard) {
      const k = new Kit(); k.box(0.6, 12, 0.6, '#3a3a3a', -6, 6, 0); k.box(0.6, 12, 0.6, '#3a3a3a', 6, 6, 0); k.box(16, 7, 1, '#1c1c1c', 0, 14, 0);
      const bm = k.mesh('scoreboard'); bm.position.set(s.scoreboard.x, s.base, s.scoreboard.z); bm.rotation.y = s.scoreboard.ry; scene.add(bm);
      board = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 6), signMaterial('TERPS 0   VISITORS 0', { bg: '#111111', fg: '#ffd200', font: '700 92px Arial, sans-serif', glow: true }));
      board.position.set(s.scoreboard.x + Math.sin(s.scoreboard.ry) * 0.55, s.base + 14, s.scoreboard.z + Math.cos(s.scoreboard.ry) * 0.55);
      board.rotation.y = s.scoreboard.ry; board.visible = true; scene.add(board);
    }
    events[key] = { s, name: key, cfg, kind: cfg.kind, board, score: [0, 0], on: false, t: 0, rate: 0.02, terps: 0.62 };
  }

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
    if (!e.crowd) fill(e);
    e.on = on; e.crowd.visible = on; e.team.visible = on; e.ball.visible = on;
  }
  // someone ran onto the field (pos: a Vector3 to chase, or null): every player goes for them and they have the ball
  function rushAt(k, pos) { const e = events[k]; if (e) e.rush = pos; }
  function update(dt,eye) {
    for (const e of Object.values(events)) {
      if (!e.on) continue;
      e.t += dt;
      const { s } = e;
      if (eye) e.fans.update(eye);
      e.athletes.begin();
      // drift players toward a moving point of play; the ball follows the action
      let playU = Math.sin(e.t * 0.13) * s.len * 0.35, playV = Math.sin(e.t * 0.21) * s.wid * 0.25;
      if (e.rush) { const dx = e.rush.x - s.cx, dz = e.rush.z - s.cz; playU = dx * s.lx + dz * s.lz; playV = -dx * s.lz + dz * s.lx; }
      e.players.forEach((pl, i) => {
        if (e.rush) { pl.tu = playU + Math.sin(i * 2.4) * 1.5; pl.tv = playV + Math.cos(i * 2.4) * 1.5; }
        else if (Math.random() < dt * 0.6) { pl.tu = playU + (Math.random() - 0.5) * 30 + pl.side * 6; pl.tv = playV + (Math.random() - 0.5) * 22; }
        const du = pl.tu - pl.u, dv = pl.tv - pl.v, d = Math.hypot(du, dv);
        if (d > 0.3) { const sp = Math.min(d, (e.rush ? 6.5 : 5.5) * dt); pl.u += (du / d) * sp; pl.v += (dv / d) * sp; }
        const x = s.cx + s.lx * pl.u - s.lz * pl.v, z = s.cz + s.lz * pl.u + s.lx * pl.v;
        pl.x = x; pl.z = z; pl.yaw = Math.atan2(s.lx * du - s.lz * dv, s.lz * du + s.lx * dv);
        pl.speed = d > .3 ? (e.rush ? 6.5 : 5.5) : 0;
        pl.phase += dt*pl.speed*Math.PI/1.7;
        if (eye) e.athletes.draw(pl,e.t,0,Math.hypot(x-eye.x,z-eye.z)>38);
      });
      e.athletes.end();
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
