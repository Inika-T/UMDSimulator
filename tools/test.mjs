// Unit checks for pure game logic (no browser). Usage: node tools/test.mjs
import assert from 'node:assert/strict';
import { paintedRect } from '../src/terrain.js';
import { makeStream, initialQuality, travelForecast } from '../src/stream.js';
import { sampleGrid, meshGrid } from '../src/grid.js';
import { DeferredKit, unpack as unpackModel } from '../src/districts.js';
import { basic } from '../src/models.js';
import { finish, makeLoadProgress, spawnProgress, SPAWN_PERCENT } from '../src/steps.js';
import { buildGnomon, hourAngle } from '../src/sundial.js';
import { rubPose } from '../src/noserub.js';
import * as THREE from 'three';
import { Kit, mat } from '../src/kit.js';
import { makeNPCs, footGraph, busyness } from '../src/npcs.js';
import { makeTraffic, oneWay } from '../src/traffic.js';
import { SEASONS, seasonFor, cherrySpots, makeSeasons } from '../src/seasons.js';
import { buildTrees } from '../src/trees.js';
import { U, SKY } from '../src/gfx.js';
import { makeSquirrels, SQ } from '../src/squirrels.js';
import { TRACKS, STATIONS, ZONES, GAUGE, PLATFORM, unpack, sample, nearest, buildPurpleLine } from '../src/purpleline.js';
import { makeSteam, VENTS } from '../src/steam.js';
import { makePlayer, MODES } from '../src/player.js';
import { DEFAULT_LOOK, LOOKS, SKIN_ORDER, SWATCH_ORDER, cleanLook, randomLook, storedLook } from '../src/looks.js';
import { makeCharacter, poseBike, poseFlight, poseSkate, poseScooter, poseWalk, poseFall, poseSit, TRICKS, interpolateKick } from '../src/student.js';
import { readSpot, spotText } from '../src/spot.js';
import { makeCollision, loadBuildingSolids } from '../src/collision.js';
import { makeBumps } from '../src/bumps.js';
import { llRing, pickEdge, specBuilding } from '../src/bldg/render.js';
import { Batch, buildBuildings, pip } from '../src/buildings.js';
import { makeHeight, parseTerrain, decodeRing } from '../src/data.js';
import northEast from '../src/bldg/specs/north-campus-east.js';
import northEastCustom from '../src/bldg/custom/north-campus-east.js';
import westCampus from '../src/bldg/specs/west-campus.js';
import westCustom from '../src/bldg/custom/west-campus.js';
import stampZone from '../src/bldg/specs/stamp-hornbake.js';
import mallZone from '../src/bldg/specs/mckeldin-mall.js';
import mallCustom from '../src/bldg/custom/mckeldin-mall.js';
import { applyGrades, ESJ_WEST, ESJ_NORTH } from '../src/grades.js';
import { makeGame, hourAt, semTimeAt, rollChance, rubResult, questView, LUCK, SEMESTER_SECONDS } from '../src/game.js';
import { ITEMS, itemId, LEGACY_OFFERINGS } from '../src/items.js';
import { POOLS, CURSE_QUESTS, TRIVIA_QUEST, RIDDLES, TRIVIA, TRIVIA_N, TRIVIA_PASS, BONUS_PLAN, bonusOn } from '../src/quests.js';
import { makeBuildingLabels, LABELS } from '../src/labels.js';
import fs from 'node:fs';
import { NAMES as FX_NAMES, SURFACES as STEP_SURFACES } from '../src/audio/fx.js';
import { SURFACE, STEP_OF, floorOf, makeSurfaceMap } from '../src/audio/surface.js';
import { LEVEL } from '../src/audio/levels.js';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';

// The menu can be clicked before the first byte arrives. A slow stage can
// move on its own, but only the game can declare the campus ready.
{
  const load = makeLoadProgress();
  assert.equal(load.advance(0), 3);
  const report = load.begin(16);
  const waiting = load.advance(100);
  assert.ok(waiting > 3 && waiting < 16);
  report(0.95);
  const busy = load.advance(50);
  report(0.2);
  assert.ok(load.advance(50) >= busy);
  for (let i = 0; i < 100; i++) assert.ok(load.advance(500) <= 16);
  load.begin(82);
  load.begin(SPAWN_PERCENT);
  let last = load.advance(0);
  for (const ms of [5000, 0, 16, 100, ...Array(100).fill(100)]) {
    const next = load.advance(ms);
    assert.ok(next >= last && next <= last + 1 && next < SPAWN_PERCENT);
    last = next;
  }
  assert.equal(last, SPAWN_PERCENT - 1);
  assert.equal(load.advance(50, true), SPAWN_PERCENT);
  const fast = makeLoadProgress();
  // The whole game finishes while the screen still shows 52%.
  fast.begin(75);
  for (let v = 4; v <= 52; v++) assert.equal(fast.advance(100), v);
  for (let v = 53; v <= SPAWN_PERCENT; v++) {
    assert.equal(fast.advance(10, true), v - 1);
    assert.equal(fast.advance(20, true), v);
  }
}

// A long frame or an unfinished mesh resets the steady-frame count. Slow
// downloads can never keep the controls locked indefinitely.
{
  const spawn = spawnProgress(0);
  let last = SPAWN_PERCENT;
  for (const t of [200, 240, 280, 320, 360, 400, 440, 540, 560, 580, 600, 620, 640]) {
    const next = spawn(t, t === 400);
    assert.ok(next >= last && next <= last + 1 && next < 100);
    last = next;
  }
  assert.equal(spawn(660, false), 99);
  assert.equal(spawn(700, false), 100);
  assert.equal(spawn(820, false), null);
  const stalled = spawnProgress(1000);
  for (let t = 1000; t < 5000; t += 100) assert.ok(stalled(t, true) < 100);
  assert.equal(stalled(5000, true), 100);
}

// The current view wins over the next flyover stop, even when both need
// work. Prefetching must neither show distant detail nor build it twice.
{
  const stream = makeStream(), events = [];
  for (const x of [1000, 0]) stream.add({
    x0: x, x1: x + 50, z0: 0, z1: 50, reach: 220,
    jobs: [() => events.push(`build ${x}`)], show: on => events.push(`${on ? 'show' : 'hide'} ${x}`),
  });
  stream.ahead(1000, 0, 55);
  stream.update(0, 0, 0, 0);
  assert.deepEqual(events, ['build 0', 'show 0']);
  assert.equal(stream.waiting, 1);
  stream.ahead();
  stream.update(0, 0, 0, Infinity);
  assert.equal(stream.waiting, 0);
  assert.equal(events.length, 2);
  stream.ahead(1000, 0, 55);
  stream.update(0, 0, 0, Infinity);
  assert.deepEqual(events.slice(2), ['build 1000']);
  stream.update(1000, 0, 55, 0);
  assert.deepEqual(events.slice(3), ['show 1000', 'hide 0']);
}

// Fast travel loads ahead of movement, with bounded lookahead even for the jetpack.
{
  const stream = makeStream(), predict = travelForecast();
  predict({x:0,z:0}, 1/60, stream);
  predict({x:1,z:0}, 1/60, stream);
  assert.ok(stream.target[0] >= 160 && stream.target[0] < 190);
  predict({x:0,z:0}, 1/60, stream);
  assert.ok(stream.target[0] < 0);
  predict({x:1000,z:100}, 1/60, stream);
  assert.equal(stream.target, null);
  const gpu = name => ({getExtension: () => ({}), getParameter: () => name});
  assert.equal(initialQuality(gpu('Intel UHD Graphics'), {}), 'low');
  assert.equal(initialQuality(gpu('Intel Iris Xe'), {}), 'medium');
  assert.equal(initialQuality(gpu('GeForce RTX'), {}), 'high');
  assert.equal(initialQuality(gpu('GeForce RTX'), {deviceMemory:2}), 'low');
}

// Match Three's smooth normals at shared tile edges, including cutouts and the outer overlap.
{
  const g = { x0:-2, z0:1, step:4, nx:70, nz:72 };
  const height = (x,z) => 10 + Math.sin(x) + x*z/300;
  height.cutouts = [[0,0,20,20]];
  for (const inside of [null, {x0:0,z0:0,x1:20,z1:20}]) {
    const { position, normal, tiles } = meshGrid(sampleGrid(g, height, inside));
    assert.equal(tiles.length,4);
    const indices = tiles.flatMap(t => Array.from(t.indices));
    assert.ok(indices.length < (g.nx-1)*(g.nz-1)*6);
    assert.deepEqual(indices.slice(0,6), [0,70,1,1,70,71]);
    const reference = new THREE.BufferGeometry();
    reference.setAttribute('position', new THREE.BufferAttribute(position,3));
    reference.setIndex(indices); reference.computeVertexNormals();
    assert.deepEqual(normal, reference.attributes.normal.array);
  }
}

// Download failure uses the same primitives, keeping large facade pieces first for mid-distance draws.
{
  const k = new DeferredKit();
  k.box(0.5,0.5,0.5,'#000000',0,0,0).box(6,1,1,'#ffffff',0,2,0);
  const { geometry, middle } = finish(k.build());
  assert.equal(middle,36);
  const a = geometry.attributes, count = a.position.count;
  assert.equal(count,72);
  assert.equal(a.color.getX(0),1);
  const floats = new Float32Array(count*9);
  Object.keys(basic).forEach((key,i) => floats.set(a[key].array, i*count*3));
  const copy = unpackModel(floats.buffer, basic, count);
  for (const key in basic) assert.deepEqual(copy.attributes[key].array, a[key].array);
  assert.throws(() => unpackModel(floats.buffer, basic, count - 3));
}

// Physics is complete before the first model exists and stays unchanged after eviction.
{
  const buildings = [0,1000].map((x,id) => ({ id, p:[x,0,x+10,0,x+10,10,x,10].map(v=>v*10), b:100, lo:100, h:100 }));
  const reference = buildBuildings({buildings},new THREE.Scene(),new Set());
  const B = buildBuildings({buildings},new THREE.Scene(),new Set(),{jobs:{}});
  const update = (x, ahead) => B.updateVisibility(x,0,1200,ahead,Infinity);
  assert.deepEqual(B.collide,reference.collide);
  const [one,two] = B.stream.cells;
  update(0); update(0);
  assert.ok(one.mesh.visible && !one.proxied && two.proxied && !two.mesh);
  update(0,[1000,0]); update(0);
  assert.ok(two.proxied && !two.mesh);
  update(1000); update(1000);
  assert.ok(two.mesh.visible && !one.mesh && one.proxied);
  assert.deepEqual(B.collide,reference.collide);
}

