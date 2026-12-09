// Checks for the multiplayer room (server/room.js): lobby, rejoin, host hand-off, the shared clock, race / everyone /
// team quests, points, bikes, chat, gifts, knockdowns and the results write. A fake clock and fake sockets, no network.
// Usage: node tools/roomtest.mjs
import assert from 'node:assert/strict';
import { RoomCore, lifeFor, LIFE_UNUSED, LIFE_LOBBY, LIFE_PLAY, IDLE_KICK, IDLE_WARN, FLOOD_BURST, FLOOD_RATE } from '../server/room.js';
import { POOLS } from '../src/quests.js';
import { MP_VERSION, MAX_PLAYERS, POINTS, START_DELAY, BREAK, MIN_CLAIM, questPoints, dealBoard, QUEST_BY_ID, questType, yearOf, ACT } from '../src/mp/rules.js';

const tests = [];
const test = (name, f) => tests.push([name, f]);

function world() {
  let t = 1_800_000_000_000, seed = 7;
  const io = {
    now: () => t, rng: () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296),
    send: (c, s) => { if (c.closed) throw new Error('closed'); c.got.push(s); },
    close: (c, code) => { c.closed = code; },
    persist: () => { io.saves++; }, alarm: (at) => { io.at = at; }, wipe: () => { io.wiped = true; },
    results: (d) => { io.written.push(d); return io.fail ? Promise.reject(new Error('db down')) : Promise.resolve(); },
    saves: 0, at: null, wiped: false, written: [], fail: false,
  };
  const room = new RoomCore(io);
  room.init('TERP4', { semMin: 2, sems: 2 });
  const sock = (ident = null) => { const c = { got: [], closed: 0 }; room.open(c, ident); return c; };
  // a player: a socket that said hello
  const join = (name, pid = 'g:' + name.toLowerCase().padEnd(8, 'x'), ident = null, look) => {
    const c = sock(ident);
    room.message(c, JSON.stringify({ t: 'hello', v: MP_VERSION, pid, name, look }));
    const w = msgs(c).find((m) => m.t === 'welcome');
    return { c, pid, n: w?.you, w, say: (m) => room.message(c, JSON.stringify(m)), state: (a) => room.message(c, JSON.stringify(a)) };
  };
  return { io, room, sock, join, wait: (ms) => { t += ms; }, get t() { return t; } };
}
const msgs = (c) => c.got.map((s) => JSON.parse(s));
const last = (c, type) => msgs(c).filter((m) => m.t === type).at(-1);
const all = (c, type) => msgs(c).filter((m) => m.t === type);
const clear = (...cs) => { for (const c of cs) c.got.length = 0; };
const st = (x, z, t, mode = 0) => ['s', t, x, 0, z, 0, mode, 0, 0, 0, 0, 1];
// start the game and move the clock past the countdown and the claim guard
function begin(w, host) { host.say({ t: 'start' }); w.wait(START_DELAY + MIN_CLAIM + 1); }
const board = (w) => w.room.room.board;
const sem = (w) => w.room.room.sem;

// ------------------------------------------------------------------ rules
test('deal: right size, a race, no repeats, fall-only respected', () => {
  let s = 1; const rng = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let k = 0; k < 200; k++) {
    const used = [];
    for (let sem = 0; sem < 8; sem++) {
      const b = dealBoard(sem, used, 8, rng);
      assert.equal(b.length, sem % 2 === 0 ? 3 : 4, `size sem ${sem}: 3 in Fall, 4 in Spring`);
      assert.equal(new Set(b.map((e) => e.id)).size, b.length, 'no duplicate in one board');
      for (const e of b) { const q = QUEST_BY_ID.get(e.id); assert.ok(q, e.id); assert.equal(e.type, questType(q)); if (sem % 2) assert.ok(!q.fallOnly, 'fall-only in spring'); if (e.type === 'team') assert.ok(e.need > 0); }
      if (sem === 7) assert.ok(b.some((e) => e.id === 'n-trivia'), 'final exam in the last semester');
      used.push(...b.map((e) => e.id));
    }
  }
});
test('deal: every board has a race quest, and at most two (while the pool allows)', () => {
  for (let k = 0; k < 300; k++) for (let sem = 0; sem < 8; sem++) {
    const b = dealBoard(sem, [], 8), races = b.filter((e) => e.type === 'race').length;
    assert.ok(races >= 1, `sem ${sem}`); assert.ok(races <= 2, `sem ${sem}: ${races} races`);
  }
});
test('deal: starred quests first, fillers only when nothing else is left', () => {
  let s = 3; const rng = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let k = 0; k < 300; k++) {
    const used = [];
    for (let sem = 0; sem < 8; sem++) {
      const b = dealBoard(sem, used, 8, rng).map((e) => QUEST_BY_ID.get(e.id));
      const left = POOLS[yearOf(sem)].filter((q) => !used.includes(q.id) && !b.includes(q) && (sem % 2 === 0 || !q.fallOnly));
      const races = b.filter((q) => questType(q) === 'race').length;
      // a starred quest is only left out for the board's other stars, or because the race limit was reached
      // (or for the one race every lobby board gets, when no starred race was left)
      const forced = races === 1 && b.some((q) => questType(q) === 'race' && !q.star) && !left.some((q) => q.star && questType(q) === 'race');
      const plain = b.filter((q) => !q.star).length - (forced ? 1 : 0);
      if (plain > 0) for (const q of left.filter((x) => x.star)) assert.ok(questType(q) === 'race' && races >= 2, `sem ${sem}: ${q.id} left out for ${b.map((x) => x.id)}`);
      if (b.some((q) => q.filler)) assert.deepEqual(left.filter((q) => !q.filler).map((q) => q.id), [], `sem ${sem}: a filler while new quests were left`);
      used.push(...b.map((q) => q.id));
    }
  }
  const first = dealBoard(0, [], 2, () => 0.5).map((e) => QUEST_BY_ID.get(e.id));
  assert.ok(first.every((q) => q.star), 'Freshman Fall: all starred (there are four)');
});
test('points table', () => {
  assert.equal(questPoints({ type: 'race' }), 300);
  assert.equal(questPoints({ type: 'all' }, 0), 200); assert.equal(questPoints({ type: 'all' }, 1), 150); assert.equal(questPoints({ type: 'all' }, 3), 100);
  assert.equal(questPoints({ type: 'all', filler: true }, 0), 100); assert.equal(questPoints({ type: 'all', filler: true }, 5), 50);
});

