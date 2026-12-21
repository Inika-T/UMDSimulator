// Multiplayer client checks without a browser: real game sessions (src/mp/session.js driving src/game.js) talking to
// the real room (server/room.js) in this process, over fake sockets with a fake clock and a tiny fake DOM.
// Covers the client side of a lobby: the waiting room, the host pressing Start, and what each player's game shows.
// Usage: node tools/sessiontest.mjs
import assert from 'node:assert/strict';

// ------------------------------------------------------------------ a fake browser: clock, storage, DOM, sockets
let T = 1_800_000_000_000;
Object.defineProperty(globalThis, 'performance', { value: { timeOrigin: 0, now: () => T }, configurable: true });
const wait = (ms) => { T += ms; };

class El {
  constructor(tag = 'div') { this.tag = tag; this.children = []; this.hidden = false; this.id = ''; this.className = ''; this.textContent = ''; this.value = ''; this.dataset = {}; this.style = { setProperty() {} }; this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false }; this.sub = new Map(); this._html = ''; this.isConnected = true; }
  set innerHTML(h) { this._html = h; this.sub.clear(); }
  get innerHTML() { return this._html; }
  get firstChild() { return this.children[0] || null; }
  get lastChild() { return (this._last ||= new El()); } // (innerHTML isn't parsed: a stand-in for the last element it made)
  append(...c) { this.children.push(...c); }
  prepend(...c) { this.children.unshift(...c); }
  after() {}
  remove() {}
  replaceWith() {}
  addEventListener() {}
  focus() {} blur() {} select() {}
  querySelector(s) { if (!this.sub.has(s)) this.sub.set(s, new El()); return this.sub.get(s); }
  querySelectorAll() { return []; }
  getContext(type) { return type === '2d' ? { measureText: (s) => ({ width: s.length * 15 }), fillRect() {}, fillText() {}, setTransform() {} } : null; }
}
const storage = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), clear: () => m.clear() }; };
globalThis.localStorage = storage();
globalThis.document = { body: new El('body'), createElement: (t) => new El(t), getElementById: () => null, exitPointerLock() {}, pointerLockElement: null };
globalThis.location = { protocol: 'http:', host: 'test', origin: 'http://test', pathname: '/', search: '' };
globalThis.history = { replaceState() {} };
globalThis.addEventListener = () => {};
globalThis.innerWidth = 1280; globalThis.innerHeight = 720;
globalThis.fetch = async () => ({ status: 200 });
// net.js pings on a timer: in here the clock only moves when a test says so, so timers never fire
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {};

const { RoomCore } = await import('../server/room.js');
const { START_DELAY, MIN_CLAIM, DEFAULT_SETTINGS, ACT } = await import('../src/mp/rules.js');
const THREE = await import('three');
const { makeCollision } = await import('../src/collision.js');
const { makePlayer } = await import('../src/player.js');
const { makeGame } = await import('../src/game.js');
const { makeSession } = await import('../src/mp/session.js');

// One room, any number of browser tabs. Messages queue both ways and flush() delivers them in order, like a network.
function world(settings = DEFAULT_SETTINGS) {
  const queue = [], line = { lose: false }; // lose: the network eats what tabs send
  const io = { now: () => T, rng: Math.random, send: (c, s) => queue.push(() => c.ws?.onmessage?.({ data: s })), close: (c, code) => queue.push(() => c.ws?.drop(code)), persist() {}, alarm() {}, wipe() {}, results: async () => {} };
  const room = new RoomCore(io);
  room.init('TERP4', settings);
  const flush = () => { for (let i = 0; queue.length && i < 10000; i++) queue.shift()(); };
  class FakeWS {
    constructor() {
      this.readyState = 0; this.bufferedAmount = 0; this.conn = { ws: this };
      queue.push(() => { this.readyState = 1; room.open(this.conn); this.onopen?.(); });
    }
    send(s) { const c = this.conn; if (!line.lose) queue.push(() => room.message(c, s)); }
    close(code = 1000) { if (this.readyState > 1) return; this.readyState = 3; queue.push(() => { room.close(this.conn); this.onclose?.({ code }); }); }
    drop(code) { this.readyState = 3; room.close(this.conn); this.onclose?.({ code }); }
  }
  globalThis.WebSocket = FakeWS;
  return { room, flush, settings, line };
}