// Old profiles fill new slots with defaults. Every style can be equipped,
// including after a shuffle, without orphaning a joint or accumulating pieces.
{
  const old = { skin:3, hair:1, hairStyle:2, top:4, bottom:0 };
  const ch = makeCharacter();
  ch.applyLook(cleanLook(old));
  assert.deepEqual(ch.look,{...DEFAULT_LOOK,...old});
  const last = randomLook(() => .9999);
  for (const [key,options] of Object.entries(LOOKS)) {
    assert.equal(last[key],key === 'preset' ? 0 : options.length-1);
    assert.equal(cleanLook({...old,[key]:options.length}),null);
    for (let i=0;i<options.length;i++) ch.applyLook({...last,[key]:i});
  }
  assert.equal(storedLook({...old,bag:3,skin:11}).bag,1);
  assert.equal(LOOKS.skin[storedLook({...old,bag:1,skin:11}).skin],'#58362d');
  assert.equal(storedLook({...old,bag:1,preset:0}).bag,1);
  assert.equal(SKIN_ORDER.length,11);
  for (const key of ['top','bottom','shoes','pack']) {
    assert.equal(LOOKS[key].length,24,'two rows of '+key);
    assert.deepEqual([...SWATCH_ORDER[key]].sort((a,b)=>a-b),[...LOOKS[key].keys()],'every colour shown once');
  }
  let prev = Infinity;
  for (const i of SKIN_ORDER) {
    const {r,g,b} = new THREE.Color(LOOKS.skin[i]);
    const y = r*.2126+g*.7152+b*.0722;
    assert.ok(y<prev,'skin swatches go from light to dark');
    prev = y;
  }
  ch.applyLook({...DEFAULT_LOOK,hairStyle:LOOKS.hairStyle.indexOf('Buzz cut')});
  ch.root.updateMatrixWorld();
  const ray = new THREE.Raycaster(), dir = new THREE.Vector3();
  for (let i=0;i<32;i++) {
    const a = Math.PI*i/16;
    dir.set(Math.cos(a),0,Math.sin(a));
    for (const h of [.092,.12,.146,.159]) {
      ray.set(new THREE.Vector3(dir.x,1.62+h,dir.z),dir.clone().negate());
      assert.equal(ray.intersectObjects(ch.head.children)[0].object,ch.head.children[1],'buzz cut covers scalp');
    }
  }
  ch.applyLook(DEFAULT_LOOK);
  assert.equal(ch.head.children.length,2);
  assert.equal(ch.kneeL.children.length,2);
  ch.dispose();
  assert.equal(ch.head.children.length,0);
}
{
  const h = () => 0, {ch,V} = makePlayer(new THREE.Scene(),makeCollision(h),h);
  const p = new THREE.Vector3();
  const grip = (y,z) => {
    for (const {s,elbow} of ch.limbs) {
      elbow.localToWorld(p.set(0,-.30,0));
      assert.ok(p.distanceTo(new THREE.Vector3(s*.244,y,z)) < .015,'hand on grip');
    }
  };
  poseScooter(ch,V.scooter,8,1,.12);
  grip(1.21,.425);
  for (const {foot} of ch.limbs) assert.ok(Math.abs(foot.getWorldPosition(p).y-.253)<.01);
  for (let i=0;i<16;i++) {
    const phase = i*Math.PI/8;
    poseBike(ch,V.bike,phase,.75,.5,.05);
    grip(1.09,.37);
    for (const {s,foot} of ch.limbs) {
      const pedal = V.bike.cranks.localToWorld(new THREE.Vector3(s*.135,.0,s*.135));
      foot.localToWorld(p.set(0,-.09,.048));
      assert.ok(p.distanceTo(pedal)<.04,'shoe follows the crank');
    }
  }
  poseSkate(ch,.36,.5,true,1);
  assert.ok(ch.footR.getWorldPosition(p).x>.18,'pushing foot clears board');
  assert.ok(Math.abs(ch.footL.getWorldPosition(p).y-.21)<.01,'front foot stays on board');
  // one push: smooth, never through the pavement, planted while it drives, and back where it began
  {
    const at = u => { poseSkate(ch,u,0,true,0); ch.root.updateMatrixWorld(); return ch.limbs.map(l => l.foot.getWorldPosition(new THREE.Vector3())); };
    const rest = at(0); let prev = rest;
    for (let i=1;i<=100;i++) {
      const now = at(i/100);
      assert.ok(now[1].distanceTo(prev[1])<.06,'push is continuous at '+i);
      assert.ok(now[1].y>.08,'foot stays above the pavement at '+i);
      assert.ok(Math.abs(now[0].y-.21)<.015,'front foot rides the deck at '+i);
      if (i>=21 && i<=28) assert.ok(now[1].y<.11,'heel down for the drive at '+i);
      prev = now;
    }
    assert.ok(prev[1].distanceTo(rest[1])<.001);
    // Same backward sweep in half the phase span, then a longer airborne recovery.
    for (const [phase,z] of [[.205,.12],[.28,-.1],[.345,-.34],[.4,-.45]])
      assert.ok(Math.abs(at(phase)[1].z-z)<.001, 'double-speed ground stroke at '+phase);
    assert.ok(at(.59)[1].y>.34,'heel rises after the drive');
  }
  // mid-trick the knees stick out sideways, where the camera behind can see them
  poseSkate(ch,0,0,false,0,V.skate,1,.5);
  ch.root.updateMatrixWorld();
  for (const {knee,leg,foot} of ch.limbs) {
    const hip = leg.getWorldPosition(new THREE.Vector3()), ankle = foot.getWorldPosition(new THREE.Vector3());
    assert.ok(knee.getWorldPosition(p).x-(hip.x+ankle.x)/2>.2,'bent knee visible from behind');
    assert.ok(Math.abs(ankle.x)<.01 && ankle.y>.4,'feet tucked over the board');
    const toes = new THREE.Vector3(0,0,1).applyQuaternion(foot.getWorldQuaternion(new THREE.Quaternion()));
    const bent = knee.getWorldPosition(new THREE.Vector3()).sub(hip.add(ankle).multiplyScalar(.5));
    assert.ok((toes.x*bent.x+toes.z*bent.z)/Math.hypot(toes.x,toes.z)/Math.hypot(bent.x,bent.z)>.85,'toes follow the knees');
  }
  poseFlight(ch,1,12,1,6);
  assert.equal(ch.bag.visible,false);
  poseFall(ch,'fly',1);
  assert.ok(ch.kneeR.rotation.x>0 && ch.bag.visible);
  poseWalk(ch,1,0,0);
  assert.ok(Math.abs(ch.footR.getWorldPosition(p).y-.09)<.001,'feet return to ground');
  for (const speed of [1.4,3,5.4]) for (let i=0;i<32;i++) {
    poseWalk(ch,Math.PI*i/16,speed,i/32);
    assert.ok(Math.abs(ch.body.rotation.y)<.05 && Math.abs(ch.body.rotation.z)<.01,'steady walking and running');
    ch.root.updateMatrixWorld();
    for (const {foot} of ch.limbs) {
      assert.ok(Math.abs(foot.rotation.x)<.22,'the shoe stays on the shin');
      assert.ok(Math.min(...[-.095,.191].map(z => foot.localToWorld(p.set(0,-.09,z)).y))>-.01,'and out of the ground');
    }
  }
  poseWalk(ch,1,0,0); poseSit(ch);
  for (const {foot} of ch.limbs) assert.equal(foot.rotation.x,0,'sitting: both shoes square to their shins');
  for (let i=1;i<=TRICKS.length;i++) {
    poseSkate(ch,0,0,false,0,V.skate,i,.3);
    assert.ok(Math.abs(V.skate.rotation.y)+Math.abs(V.skate.rotation.z)>1);
    poseSkate(ch,0,0,false,0,V.skate,i,1);
    assert.ok(p.set(0,1,0).applyQuaternion(V.skate.quaternion).y>.999,'deck upright at catch');
  }
}
{ // a feedback report's spot survives the trip to the database and back
  const at = { x: -123.456, y: 9.25, z: 80.1, facing: 1.5, yaw: 9, pitch: -.2, fov: 55, hour: 13.5, ride: 'bike', room: '' }, back = readSpot(spotText(at));
  assert.ok(Math.abs(Math.sin(back.yaw-at.yaw))<1e-3 && Math.abs(back.yaw)<=Math.PI);
  assert.deepEqual({...back,yaw:at.yaw},at);
  for (const bad of [null,'','1,2','a,9,80,1.5,2.7,-.2,55,13.5,bike,','1,9,80,1.5,2.7,-.2,55,13.5,car,']) assert.equal(readSpot(bad),null);
}
{
  const h = () => 0, player = makePlayer(new THREE.Scene(),makeCollision(h),h);
  player.setMode('skate');
  const { ch, st } = player;
  const foot = joint => joint.getWorldPosition(new THREE.Vector3()).sub(st.pos);
  let last, down = false;
  const contacts = [], heel = new THREE.Vector3(), toe = new THREE.Vector3();
  for (let i = 0; i < 180; i++) {
    player.update(1/60,{push:i===0, throttle:true},0);
    const back = foot(ch.footR);
    if (i > 10) {
      assert.ok(Math.abs(ch.body.rotation.y) < .01 && back.x > .19, 'face ahead with the pushing leg outside the board');
      assert.ok(Math.abs(foot(ch.footL).y - .21) < .005, 'support foot stays on the board');
      assert.ok(last.distanceTo(back) < .08, 'smooth swing through the loop');
    }
    const sole = Math.min(ch.footR.localToWorld(heel.set(0,-.09,-.095)).y, ch.footR.localToWorld(toe.set(0,-.09,.191)).y);
    const planted = sole - st.pos.y < .00001;
    if (planted && !down) contacts.push(i);
    if (!planted && down) assert.ok(Math.abs((i - contacts.at(-1))/60 - .211) < 1/60, 'ground contact lasts half as long');
    down = planted;
    last = back;
  }
  assert.equal(contacts.length,4);
  for (let i = 1; i < contacts.length; i++)
    assert.ok(Math.abs((contacts[i] - contacts[i-1])/60 - .72) < 1/60, 'push cadence stays at 0.72 seconds');
  for (let i = 0; i < 50; i++) player.update(1/60,{},0);
  assert.ok(!st.kick && ch.body.rotation.y > 1 && foot(ch.footR).distanceTo(new THREE.Vector3(.02,.21,-.228)) < .005, 'release returns to sideways coasting');
  assert.equal(interpolateKick(0,0,.5),0,'remote coasting stays still');
  const mid = interpolateKick(.79,.18,.5);
  assert.ok(mid > .78 || mid < .19, 'remote push wraps through the swing, not backwards through the drive');
  assert.ok(interpolateKick(.9,0,.5) > .9, 'remote release finishes turning');
}
{
  const h = () => 0, player = makePlayer(new THREE.Scene(),makeCollision(h),h);
  player.setMode('skate');
  player.update(1/60,{jump:true},0);
  const {st,V} = player, id = st.trick;
  assert.ok(TRICKS[id-1]);
  for (let i=0;i<12;i++) player.update(1/60,{jump:true},0);
  assert.equal(st.trick,id,'same trick throughout jump');
  assert.ok(st.trickT>0 && st.trickT<1);
  for (let i=0;i<30;i++) player.update(1/60,{},0);
  assert.ok(st.onGround && !st.trick && V.skate.quaternion.w===1,'land level');
  player.update(1/60,{jump:true},0);
  player.setMode('walk');
  assert.equal(st.trick,0,'dismount cancels trick');
}

// Fresh games deal the first semester during construction, after all event state is ready.
{
  const scene = new THREE.Scene(), height = () => 0, col = makeCollision(height);
  const game = makeGame({
    world: { landmarks: {}, buildings: [], places: [] }, lm: { interact: [], testudos: [], stands: {} },
    scene, col, height, player: makePlayer(scene, col, height), props: {},
    ui: { setAttend() {}, toast() {} },
  });
  assert.equal(game.S.quests.length, 3, 'a new game opens with three fall quests');
  // every later semester: 3 or 4 quests, starred ones first, fillers only once the new quests run out
  const ui = new Proxy({}, { get: () => () => {} });
  for (let k = 0; k < 40; k++) {
    const g = makeGame({ world: { landmarks: {}, buildings: [], places: [] }, lm: { interact: [], testudos: [], stands: {} }, scene, col, height, player: makePlayer(scene, col, height), props: {}, ui });
    for (let sem = 1; sem < 8; sem++) {
      for (const q of g.S.quests) q.done = true;
      g.debug.complete();
      const S = g.S; assert.equal(S.sem, sem, 'the semester moved on');
      const dealt = S.quests.filter((q) => !q.event && !q.curse && q.id !== TRIVIA_QUEST.id);
      assert.equal(S.quests.filter((q) => !q.event && !q.curse).length, sem % 2 ? 4 : 3, `solo semester ${sem} size`);
      const left = POOLS[Math.floor(sem / 2)].filter((q) => !S.used.includes(q.id) && (sem % 2 === 0 || !q.fallOnly));
      if (dealt.some((q) => !q.star)) assert.deepEqual(left.filter((q) => q.star).map((q) => q.id), [], `solo semester ${sem}: a starred quest was skipped`);
      if (dealt.some((q) => q.filler)) assert.deepEqual(left.filter((q) => !q.filler).map((q) => q.id), [], `solo semester ${sem}: a filler before the new quests ran out`);
    }
  }
}

// The Circle of Failure curses feet on the seal only: flying or jumping over it doesn't count
{
  const scene = new THREE.Scene(), height = () => 0, col = makeCollision(height);
  const lm = { interact: [], doors: [], testudos: [], stands: {}, circle: { x: 0, z: 0, y: 0, r: 5.2 } };
  const player = makePlayer(scene, col, height), toasts = [];
  const ui = new Proxy({ toast: (t, b) => toasts.push(`${t}: ${b}`) }, { get: (t, k) => (k in t ? t[k] : () => {}) });
  const game = makeGame({ world: { landmarks: {}, places: [], buildings: [] }, lm, scene, col, height, player, props: { scooters: [], bikes: [] }, ui });
  const at = (x, y, z) => { player.st.pos.set(x, y, z); game.update(0.3, true); }; // (the checks run every 0.25 s)
  at(0, 30, 0);
  assert.ok(!toasts.some((t) => /Circle|chill/.test(t)), `flying 30 m over it: nothing (${toasts})`);
  at(0, 2, 0.5);
  assert.ok(!toasts.some((t) => /stepped in/.test(t)), 'jumping over the middle: no curse');
  at(0, 0, 0.5);
  assert.ok(toasts.some((t) => /stepped in the Circle/.test(t)), `feet on the seal: cursed (${toasts})`);
}
// Only the black seal curses; the Circle dare is a lap that stays off the brick roundel you can see
{
  const scene = new THREE.Scene(), height = () => 0, col = makeCollision(height);
  const lm = { interact: [], doors: [], testudos: [], stands: {}, circle: { x: 0, z: 0, y: 0, r: 5.2 } };
  const player = makePlayer(scene, col, height), toasts = [];
  const ui = new Proxy({ toast: (t, b) => toasts.push(`${t}: ${b}`) }, { get: (t, k) => (k in t ? t[k] : () => {}) });
  const game = makeGame({ world: { landmarks: {}, places: [], buildings: [] }, lm, scene, col, height, player, props: { scooters: [], bikes: [] }, ui });
  const at = (x, z) => { player.st.pos.set(x, 0, z); game.update(0.3, true); };
  const dq = game.debug.quest('f-dare'); game.S.quests = [dq, { id: 'other', kind: 'visit', at: 'nowhere', title: 'other' }];
  at(1.2, 0); at(3, 0); at(5, 0); at(8, 0);
  assert.ok(!toasts.some((t) => /stepped in|chill|curse/i.test(t)) && game.S.cursed === 0, `on the bricks next to the seal: no curse (${toasts})`);
  for (let i = 0; i <= 62; i++) { const a = (i / 60) * 2 * Math.PI; at(6.5 * Math.cos(a), 6.5 * Math.sin(a)); }
  assert.ok(dq.done, `a lap just off the bricks completes the dare (${toasts})`);
  assert.equal(game.S.cursed, 0);
}
{ // stepping on the bricks during the lap fails the dare (no curse)
  const scene = new THREE.Scene(), height = () => 0, col = makeCollision(height);
  const lm = { interact: [], doors: [], testudos: [], stands: {}, circle: { x: 0, z: 0, y: 0, r: 5.2 } };
  const player = makePlayer(scene, col, height), toasts = [];
  const ui = new Proxy({ toast: (t, b) => toasts.push(`${t}: ${b}`) }, { get: (t, k) => (k in t ? t[k] : () => {}) });
  const game = makeGame({ world: { landmarks: {}, places: [], buildings: [] }, lm, scene, col, height, player, props: { scooters: [], bikes: [] }, ui });
  const at = (x, z) => { player.st.pos.set(x, 0, z); game.update(0.3, true); };
  const dq = game.debug.quest('f-dare'); game.S.quests = [dq, { id: 'other', kind: 'visit', at: 'nowhere', title: 'other' }];
  for (let i = 0; i <= 60; i++) { const a = (i / 60) * 2 * Math.PI, r = i === 30 ? 4 : 6.5; at(r * Math.cos(a), r * Math.sin(a)); }
  assert.ok(!dq.done && toasts.some((t) => /Dare failed/.test(t)), `a step on the bricks fails the lap (${toasts})`);
  assert.equal(game.S.cursed, 0);
}