// ------------------------------------------------------------------ lobby
test('join: welcome, host, others told, names deduped', () => {
  const w = world();
  const a = w.join('Alex'), b = w.join('alex', 'g:alex2xxxx');
  assert.equal(a.n, 1); assert.equal(b.n, 2);
  assert.equal(a.w.host, 1); assert.equal(a.w.code, 'TERP4'); assert.equal(a.w.phase, 'lobby');
  assert.equal(last(a.c, 'join').p.name, 'alex 2');
  assert.equal(b.w.players.length, 2);
  assert.equal(w.room.info().online, 2);
});
test('hello: wrong version and bad pid are refused', () => {
  const w = world();
  const c = w.sock(); w.room.message(c, JSON.stringify({ t: 'hello', v: MP_VERSION + 1, pid: 'g:abcdefgh', name: 'x' }));
  assert.equal(last(c, 'err').code, 'version'); assert.equal(c.closed, 4000);
  const d = w.sock(); w.room.message(d, JSON.stringify({ t: 'hello', v: MP_VERSION, pid: 'u:spoof', name: 'x' }));
  assert.equal(last(d, 'err').code, 'bad');
});
test('signed in: the server identity wins over the client pid', () => {
  const w = world();
  const a = w.join('whatever', 'g:aaaaaaaa', { uid: 'g:123', uname: 'TerpMaster' });
  assert.equal(a.w.players[0].name, 'TerpMaster'); assert.equal(a.w.players[0].signed, true);
  assert.ok(w.room.room.players['u:g:123']);
});
test('full lobby', () => {
  const w = world();
  for (let i = 0; i < MAX_PLAYERS; i++) w.join('p' + i + 'aaaaaa');
  const x = w.join('late', 'g:lateeeee');
  assert.equal(last(x.c, 'err').code, 'full'); assert.equal(x.c.closed, 4003);
});
test('rejoin keeps the number and points; old socket replaced', () => {
  const w = world();
  const a = w.join('Alex'), b = w.join('Sam'); begin(w, a);
  const e = board(w).find((x) => x.type === 'all');
  a.say({ t: 'quest', qid: e.id, sem: 0 });
  const pts = w.room.player(a.n).pts; assert.ok(pts > 0);
  const a2 = w.join('Alex', a.pid);
  assert.equal(a2.n, a.n); assert.equal(a.c.closed, 4001);
  assert.equal(a2.w.players.find((p) => p.n === a.n).pts, pts);
  assert.equal(last(b.c, 'join').back, true);
  w.room.close(a.c); // the old socket's close event: must not knock the new one offline
  assert.equal(w.room.player(a.n).online, true);
});
test('host hands off, waiting-room leavers drop off the list', () => {
  const w = world();
  const a = w.join('Alex'), b = w.join('Sam');
  w.room.close(a.c);
  assert.equal(last(b.c, 'left').host, b.n);
  assert.equal(w.room.room.players[a.pid], undefined);
  b.say({ t: 'start' }); assert.equal(w.room.room.phase, 'play');
});
test('only the host starts or changes settings', () => {
  const w = world();
  const a = w.join('Alex'), b = w.join('Sam');
  b.say({ t: 'settings', semMin: 12, sems: 8 }); assert.deepEqual(w.room.room.settings, { semMin: 2, sems: 2 });
  a.say({ t: 'settings', semMin: 12, sems: 99 }); assert.deepEqual(w.room.room.settings, { semMin: 12, sems: 2 });
  b.say({ t: 'start' }); assert.equal(w.room.room.phase, 'lobby');
  assert.match(last(b.c, 'err')?.message || '', /Only the host \(Alex\)/, 'a refused Start is answered, not ignored');
  a.say({ t: 'start' }); assert.equal(w.room.room.phase, 'play');
  clear(a.c); a.say({ t: 'start' });
  assert.equal(last(a.c, 'welcome')?.phase, 'play', 'Start once it is going: the whole picture again');
  assert.equal(last(a.c, 'welcome').board.length, w.room.room.board.length);
});

