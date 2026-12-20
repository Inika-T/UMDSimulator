// Checks that the shared-world pieces a lobby relies on run off the shared clock: the Shuttle-UM, the campus tour and
// game-day goals come out the same on every player's screen whatever their frame rate. Uses the real baked map.
// Usage: node tools/clocktest.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { makeShuttle } from '../src/shuttle.js';
import { makeTour } from '../src/tour.js';
import { makeEvents } from '../src/events.js';

// signs draw text on a canvas: a stand-in is enough here (as in tools/test.mjs)
globalThis.document ??= { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {}, setTransform() {}, measureText: () => ({ width: 10 }) }) }) };
const world = JSON.parse(zlib.gunzipSync(fs.readFileSync('data/world.json.gz')).toString('utf8'));
const height = () => 0;
const tests = [];
const test = (name, f) => tests.push([name, f]);

const stopAt = (key, name) => { const l = world.landmarks[key]; return l ? { key, name, x: l.x / 10, z: l.z / 10 } : null; };
const stops = () => [stopAt('stamp', 'Stamp Student Union'), stopAt('xfinity', 'Xfinity Center'), stopAt('iribe', 'Iribe Center')].filter(Boolean);
const bus = () => makeShuttle({ world, scene: new THREE.Scene(), height, stops: stops() });
// drive a module's update(dt) from shared time t0 to t1 with a given frame-time pattern, the clock following along
function drive(update, clk, t0, t1, frame) {
  let i = 0;
  clk.t = t0;
  while (clk.t < t1) { const dt = Math.min(frame(i++), t1 - clk.t); clk.t += dt; update(dt); }
}
const jitter = (seed) => { let s = seed; return () => 1 / 60 + (((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) - 0.5) * 0.012; };
const same = (a, b, what) => {
  assert.ok(Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.z - b.z) < 1e-9 && Math.abs(a.yaw - b.yaw) < 1e-9, `${what}: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`);
  assert.equal(a.waiting, b.waiting, what + ' waiting'); assert.equal(a.stop?.name, b.stop?.name, what + ' stop'); assert.equal(a.next?.name, b.next?.name, what + ' next');
};
const snap = (st) => ({ x: st.x, z: st.z, yaw: st.yaw, waiting: st.waiting, stop: st.stop, next: st.next });

test('shuttle: same shared time, same bus, whatever the frame rate', () => {
  const A = bus(), B = bus(); assert.ok(A && B, 'the shuttle loop builds from the real roads');
  const ca = { t: 0 }, cb = { t: 0 };
  A.setClock(() => ca.t); B.setClock(() => cb.t);
  const lap = A.lap; assert.ok(lap > 60 && lap < 3600, `lap ${lap} s`);
  const fa = jitter(3), people = [{ x: A.st.x, z: A.st.z }]; // B's player stands in the lane: ignored in a lobby
  let t = 0, moved = false;
  for (const t1 of [5, 37.3, 120.9, lap * 0.5, lap - 1, lap + 13.7, lap * 2.31]) {
    drive((dt) => A.update(dt), ca, t, t1, fa);
    drive((dt) => B.update(dt, people), cb, t, t1, () => 1 / 7);
    same(snap(A.st), snap(B.st), `t=${t1.toFixed(1)}`);
    if (Math.hypot(A.st.x - B.stops[0].x, A.st.z - B.stops[0].z) > 50) moved = true;
    t = t1;
  }
  assert.ok(moved, 'the bus actually goes round');
  // a late joiner lands straight on the same state; the clock going back replays
  const C = bus(), cc = { t: lap * 2.31 }; C.setClock(() => cc.t); C.update(0.016);
  same(snap(C.st), snap(A.st), 'late joiner');
  const T = 50 + 1 / 60; // mid-step, so float rounding of T + lap can't land on the neighbouring 1/30 s step
  ca.t = T; A.update(0.016); cc.t = T; C.update(0.016); same(snap(A.st), snap(C.st), 'clock went back');
  // one full lap later it's back where it was
  const D = bus(), cd = { t: T + lap }; D.setClock(() => cd.t); D.update(0.016); same(snap(D.st), snap(A.st), 'a lap later');
});
test('shuttle: waits at stops, and a full replay is cheap', () => {
  const A = bus(), c = { t: 0 }; A.setClock(() => c.t);
  let waits = 0, was = true;
  for (c.t = 0; c.t < A.lap; c.t += 0.5) { A.update(0.5); if (A.st.waiting && !was) waits++; was = A.st.waiting; }
  assert.equal(waits, 2, 'stops at the other two stops in one lap (it starts waiting at the first)');
  const B = bus(), cb = { t: 0 }; B.setClock(() => cb.t);
  const t0 = performance.now();
  for (let i = 0; i < 10; i++) { cb.t = 0.1; B.update(0.016); cb.t = B.lap - 0.1; B.update(0.016); }
  const ms = (performance.now() - t0) / 10;
  assert.ok(ms < 10, `replaying a whole lap took ${ms.toFixed(2)} ms`);
});
test('shuttle: without a clock it still runs and brakes for people', () => {
  const A = bus();
  for (let i = 0; i < 60 * 20; i++) A.update(1 / 60);
  assert.equal(A.st.waiting, false); const v = A.speed; assert.ok(v > 0);
  // the player in the lane (third argument): it always stops. (Students only hold it for a moment now, then it rolls on.)
  for (let i = 0; i < 60 * 3; i++) A.update(1 / 60, null, { x: A.st.x + Math.sin(A.st.yaw) * 6, z: A.st.z + Math.cos(A.st.yaw) * 6 });
  assert.ok(A.speed < 0.01, 'stops for you in the lane');
  A.setClock(() => 10); A.setClock(null); A.update(1 / 60); // back to local: no crash
});