// The Diamondback crossword: the clue is stacked at McKeldin's doors (a full bag can't block it); near the answer the
// map star goes to the door; walking up to a plain building's door or pressing E at a walk-in building's door solves it.
{
  const scene = new THREE.Scene(), height = () => 0, col = makeCollision(height);
  const box = (x0, z0, x1, z1) => [x0, z0, x1, z0, x1, z1, x0, z1].map((v) => v * 10);
  const iribe = { key: 'iribe', name: 'Iribe Center', x: 100, z: 2, r: 5, door: { y: 0 } }; // doorstep south of its box
  const stamp = { key: 'stamp', name: 'Adele H. Stamp Student Union', x: -100, z: 2, r: 5, room: { def: { short: 'Stamp' } }, door: { y: 0 },
    entrances: [{ x: -100, z: 2, door: { y: 0 } }, { x: -100, z: 42, door: { y: 0 } }] }; // south and north doors
  const lm = { interact: [iribe, stamp], doors: [iribe, stamp], testudos: [], stands: {}, mckeldinDoor: { x: 0, z: -100 } };
  const world = { landmarks: {}, places: [], buildings: [{ n: 'Brendan Iribe Center for Computer Science and Engineering', p: box(80, 4, 120, 40) }, { n: 'Adele H. Stamp Student Union', p: box(-130, 4, -70, 40) }] };
  const player = makePlayer(scene, col, height), toasts = [];
  const ui = new Proxy({ toast: (t, b) => toasts.push(`${t}: ${b}`) }, { get: (t, k) => (k in t ? t[k] : () => {}) });
  const game = makeGame({ world, lm, scene, col, height, player, props: { scooters: [], bikes: [] }, ui });
  let entered = null;
  game.attach({ rooms: { enter: (key) => { entered = key; return { def: {}, name: key, door: stamp }; }, at: () => null, tick() {}, leave() {}, current: null } });
  const tick = () => { for (let i = 0; i < 3; i++) game.update(0.3, true); };
  const target = (q) => game.questTargets().find((t) => t.q.id === q.id);
  for (const [key, it] of [['iribe', iribe], ['stamp', stamp]]) {
    game.S.quests = []; game.S.inv = Array(game.S.slots).fill('pen'); // a full bag
    const q = game.debug.quest('f-cross');
    player.teleport(0, -104); tick(); // at McKeldin's doors
    assert.equal(q.prog, 1, `${key}: the clue comes from the stack by the doors, full bag or not`);
    q.steps[1].at = key; // this test's answer
    player.teleport(it.x, -200); tick();
    assert.equal(target(q), undefined, `${key}: no star while you're still solving the riddle`);
    player.teleport(it.x + 25, -30); tick(); // 34 m from the building's south side
    assert.ok(toasts.some((t) => t.startsWith('📰 This is the place')), `${key}: told when you're close`);
    assert.deepEqual([target(q).x, target(q).z], [it.x, 2], `${key}: the star is on the nearest door`);
    player.teleport(it.x, 70); tick(); // round the back: Stamp's north door is nearer, Iribe only has the one
    assert.deepEqual([target(q).x, target(q).z], key === 'stamp' ? [-100, 42] : [100, 2], `${key}: the star follows you to the nearest door E works at`);
    if (key === 'iribe') { player.teleport(100, 1); tick(); } // walking up to the door solves it
    else { player.teleport(-100, 43); tick(); assert.equal(q.done, false, 'a walk-in building waits for E'); game.interact(); assert.equal(entered, 'stamp', 'E at the door goes in'); }
    assert.ok(q.done, `${key}: crossword solved at the door`);
  }
}

// Building name labels: a sphere around every named building, the nearest building's name, seen from the jetpack too.
{
  const box = (x0, z0, x1, z1) => [x0, z0, x1, z0, x1, z1, x0, z1].map((v) => v * 10);
  const L = makeBuildingLabels({ buildings: [
    { n: 'Jull Hall', p: box(0, 0, 20, 20), h: 200, b: 0 }, // 20 m tall
    { n: 'Brendan Iribe Center for Computer Science and Engineering', p: box(40, 0, 80, 40), h: 300, b: 0 },
    { p: box(200, 0, 220, 20), h: 100, b: 0 }, // no name: no label
  ] });
  assert.equal(L.at(10, 0, -10)?.n, 'Jull Hall', 'walking past');
  assert.equal(L.at(10, 30, 10)?.n, 'Jull Hall', 'flying over it on the jetpack');
  assert.equal(L.at(10, 120, 10), null, 'too high to count');
  assert.equal(L.at(60, 0, -15)?.n, 'Iribe Center', 'buildings with a door go by their door name');
  assert.equal(L.at(210, 0, -5), null, 'an unnamed building has no label');
  L.reset();
  assert.equal(L.at(28, 0, 10)?.n, 'Jull Hall', 'in both spheres: the nearer outline wins');
  assert.equal(L.at(31, 0, 10)?.n, 'Jull Hall', 'just past halfway: the label holds (no flicker)');
  assert.equal(L.at(36, 0, 10)?.n, 'Iribe Center', 'clearly nearer the other one: it switches');
  // the real campus: every named building is labelled from beside it, and a lookup is cheap
  const world = JSON.parse(gunzipSync(readFileSync(new URL('../data/world.json.gz', import.meta.url))));
  const R = makeBuildingLabels(world);
  assert.ok(R.list.length > 400, `${R.list.length} named buildings`);
  let miss = 0;
  for (const s of R.list) { R.reset(); const [x, z] = s.r[0], k = 2 / (Math.hypot(x - s.cx, z - s.cz) || 1); if (!R.at(x + (x - s.cx) * k, s.top - 1, z + (z - s.cz) * k)) miss++; }
  assert.equal(miss, 0, 'every named building has a label 2 m outside a corner');
  const t0 = performance.now();
  for (let i = 0; i < 4000; i++) R.at(Math.sin(i) * 600, 5, Math.cos(i * 1.3) * 600);
  assert.ok(performance.now() - t0 < 400, `4000 lookups took ${(performance.now() - t0).toFixed(0)} ms`);
  assert.ok(LABELS.MARGIN > 0);
}

// The maps and nearby exclamation marks follow the live step, including its floor and moving NPC.
{
  const scene = new THREE.Scene(), height = () => 0, col = makeCollision(height);
  const clarice = { key: 'clarice', name: 'The Clarice', x: 100, z: 40 };
  const player = makePlayer(scene, col, height), lm = { interact: [clarice], testudos: [], stands: {} };
  const game = makeGame({ world: { landmarks: {}, buildings: [], places: [] }, lm, scene, col, height, player,
    props: {}, ui: { setAttend() {}, toast() {} } });
  const room = { key: 'stamp', y0: 400, spots: [{ role: 'dairy', x: 12, z: 14 }] };
  const guide = { x: 5, z: 6 };
  game.attach({ rooms: { at: () => room }, tour: { guide } });
  const classQuest = game.debug.event('am8');
  assert.equal(classQuest.title, 'Bonus · 8 AM Survival: get to Clarice in your pajamas');
  const crossword = game.debug.quest('f-cross'), dairy = game.debug.quest('s-dairy'), tour = game.debug.quest('f-tour');
  game.S.quests = [crossword, dairy, tour];
  crossword.prog = 1;
  crossword.steps[1].at = 'clarice';
  const positions = () => game.questTargets().map(({ x, y, z }) => [x, y, z]);
  assert.deepEqual(positions(), [[12, 400, 14], [5, 0, 6]]);
  player.teleport(100, 60);
  assert.deepEqual(positions(), [[100, 0, 40], [12, 400, 14], [5, 0, 6]]);
  crossword.done = true;
  guide.x = 20;
  assert.deepEqual(positions(), [[12, 400, 14], [20, 0, 6]]);
}

// A high interior must not hide a lower floor, a plaza landing, or the terrain beneath both.
{
  const col = makeCollision(() => 2);
  for (const level of [7, 400, 392]) col.addSurface({ bb: [-4,-4,4,4], at: () => level });
  for (const feet of [2, 7, 392, 400]) assert.equal(col.groundAt(0, 0, feet), feet);
  assert.equal(col.surfaceAt(0, 0), 400);
}

// Exercise the same movement -> impact -> dismount sequence as the game loop.
for (const mode of ['walk', 'skate', 'scooter', 'bike', 'jetpack']) {
  const height = () => 0, col = makeCollision(height), player = makePlayer(new THREE.Scene(), col, height);
  col.addCrashProp(0, 0, 0.18, 0, 5);
  const st = player.st;
  player.setMode(mode);
  player.teleport(0, mode === 'jetpack' ? -1.1 : -0.68, 0);
  st.speed = mode === 'walk' ? 16 : 12; // on foot: still over FOOT_CRASH_SPEED after a frame of slowing to a run
  if (mode === 'jetpack') { player.liftoff(); st.pos.y = 2; st.dashZ = 52; }
  let parked = 0, oofs = 0;
  const bumps = makeBumps({ player, col, height, npcs: { near: () => [] }, traffic: { cars: [] },
    game: { park() { parked++; } }, say() { oofs++; } });
  const step = () => bumps.update(player.update(0.05, { f: true, run: true }, 0).propHit);
  step();
  assert.equal(st.rag?.crashMode, mode, mode + ' ragdolls after a fast pole impact');
  assert.ok(st.pos.z < 0 && st.knockZ < 0, mode + ' rebounds on the entry side');
  while (st.rag && st.time < 10) step();
  assert.ok(!st.rag && parked === 1 && oofs === 1, mode + ' recovers from a single crash');
}
{ // on foot, a huss sprint into a pole or bench (under FOOT_CRASH_SPEED) just stops you
  const height = () => 0, col = makeCollision(height), player = makePlayer(new THREE.Scene(), col, height);
  col.addCrashProp(0, 0, 0.18, 0, 5);
  const st = player.st;
  player.setMode('walk'); player.teleport(0, -0.68, 0); st.speed = 6.5;
  let oofs = 0;
  const bumps = makeBumps({ player, col, height, npcs: { near: () => [] }, traffic: { cars: [] }, game: { park() {} }, say() { oofs++; } });
  for (let i = 0; i < 20; i++) bumps.update(player.update(0.05, { f: true, run: true }, 0).propHit);
  assert.ok(!st.rag && oofs === 0, 'sprinting into a pole on foot does not ragdoll');
  assert.ok(st.pos.z < 0, 'the pole still blocks you on foot');
}
{
  const col = makeCollision(() => 0);
  col.addCrashProp(0, 0, 0.3, 0, 0.9);
  const hit = (x, y, z, endZ) => col.propImpact(x, y, z, { x, y, z: endZ }, 0.4, 0.05);
  assert.equal(hit(0, 0, -0.8, -0.6), null, 'slow contact stays solid without a crash');
  assert.equal(hit(0.69, 0, -0.2, 0.4), null, 'a fast grazing touch does not ragdoll');
  assert.equal(hit(0, 1.1, -1, 1), null, 'an ollie above the bench clears it');
  assert.ok(hit(0, 0, -1, 1), 'crossing an entire bench hits its near side');
  col.addCircle(5, 0, 0.3);
  assert.equal(hit(5, 0, -1, 1), null, 'other props retain their existing collision behavior');
}

// A single R keydown starts a boost. Only the held state is supplied on later frames.
for (const mode of ['walk', 'skate', 'bike', 'scooter', 'jetpack']) {
  const height = () => 0;
  const player = makePlayer(new THREE.Scene(), makeCollision(height), height);
  player.setMode(mode);
  if (mode === 'jetpack') player.liftoff();
  const state = player.st, input = { f: mode === 'walk', jump: mode === 'jetpack', push: true, throttle: true };
  const update = () => player.update(1 / 60, input, 0);
  const speed = () => state.speed + Math.hypot(state.dashX, state.dashZ);
  if (mode === 'walk') {
    player.update(1 / 60, { throttle: true }, 0);
    assert.equal(state.pushN, 0, 'holding R on foot waits for movement');
  }
  update();
  const first = speed();
  assert.ok(first > 0, mode + ' responds immediately');
  input.push = false;
  for (let i = 1; i < 120; i++) {
    const { phase, pushT, pushN } = state;
    update();
    if (mode === 'walk' && state.speed > 3.5) {
      const steps = Math.floor(state.phase / Math.PI + 0.5) - Math.floor(phase / Math.PI + 0.5);
      assert.equal(state.pushN - pushN, steps, 'one Huss per running footfall');
    }
    if (mode === 'skate') {
      assert.equal(state.pushN - pushN, Number(pushT > 0.5 && state.pushT <= 0.5), 'one Huss at kick contact');
    }
  }
  const held = speed(), strokes = state.pushN;
  assert.ok(held > first, mode + ' gains speed while held');
  if (mode === 'jetpack') {
    assert.equal(state.boomN, 4, 'held booms respect the half-second cooldown');
    assert.equal(strokes, 0, 'holding jetpack boost produces no Huss text');
  } else if (mode === 'scooter') {
    assert.equal(strokes, 0, 'holding the throttle produces no Huss text');
  } else if (mode === 'bike') assert.equal(strokes, 14, 'bike retains its pedal cadence');
  else assert.equal(strokes, mode === 'walk' ? 7 : 5, mode + ' retains its two-second Huss count');
  input.throttle = false;
  for (let i = 0; i < 60; i++) update();
  assert.ok(speed() < held, mode + ' slows after release');
  const coasting = speed();
  input.push = true;
  update();
  if (mode === 'scooter') {
    assert.ok(speed() > coasting, 'a short tap still throttles the scooter');
    assert.equal(state.pushN, 0, 'tapping the throttle produces no Huss text');
  } else if (mode === 'jetpack') {
    assert.equal(state.boomN, 5, 'a short tap still fires a jetpack boom');
    assert.equal(state.pushN, 0, 'tapping jetpack boost produces no Huss text');
  } else if (mode === 'bike') assert.equal(state.pushN, strokes + 1, 'bike responds to a short tap');
  else assert.ok(speed() > coasting, mode + ' still accelerates on a short tap');
}