// ------------------------------------------------------------------ positions
test('state relays to everyone else, with the sender number; junk is dropped', () => {
  const w = world();
  const a = w.join('Alex'), b = w.join('Sam'); clear(a.c, b.c);
  a.state(st(10, -5, w.t));
  const got = b.c.got.map((s) => JSON.parse(s)).find((m) => Array.isArray(m));
  assert.deepEqual(got.slice(0, 3), ['s', a.n, w.t]); assert.equal(got[3], 10);
  assert.equal(a.c.got.length, 0, 'not echoed back');
  clear(b.c);
  a.state(['s', w.t, NaN, 0, 0, 0, 0, 0, 0, 0, 0, 1]); a.state(['s', w.t, 1e9, 0, 0, 0, 0, 0, 0, 0, 0, 1]); a.state(['s', 1, 2, 3]); a.state(['s', w.t, 1, 0, 1, 0, 9, 0, 0, 0, 0, 1]);
  b.c.got.length === 0 || assert.fail('junk relayed');
  a.state(st(1, 1, w.t - 999999)); // a clock far behind ours is clamped
  const m = JSON.parse(b.c.got.at(-1)); assert.ok(m[2] >= w.t - 2000);
  const c = w.join('Late'); assert.equal(c.w.states.length, 1); assert.equal(c.w.states[0][0], a.n);
});

// ------------------------------------------------------------------ quests
test('nothing counts before the clock runs', () => {
  const w = world();
  const a = w.join('Alex'); a.say({ t: 'start' });
  const e = board(w)[0];
  a.say({ t: 'quest', qid: e.id, sem: 0 });
  assert.equal(last(a.c, 'claim').why, 'early');
  w.wait(START_DELAY + MIN_CLAIM + 1);
  a.say({ t: 'quest', qid: e.id, sem: 0 });
  assert.ok(w.room.player(a.n).pts > 0);
});
test('race: first message wins, the other is told by how much', () => {
  const w = world();
  const a = w.join('Alex'), b = w.join('Sam'), c = w.join('Kim'); begin(w, a);
  const e = board(w).find((x) => x.type === 'race'); assert.ok(e);
  b.say({ t: 'prog', qid: e.id, sem: 0, step: 1 });
  assert.equal(last(a.c, 'prog').n, b.n);
  a.say({ t: 'quest', qid: e.id, sem: 0 });
  w.wait(400);
  b.say({ t: 'quest', qid: e.id, sem: 0 });
  assert.equal(w.room.player(a.n).pts, POINTS.RACE);
  assert.equal(w.room.player(b.n).pts, 0);
  const lose = last(b.c, 'claim'); assert.equal(lose.ok, false); assert.equal(lose.why, 'taken'); assert.equal(lose.by, a.n); assert.equal(lose.late, 400);
  for (const p of [a, b, c]) assert.equal(last(p.c, 'quest').n, a.n);
  assert.equal(w.room.player(a.n).q, 1);
});
test('everyone quest: all can finish, place bonus by order, no double credit', () => {
  const w = world();
  const a = w.join('Alex'), b = w.join('Sam'), c = w.join('Kim'), d = w.join('Lee'); begin(w, a);
  const e = board(w).find((x) => x.type === 'all');
  for (const p of [c, a, d, b]) p.say({ t: 'quest', qid: e.id, sem: 0 });
  c.say({ t: 'quest', qid: e.id, sem: 0 });
  const pts = (p) => w.room.player(p.n).pts;
  assert.equal(pts(c), questPoints(e, 0)); assert.equal(pts(a), questPoints(e, 1)); assert.equal(pts(d), questPoints(e, 2)); assert.equal(pts(b), questPoints(e, 3));
  assert.deepEqual(e.done, [c.n, a.n, d.n, b.n]);
});
test('a player cannot sweep the board in one burst', () => {
  const w = world();
  const a = w.join('Alex'); begin(w, a);
  const [e1, e2] = board(w).filter((x) => x.type !== 'team');
  a.say({ t: 'quest', qid: e1.id, sem: 0 }); a.say({ t: 'quest', qid: e2.id, sem: 0 });
  assert.equal(last(a.c, 'claim').why, 'fast');
  w.wait(1000); a.say({ t: 'quest', qid: e2.id, sem: 0 });
  assert.equal(w.room.player(a.n).q, 2);
});
test('stale and unknown quests are refused', () => {
  const w = world();
  const a = w.join('Alex'); begin(w, a);
  a.say({ t: 'quest', qid: board(w)[0].id, sem: 1 }); assert.equal(last(a.c, 'claim').why, 'stale');
  a.say({ t: 'quest', qid: 'f-nope', sem: 0 }); assert.equal(last(a.c, 'claim').why, 'unknown');
});
test('team quest: everyone adds, new pieces only, the whole lobby scores on completion', () => {
  const w = world();
  const a = w.join('Alex'), b = w.join('Sam'); a.say({ t: 'start' });
  const r = w.room.room, e = { id: 'n-t7', type: 'team', filler: false, need: 7, by: null, at: 0, done: [], have: [], prog: {} }; r.board = [e];
  w.wait(START_DELAY + MIN_CLAIM + 1);
  a.say({ t: 'team', qid: 'n-t7', sem: 0, add: ['McKeldin', 'Stadium', 'McKeldin'] });
  b.say({ t: 'team', qid: 'n-t7', sem: 0, add: ['Stadium', 'Xfinity'] });
  assert.equal(e.have.length, 3);
  assert.equal(w.room.player(a.n).pts, 2 * POINTS.TEAM_ADD); assert.equal(w.room.player(b.n).pts, POINTS.TEAM_ADD);
  b.say({ t: 'team', qid: 'n-t7', sem: 0, add: ['A', 'B', 'C', 'D', 'E'] });
  assert.equal(e.have.length, 7);
  assert.equal(last(a.c, 'team').done, true);
  assert.equal(w.room.player(a.n).pts, 2 * POINTS.TEAM_ADD + POINTS.TEAM + POINTS.CLEAR_BOARD);
  assert.equal(w.room.player(b.n).pts, 5 * POINTS.TEAM_ADD + POINTS.TEAM + POINTS.CLEAR_BOARD);
  assert.equal(r.sem, 1, 'the cleared board ended the semester early');
});
test('bonus and curse: once each, bounded', () => {
  const w = world();
  const a = w.join('Alex'); begin(w, a);
  a.say({ t: 'bonus', qid: 'e-8am', sem: 0 }); a.say({ t: 'bonus', qid: 'e-8am', sem: 0 }); a.say({ t: 'bonus', qid: 'nope', sem: 0 });
  a.say({ t: 'bonus', qid: 'c-advising-0-4', sem: 0 });
  a.say({ t: 'curse', kind: 'mid', sem: 0 }); a.say({ t: 'curse', kind: 'mid', sem: 0 }); a.say({ t: 'curse', kind: 'near', sem: 0 });
  assert.equal(w.room.player(a.n).pts, POINTS.BONUS + POINTS.CURSE_CLEARED + POINTS.CIRCLE_MID + POINTS.CIRCLE_NEAR);
});