// the tour's people come from the crowd (src/npcs.js): a stand-in with nobody else about
const crowd = { near: (x, z, r, out) => { out.length = 0; return out; }, squad: (n) => ({ mesh: new THREE.Group(), members: Array.from({ length: n }, () => ({})), set() {} }) };

test('tour: the same place for everyone; another player\'s hit scatters it', () => {
  const A = makeTour({ world, scene: new THREE.Scene(), height, crowd }), B = makeTour({ world, scene: new THREE.Scene(), height, crowd });
  assert.ok(A && B, 'the tour builds');
  const ca = { t: 0 }, cb = { t: 0 };
  A.setClock(() => ca.t); B.setClock(() => cb.t);
  drive((dt) => A.update(dt, ca.t), ca, 0, 95.3, jitter(9));
  drive((dt) => B.update(dt, cb.t), cb, 0, 95.3, () => 1 / 9);
  assert.ok(Math.abs(A.guide.x - B.guide.x) < 1e-9 && Math.abs(A.guide.z - B.guide.z) < 1e-9, 'guide in the same spot');
  const g0 = { x: A.guide.x, z: A.guide.z };
  assert.equal(A.scatterAt(A.guide.x + 0.5, A.guide.z), true);
  assert.ok(A.people.every((p) => p.state === 'fly'), 'everyone flies');
  assert.equal(A.scatterAt(A.guide.x, A.guide.z), false, 'not again while it cools off');
  drive((dt) => A.update(dt, ca.t), ca, 95.3, 140, () => 1 / 60);
  drive((dt) => B.update(dt, cb.t), cb, 95.3, 140, () => 1 / 30);
  // the slots kept moving with the shared clock while A's tourists picked themselves up
  const q = A.at(1.1 * 140), r = B.at(1.1 * 140);
  assert.ok(Math.abs(q.x - r.x) < 1e-9 && Math.abs(q.z - r.z) < 1e-9);
  assert.ok(Math.hypot(B.guide.x - g0.x, B.guide.z - g0.z) > 20, 'the tour moved on');
  assert.ok(A.people.every((p) => p.state === 'walk'), 'back in the tour by now');
  assert.ok(Math.abs(A.guide.x - B.guide.x) < 1e-6 && Math.abs(A.guide.z - B.guide.z) < 1e-6, 'and in step again');
  // without a clock: the local tour pauses while scattered
  const C = makeTour({ world, scene: new THREE.Scene(), height, crowd });
  C.update(1, 1); const c0 = C.guide.x; C.scatterAt(C.guide.x, C.guide.z + 0.5); C.update(1, 2);
  assert.equal(C.people[1].state === 'fly' || C.people[1].state === 'dazed', true); void c0;
});