// one player's tab: their own storage (a pid of their own), game and session
function tab(w, name) {
  const mine = storage();
  const scene = new THREE.Scene(), height = () => 0, col = makeCollision(height);
  const toasts = [], camera = new THREE.PerspectiveCamera();
  const modal = { el: null, close: null };
  const ui = new Proxy({
    toast: (t, b) => toasts.push(`${t}: ${b}`),
    openModal(html, onClose) { modal.el = new El(); modal.close = onClose; return modal.el; }, // like src/ui.js: the old close callback is dropped, not run
    closeModal() { const f = modal.close; modal.close = null; modal.el = null; f?.(); },
    modalOpen: () => !!modal.el,
  }, { get: (t, k) => (k in t ? t[k] : () => {}) });
  const use = (f) => { const was = globalThis.localStorage; globalThis.localStorage = mine; try { return f(); } finally { globalThis.localStorage = was; } };
  const player = makePlayer(scene, col, height);
  const props = { rides: {}, setRide() {} };
  const game = use(() => makeGame({ world: { landmarks: {}, buildings: [], places: [] }, lm: { interact: [], testudos: [], stands: {} }, scene, col, height, ui, player, props }));
  const session = use(() => makeSession({
    scene, game, player, props, ui, input: {}, getLook: () => null, getName: () => name,
    onEnter: () => {}, onLeave: () => {}, spawn: () => {}, inRoom: () => me.inRoom,
  }));
  const me = {
    name, game, session, toasts, ui, use, player, inRoom: false,
    key: (code) => use(() => session.key(code)),
    me: () => session.st.you,
    // stand at (x, z) facing yaw (0 = +z), the camera looking the same way
    place(x, z, yaw = 0) { player.teleport(x, z, yaw); player.cam.yaw = yaw; player.ch.root.position.copy(player.st.pos); player.ch.root.rotation.y = yaw; }, // (player.update would move the model)
    join() { use(() => session.join('TERP4')); },
    frame(dt = 1 / 30) { use(() => { if (session.carried) session.ride(); session.update(dt, camera, true); }); }, // (like main.js)
    quests: () => game.S.quests.filter((q) => q.board),
    said: (re) => toasts.some((x) => re.test(x)),
  };
  return me;
}
// run every tab's messages (each under its own storage) until the network is quiet
function settle(w, tabs) {
  for (let k = 0; k < 20; k++) { w.flush(); for (const t of tabs) t.frame(); }
  w.flush();
}

// a waiting room with the host and a friend in it
function lobby() {
  const w = world();
  const host = tab(w, 'Host'), friend = tab(w, 'Friend');
  host.join(); settle(w, [host]);
  friend.join(); settle(w, [host, friend]);
  return { w, host, friend, both: [host, friend], ids: () => w.room.room.board.map((e) => e.id) };
}

const tests = [];
const test = (name, f) => tests.push([name, f]);

// ------------------------------------------------------------------ the waiting room and the start
test('host and a friend: Start deals the same board to both, and their quest lists show it', () => {
  const w = world();
  const host = tab(w, 'Host'), friend = tab(w, 'Friend');
  host.join(); settle(w, [host]);
  friend.join(); settle(w, [host, friend]);
  assert.equal(host.session.st.phase, 'lobby'); assert.equal(friend.session.st.phase, 'lobby');
  assert.ok(host.session.isHost, 'the first in is the host');
  assert.equal(host.game.S.quests.length, 0, 'no quests in the waiting room');
  host.use(() => host.session.start()); settle(w, [host, friend]);
  const board = w.room.room.board.map((e) => e.id);
  assert.ok(board.length >= 3, `the room dealt a board (${board})`);
  for (const t of [host, friend]) {
    assert.equal(t.session.st.phase, 'play', `${t.name}: playing`);
    assert.deepEqual(t.quests().map((q) => q.id), board, `${t.name}: the quest list is the room's board`);
  }
  wait(START_DELAY + MIN_CLAIM); settle(w, [host, friend]);
  for (const t of [host, friend]) {
    assert.ok(t.game.S.started, `${t.name}: the clock runs`);
    assert.deepEqual(t.quests().map((q) => q.id), board, `${t.name}: still the board once the clock runs`);
  }
});