// ------------------------------------------------------------------ the clock
test('semester ends on the clock, next deals, game ends with results written once', async () => {
  const w = world();
  const a = w.join('Alex', 'g:alexxxxx', { uid: 'g:1', uname: 'Alex' }), b = w.join('Sam'); begin(w, a);
  const r = w.room.room;
  assert.equal(w.io.at, r.semStart + r.semLen, 'alarm at the semester end');
  const ids0 = board(w).map((e) => e.id);
  w.wait(r.semLen); w.room.alarm();
  assert.equal(r.sem, 1); assert.equal(last(a.c, 'semEnd').early, false);
  assert.ok(board(w).every((e) => !ids0.includes(e.id)), 'no repeat from last semester');
  assert.equal(r.semStart, w.t + BREAK);
  a.say({ t: 'quest', qid: board(w).find((e) => e.type === 'race').id, sem: 1 }); // during the break: too early
  assert.equal(w.room.player(a.n).pts, 0);
  w.wait(BREAK + MIN_CLAIM + 1);
  a.say({ t: 'quest', qid: board(w).find((e) => e.type === 'race').id, sem: 1 });
  w.wait(r.semLen); w.room.alarm();
  assert.equal(r.phase, 'results');
  const res = last(b.c, 'results').results;
  assert.equal(res.standings[0].name, 'Alex'); assert.equal(res.standings[0].pts, POINTS.RACE);
  assert.equal(w.io.written.length, 1); assert.equal(w.io.written[0].rows.length, 1, 'only signed-in players are written');
  await Promise.all(w.room.pending);
  assert.equal(r.resultsWritten, true);
  w.room.tick(); assert.equal(w.io.written.length, 1);
});
test('sync: a game that missed the end of the semester gets the whole picture (and moves the clock)', () => {
  const w = world();
  const a = w.join('Alex'); begin(w, a);
  w.room.room.settings.sems = 1;
  w.wait(w.room.room.semLen + 4000); clear(a.c);
  a.say({ t: 'sync' });
  assert.equal(w.room.room.phase, 'results');
  const wl = last(a.c, 'welcome'); assert.equal(wl.phase, 'results'); assert.ok(wl.results);
});
test('a state message alone moves the clock along (no alarm needed)', () => {
  const w = world();
  const a = w.join('Alex'); begin(w, a);
  w.wait(w.room.room.semLen + 10);
  a.state(st(0, 0, w.t));
  assert.equal(w.room.room.sem, 1);
});
test('play again: back to the waiting room, scores reset, leavers dropped', () => {
  const w = world();
  const a = w.join('Alex'), b = w.join('Sam'); begin(w, a);
  a.say({ t: 'quest', qid: board(w).find((e) => e.type === 'race').id, sem: 0 });
  w.room.close(b.c);
  w.room.room.settings.sems = 1; w.wait(w.room.room.semLen); w.room.alarm();
  assert.equal(w.room.room.phase, 'results');
  clear(a.c); a.say({ t: 'again' });
  assert.equal(w.room.room.phase, 'lobby'); assert.equal(w.room.player(a.n).pts, 0);
  assert.equal(last(a.c, 'welcome').players.length, 1);
});
test('empty room expires', () => {
  const w = world();
  const a = w.join('Alex'); w.room.close(a.c);
  assert.equal(lifeFor(w.room.room), LIFE_LOBBY);
  assert.equal(w.io.at, w.room.room.emptySince + LIFE_LOBBY);
  w.wait(LIFE_LOBBY - 1); w.room.alarm(); assert.equal(w.room.exists, true, 'not a moment early');
  w.wait(1); w.room.alarm();
  assert.equal(w.io.wiped, true); assert.equal(w.room.exists, false);
  assert.equal(w.room.init('TERP4', {}), true, 'the code can be reused');
});
test('lifetimes: a lobby nobody ever joined goes first, mid-game lasts longest', () => {
  const w = world();
  assert.equal(w.io.at, w.room.room.created + LIFE_UNUSED, 'never used');
  w.wait(LIFE_UNUSED); w.room.alarm(); assert.equal(w.room.exists, false);
  const v = world();
  const a = v.join('Alex'); begin(v, a); v.room.close(a.c);
  assert.equal(lifeFor(v.room.room), LIFE_PLAY);
  v.room.room.settings.semMin = 60; v.room.room.semLen = 3600e3; v.room.reschedule(); // (a long semester: nothing ends meanwhile)
  v.wait(LIFE_LOBBY + 1); v.room.alarm(); assert.equal(v.room.exists, true, 'a dropped player can come back mid-game');
  const b = v.join('Alex'); assert.equal(b.n, a.n, 'back in');
  v.room.close(b.c); v.wait(LIFE_PLAY); v.room.alarm(); assert.equal(v.room.exists, false);
});
test('lifetimes: a game that ends while the room is empty keeps its results for the full lobby lifetime', () => {
  const w = world();
  const a = w.join('Alex'); begin(w, a); w.room.room.settings.sems = 1;
  w.room.close(a.c);
  w.wait(w.room.room.semStart + w.room.room.semLen - w.t); w.room.alarm();
  const end = w.t;
  assert.equal(w.room.room.phase, 'results'); assert.equal(w.room.room.emptySince, end);
  assert.equal(w.io.at, end + LIFE_LOBBY);
  w.wait(LIFE_LOBBY - 1); w.room.alarm(); assert.equal(w.room.exists, true);
  w.wait(1); w.room.alarm(); assert.equal(w.room.exists, false);
});