// Holding R sustains top speed between strokes at any frame rate; releasing it stops the Huss.
for (const fps of [30, 60, 120]) {
  for (const mode of ['walk', 'skate', 'bike']) {
    const height = () => 0, p = makePlayer(new THREE.Scene(), makeCollision(height), height);
    p.setMode(mode);
    const move = { f: true, throttle: true };
    const advance = (frames) => { for (let i = 0; i < frames; i++) p.update(1 / fps, move, 0); };
    advance(1);
    advance(3 * fps);
    const cap = (MODES[mode].huss || MODES[mode].push).cap;
    let fastFrames = 0;
    for (let i = 0; i < fps; i++) {
      if (p.update(1 / fps, move, 0).realSpeed >= 0.9 * cap) fastFrames++;
    }
    assert.ok(fastFrames > 0.9 * fps, mode + ' sustains top speed between strokes');
    move.throttle = false;
    const before = p.st.pushN;
    advance(fps);
    advance(3 * fps);
    if (mode === 'walk') {
      const after = p.st.pushN;
      assert.ok(after - before < 5, 'only the last running steps may give feedback');
      advance(fps);
      assert.equal(p.st.pushN, after, 'ordinary walking produces no Huss');
    }
  }
}

// With the rider and orbit fixed, changing the shake phase must leave a skateboard or bike camera still.
for (const [mode, speed] of [['bike', 17], ['skate', 15]]) {
  const height = () => 0, player = makePlayer(new THREE.Scene(), makeCollision(height), height);
  const camera = new THREE.PerspectiveCamera(55, 1.6, 0.3, 9000);
  function cameraMoves() {
    player.st.shake = 1;
    player.updateCamera(camera, 0);
    camera.updateMatrix();
    const pose = camera.matrix.clone();
    player.st.time += 0.1;
    player.updateCamera(camera, 0);
    camera.updateMatrix();
    return !camera.matrix.equals(pose);
  }
  player.cam.speed = speed;
  player.setMode(mode);
  assert.ok(!cameraMoves(), mode + ' speed and impacts do not shake the camera');
  player.crash(4, 5, 0);
  assert.ok(!cameraMoves(), 'a ' + mode + ' fall keeps the camera steady after dismount');
}

// The camera must stay in the courtyard even when the player swings it straight into a wall.
{
  const height = () => 0, col = makeCollision(height);
  col.addSolid({ ring: [[-8, -8], [0, -8], [0, 8], [-8, 8]], base: 0, bottomY: -1, top: 12 });
  const p = makePlayer(new THREE.Scene(), col, height), camera = new THREE.PerspectiveCamera(55, 1.6, 0.3, 9000);
  p.teleport(0.4, 0);
  p.cam.yaw = Math.PI / 2;
  p.updateCamera(camera, 1 / 60);
  assert.ok(camera.position.x > 0, 'the first frame after turning must remain outside the wall');
  for (let i = 0; i < 60; i++) p.updateCamera(camera, 1 / 60);
  assert.ok(camera.position.x > 0, 'the close camera must also settle outside');
  p.cam.yaw += Math.PI;
  const compressed = p.cam.cur;
  p.updateCamera(camera, 1 / 60);
  assert.ok(p.cam.cur > compressed && p.cam.cur < 2, 'the camera eases back out when the wall clears');
}

// Chunk visibility follows the nearest wall, including after a teleport or a quality change.
{
  const hall = { id: 1, b: 0, lo: 0, h: 80, rs: 'flat', p: [0, 0, 2000, 0, 2000, 200, 0, 200] };
  const campus = buildBuildings({ buildings: [hall] }, new THREE.Scene(), new Set());
  const mesh = campus.group.children[0];
  campus.updateVisibility(2000, 0, 100);
  assert.equal(mesh.visible, false);
  campus.updateVisibility(275, 0, 100);
  assert.equal(mesh.visible, true, 'long wing returns as soon as its wall comes into view');
  campus.updateVisibility(275, 0, 10);
  assert.equal(mesh.visible, false, 'a range change takes effect while stationary');
  assert.equal(campus.collide.length, 1, 'distance culling preserves the collision footprint');
}

// McKeldin Mall's walks: one connected network, level with the paving it meets, furniture clear of it.
{
  const plan = await import('../src/mall-plan.js');
  const bytes = gunzipSync(readFileSync(new URL('../data/terrain.bin.gz', import.meta.url)));
  const terrain = parseTerrain(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)), height = makeHeight(terrain);
  const world = JSON.parse(gunzipSync(readFileSync(new URL('../data/world.json.gz', import.meta.url))));
  applyGrades(height, terrain, world);
  // McKeldin: both through walks and all eight breaks in the planting strip
  // stay at the same elevation, including where concrete changes to brick.
  const { buildMall } = await import('../src/mall.js');
  const { LIBRARY: lib, BEDS, PLANTERS, paving, RAISE } = plan;
  const col = makeCollision(height), mall = buildMall({ height, col, scene: new THREE.Scene() });
  const clear = (x, z) => {
    assert.ok(paving(x, z).d <= 1e-6, `gap at ${x}, ${z}`);
    assert.ok(Math.abs(height(x, z) + RAISE - lib.level) < 1e-5, 'level ground under the paving');
    assert.ok(Math.abs(mall.topAt(x, z) - lib.level) < 1e-5, 'level mesh');
    const pos = new THREE.Vector3(x, col.groundAt(x, z, lib.level), z);
    col.resolve(pos, .32);
    assert.ok(Math.abs(pos.y - lib.level) + Math.abs(pos.x - x) + Math.abs(pos.z - z) < 1e-5, `obstruction at ${x}, ${z}`);
  };
  for (const x of [lib.west, lib.east]) for (const offset of [-.9, 0, .9])
    for (let z = BEDS[0].z0; z <= BEDS.at(-1).z1; z += .2) clear(x + offset, z);
  for (const z of [-49, -30, -12.6, -2.75, 7.85, 16.9, 32.5, 53.6])
    for (let x = lib.west; x <= lib.east; x += .2) clear(x, z);
  assert.equal(BEDS.length, 6);
  assert.equal(PLANTERS.length, 2);
  for (const bed of [...BEDS, ...PLANTERS]) {
    for (let i = 0; i <= 10; i++) for (let j = 0; j <= 40; j++) {
      const x = bed.x0 + .01 + (bed.x1 - bed.x0 - .02) * i / 10;
      const z = bed.z0 + .01 + (bed.z1 - bed.z0 - .02) * j / 40;
      const p = paving(x, z);
      assert.ok(BEDS.includes(bed) ? p.d > 0 : p.brick < 0, `library planting strip at ${x}, ${z}`);
    }
  }
  const { MCK_ID, mckeldinShape, mckTerrace, buildMcKeldin } = await import('../src/mckeldin.js');
  const library = world.buildings.find(b => b.id === MCK_ID);
  mckeldinShape(decodeRing(library.p), library.b / 100);
  const { zc, head, landing, face, foot, half, wing, outer, middle, lower, lawn, rise } = mckTerrace();
  // Pavers and signs draw on a canvas: a stand-in is enough here.
  globalThis.document ??= { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {}, setTransform() {}, measureText: () => ({ width: 10 }) }) }) };
  buildMcKeldin({ height, col, scene: new THREE.Scene() });
  const walker = makePlayer(new THREE.Scene(), col, height);
  walker.teleport((landing + face) / 2, zc);
  assert.equal(walker.st.pos.y, middle, 'spawn on the landing, above the cut bank');
  // Follow the three flights in order, checking every riser across its width.
  function flight(x0, x1, z0, z1, high, low, n, sideways = false) {
    for (let i = 0; i < n; i++) for (let j = 1; j < 20; j++) {
      const t = (i + .01) / n, x = x0 + (x1 - x0) * (sideways ? j/20 : t);
      const z = z0 + (z1 - z0) * (sideways ? t : j/20), y = high - (i + 1) * rise;
      assert.ok(mall.topAt(x, z) - RAISE < y - .01, 'lawn stays below every tread');
      assert.ok(Math.abs(col.groundAt(x, z, y) - y) < .001, `stair height at ${x},${z}`);
      const p = new THREE.Vector3(x, y, z);
      col.resolve(p, .32);
      if (j >= 3 && j <= 17) assert.ok(Math.hypot(p.x - x, p.z - z) < .001, 'clear stairway');
    }
    assert.ok(Math.abs(high - n * rise - low) < .001);
  }
  flight(head, landing, zc - half, zc + half, lib.level, middle, 10);
  for (const s of [-1, 1]) {
    const z = d => zc + s * d;
    flight(landing, face, z(half), z(wing), middle, lower, 5, true);
    flight(face, foot, z(wing), z(outer), lower, lawn, 9);
    const mid = z((wing + outer) / 2);
    assert.ok(col.solidAt(face + .3, z((half + wing)/2)), 'wall beside the side flight');
    assert.ok(!col.solidAt(lib.x1 - .5, z(half + 1.9)), 'no hedge behind the upper bench');
    assert.ok(col.solidAt(landing - 1, mid).top > lib.level, 'hedge inside the pair of retaining walls');
    assert.equal(col.groundAt((landing + face)/2, mid), lower);
    assert.ok(Math.abs(height(foot + .01, mid) - lawn) < .05, 'lower stairs meet the grass');
  }
  // the sidewalk and the stair landing at ESJ meet the front walk at one level, edges in line
  for (let x = ESJ_WEST.west; x <= ESJ_WEST.wallX + ESJ_WEST.apronWidth + 0.01; x += 1) {
    assert.ok(Math.abs(height(x, ESJ_WEST.wallEnd + 0.01) + plan.RAISE - ESJ_WEST.upper) < 1e-3, 'level with ESJ at ' + x);
    assert.ok(plan.paving(x, ESJ_WEST.wallEnd + 0.01).d < 0, 'paved up to ESJ at ' + x);
  }
  for (const [x, inside] of [[ESJ_WEST.west - 0.05, false], [ESJ_WEST.west + 0.05, true], [ESJ_WEST.wallX - 0.05, true], [ESJ_WEST.wallX + 0.05, false]])
    assert.equal(plan.paving(x, -70).d < 0, inside, 'the walk to the sundial keeps the sidewalk\'s edges');
  // no lawn between the sundial's bricks, its ring, the planter and the walks
  for (let a = 0; a < 360; a += 3) for (let r = 0; r < 11.4; r += 0.2) assert.ok(plan.paving(-59.1 + r * Math.cos(a * Math.PI / 180), 0.6 + r * Math.sin(a * Math.PI / 180)).d <= 0.001);
  for (let u = plan.PLAZA.u0; u < plan.PLAZA.u1; u += 0.4) for (const v of [-4.6, -2.4, 0, 2.4, 4.6]) assert.ok(plan.paving(...plan.xzOf(u, v)).d < 0);
  // everyone starts on paving round the brick strip, mirrored across the fountain's axis and clear of each other
  assert.ok(Math.abs(plan.uvOf(...plan.SPAWN.solo)[1]) < 1e-6, 'solo start on the axis');
  assert.equal(plan.SPAWN.friends.length, 8);
  for (const [i, p] of plan.SPAWN.friends.entries()) {
    assert.ok(plan.paving(...p).d < -.4, 'start on paving');
    for (const q of plan.SPAWN.friends.slice(i + 1)) assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.5, 'room between players');
  }
  assert.ok(Math.abs(plan.SPAWN.friends.reduce((n, p) => n + plan.uvOf(...p)[1], 0)) < 1e-6, 'centred on the axis');
  // the brick strip lies square on the fountain's axis
  const strip = plan.PIECES.filter((p) => p.m === 'b' && p.bb[0] > 0 && p.bb[0] < 60).flatMap((p) => p.r.map((q) => plan.uvOf(...q)[1]));
  assert.ok(Math.abs(Math.max(...strip) + Math.min(...strip)) < 1e-6);
  // every walk can be reached from every other (two short lengths carry on past a drive)
  const near = (a, b) => a.bb[0] <= b.bb[2] + 0.01 && b.bb[0] <= a.bb[2] + 0.01 && a.bb[1] <= b.bb[3] + 0.01 && b.bb[1] <= a.bb[3] + 0.01;
  const meet = (a, b) => { let r = a.r; for (let i = 0; i < b.r.length && r.length; i++) r = plan.cutRing(r, b.r[i], b.r[(i + 1) % b.r.length]); return r.length > 0; };
  const seen = new Set([0]), queue = [0];
  while (queue.length) { const i = queue.pop(); plan.PIECES.forEach((p, j) => { if (!seen.has(j) && near(p, plan.PIECES[i]) && meet(p, plan.PIECES[i])) { seen.add(j); queue.push(j); } }); }
  assert.ok(plan.PIECES.length - seen.size <= 3, plan.PIECES.filter((_, j) => !seen.has(j)).map((p) => p.bb.map(Math.round)).join(' / '));
}