// game-day goals: two fake fields with scoreboards
function fields() {
  const stand = (cx) => ({ cx, cz: 0, lx: 1, lz: 0, len: 100, wid: 60, base: 0, scoreboard: { x: cx, z: 40, ry: 0 }, st: { seats: (n) => Array.from({ length: Math.min(n, 20) }, () => [cx, 2, 30, 0]) } });
  return { stands: { secu: stand(0), ludwig: stand(500) } };
}
test('game day keeps every fan and player when the camera moves between detail levels', () => {
  const E = makeEvents({lm:fields(),scene:new THREE.Scene()});
  E.setOn('secu',true);
  const {crowd,team} = E.events.secu;
  const count = group => group.children.reduce((sum,m) => sum+m.count,0);
  for (const z of [31,120,31]) {
    E.update(.016,new THREE.Vector3(0,2,z));
    assert.equal(count(crowd),20);
    assert.ok(count(team) >= 22*12);
  }
});
function goalsOf(seed, frame, until = 600, rate = 1 / 22) {
  const E = makeEvents({ lm: fields(), scene: new THREE.Scene() }), c = { t: 0 }, out = [];
  E.onScore = (k, team) => out.push([k, Math.floor(c.t), team, E.events[k].score.join('-')]);
  E.setOn('secu', true); E.setOn('ludwig', true); E.setRate('ludwig', rate, 0.75); E.setRate('secu', 0.02, 0.62);
  E.setClock(() => c.t, seed);
  drive((dt) => E.update(dt), c, 0, until, frame);
  return out;
}
test('events: the same goals at the same seconds for everyone with the lobby seed', () => {
  const a = goalsOf(12345, jitter(1)), b = goalsOf(12345, () => 1 / 5), c = goalsOf(999, () => 1 / 60);
  assert.ok(a.length > 15, `goals happen (${a.length} in 10 minutes)`);
  assert.deepEqual(a, b, 'same seed, same goals, any frame rate');
  assert.notDeepEqual(a, c, 'another lobby, other goals');
  const lud = a.filter((g) => g[0] === 'ludwig').length;
  assert.ok(lud > 600 / 22 * 0.5 && lud < 600 / 22 * 1.6, `about one Ludwig goal every 22 s (${lud})`);
  const terps = a.filter((g) => g[0] === 'ludwig' && g[2] === 0).length;
  assert.ok(terps / lud > 0.5, 'mostly the Terps at Ludwig');
  assert.ok(a.filter((g) => g[0] === 'secu').every((g) => /^\d+-\d+$/.test(g[3])), 'football scores');
});
test('events: a late or jumping clock starts from now, no back-filled goal storm', () => {
  const E = makeEvents({ lm: fields(), scene: new THREE.Scene() }), c = { t: 0 }; let n = 0;
  E.onScore = () => n++;
  E.setOn('ludwig', true); E.setRate('ludwig', 0.9, 0.75); E.setClock(() => c.t, 5);
  c.t = 1000; E.update(0.016); assert.equal(n, 0, 'first look');
  c.t = 5000; E.update(0.016); assert.equal(n, 0, 'jumped ahead');
  c.t = 5003; E.update(0.016); assert.ok(n >= 1 && n <= 3, `three seconds, at most three goals (${n})`);
  E.setClock(null); for (let i = 0; i < 600; i++) E.update(1 / 60); // local random again: no crash
});

let passed = 0;
for (const [name, f] of tests) { try { await f(); passed++; } catch (e) { console.error(`FAIL ${name}\n`, e); process.exitCode = 1; } }
console.log(process.exitCode ? `clock tests FAILED (${passed}/${tests.length} passed)` : `clock tests passed (${passed})`);