// ------------------------------------------------------------------ idle players
test('idle: warned a minute before, kicked with 4005 after 15 minutes', () => {
  const w = world();
  const a = w.join('Alex'), start = w.t;
  assert.equal(w.io.at, start + IDLE_KICK - IDLE_WARN, 'the alarm is set for the warning');
  w.wait(IDLE_KICK - IDLE_WARN - 1); w.room.alarm(); assert.equal(all(a.c, 'idle').length, 0, 'not yet');
  w.wait(1); w.room.alarm();
  assert.deepEqual(last(a.c, 'idle'), { t: 'idle', at: start + IDLE_KICK });
  assert.equal(w.io.at, start + IDLE_KICK);
  w.room.alarm(); assert.equal(all(a.c, 'idle').length, 1, 'warned once');
  w.wait(IDLE_WARN); w.room.alarm();
  assert.equal(a.c.closed, 4005);
  assert.equal(w.room.room.players[a.pid], undefined, 'kicked from the waiting room: off the list');
  assert.equal(w.room.online().length, 0);
});
test('idle: moving after the warning cancels it', () => {
  const w = world();
  const a = w.join('Alex'); a.state(st(0, 0, w.t));
  w.wait(IDLE_KICK - IDLE_WARN); w.room.alarm(); assert.ok(last(a.c, 'idle').at);
  w.wait(30e3); a.state(st(1, 0, w.t));
  assert.deepEqual(last(a.c, 'idle'), { t: 'idle', at: 0 }, 'told to take the warning down');
  w.wait(30e3); w.room.alarm(); assert.equal(a.c.closed, 0, 'still in');
  w.wait(IDLE_KICK - 30e3 - 1); w.room.alarm(); assert.equal(a.c.closed, 0, 'warned again, not kicked yet');
  w.wait(1); w.room.alarm(); assert.equal(a.c.closed, 4005, 'idle again for 15 minutes from the move');
});
test('idle: standing still, pings, sync and the shuttle are not activity; moving, chat and quests are', () => {
  const w = world();
  const a = w.join('Alex'); a.state(st(5, 5, w.t));
  const act = () => w.room.live.get(a.n).activeAt;
  const t0 = act(); w.wait(1000);
  a.state(st(5.01, 5, w.t)); a.say({ t: 'ping', c: 1 }); a.say({ t: 'sync' });
  assert.equal(act(), t0, 'standing still, ping, sync');
  const bus = (x) => { const f = st(x, 5, w.t); f[11] = 8 | 1; return f; }; // F.BUS | F.GROUND
  a.state(bus(5)); assert.equal(act(), w.t, 'getting on the shuttle changes the flags'); w.wait(1000);
  a.state(bus(40)); assert.equal(act(), w.t - 1000, 'riding the shuttle along');
  a.state(st(40, 5, w.t)); assert.equal(act(), w.t, 'getting off'); w.wait(1000);
  a.state(st(41, 5, w.t)); assert.equal(act(), w.t, 'walking'); w.wait(1000);
  const jet = st(41, 5, w.t, 1); a.state(jet); assert.equal(act(), w.t, 'a mode change'); w.wait(1000);
  a.say({ t: 'chat', text: 'hi' }); assert.equal(act(), w.t, 'chat'); w.wait(1000);
  a.say({ t: 'quest', qid: 'nope', sem: 0 }); assert.equal(act(), w.t, 'a quest message');
});
test('idle: one AFK player of two is kicked, the other stays, the room lives on', () => {
  const w = world();
  const a = w.join('Alex'), b = w.join('Sam'); begin(w, a);
  w.room.room.settings.semMin = 60; w.room.room.semLen = 3600e3; w.room.reschedule();
  for (let t = 0; t < IDLE_KICK + IDLE_WARN; t += 60e3) { w.wait(60e3); b.state(st(t / 1000, 0, w.t)); w.room.alarm(); }
  assert.equal(a.c.closed, 4005); assert.equal(b.c.closed, 0);
  assert.equal(last(b.c, 'left').n, a.n);
  assert.equal(w.room.room.phase, 'play'); assert.equal(w.room.exists, true);
  assert.equal(w.io.written.length, 0);
});
test('idle: the whole lobby idles out mid-game: the game ends, results are written once, then the room expires', () => {
  const w = world();
  const a = w.join('Alex', 'g:alexxxxx', { uid: 'g:1', uname: 'Alex' }), b = w.join('Sam');
  begin(w, a);
  w.room.room.settings.semMin = 60; w.room.room.semLen = 3600e3; w.room.reschedule();
  a.say({ t: 'quest', qid: board(w).find((e) => e.type === 'race').id, sem: 0 }); // (points, so there are results to write)
  for (let i = 0; i < 20; i++) { w.wait(60e3); w.room.alarm(); }
  assert.equal(a.c.closed, 4005); assert.equal(b.c.closed, 4005);
  assert.equal(w.room.room.phase, 'results');
  assert.equal(w.io.written.length, 1, 'results written once');
  const end = w.room.room.results.at;
  assert.equal(w.room.room.emptySince, end);
  w.wait(end + LIFE_LOBBY - w.t - 1); w.room.alarm(); assert.equal(w.room.exists, true);
  w.wait(1); w.room.alarm(); assert.equal(w.room.exists, false);
  assert.equal(w.io.written.length, 1);
});
test('idle: a room woken from hibernation remembers when each player was last active', () => {
  const w = world();
  const a = w.join('Alex'), start = w.t;
  const room2 = new RoomCore(w.io); room2.load(w.room.room); // the Durable Object woke up: a new core, same sockets
  w.wait(5 * 60e3);
  room2.restore(a.c, a.n, null, start);
  w.wait(IDLE_KICK - 5 * 60e3); room2.alarm(); room2.alarm();
  assert.equal(a.c.closed, 4005, 'kicked on time, not 15 minutes after the wake');
  const b = { got: [], closed: 0 }; room2.restore(b, 7, null, null);
  assert.equal(room2.live.get(7).activeAt, w.t, 'no time saved: a grace period from the wake');
});