// ESJ west: a level sidewalk, then two left turns from the upper doors to the lower ones.
{
  const bytes = gunzipSync(readFileSync(new URL('../data/terrain.bin.gz', import.meta.url)));
  const terrain = parseTerrain(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
  const height = makeHeight(terrain), col = makeCollision(height), doors = [];
  const world = { stadiums: [], areas: [], ways: [{ c: 'f', p: [-532, -924, -464, -1120] }, { c: 'f', p: [-556, -855, -538, -901] }] };
  applyGrades(height, terrain, world);
  assert.deepEqual(world.ways.map(w => w.p), [[-556, -855, -538, -901]]);
  const meshes = [];
  const kit = { box() {}, sphere() {}, add(geometry, color, matrix) {
    const mesh = new THREE.Mesh(geometry);
    if (matrix) mesh.applyMatrix4(matrix);
    mesh.updateMatrixWorld();
    meshes.push(mesh);
  } };
  const lawns = [];
  const lawnKit = { add(...args) { kit.add(...args); lawns.push(meshes.at(-1)); } };
  const signs = [], parts = mallZone[476961971].parts;
  const edge = (dir, part) => pickEdge(llRing(parts[part].ring), dir);
  mallCustom.esjWest({ ...col, THREE, mat, base: 2.36, kit, lawnKit, edge, spec: mallZone[476961971],
    sign(text, dir, opts) { signs.push({ z: edge(dir, opts.part).at(opts.at)[1], y: opts.y + 2.36 }); },
    addDoor(x, z, nx, nz, y, w, floor) { doors.push({ x, z, nx, nz, y, floor }); } });
  const e = ESJ_WEST, lowerDoors = doors.filter(d => d.floor === 'esj-ground');
  const upperDoors = doors.filter(d => d.nx === -1);
  assert.equal(upperDoors.length, 7);
  assert.equal(upperDoors.filter(d => d.z > e.portalNorth).length, 3);
  const center = e.southEdge - e.portalWidth / 2;
  assert.ok(Math.abs(upperDoors[1].z - center) < 1e-6);
  assert.equal(signs.length, 2);
  for (const sign of signs) {
    assert.ok(Math.abs(sign.z - center) < 1e-6, 'lettering centered on the middle double doors');
    assert.ok(sign.y > e.upper + 9.75 && sign.y < parts[1].height + 2.36);
  }
  for (const d of upperDoors) {
    assert.equal(col.groundAt(d.x - 1.8, d.z, e.upper), e.upper);
    for (let step = 0.45; step < 5; step += 0.1) {
      const p = new THREE.Vector3(d.x - step, e.upper, d.z);
      col.resolve(p, 0.38);
      assert.equal(p.x, d.x - step, 'clear approach to each upper entrance');
      assert.equal(p.z, d.z);
    }
  }
  const corner = new THREE.Vector3(e.facade - 1.65, e.upper + 2, e.southEdge - 0.12);
  col.resolve(corner, 0.38);
  assert.ok(corner.x < e.facade - 1.9, 'the last pier meets the guard');
  const exitZ = e.southEdge + e.stairDown1 * e.stairTread + e.stairWidth / 2;
  assert.equal(lowerDoors.length, 2);
  for (const door of lowerDoors) {
    assert.ok(door.z < exitZ && door.z >= e.southEdge && door.nx === 0 && door.nz === 1);
    assert.equal(col.groundAt(door.x, door.z + 1.8, e.lower), e.lower);
  }
  const door = lowerDoors[0];
  const turnX = e.wallX + e.stairInset + e.stairWidth / 2;
  // Sample the diagonal sidewalk and the grass on either side across
  // the upper square. Rendering and walking must agree at every sample.
  const ray = new THREE.Raycaster();
  for (let i = -6; i <= 6; i++) {
    for (const offset of [-1.3, -1.1, 0, 1.1, 1.3]) {
      const x = -46.9 + i + offset * Math.SQRT1_2, z = -145.6 - i + offset * Math.SQRT1_2;
      ray.set(new THREE.Vector3(x, e.upper + 1, z), new THREE.Vector3(0, -1, 0));
      const hit = ray.intersectObjects(meshes)[0];
      assert.ok(hit && Math.abs(hit.point.y - e.upper) < 1e-5, 'flush upper plaza');
      assert.equal(col.groundAt(x, z, e.upper), e.upper);
      assert.equal(lawns.includes(hit.object), Math.abs(offset) > 1.2, 'grass outside the 2.4 m walk');
    }
  }
  ray.set(new THREE.Vector3(-43, e.lower + 1, -102), new THREE.Vector3(0, -1, 0));
  assert.ok(lawns.includes(ray.intersectObjects(meshes)[0].object), 'lower court uses the campus lawn');
  // The sloped bed narrows along the diagonal walk. Both ends of the
  // walk align with the return flight, including at the bottom rail posts.
  const hx = e.wallX + e.apronWidth / 2, hz = e.wallEnd - e.apronDepth;
  const pathX = z => hx + (hz - z) * Math.tan(e.returnAngle);
  const bedStart = exitZ + e.stairWidth / 2;
  for (let z = bedStart + 0.05; z < e.courtEnd - 5; z += 0.5) {
    const edge = pathX(z) - e.returnWidth / (2 * Math.cos(e.returnAngle));
    let previous = e.upper;
    for (let j = 1; j < 20; j++) {
      const x = e.wallX + (edge - e.wallX) * j / 20;
      const y = col.groundAt(x, z);
      ray.set(new THREE.Vector3(x, e.upper, z), new THREE.Vector3(0, -1, 0));
      const hit = ray.intersectObjects(meshes)[0];
      assert.ok(hit && Math.abs(hit.point.y - y) < 1e-4, 'soil matches collision at ' + [x, z]);
      assert.ok(y > e.lower && y < previous, 'bank falls toward path');
      previous = y;
    }
    assert.equal(col.groundAt(pathX(z), z), e.lower);
  }
  for (let z = e.north; z <= e.wallEnd; z += 0.25) {
    for (const x of [e.padWest, e.west - 0.01, e.west, e.west + 0.01, e.wallX - 0.5]) {
      assert.equal(height(x, z), e.upper);
      assert.equal(col.groundAt(x, z, e.upper), e.upper);
    }
  }
  for (let x = e.wallX + 0.5; x <= e.east; x += 0.25) {
    for (const dz of [-0.01, 0, 0.01]) assert.equal(height(x, e.courtEnd + dz), e.lower);
  }
  const player = makePlayer(new THREE.Scene(), col, height), pos = player.st.pos;
  player.teleport(doors[1].x - 1.8, doors[1].z);
  const walk = (axis, target, yaw, direction) => {
    const sign = Math.sign(target - pos[axis]);
    let steps = 0;
    for (let i = 0; i < 900 && sign * (target - pos[axis]) > 0; i++) {
      const y = pos.y;
      player.update(1 / 60, { f: true }, yaw);
      const dy = pos.y - y;
      assert.ok(player.st.onGround && Math.abs(dy) < 0.17, 'no drop or blocked riser at ' + pos.toArray());
      if (Math.abs(dy) > 1e-6) { assert.equal(Math.sign(dy), direction); steps++; }
    }
    assert.ok(Math.abs(pos[axis] - target) < 0.1, 'walk reaches ' + target + ' from ' + pos.toArray());
    return steps;
  };
  walk('x', turnX, -Math.PI / 2, 0);
  assert.equal(walk('z', exitZ, 0, -1), 12);
  assert.equal(walk('x', door.x, Math.PI / 2, -1), 12);
  walk('z', door.z + 1.8, Math.PI, 0);
  assert.equal(pos.y, door.y);
  walk('z', exitZ, 0, 0);
  assert.equal(walk('x', turnX, -Math.PI / 2, 1), 12);
  assert.equal(walk('z', doors[1].z, Math.PI, 1), 12);
  walk('x', e.padWest, -Math.PI / 2, 0);
  // Complete a circuit around the lawn via the return stair.
  player.teleport(-37.6, exitZ);
  const farPath = e.courtEnd - 5;
  walk('z', farPath, 0, 0);
  walk('x', pathX(farPath), -Math.PI / 2, 0);
  assert.equal(walk('z', hz + 1, -e.returnAngle, 1), 24);
  assert.ok(Math.abs(pos.x - pathX(pos.z)) < 0.15);
  assert.equal(pos.y, e.upper);
  assert.equal(walk('z', farPath, Math.PI - e.returnAngle, -1), 24);
  assert.equal(pos.y, e.lower);
  walk('z', exitZ, Math.PI - e.returnAngle, 0);
  walk('x', -37.6, Math.PI / 2, 0);

  // Campus Drive: both pairs must sit outside the recessed glass link.
  // Walk the real collision surfaces in both directions from the sidewalk.
  const north = [], link = llRing(mallZone[476961971].parts[2].ring);
  mallCustom.esjNorth({ ...col, kit, edge: dir => pickEdge(link, dir),
    addDoor(x, z, nx, nz, y, w, floor) { north.push({ x, z, nx, nz, y, floor }); } });
  assert.equal(north.length, 2);
  for (const d of north) {
    assert.equal(d.floor, 'esj-ground');
    assert.equal(d.nz, -1);
    assert.ok(d.z < Math.min(...link.map(p => p[1])) && d.x > 22 && d.x < 31);
    player.teleport(d.x, -164);
    assert.equal(walk('z', d.z - 1.8, 0, -1), ESJ_NORTH.steps);
    assert.equal(pos.y, d.y);
    assert.equal(walk('z', -164, Math.PI, 1), ESJ_NORTH.steps);
  }
  assert.ok(world.areas.some(a => a.t === 'parking' && pip(68, -131, decodeRing(a.p))));
}

// The atrium and brick wing share one continuous west elevation.
{
  const walls = mallZone[476961971].parts.flatMap(part => {
    const ring = llRing(part.ring);
    return ring.map((p, i) => [p, ring[(i + 1) % ring.length]]);
  });
  for (let z = -130; z < -90; z += 0.25) {
    const xs = walls.filter(([[, az], [, bz]]) => (az > z) !== (bz > z))
      .map(([[ax, az], [bx, bz]]) => ax + (bx - ax) * (z - az) / (bz - az));
    assert.ok(Math.abs(Math.min(...xs) - ESJ_WEST.facade) < 0.01, 'west wall flush at ' + z);
  }
  assert.ok(!mallZone[476961971].features.some(f => f.type === 'glassBox' && f.edge === 'W'));
}

// Check clearance with the real sloping ground, including custom columns and stair landings.
{
  const world = JSON.parse(gunzipSync(readFileSync(new URL('../data/world.json.gz', import.meta.url))));
  const bytes = gunzipSync(readFileSync(new URL('../data/terrain.bin.gz', import.meta.url)));
  const height = makeHeight(parseTerrain(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)));
  const col = makeCollision(height), zone = 'north-campus-east';
  const state = { world, height, col, scene: new THREE.Scene(), specs: { customs: { [zone]: northEastCustom } },
    batches: new Map([[0, new Batch()]]), chunkOf: () => 0, collide: [], kits: new Map() };
  for (const id of [23579495, 23545670, 'r2909990_1724', 1499355421]) {
    specBuilding(state, world.buildings.find(b => b.id === id), { zone, spec: northEast[id] });
  }
  state.specs.customs['west-campus'] = westCustom;
  for (const id of [1495484499, 24305857, 26764779]) {
    specBuilding(state, world.buildings.find(b => b.id === id), { zone: 'west-campus', spec: westCampus[id] });
  }
  loadBuildingSolids(col, state.collide);
  function walk(name, x, z, end) {
    let y = height(x, z);
    for (; z >= end; z -= 0.1) {
      const next = col.groundAt(x, z, y);
      assert.ok(Math.abs(next - y) < 0.3, name + ' has no abrupt step');
      y = next;
      const p = { x, y, z };
      col.resolve(p, 0.35);
      assert.ok(Math.hypot(p.x - x, p.z - z) < 0.01, name + ' is clear of columns and walls');
      const s = col.solidAt(x, z, y);
      assert.ok(!s || s.bottomY >= y + 1.75 || s.top <= y, name + ' has walking headroom');
    }
    return y;
  }
  const landing = walk('Atlantic arcade', -103, -551, -557.5);
  const entrance = state.doors.find(d => d.id === 23579495 && d.nz > 0.9);
  assert.ok(Math.abs(landing - entrance.y) < 0.1, 'Atlantic landing meets the recessed entrance');
  walk('Public Health steps', -139.9, -818, -824);
  walk('Physical Sciences courtyard', 23, -524, -567);
  walk('Inn courtyard beneath the covered link', -1123, -6, -18);
  for (const id of [24305857, 26764779]) {
    const door = state.doors.find(d => d.id === id);
    assert.ok(door && Math.abs(door.y - height(door.x, door.z)) < 0.15, 'entry meets the courtyard grade');
    for (let distance = 0.8; distance < 7; distance += 0.2) {
      const x = door.x + distance * door.nx, z = door.z + distance * door.nz;
      const p = { x, z, y: height(x, z) };
      col.resolve(p, 0.35);
      assert.ok(Math.hypot(p.x - x, p.z - z) < 0.01, 'clear courtyard approach to ' + id);
    }
  }
  assert.ok(state.doors.some(d => d.id === 1499355421 && d.nx < -0.9 && d.z > -618),
    'Clark west entrance stays near the southwest corner regardless of ring winding');
}