test('the waiting room says when the quests come, instead of an empty list', () => {
  const { host, friend } = lobby();
  assert.match(host.game.mpHud().wait, /when you start/);
  assert.match(friend.game.mpHud().wait, /when the host starts/);
});
test('Start with the line down: the waiting room stays open and says why', () => {
  const { w, host, both } = lobby();
  host.session.ui.lobby();
  host.session.net.drop(); settle(w, both);
  assert.equal(host.use(() => host.session.start()), false);
  assert.ok(host.said(/Couldn't start/), host.toasts.join(' | '));
  assert.ok(host.ui.modalOpen(), 'the waiting room is still up');
  assert.equal(w.room.room.phase, 'lobby');
});
test('a friend who presses Start is told only the host can', () => {
  const { w, friend, both } = lobby();
  friend.use(() => friend.session.start()); settle(w, both);
  assert.equal(w.room.room.phase, 'lobby');
  assert.ok(friend.said(/didn't start: Only the host \(Host\)/), friend.toasts.join(' | '));
  assert.equal(friend.session.ui.view, 'lobby', 'back in the waiting room');
});
test('a Start the room never answers: after a few seconds, say so and reopen the waiting room', () => {
  const { w, host, both } = lobby();
  w.line.lose = true;
  assert.equal(host.use(() => host.session.start()), true); host.ui.closeModal(); settle(w, both); // what the Start button does
  assert.equal(host.session.ui.view, null);
  wait(4100); settle(w, both);
  assert.ok(host.said(/never answered/), host.toasts.join(' | '));
  assert.equal(host.session.ui.view, 'lobby');
});
test('a message that throws: the session asks for the picture again and the board shows up', () => {
  const { w, host, friend, both, ids } = lobby();
  const real = friend.game.mpSemester;
  let once = true;
  friend.game.mpSemester = (...a) => { if (once) { once = false; throw new Error('boom'); } return real(...a); };
  const err = console.error; console.error = () => {};
  try { host.use(() => host.session.start()); settle(w, both); } finally { console.error = err; }
  assert.equal(once, false, 'it did throw');
  assert.deepEqual(friend.quests().map((q) => q.id), ids());
});
test('a quest list that drifts from the board (wiped, or a solo deal) is put back within a second', () => {
  const { w, host, both, ids } = lobby();
  host.use(() => host.session.start()); wait(START_DELAY + MIN_CLAIM); settle(w, both);
  const warn = console.warn; console.warn = () => {};
  try {
    host.game.S.quests = []; wait(1100); settle(w, both);
    assert.deepEqual(host.quests().map((q) => q.id), ids(), 'wiped');
    host.game.S.quests = [{ id: 'f-y', title: 'solo', kind: 'interact', done: false, prog: 0 }]; wait(1100); settle(w, both);
    assert.deepEqual(host.quests().map((q) => q.id), ids(), 'replaced by a solo deal');
    assert.equal(host.game.S.quests.length, ids().length);
  } finally { console.warn = warn; }
  const q = host.quests()[0]; q.prog = 1;
  wait(1100); settle(w, both);
  assert.equal(host.quests()[0], q, 'an in-step list is left alone (progress kept)');
});
test('a board quest this version does not know: the rest are kept and the player is told to reload', () => {
  const { w, host, both, ids } = lobby();
  host.use(() => host.session.start()); wait(START_DELAY + MIN_CLAIM); settle(w, both);
  const known = ids();
  w.room.room.board.push({ id: 'x-future', type: 'all', filler: false, by: null, at: 0, done: [], have: [], prog: {} });
  const q = host.quests()[0]; q.prog = 1;
  host.use(() => host.session.net.send({ t: 'sync' })); wait(1100); settle(w, both);
  assert.deepEqual(host.quests().map((x) => x.id), known);
  assert.equal(host.quests()[0], q, 'not dealt again because of the unknown one');
  assert.ok(host.said(/Reload the page: .*1 of its/), host.toasts.join(' | '));
});

// ------------------------------------------------------------------ punch, kiss, carry (src/mp/acts.js)
// two players face to face on the Mall, the host 2 m behind the friend's front: the host faces +z, the friend faces back
function faceOff() {
  const l = lobby(), { w, host, friend, both } = l;
  host.place(0, 0, 0); friend.place(0, 2, Math.PI);
  for (let i = 0; i < 15; i++) { wait(100); settle(w, both); } // standing still long enough that nobody looks like they're walking
  return l;
}
const step = (w, tabs, ms = 50, n = 6) => { for (let i = 0; i < n; i++) { wait(ms); settle(w, tabs); } };

test('facing someone: X K Z under their name, nothing for someone behind you', () => {
  const { w, host, friend, both } = faceOff();
  assert.equal(host.session.acts.target?.n, friend.me());
  const remote = host.session.remotes.list.get(friend.me());
  assert.equal(remote.bar.parent, remote.ch.root);
  assert.equal(remote.actionBar.parent, remote.ch.root);
  assert.ok(remote.actionBar.visible);
  assert.match(remote.actionBar.name, /^X Punch · K Kiss · Z Pick up$/);
  host.place(0, 0, Math.PI); step(w, both); // turned away (and 2 m off): nobody
  assert.equal(host.session.acts.target, null);
  assert.equal(remote.actionBar.visible, false);
});
test('punch staggers, three in a row knock them down; a kiss blushes', () => {
  const { w, host, friend, both } = faceOff();
  host.key('KeyX'); step(w, both, 50, 2);
  assert.ok(friend.player.st.knockZ > 2, `pushed away from the puncher (${friend.player.st.knockZ})`);
  assert.equal(friend.player.st.rag, null);
  host.key('KeyX'); step(w, both, 50, 2); assert.equal(friend.player.st.rag, null, 'the cooldown ate that one');
  step(w, both, 100, 4); host.key('KeyX'); step(w, both, 100, 5); host.key('KeyX'); step(w, both, 50, 2);
  assert.ok(friend.player.st.rag, 'down after three');
  assert.ok(friend.said(/Knocked down: Host landed 3/), friend.toasts.join(' | '));
  host.key('KeyK'); step(w, both, 50, 2);
  assert.ok(friend.said(/Host kissed you/));
  assert.ok(friend.player.ch.cheeks?.visible, 'blushing');
  assert.ok(host.session.remotes.list.get(friend.me()).ch.cheeks?.visible, 'and everyone sees it');
});
test('pick up: the passenger rides on the head, the prompts say how to get off, bumps leave them alone', () => {
  const { w, host, friend, both } = faceOff();
  host.key('KeyZ'); step(w, both);
  assert.equal(host.session.acts.carrying, friend.me()); assert.ok(friend.session.carried);
  assert.equal(friend.player.st.mode, 'walk');
  host.place(10, 5, 0.5); step(w, both, 60, 8); // the carrier walks off
  const fp = friend.player.st.pos;
  assert.ok(Math.hypot(fp.x - 10, fp.z - 5) < 0.5 && fp.y > 0.7, `on the head: ${fp.x.toFixed(2)}, ${fp.y.toFixed(2)}, ${fp.z.toFixed(2)}`);
  const seen = host.session.remotes.list.get(friend.me()).ch.root.position;
  assert.ok(Math.hypot(seen.x - 10, seen.z - 5) < 0.5 && seen.y > 0.7, 'the carrier sees them up there too');
  assert.equal(friend.player.ch.legL.rotation.x, -1.45, 'sitting');
  assert.deepEqual(friend.session.hint().keys[0][0], 'Space');
  assert.deepEqual(host.session.hint().keys.map((k) => k[0]), ['Z', 'X']);
  assert.equal(host.session.near(10, 5, 6, []).length, 0, 'you never bump into your own passenger');
  assert.equal(friend.use(() => friend.session.give()), false, 'no gifts from up there');
  friend.key('Space'); step(w, both);
  assert.ok(!friend.session.carried); assert.equal(host.session.acts.carrying, null);
  assert.ok(friend.player.st.vel.y > 0, 'a hop off');
});
test('carry on every ride: pick up from a skateboard, e-scooter, bike or jetpack, then ride off with them', () => {
  for (const mode of ['skate', 'scooter', 'bike', 'jetpack']) {
    const { w, host, friend, both } = faceOff();
    host.player.setMode(mode); step(w, both, 100, 3);
    host.key('KeyZ'); step(w, both);
    assert.ok(friend.session.carried, `picked up from the ${mode}`);
    assert.equal(host.player.st.mode, mode, `still on the ${mode}`);
    for (let i = 1; i <= 10; i++) { host.place(i * 2, 3 + i, 0.3); if (mode === 'jetpack') host.player.st.pos.y = 6; step(w, both, 60, 1); }
    step(w, both, 100, 12); // (the friend sees the host 110 ms late, a bit carried on: let it settle)
    const fp = friend.player.st.pos, hp = host.player.st.pos;
    assert.ok(friend.session.carried && Math.hypot(fp.x - hp.x, fp.z - hp.z) < 0.6 && fp.y > hp.y + 0.6, `still on the head on the ${mode}: ${fp.toArray().map((v) => v.toFixed(2))} vs ${hp.toArray().map((v) => v.toFixed(2))}`);
    host.player.setMode('walk'); step(w, both);
    assert.ok(friend.session.carried, `getting off the ${mode} keeps them on`);
  }
});
test('Z drops, X throws (a ragdoll), a door or a disconnect puts them down', () => {
  const { w, host, friend, both } = faceOff();
  const again = () => { friend.player.st.rag = null; friend.place(0, 2, Math.PI); host.place(0, 0, 0); step(w, both, 100, 15); host.key('KeyZ'); step(w, both); assert.ok(friend.session.carried, 'picked up'); };
  again(); host.key('KeyZ'); step(w, both);
  assert.ok(!friend.session.carried, 'dropped'); assert.equal(friend.player.st.rag, null);
  again(); host.key('KeyX'); step(w, both);
  assert.ok(!friend.session.carried && friend.player.st.rag, 'thrown');
  assert.equal(host.player.st.rag, null, 'only the thrown one ragdolls');
  assert.ok(host.session.acts.spared(friend.me()) && friend.session.acts.spared(host.me()), 'the flying one cannot bump the thrower back down');
  wait(ACT.PUNCH_COOL); again(); host.inRoom = true; step(w, both); host.inRoom = false;
  assert.ok(!friend.session.carried, 'the carrier went through a door');
  again(); host.use(() => host.session.leave(true)); step(w, [friend]);
  assert.ok(!friend.session.carried, 'the carrier left');
  assert.ok(friend.said(/Your ride left the lobby/));
});
test('a passenger who reconnects is not stuck in the air', () => {
  const { w, host, friend, both } = faceOff();
  host.key('KeyZ'); step(w, both); assert.ok(friend.session.carried);
  friend.session.net.drop(); step(w, both);
  assert.equal(host.session.acts.carrying, null, 'the room let go when the passenger dropped');
  friend.use(() => friend.session.join('TERP4')); step(w, both);
  assert.ok(!friend.session.carried);
});

let passed = 0;
for (const [name, f] of tests) { try { await f(); passed++; } catch (e) { console.error(`FAIL ${name}\n`, e); process.exitCode = 1; } }
console.log(process.exitCode ? `session tests FAILED (${passed}/${tests.length} passed)` : `session tests passed (${passed})`);
process.exit(process.exitCode || 0);