// ------------------------------------------------------------------ flood
test('flood: a burst over the limit closes the socket with 4006; a normal stream never does', () => {
  const w = world();
  const a = w.join('Alex'), b = w.join('Sam');
  for (let i = 1; i < FLOOD_BURST; i++) a.say({ t: 'ping', c: i }); // (the hello was the first)
  assert.equal(a.c.closed, 0, `${FLOOD_BURST} at once is allowed`);
  a.say({ t: 'ping', c: 0 });
  assert.equal(a.c.closed, 4006); assert.equal(w.room.online().length, 1, 'gone from the lobby');
  const s = w.sock(); for (let i = 0; i <= FLOOD_BURST; i++) w.room.message(s, 'x'); assert.equal(s.closed, 4006, 'before the hello too');
  for (let i = 0; i < 60 * 30; i++) { // a minute of 30 messages a second: state frames, pings, chat
    w.wait(1000 / 30); i % 2 ? b.state(st(i / 10, 0, w.t)) : b.say({ t: i % 30 ? 'ping' : 'chat', c: i, text: 'x' });
  }
  assert.equal(b.c.closed, 0);
  assert.ok(FLOOD_RATE >= 30);
});
test('init refuses an existing room', () => {
  const w = world(); assert.equal(w.room.init('TERP4', {}), false);
});

// ------------------------------------------------------------------ bikes
test('bike: one rider; a second grab is refused; park moves it for everyone', () => {
  const w = world();
  const a = w.join('Alex'), b = w.join('Sam');
  a.say({ t: 'ride', id: 'bike:12', x: 5, z: 6, ry: 1 });
  assert.equal(last(b.c, 'veh').by, a.n);
  b.say({ t: 'ride', id: 'bike:12' });
  assert.equal(last(b.c, 'ride').ok, false); assert.equal(w.room.room.veh['bike:12'].by, a.n);
  b.say({ t: 'park', id: 'bike:12', x: 0, z: 0, ry: 0 }); assert.equal(w.room.room.veh['bike:12'].by, a.n, 'only the rider parks it');
  a.say({ t: 'park', id: 'bike:12', x: 50.123, z: -20, ry: 2 });
  const v = last(b.c, 'veh'); assert.deepEqual([v.by, v.x, v.z, v.ry], [null, 50.12, -20, 2]);
  b.say({ t: 'ride', id: 'bike:12' }); assert.equal(w.room.room.veh['bike:12'].by, b.n);
  a.say({ t: 'ride', id: 'nope:1' }); a.say({ t: 'ride', id: 'bike:abc' });
  assert.equal(Object.keys(w.room.room.veh).length, 1);
});
test('bike: hopping onto another parks the first; leaving parks it where you were', () => {
  const w = world();
  const a = w.join('Alex'), b = w.join('Sam');
  a.say({ t: 'ride', id: 'bike:1', x: 0, z: 0 });
  a.state(st(30, 40, w.t, 2));
  a.say({ t: 'ride', id: 'scooter:3', x: 31, z: 40 });
  assert.equal(w.room.room.veh['bike:1'].by, null); assert.equal(w.room.room.veh['bike:1'].x, 30);
  a.state(st(80, -10, w.t, 1));
  w.room.close(a.c);
  const v = w.room.room.veh['scooter:3']; assert.deepEqual([v.by, v.x, v.z], [null, 80, -10]);
  assert.equal(last(b.c, 'veh').id, 'scooter:3');
});
test('bike: a rider who went offline does not block it', () => {
  const w = world();
  const a = w.join('Alex'), b = w.join('Sam');
  a.say({ t: 'ride', id: 'bike:2', x: 1, z: 1 });
  w.room.room.players[a.pid].online = false; // (e.g. restored state with a stale rider)
  b.say({ t: 'ride', id: 'bike:2' }); assert.equal(w.room.room.veh['bike:2'].by, b.n);
});