// Each Clarice roof must triangulate over its own footprint, with the music courtyard open to the sky.
{
  const clarice = stampZone.r9660599_1727;
  const wings = clarice.parts.map(part => llRing(part.ring));
  for (const ring of wings) {
    const points = ring.map(([x, z]) => new THREE.Vector2(x, z));
    const roof = THREE.ShapeUtils.triangulateShape(points, []);
    const area = roof.reduce((sum, face) => sum + Math.abs(THREE.ShapeUtils.area(face.map(i => points[i]))), 0);
    assert.ok(Math.abs(area - Math.abs(THREE.ShapeUtils.area(points))) < 0.001, 'roof must cover the wing exactly once');
  }
  assert.ok(wings.every(ring => !pip(-710, -490, ring)), 'music courtyard must remain open');
  const entrance = clarice.features.find(feature => feature.name === 'clariceEntrance');
  const wall = pickEdge(wings[entrance.part], entrance.edge);
  const [doorX, doorZ] = wall.at(entrance.at);
  for (const side of [-7, 0, 7]) {
    for (const out of [0.4, 4.5, 9]) {
      const x = doorX + side * wall.rx + out * wall.nx, z = doorZ + side * wall.rz + out * wall.nz;
      assert.ok(wings.every(ring => !pip(x, z, ring)), 'the full width of the entrance canopy must be outdoors');
    }
  }
}

const set = (tiles) => { const s = new Set(tiles.map(([i, j]) => i + ',' + j)); return (i, j) => s.has(i + ',' + j); };
const all = (wx, wz, n) => { const t = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) t.push([wx + i, wz + j]); return t; };

// near-ground tile window: only fully painted rows and columns are shown
assert.deepEqual(paintedRect(set(all(-2, 3, 4)), -2, 3, 4), [-2, 3, 1, 6], 'complete window shows whole');
assert.equal(paintedRect(set([]), 0, 0, 4), null, 'nothing painted shows nothing');
assert.deepEqual(paintedRect(set(all(0, 0, 4).filter(([, j]) => j !== 0)), 0, 0, 4), [0, 1, 3, 3], 'missing top row is cut');
assert.deepEqual(paintedRect(set(all(0, 0, 4).filter(([i]) => i !== 3)), 0, 0, 4), [0, 0, 2, 3], 'missing right column is cut');
assert.deepEqual(paintedRect(set(all(1, 1, 2)), 0, 0, 4), [1, 1, 2, 2], 'painted centre only shows the centre');
{
  // whatever is missing, the shown rectangle never contains an unpainted tile
  let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let k = 0; k < 500; k++) {
    const tiles = all(-4, -4, 8).filter(() => rnd() < 0.85), has = set(tiles), r = paintedRect(has, -4, -4, 8);
    if (r) for (let j = r[1]; j <= r[3]; j++) for (let i = r[0]; i <= r[2]; i++) assert.ok(has(i, j), `hole at ${i},${j}`);
  }
}
// sundial hour lines: noon points north, 6 am and 6 pm lie east-west, afternoon is east
const deg = (r) => (r * 180) / Math.PI;
assert.equal(hourAngle(12), 0, 'noon line is the meridian');
assert.ok(Math.abs(deg(hourAngle(18)) - 90) < 1e-6 && Math.abs(deg(hourAngle(6)) + 90) < 1e-6, 'six o clock lines are east-west');
assert.ok(Math.abs(deg(hourAngle(15)) - 32.18) < 0.05, '3 pm line at 38.99 N is about 32.2 degrees');
for (let h = 7; h < 12; h++) assert.ok(Math.abs(hourAngle(h) + hourAngle(24 - h)) < 1e-9, 'morning mirrors afternoon');
{
  const k = new Kit();
  buildGnomon(k, makeCollision(() => 0), 0, 0, 0);
  const frame = k.mesh('sundial');
  frame.geometry.computeBoundingBox();
  assert.ok(Math.abs(frame.geometry.boundingBox.max.y - 6.5 * 0.3048) < 0.025);
  const hits = (north, y) => new THREE.Raycaster(new THREE.Vector3(1, y, -north),
    new THREE.Vector3(-1, 0, 0)).intersectObject(frame).length > 0;
  assert.ok(hits(0.88, 0.33), 'seal suspended in the frame');
  assert.ok(!hits(0.37, 0.13) && !hits(1.29, 0.87), 'openings below the inclined blade');
}

// nose rub: starts and ends at rest, reaches out in the middle, and finishes
{
  const a = rubPose(0), m = rubPose(0.9), e = rubPose(1.7);
  assert.equal(a.move, 0); assert.equal(a.reach, 0);
  assert.equal(m.move, 1); assert.ok(m.reach > 0.99, 'arm out while rubbing');
  assert.equal(e.reach, 0); assert.ok(e.done && !m.done);
  for (let t = 0; t <= 1.7; t += 0.01) { const p = rubPose(t); assert.ok(Math.abs(p.wiggle) <= p.reach + 1e-9, 'only wiggles while reaching'); }
}
// footways: shared nodes join ways; NPC numbers stay under the pool and follow the density setting
{
  const ways = [];
  for (let i = -10; i <= 10; i++) {
    ways.push({ c: 'f', w: 25, p: [i * 200, -2000, i * 200, 0, i * 200, 2000] }); // N-S paths every 20 m
    ways.push({ c: 'f', w: 25, p: [-2000, i * 200, 0, i * 200, 2000, i * 200] }); // E-W
  }
  const G = footGraph(ways);
  assert.ok(G.adj.every((a) => a.length >= 1), 'every node is connected');
  assert.ok(G.adj[G.nx.findIndex((x, i) => x === 0 && G.nz[i] === 0)].length === 4, 'crossing paths share a node');
  assert.ok(busyness(-241, -234) > 0.99 && busyness(0, 0) > 0.99 && busyness(900, 900) < 0.01, 'busy at Stamp and the mall, quiet far away');
  const col = { solidAt: () => null, groundAt: () => 0 };
  const npcs = makeNPCs({ world: { ways }, height: () => 0, col, scene: new THREE.Scene() });
  for (let i = 0; i < 300; i++) npcs.update(1 / 30, 0, 0);
  const normal = npcs.count;
  assert.ok(normal > 50 && normal <= 360, `normal crowd within the pool (${normal})`);
  npcs.setDensity('low'); for (let i = 0; i < 300; i++) npcs.update(1 / 30, 0, 0);
  assert.ok(npcs.count <= normal, 'fewer at low density');
  npcs.setDensity('off'); npcs.update(1 / 30, 0, 0);
  assert.equal(npcs.count, 0, 'off means nobody');
  npcs.setDensity('high'); for (let i = 0; i < 300; i++) npcs.update(1 / 30, 0, 0);
  assert.ok(npcs.count <= 360, 'never more than the pool');
  // walkers stay within a step of their path
  const instances = npcs.mesh.children.reduce((sum, batch) => sum + batch.count, 0);
  assert.equal(instances, npcs.people.reduce((sum, n) => sum + n.model.pieces.length, 0), 'all outfit pieces drawn');
  assert.ok(new Set(npcs.people.map(n => n.look.hairStyle)).size > 5, 'varied hairstyles');
  assert.ok(new Set(npcs.people.map(n => n.look.topStyle)).size > 5, 'varied tops');
  for (const n of npcs.people) assert.deepEqual(cleanLook(n.look),n.look);
  const squad = npcs.squad(2,['#e21833']);
  squad.set(0,0,0,0,0,0,1,.02);
  squad.set(1,0,0,2,0,0,1,.02);
  const guide = squad.members[0];
  assert.equal(LOOKS.topStyle[guide.look.topStyle],'Polo');
  assert.equal(LOOKS.top[guide.look.top],'#e21833');
  assert.ok(npcs.knock(guide,1,3,0));
  assert.deepEqual(npcs.near(0,0,3).find(n=>n.n===guide).ch.look,guide.look,'knockdowns keep the outfit');
  for (const p of npcs.people) {
    if (p.pose !== 0) continue;
    const off = Math.min(Math.abs(p.x - Math.round(p.x / 20) * 20), Math.abs(p.z - Math.round(p.z / 20) * 20));
    assert.ok(off < 2.2, `walker on a path (${off.toFixed(2)} m off)`);
  }
}

// walkers ease round corners and dead ends without jumping sideways
{
  const ways = [{ c: 'f', w: 60, p: [0, 0, 300, 0, 300, 300, 306, 306, 0, 300] }];
  const npcs = makeNPCs({ world: { ways }, height: () => 0, col: { solidAt: () => null, groundAt: () => 0 }, scene: new THREE.Scene() });
  const was = new Map();
  for (let i = 0; i < 60 * 60; i++) {
    npcs.update(1 / 60, 15, 15);
    for (const n of npcs.people) {
      const p = was.get(n);
      if (n.pose === 0 && p && p.off === n.off) assert.ok(Math.hypot(n.x - p.x, n.z - p.z) < 0.2, 'walker jumped');
      was.set(n, { x: n.x, z: n.z, off: n.off });
    }
  }
}

// talkers always have someone to talk to: a group that doesn't fit isn't spawned, and one left alone walks on
{
  const ways = [];
  for (let i = -10; i <= 10; i++) ways.push({ c: 'f', w: 25, p: [i * 200, -2000, i * 200, 0, i * 200, 2000] }, { c: 'f', w: 25, p: [-2000, i * 200, 0, i * 200, 2000, i * 200] });
  const wall = (x, z) => ((z % 3) + 3) % 3 < 0.3; // strips that catch one of a pair and miss the other
  const npcs = makeNPCs({ world: { ways }, height: () => 0, col: { solidAt: wall, groundAt: () => 0 }, scene: new THREE.Scene() });
  npcs.setDensity('high');
  const talkers = () => npcs.people.filter((n) => n.pose === 3);
  const company = (when) => { for (const n of talkers()) assert.ok(talkers().some((o) => o !== n && Math.hypot(o.x - n.x, o.z - n.z) < 1.5), `${when}: talking to nobody`); };
  for (let i = 0; i < 90; i++) npcs.update(1 / 30, 0, 0);
  assert.ok(talkers().length > 1, 'some groups');
  company('at spawn');
  for (let k = 0; k < 40 && talkers().length; k++) { npcs.knock(talkers()[0], 1, 2, 1); for (let i = 0; i < 6; i++) npcs.update(1 / 30, 0, 0); company('after a knockdown'); }
  for (let i = 0; i < 600; i++) npcs.update(1 / 30, 0, 0);
  company('later');
}

// divided roads: a carriageway with its twin on its left runs as drawn
{
  const east = { c: 'r', n: 'Baltimore Avenue', w: 80, p: [0, 0, 1000, 0, 2000, 0] }; // runs east, z = 0
  const twinNorth = { c: 'r', n: 'Baltimore Avenue', w: 80, p: [2000, -150, 1000, -150, 0, -150] }; // 15 m north
  assert.equal(oneWay(east, [east, twinNorth]), 1, 'eastbound with the westbound to its north (left) is one-way as drawn');
  const flipped = { ...east, p: [2000, 0, 1000, 0, 0, 0] }; // same line drawn westward: the twin is now on its right
  assert.equal(oneWay(flipped, [flipped, twinNorth]), -1, 'drawn against traffic is reversed');
  const further = { c: 'r', n: 'Baltimore Avenue', w: 80, p: [2100, 0, 3000, 0] }; // same line further along, not a twin
  assert.equal(oneWay(east, [east, further]), 0, 'a later piece of the same road is not a twin');
}