// ------------------------------------------------------------------ chat, gifts, hits, offerings
test('chat: cleaned, kept, rate-limited', () => {
  const w = world();
  const a = w.join('Alex'), b = w.join('Sam');
  a.say({ t: 'chat', text: '  hi\u0000 <b>there</b>   ' + 'x'.repeat(300) });
  const m = last(b.c, 'chat'); assert.equal(m.name, 'Alex'); assert.ok(m.text.startsWith('hi <b>there</b> x')); assert.equal(m.text.length, 140);
  for (let i = 0; i < 6; i++) a.say({ t: 'chat', text: 'spam' + i });
  assert.equal(all(b.c, 'chat').length, 5); assert.equal(last(a.c, 'err').code, 'slow');
  w.wait(10001); a.say({ t: 'chat', text: 'ok' }); assert.equal(last(b.c, 'chat').text, 'ok');
  const c = w.join('Kim'); assert.equal(c.w.chat.at(-1).text, 'ok');
});
test('give: needs to be close; the receiver answers; leaving answers for them', () => {
  const w = world();
  const a = w.join('Alex'), b = w.join('Sam');
  a.state(st(0, 0, w.t)); b.state(st(20, 0, w.t));
  a.say({ t: 'give', to: b.n, item: 'apple', gid: 'g1' }); assert.equal(last(a.c, 'giveResult').why, 'far');
  b.state(st(2, 0, w.t));
  a.say({ t: 'give', to: b.n, item: 'apple', gid: 'g2' });
  assert.equal(last(b.c, 'gift').item, 'apple');
  b.say({ t: 'giftAck', gid: 'g2', ok: true }); assert.equal(last(a.c, 'giveResult').ok, true);
  a.say({ t: 'give', to: b.n, item: 'apple', gid: 'g3' }); b.say({ t: 'giftAck', gid: 'g3', ok: false });
  assert.deepEqual([last(a.c, 'giveResult').ok, last(a.c, 'giveResult').why], [false, 'full']);
  a.say({ t: 'give', to: b.n, item: 'apple', gid: 'g4' }); w.room.close(b.c);
  assert.deepEqual([last(a.c, 'giveResult').gid, last(a.c, 'giveResult').ok], ['g4', false]);
  a.say({ t: 'give', to: a.n, item: 'apple', gid: 'g5' }); assert.equal(last(a.c, 'giveResult').why, 'gone');
  a.say({ t: 'give', to: 99, item: '<script>', gid: 'g6' }); assert.equal(last(a.c, 'giveResult').why, 'bad');
});
test('hit: in range, with cooldowns', () => {
  const w = world();
  const a = w.join('Alex'), b = w.join('Sam');
  a.state(st(0, 0, w.t)); b.state(st(1, 0, w.t));
  a.say({ t: 'hit', to: b.n, vx: 8, vy: 4, vz: 0 }); assert.equal(all(b.c, 'hit').length, 1);
  w.wait(1000); a.say({ t: 'hit', to: b.n, vx: 8, vy: 4, vz: 0 }); assert.equal(all(b.c, 'hit').length, 1, 'victim cooldown');
  w.wait(2000); a.say({ t: 'hit', to: b.n, vx: 999, vy: 4, vz: 0 }); assert.equal(all(b.c, 'hit').length, 1, 'absurd speed');
  b.state(st(30, 0, w.t)); a.say({ t: 'hit', to: b.n, vx: 8, vy: 4, vz: 0 }); assert.equal(all(b.c, 'hit').length, 1, 'too far');
  b.state(st(1, 1, w.t)); a.say({ t: 'hit', to: b.n, vx: 8, vy: 4, vz: 0 }); assert.equal(last(b.c, 'hit').from, a.n);
});
test('offerings and tour crashes reach the others; offerings are kept for latecomers', () => {
  const w = world();
  const a = w.join('Alex'), b = w.join('Sam');
  a.say({ t: 'offer', ti: 2, kind: 'flower' }); a.say({ t: 'offer', ti: 9, kind: 'flower' });
  assert.equal(all(b.c, 'offer').length, 1); assert.equal(all(a.c, 'offer').length, 0);
  a.say({ t: 'tour', x: 5, z: 5 }); a.say({ t: 'tour', x: 5, z: 5 });
  assert.equal(all(b.c, 'tour').length, 1);
  assert.deepEqual(w.join('Kim').w.offerings, [[2, 'flower']]);
});
// ------------------------------------------------------------------ punch, kiss, carry
test('act: punch and kiss reach everyone else, in range, with a cooldown', () => {
  const w = world();
  const a = w.join('Alex'), b = w.join('Sam'), c = w.join('Kim');
  a.state(st(0, 0, w.t)); b.state(st(2, 0, w.t)); c.state(st(50, 0, w.t)); clear(a.c, b.c, c.c);
  a.say({ t: 'act', a: 'punch', to: b.n });
  assert.deepEqual(last(b.c, 'act'), { t: 'act', a: 'punch', from: a.n, to: b.n });
  assert.ok(last(c.c, 'act'), 'onlookers see it too'); assert.equal(last(a.c, 'act'), undefined, 'not echoed to the puncher');
  a.say({ t: 'act', a: 'punch', to: b.n }); assert.equal(all(b.c, 'act').length, 1, 'cooldown');
  w.wait(ACT.PUNCH_COOL); a.say({ t: 'act', a: 'kiss', to: b.n }); assert.equal(last(b.c, 'act').a, 'kiss');
  w.wait(1000); a.say({ t: 'act', a: 'kiss', to: c.n }); assert.equal(all(c.c, 'act').length, 2, 'out of range: nothing');
  w.wait(1000); a.say({ t: 'act', a: 'lick', to: b.n }); a.say({ t: 'act', a: 'punch', to: a.n });
  assert.equal(all(b.c, 'act').length, 2, 'unknown acts and yourself: nothing');
});
test('carry: one passenger each, no chains, told to everyone; either can end it', () => {
  const w = world();
  const a = w.join('Alex'), b = w.join('Sam'), c = w.join('Kim');
  for (const [p, x] of [[a, 0], [b, 1], [c, 2]]) p.state(st(x, 0, w.t));
  clear(a.c, b.c, c.c);
  a.say({ t: 'carry', to: b.n });
  for (const p of [a, b, c]) assert.deepEqual(last(p.c, 'carry'), { t: 'carry', by: a.n, n: b.n });
  c.say({ t: 'carry', to: b.n }); assert.equal(last(c.c, 'carry').why, 'busy', 'already carried');
  c.say({ t: 'carry', to: a.n }); assert.equal(last(c.c, 'carry').why, 'busy', 'busy carrying');
  b.say({ t: 'carry', to: c.n }); assert.equal(last(b.c, 'carry').why, 'busy', 'a passenger carries nobody');
  assert.deepEqual(c.w ? w.join('Lee').w.carry : null, [[a.n, b.n]], 'latecomers see who is on whose head');
  b.say({ t: 'drop', how: 'jump' });
  assert.deepEqual(last(c.c, 'drop'), { t: 'drop', by: a.n, n: b.n, how: 'jump' });
  a.say({ t: 'carry', to: b.n }); b.say({ t: 'drop', how: 'throw', vx: 9, vy: 7, vz: 0 });
  assert.equal(w.room.carry.size, 1, 'only the carrier throws');
  a.say({ t: 'drop', how: 'throw', vx: 99, vy: 7, vz: 0 }); assert.equal(w.room.carry.size, 1, 'a wild throw is refused');
  a.say({ t: 'drop', how: 'throw', vx: 12, vy: 7, vz: 1 });
  assert.deepEqual(last(b.c, 'drop'), { t: 'drop', by: a.n, n: b.n, how: 'throw', vx: 12, vy: 7, vz: 1 });
});
test('carry: refused far away, on the bus or knocked down; leaving lets the passenger go', () => {
  const w = world();
  const a = w.join('Alex'), b = w.join('Sam');
  a.state(st(0, 0, w.t)); b.state(st(30, 0, w.t));
  a.say({ t: 'carry', to: b.n }); assert.equal(last(a.c, 'carry').why, 'far');
  const bus = st(1, 0, w.t); bus[11] = 1 | 8; b.state(bus);
  a.say({ t: 'carry', to: b.n }); assert.equal(last(a.c, 'carry').why, 'busy', 'on the bus');
  b.state(st(1, 0, w.t)); a.say({ t: 'carry', to: b.n }); assert.equal(w.room.carry.get(a.n), b.n);
  clear(b.c); w.room.close(a.c);
  assert.deepEqual(last(b.c, 'drop'), { t: 'drop', by: a.n, n: b.n, how: 'left' });
  assert.equal(w.room.carry.size, 0);
});

test('ping is answered with the server time', () => {
  const w = world();
  const a = w.join('Alex'); a.say({ t: 'ping', c: 123 });
  assert.deepEqual(last(a.c, 'pong'), { t: 'pong', c: 123, s: w.t });
});
test('garbage never throws', () => {
  const w = world();
  const a = w.join('Alex');
  for (const s of ['', '{', '[', 'null', '[1,2]', '{"t":"quest"}', '{"t":"ride","id":5}', '{"t":"give"}', '{"t":"team","add":"x"}', '{"t":"__proto__"}', '{"t":"constructor"}', '{"t":"act"}', '{"t":"act","a":"punch","to":"x"}', '{"t":"carry","to":null}', '{"t":"drop","how":"throw"}', '{"t":"drop","how":"__proto__"}', 'x'.repeat(5000)]) w.room.message(a.c, s);
  w.room.message({ got: [] }, '{"t":"chat","text":"who am i"}');
  assert.equal(w.room.player(a.n).online, true);
});

let passed = 0;
for (const [name, f] of tests) { try { await f(); passed++; } catch (e) { console.error(`FAIL ${name}\n`, e); process.exitCode = 1; } }
console.log(process.exitCode ? `room tests FAILED (${passed}/${tests.length} passed)` : `room tests passed (${passed})`);