// cars: stay under the cap, keep their distance, stop for the player
{
  const ways = [{ c: 'r', n: 'Campus Drive', w: 80, p: [-3000, 0, 3000, 0] }, { c: 'r', n: 'Campus Drive', w: 80, p: [0, -3000, 0, 0, 0, 3000] }];
  const T = makeTraffic({ world: { ways }, height: () => 0, scene: new THREE.Scene() });
  for (let i = 0; i < 600; i++) T.update(1 / 30, 0, 0, null);
  assert.ok(T.count > 0 && T.count <= 48, `cars within the cap (${T.count})`);
  for (const a of T.cars) for (const b of T.cars) {
    if (a === b || a.ux * b.ux + a.uz * b.uz < 0.9) continue; // same direction only
    const side = Math.abs(-(b.x - a.x) * a.uz + (b.z - a.z) * a.ux);
    if (side < 1) assert.ok(Math.hypot(b.x - a.x, b.z - a.z) > 4, 'no two cars in one spot of a lane');
  }
  // right-hand traffic: an eastbound car sits south (+z) of the centre line
  for (const c of T.cars) if (c.ux > 0.9) assert.ok(c.z > 0, 'eastbound keeps right');
  // the player standing in the road: cars heading at them stop short
  let closest = 1e9;
  for (let i = 0; i < 3000; i++) {
    T.update(1 / 30, 150, 1.8, null);
    for (const c of T.cars) { const ahead = (150 - c.x) * c.ux + (1.8 - c.z) * c.uz; if (ahead > 0 && Math.abs(-(150 - c.x) * c.uz + (1.8 - c.z) * c.ux) < 1.5) closest = Math.min(closest, ahead); }
  }
  assert.ok(closest > 3 && closest < 30, `cars queue up short of the player (${closest.toFixed(1)} m)`);
}
// seasons: the semester calendar picks the season, every season is complete, switching drives every system
{
  assert.deepEqual(seasonFor(false, 0.02), { season: 'summer', month: 'Aug' }, 'fall semester opens in late summer');
  assert.deepEqual(seasonFor(false, 0.4), { season: 'fall', month: 'Oct' }, 'mid fall semester is October');
  assert.equal(seasonFor(false, 0.95).season, 'winter', 'finals in December');
  assert.deepEqual(seasonFor(true, 0.05), { season: 'winter', month: 'Jan' }, 'spring semester starts in winter');
  assert.equal(seasonFor(true, 0.5).month, 'Mar'); assert.equal(seasonFor(true, 0.5).season, 'spring');
  assert.equal(seasonFor(true, 1.5).month, 'May', 'clamped past the end');
  for (const [name, c] of Object.entries(SEASONS)) {
    for (const k of ['trees', 'lawn', 'dry', 'snow', 'sky', 'crowd']) assert.ok(c[k] !== undefined, `${name}.${k}`);
    assert.ok(c.trees.leaf.length && c.trees.conifer.length, `${name} tree colours`);
    assert.ok(Math.abs(c.trees.leaf.reduce((a, [, w]) => a + w, 0) - 1) < 1e-6, `${name} leaf weights sum to 1`);
  }
  const world = { buildings: [{ n: 'Reckord Armory', p: [0, 0, 200, 0, 200, 200, 0, 200] }], trees: [100, 100, 0, 100, 2000, 2000, 0, 100, 150, 150, 1, 100] };
  assert.deepEqual(cherrySpots(world).map((s) => [s.kind, s.x, s.z]), [['Yoshino', 10, 10]], 'cherry spot at the armory centroid');
  const trees = buildTrees(world, () => 0, new THREE.Scene());
  trees.update(2000, 2000);
  assert.equal([...trees.near, ...trees.mid, trees.far].reduce((n, mesh) => n + mesh.count, 0), 0, 'trees outside the view distance use no instances');
  trees.update(0, 0);
  assert.equal(trees.near[0].count, 1, 'nearby deciduous tree returns after a teleport');
  assert.equal(trees.far.count, 1, 'distant tree uses the skyline mesh');
  const npcLog = [], wLog = [], ui = {};
  const S = makeSeasons({ world, trees, npcs: { setSeason: (c) => npcLog.push(c) }, weather: { setSeason: (c) => wLog.push(c) }, ui });
  S.apply('spring', 'Mar');
  assert.equal(trees.cherry[0], 0, 'tree beside the armory flowers'); assert.equal(trees.cherry[1], -1, 'far tree does not');
  assert.equal(trees.cherry[2], -1, 'conifers never flower');
  assert.equal(ui.month, 'Mar'); assert.equal(wLog.at(-1).fall, 'petals');
  S.apply('spring', 'May');
  assert.equal(trees.cherry[0], -1, 'blossom is over by May'); assert.equal(wLog.at(-1).fall, null);
  S.apply('winter', null);
  assert.equal(trees.mid[0].material.uniforms.uBare.value, 1, 'deciduous trees bare in winter');
  assert.equal(trees.mid[1].material.uniforms.uBare.value, 0, 'conifers keep their needles');
  assert.ok(U.uSnow.value > 0.5 && SKY.decl < -15, 'snow and a low winter sun'); assert.equal(wLog.at(-1).fall, 'snow');
  S.apply('summer', null);
  assert.equal(U.uSnow.value, 0); assert.ok(npcLog.at(-1).crowd < 0.6, 'fewer students in summer');
  assert.equal(S.apply('summer', null), false, 'same season twice is a no-op');
  S.apply('fall', 'Oct');
  assert.equal(SKY.decl, -9, 'mid-October sun'); assert.equal(trees.mid[0].material.uniforms.uBare.value, 0);
}
{ // A squirrel that just stole from you gets a head start: no instant catch while it is still right next to you.
  const height = () => 0, col = makeCollision(height), recovered = [];
  const trees = { trunks: { grid: new Map([['0,0', [0]]]), xs: [50], zs: [50] } };
  const sq = makeSquirrels({ scene: new THREE.Scene(), trees, height, col, game: { recoverItem: (id) => recovered.push(id), thiefEscaped() {} }, ui: { toast() {} } });
  const s = sq.spawnThief(0.5, 0, 'phone', 0, 0);
  sq.update(0.05, 0, 0, 0, 0);
  assert.equal(recovered.length, 0, 'not caught the moment it grabs it');
  let t = 0; while (t < SQ.GRACE - 0.1) { sq.update(0.05, s.x - 0.3, s.z, 5.4, 0); t += 0.05; } // stuck to its tail the whole getaway
  assert.equal(recovered.length, 0, 'not caught during the getaway dash');
  sq.update(0.05, s.x - 0.3, s.z, 5.4, 0); sq.update(0.05, s.x - 0.3, s.z, 5.4, 0);
  assert.deepEqual(recovered, ['phone'], 'catchable once the head start is over');
}
{ // The offering thief runs away from you along its route: standing by the statue doesn't catch it, chasing it down does
  const height = () => 0, col = makeCollision(height), recovered = [];
  const trees = { trunks: { grid: new Map([['0,0', [0]]]), xs: [50], zs: [50] } };
  const sq = makeSquirrels({ scene: new THREE.Scene(), trees, height, col, game: { onSnatch: () => 'candle', recoverItem: (item) => recovered.push(item) }, ui: {} });
  const runner = sq.spawnOfferingRunner({ x: 0, y: 0, z: 0, ry: 0 });
  const me = { x: 0, z: 2.2 }; // right in front of Testudo, on its route
  for (let i = 0; i < 400; i++) sq.update(0.05, me.x, me.z, 0, 0); // 20 s standing still
  assert.equal(recovered.length, 0, 'standing at the statue: it never runs into your arms');
  assert.equal(runner.mode, 'offeringThief');
  let t = 0;
  for (; t < 30 && !recovered.length; t += 0.05) { // sprint straight at it
    const dx = runner.x - me.x, dz = runner.z - me.z, L = Math.hypot(dx, dz) || 1, step = Math.min(L, 5.4 * 0.05);
    me.x += dx / L * step; me.z += dz / L * step;
    sq.update(0.05, me.x, me.z, 5.4, 0);
  }
  assert.deepEqual(recovered, ['candle'], 'chasing it down catches it');
  assert.ok(t > 2, `it takes some chasing (${t.toFixed(1)} s)`);
}
{ // The offering thief keeps its marker and a walkable route even with another thief and a fresh offering nearby.
  const height = () => 0, col = makeCollision(height), recovered = [];
  col.addCircle(0, 0, 1.1, 0.9);
  col.addSolid({ ring: [[-1, 7], [1, 7], [1, 16], [-1, 16]], top: 12, bottomY: -1 });
  const trees = { trunks: { grid: new Map([['0,0', [0]]]), xs: [0], zs: [0] } };
  const game = { onSnatch: () => 'candle', recoverItem: (item) => recovered.push(item) };
  const sq = makeSquirrels({ scene: new THREE.Scene(), trees, height, col, game, ui: {} });
  sq.spawnThief(20, 0, 'sock', 100, 0);
  const runner = sq.spawnOfferingRunner({ x: 0, y: 0, z: 0, ry: 0 });
  let furthest = 0;
  for (let i = 0; i < 1200; i++) {
    sq.update(0.05, 100, 0, 0, 0);
    if (i === 200) sq.raid(runner.x, runner.z);
    assert.equal(sq.thief, runner);
    assert.ok(sq.marker.visible && sq.marker.position.x === runner.x && sq.marker.position.z === runner.z);
    assert.ok(!col.solidAt(runner.x, runner.z));
    const pos = { x: runner.x, y: 0, z: runner.z };
    col.resolve(pos, 0.32);
    assert.ok(Math.hypot(pos.x - runner.x, pos.z - runner.z) < 0.001, 'player can walk here');
    furthest = Math.max(furthest, Math.hypot(runner.x, runner.z));
  }
  assert.ok(furthest > 10 && furthest <= 18.001, 'takes a clear route around the building within the chase radius');
  assert.equal(runner.mode, 'offeringThief');
  sq.update(0.05, runner.x, runner.z, 0, 0);
  assert.deepEqual(recovered, ['candle']);
  assert.equal(sq.offeringRunner, null);
  assert.equal(sq.marker.visible, false);
}
{ // squirrels: capped, only steal food you are carrying, run from a player who charges them
  const grid = new Map(), xs = [], zs = [];
  for (let x = -90; x <= 90; x += 9) for (let z = -90; z <= 90; z += 9) {
    const i = xs.length; xs.push(x); zs.push(z); const k = Math.floor(x / 20) + ',' + Math.floor(z / 20);
    if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i);
  }
  let snack = null, stolen = 0; const toasts = [];
  const game = { get snack() { return snack; }, stealSnack() { const n = snack && snack.name; if (n) { snack = null; stolen++; } return n; } };
  const Q = makeSquirrels({ scene: new THREE.Scene(), trees: { trunks: { grid, xs, zs } }, height: () => 0, col: { solidAt: () => false }, game, ui: { toast: (...a) => toasts.push(a) } });
  for (let i = 0; i < 60 * 90; i++) { Q.update(1 / 60, 0, 0, 0); assert.ok(Q.count <= SQ.MAX, 'never more than the cap'); }
  assert.ok(Q.count > SQ.MAX / 2, 'squirrels fill in around the player');
  assert.equal(stolen, 0, 'nothing to steal without a snack');
  // walk up to within 6 m of a squirrel, then stand still holding a bagel
  const q = Q.list[0], px = q.x + 6, pz = q.z;
  for (let i = 0; i < 60 * 5; i++) Q.update(1 / 60, px, pz, 0);
  assert.equal(stolen, 0, 'still nothing to steal');
  snack = { name: 'a bagel', t: 150 };
  let t = 0; while (snack && t < 60) { Q.update(1 / 60, px, pz, 0); t += 1 / 60; }
  assert.equal(stolen, 1, 'a squirrel steals the snack from a player standing still'); assert.equal(toasts.length, 1);
  const s = Q.list[0]; s.mode = 'stare'; s.calm = 0; s.x = 1.5; s.z = 0;
  Q.update(1 / 60, 0, 0, 4);
  assert.equal(s.mode, 'flee', 'a squirrel bolts when you run at it');
  Q.update(1 / 60, 0, 0, 0, 0);
  for (let i = 0; i < 60 * 30; i++) Q.update(1 / 60, 500, 500, 0, 0);
  assert.equal(Q.count, 0, 'density 0 and far away: all gone');
}
{ // Purple Line: track geometry helpers, stations sit on the line, platforms clear the rails; steam follows the season
  const S = sample([[0, 0], [10, 0], [10, 10]], 3);
  for (let i = 1; i < S.length; i++) assert.ok(Math.hypot(S[i].x - S[i - 1].x, S[i].z - S[i - 1].z) <= 3 + 1e-9, 'samples at most 3 m apart');
  for (const s of S) { assert.ok(Math.abs(Math.hypot(s.tx, s.tz) - 1) < 1e-9, 'unit tangent'); assert.ok(Math.abs(s.nx * s.tx + s.nz * s.tz) < 1e-9, 'normal is perpendicular'); }
  assert.deepEqual(nearest([[0, 0], [10, 0]], 4, 3), { x: 4, z: 0, d: 3, tx: 1, tz: 0 });
  const T = TRACKS.map(unpack);
  assert.equal(T.length, 2, 'two tracks');
  for (const t of T) for (let i = 0; i < t.length; i += 5) { const d = nearest(T[0] === t ? T[1] : T[0], ...t[i]).d; assert.ok(d < 40, 'the two tracks stay together through campus'); }
  for (const st of STATIONS) {
    const near = T.map((t) => nearest(t, st.x, st.z));
    assert.ok(near.every((p) => p.d < 6), `${st.name} is on the line`);
    const gap = Math.hypot(near[0].x - near[1].x, near[0].z - near[1].z);
    assert.ok(gap > GAUGE + 1, `${st.name}: tracks far enough apart for an island-free side-platform layout`);
  }
  const edge = GAUGE / 2 + 0.7; // platform edge from the track centre: clears a 2.65 m wide car with a small gap
  assert.ok(edge > 2.65 / 2 && edge < 1.6, 'platform edge clearance');
  assert.ok(PLATFORM.len >= 42, 'platform at least one light-rail car long');
  for (const z of ZONES) assert.ok(z.path.length >= 2 && Math.abs(z.off) > 3, `${z.name} has a path and sits off the roadway`);
  const steam = makeSteam({ scene: new THREE.Scene(), height: () => 0 });
  assert.equal(steam.count, VENTS.filter((v) => v.k > 0).length * 40, 'one puff stream per venting source');
  steam.setSeason(SEASONS.winter); const w = steam.puffs.material.uniforms.uAmount.value;
  steam.setSeason(SEASONS.summer); assert.ok(w > steam.puffs.material.uniforms.uAmount.value, 'more steam in winter than summer');
  for (const name of Object.keys(SEASONS)) assert.ok(SEASONS[name].steam >= 0, `${name}.steam`);
}
{ // students stay out of work zones; squirrels snatch an offering only while the player is setting it down
  const PL = buildPurpleLine({ scene: new THREE.Scene(), height: () => 0, col: null });
  const z0 = ZONES[0], q = sample(z0.path, 1)[5];
  assert.ok(PL.closedAt(q.x + q.nx * (z0.off + 0.7), q.z + q.nz * (z0.off + 0.7)), 'between the wall and the fence is closed');
  assert.ok(!PL.closedAt(q.x, q.z), 'the road itself stays open');
  // a footpath straight through the zone, and one beside it
  const a = [q.x - q.nx * 4, q.z - q.nz * 4], b = [q.x + q.nx * 14, q.z + q.nz * 14], c = [q.x - q.nx * 4 + 60, q.z - q.nz * 4];
  const ways = [{ c: 'f', w: 20, p: [a, b].flat().map((v) => Math.round(v * 10)) }, { c: 'f', w: 20, p: [a, c].flat().map((v) => Math.round(v * 10)) }];
  const col = { solidAt: () => false, groundAt: (x, z, y) => y - 0.4 };
  const npcs = makeNPCs({ world: { ways }, height: () => 0, col, scene: new THREE.Scene() });
  npcs.block(PL.closedAt);
  const G = npcs.graph, through = G.adj.some((ns, i) => ns.some((j) => PL.closedAt((G.nx[i] + G.nx[j]) / 2, (G.nz[i] + G.nz[j]) / 2) || (Math.hypot(G.nx[i] - a[0] / 1, G.nz[i] - a[1]) < 0.2 && Math.hypot(G.nx[j] - b[0], G.nz[j] - b[1]) < 0.2)));
  assert.ok(!through, 'the path through the fence is cut');
  for (let i = 0; i < 60 * 40; i++) { npcs.update(1 / 60, q.x, q.z); for (const n of npcs.people) assert.ok(!PL.closedAt(n.x, n.z), 'no student inside a work zone'); }
  assert.ok(npcs.count > 0, 'students still walk the open path');

  // squirrels and Testudo offerings: one fake tree, the player 25 m away at a statue
  const grid = new Map([['0,0', [0]]]), trees = { trunks: { grid, xs: [5], zs: [5] } };
  let fresh = null, taken = 0; const toasts = [];
  const game = { snack: null, stealSnack: () => null, get freshOffering() { return fresh; }, takeOffering() { if (!fresh) return null; fresh = null; taken++; return 'a candle'; } };
  const Q = makeSquirrels({ scene: new THREE.Scene(), trees, height: () => 0, col: { solidAt: () => false }, game, ui: { toast: (...x) => toasts.push(x) } });
  for (let i = 0; i < 60 * 20 && Q.count < 1; i++) Q.update(1 / 60, 30, 5, 0);
  assert.ok(Q.count > 0, 'a squirrel by the tree');
  // offering already set down: a raid gets nothing
  for (const s of Q.list) { s.mode = 'forage'; s.calm = 0; s.x = 5; s.z = 5; }
  Q.raid(30, 5); for (let i = 0; i < 60 * 15; i++) Q.update(1 / 60, 30, 5, 0);
  assert.equal(taken, 0, 'an offering that is already down is safe');
  // offering being set down: the squirrel charges the player and snatches it
  for (const s of Q.list) { s.mode = 'forage'; s.calm = 0; s.x = 5; s.z = 5; }
  fresh = { ti: 0 }; Q.raid(30, 5);
  for (let i = 0; i < 60 * 8 && fresh; i++) Q.update(1 / 60, 30, 5, 0);
  assert.equal(taken, 1, 'a squirrel snatches the offering before it is set down');
  // running at it saves the offering
  for (const s of Q.list) { s.mode = 'forage'; s.calm = 0; s.x = 31.5; s.z = 5; }
  fresh = { ti: 0 }; Q.raid(30, 5);
  for (let i = 0; i < 60; i++) Q.update(1 / 60, 30, 5, 3);
  assert.equal(taken, 1, 'rushing the squirrel scares it off'); 
}
// quests: one day per semester, luck rolls, rubs, items, multi-step quests
assert.equal(hourAt(0), 8, 'a semester starts at 8 AM');
assert.equal(hourAt(SEMESTER_SECONDS), 2, 'and ends at 2 AM');
assert.ok(Math.abs(hourAt(semTimeAt(0)) - 0) < 1e-9 && Math.abs(hourAt(semTimeAt(13.5)) - 13.5) < 1e-9, 'semTimeAt inverts hourAt (midnight, afternoon)');
assert.ok(semTimeAt(3) < SEMESTER_SECONDS, 'hours past the end clamp inside the semester');
assert.ok(Math.abs(rollChance(0.7, 0, 0) - 0.7) < 1e-9, 'no luck: the base chance');
assert.ok(Math.abs(rollChance(0.7, 3, 0) - 0.79) < 1e-9, 'each luck point is +3%');
assert.ok(Math.abs(rollChance(0.3, 50, 0) - 0.6) < 1e-9, 'luck counts up to the cap (+30%)');
assert.ok(Math.abs(rollChance(0.5, 0, 2) - 0.6) < 1e-9, 'two blessings: +10%');
assert.equal(rollChance(0.9, 10, 2), LUCK.MAX_CHANCE, 'never above 95%');
assert.deepEqual([1, 3, 4, 10, 11].map(rubResult), ['luck', 'luck', 'plain', 'plain', 'over'], 'rubs 1-3 lucky, 4-10 plain, then overstimulated');
for (const id of LEGACY_OFFERINGS) assert.ok(ITEMS[id], 'old offerings still have items');
assert.equal(itemId(2), 'apple', 'legacy offering index maps to its item');
for (const [id, it] of Object.entries(ITEMS)) assert.ok(it.name && it.a && it.icon && it.build, `item ${id} is complete`);
{
  const q = { id: 'x', title: 'Retake', kind: 'interact', at: 'iribe', prog: 1, steps: [{ title: 'Study', kind: 'interact', at: 'mckeldin' }, { title: 'Retake', kind: 'roll', at: 'iribe' }] };
  const v = questView(q);
  assert.equal(v.kind, 'roll'); assert.equal(v.at, 'iribe'); assert.equal(v.id, 'x'); assert.equal(v.stepTitle, 'Retake');
  const b = { id: 'y', kind: 'visit' }; assert.equal(questView(b), b, 'one-step quests are their own view');
}
{ // quest data
  const all = [...POOLS.flat(), ...CURSE_QUESTS, TRIVIA_QUEST], ids = all.map((q) => q.id);
  assert.equal(new Set(ids).size, ids.length, 'quest ids are unique');
  // no kind of quest comes back in a later year, and the bonus quests take turns
  const kinds = POOLS.map((p) => new Set(p.filter((q) => !['interact', 'visit', 'ride'].includes(q.kind) && !(q.kind === 'game')).map((q) => q.kind)));
  kinds.forEach((a, y) => kinds.slice(y + 1).forEach((b) => a.forEach((k) => assert.ok(!b.has(k), `${k} is dealt in one year only`))));
  assert.equal(BONUS_PLAN.length, 8);
  for (const k of new Set(BONUS_PLAN.flat())) {
    const sems = BONUS_PLAN.map((b, i) => (b.includes(k) ? i : -1)).filter((i) => i >= 0);
    assert.ok(sems.length <= 2, `${k} comes up in at most two semesters`);
    sems.forEach((s, i) => { if (i) assert.ok(s - sems[i - 1] > 1, `${k} never two semesters running`); assert.ok(bonusOn(s, k)); });
  }
  assert.ok(!bonusOn(0, 'am8') && !bonusOn(2, 'snow'));
  POOLS.forEach((p, y) => assert.ok(p.length >= (y === 3 ? 6 : 7), `year ${y} pool can deal a full year without repeats`));
  // each year deals 2 + 3 new quests (senior: 2 + 2 plus the trivia final) and at most one filler a semester
  POOLS.forEach((p, y) => { assert.ok(p.filter((q) => !q.filler).length >= (y === 3 ? 4 : 5), `year ${y} has enough new quests`); assert.ok(p.filter((q) => q.filler).length >= 2, `year ${y} has a filler per semester`); });
  for (const tier of ['easy', 'hard']) for (const r of RIDDLES[tier]) assert.ok(r.at && r.clue.length > 20, 'riddles have a place and a clue');
  for (const t of TRIVIA) { assert.equal(t.a.length, 4, t.q); assert.equal(new Set(t.a).size, 4, 'answers are distinct: ' + t.q); }
  assert.ok(TRIVIA.length >= TRIVIA_N && TRIVIA_PASS <= TRIVIA_N, 'enough trivia questions');
}
{ // sound: every effect the game asks for exists, the ground is told apart by its painted colour, trims point at real effects
  const known = new Set(FX_NAMES), used = new Map();
  const files = [...fs.readdirSync('src').map((f) => 'src/' + f), ...fs.readdirSync('src/mp').map((f) => 'src/mp/' + f)].filter((f) => f.endsWith('.js'));
  for (const f of files) {
    const text = fs.readFileSync(f, 'utf8');
    for (const m of text.matchAll(/(?:sound\??\.(?:play|playAt)|ui\.sound\??\.|ui\.soundAt\??\.|\bsoundAt|\bsnd)\(\s*'([A-Za-z]+)'/g)) used.set(m[1], f);
  }
  const toasts = fs.readFileSync('src/ui.js', 'utf8').match(/const TOAST_FX = \[[\s\S]*?\n  \];/)[0];
  for (const m of toasts.matchAll(/, '([A-Za-z]+)']/g)) used.set(m[1], 'src/ui.js (toast table)');
  for (const [n, f] of used) assert.ok(known.has(n), `sound "${n}" (${f}) is not an effect in src/audio/fx.js`);
  assert.ok(used.size > 40, 'found the sounds the game asks for');
  for (const k of Object.keys(LEVEL)) assert.ok(known.has(k) || /^(step|land):/.test(k), `level trim for unknown effect ${k}`);
  for (const s of Object.values(STEP_OF)) assert.ok(STEP_SURFACES.includes(s), `footstep surface ${s} exists`);
  const at = (hex) => { const n = parseInt(hex.slice(1), 16); return SURFACE[makeSurfaceMap(null, { x0: 0, z0: 0, x1: 1, z1: 1 }).classify(n >> 16, (n >> 8) & 255, n & 255)]; };
  assert.equal(at('#7f9a4c'), 'grass'); assert.equal(at('#5e9a45'), 'grass'); assert.equal(at('#5a5e62'), 'asphalt'); assert.equal(at('#62666a'), 'asphalt');
  assert.equal(at('#cfc6b6'), 'pave'); assert.equal(at('#c7bcaa'), 'pave'); assert.equal(at('#4e7f8a'), 'water'); assert.equal(at('#c9b38f'), 'sand');
  assert.equal(at('#a08e72'), 'gravel'); assert.equal(at('#a6503c'), 'brick');
  assert.equal(floorOf('#b98b5c'), 'wood'); assert.equal(floorOf('#dbd6cb'), 'tile'); assert.equal(floorOf(undefined), 'tile');
}

// The Circle dare: buildings crowd the Circle, so the lap is found on open ground (off the brick roundel, inside the band's edge);
// a wall across the near side forces it out around the wall
{
  const { findLap, DARE_IN, DARE_OUT } = await import('../src/circle-guide.js');
  const scene = new THREE.Scene(), height = () => 0, col = makeCollision(height);
  col.addSolid({ ring: [[-10, 24], [10, 24], [10, 30], [-10, 30]], base: -1, top: 20, name: 'wall' }); // a block 24-30 m south of the Circle
  const c = { x: 0, z: 0 }, lap = findLap(c, col, height);
  assert.ok(lap && lap.length > 20, 'a lap exists');
  assert.deepEqual(lap[0], lap.at(-1), 'it closes');
  let sum = 0; for (let i = 0; i + 1 < lap.length; i++) { let da = Math.atan2(lap[i + 1][1], lap[i + 1][0]) - Math.atan2(lap[i][1], lap[i][0]); if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; sum += da; }
  assert.ok(Math.abs(sum) > Math.PI * 2 - 0.1, `it goes once round (${sum})`);
  for (const [x, z] of lap) { const r = Math.hypot(x, z); assert.ok(r > DARE_IN + 1 && r < DARE_OUT && !col.solidAt(x, z, 0.5), `on open ground in the band (${r})`); }
  void scene;
}

// James and Leeann can be punched: a stagger each time, three in four seconds put them down, then they get up again
{
  const { buildTurfFriends } = await import('../src/friends.js');
  const scene = new THREE.Scene(), height = () => 0, col = makeCollision(height), tagged = [];
  const f = buildTurfFriends({ scene, col, height, lm: { interact: [{ key: 'turf', x: 50, z: 50 }] }, tags: { add: (g, name) => tagged.push(name) } });
  assert.deepEqual(tagged, ['James', 'Leeann'], 'both have name tags');
  const m = f.people[0];
  assert.equal(f.punch(m, m.x - 1, m.z, 0), false); f.update(0.1); assert.equal(m.state, 'stand', 'one punch: a stagger');
  assert.equal(f.punch(m, m.x - 1, m.z, 1), false); assert.equal(f.punch(m, m.x - 1, m.z, 2), true, 'the third punch inside 4 s puts them down');
  assert.equal(m.state, 'fly', 'ragdolled');
  for (let i = 0; i < 40; i++) f.update(0.05);
  assert.equal(m.state, 'down');
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(m.g.quaternion);
  assert.ok(Math.abs(up.y) < 0.2, `flat on the ground (${up.y})`);
  assert.ok(m.x - m.hx > 1, `knocked back away from the punch (${m.x - m.hx})`);
  for (let i = 0; i < 240; i++) f.update(0.05);
  assert.equal(m.state, 'stand', 'back on their feet'); assert.equal(m.tilt, 0);
  assert.ok(Math.hypot(m.x - m.hx, m.z - m.hz) < 0.05, 'walked back to their spot');
  assert.equal(f.punch(m, m.x - 1, m.z, 100), false); assert.equal(f.punch(m, m.x - 1, m.z, 110), false, 'punches 10 s apart do not add up');
}
console.log('tools/test.mjs: all checks passed');
