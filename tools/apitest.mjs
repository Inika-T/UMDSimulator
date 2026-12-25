import { createHash } from 'node:crypto';
// Checks for the online API (server/api.js) against a real SQLite database through a tiny D1 stand-in.
// Usage: node tools/apitest.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { handle, MIN_TIME, MIN_REAL, TOP, RENAME_EVERY, CREATE_BURST, CREATE_WINDOW, OPEN_LOBBIES } from '../server/api.js';
import { writeResults } from '../server/mpdb.js';
import { RoomCore } from '../server/room.js';
import { CODE_RE } from '../src/mp/rules.js';

// --- D1 stand-in: prepare().bind().first()/all()/run(), batch()
function d1() {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  for (const f of fs.readdirSync('migrations').filter((x) => x.endsWith('.sql')).sort()) db.exec(fs.readFileSync('migrations/' + f, 'utf8'));
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a.map(value => value instanceof ArrayBuffer ? new Uint8Array(value) : value)),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => ({ meta: { changes: db.prepare(sql).run(...args).changes } }),
    exec: () => sql.trim().toUpperCase().startsWith('SELECT') ? db.prepare(sql).all(...args) : { meta: db.prepare(sql).run(...args) },
  });
  return { raw: db, prepare: (sql) => stmt(sql), batch: async (list) => { db.exec('BEGIN'); try { const r = list.map((s) => s.exec()); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
}

// The historical snapshot must count overlap once and retain menu-only browsers.
{
  const db = d1().raw;
  db.exec(`DROP TABLE page_opens;
    INSERT INTO players (id, first_seen, last_seen, plays) VALUES ('a',1,1,3), ('b',1,1,1);
    INSERT INTO activity (id,visit,browser,kind,joined,seen,closed) VALUES
      ('1','v','a','menu',1,2,1), ('2','v','a','solo',2,3,1),
      ('3','w','c','menu',1,2,1), ('4','x','c','menu',3,4,1);`);
  db.exec(fs.readFileSync('migrations/0006_page_opens.sql', 'utf8'));
  assert.equal(db.prepare('SELECT historical FROM page_opens').get().historical, 6);
  db.close();
}

// --- Durable Object stand-in for the lobbies: the real room rules, and a note of every WebSocket hand-off
const rooms = new Map(), sockets = [];
const ROOMS = {
  idFromName: (name) => name,
  get: (id) => ({
    fetch: async (input, init) => {
      const req = input instanceof Request ? input : new Request(input, init), path = new URL(req.url).pathname;
      if (!rooms.has(id)) rooms.set(id, new RoomCore({ now: () => Date.now(), rng: Math.random, send() {}, close() {}, persist() {}, alarm() {}, wipe() {}, results: async () => {} }));
      const core = rooms.get(id);
      if (path === '/init') { const b = await req.json(); const ok = core.init(b.code, b.settings); return Response.json({ ok }, { status: ok ? 200 : 409 }); }
      if (path === '/info') return Response.json(core.info());
      if (path === '/ws') { sockets.push({ id, headers: Object.fromEntries(req.headers) }); return Response.json({ ws: true }); }
      return new Response('nope', { status: 404 });
    },
  }),
};
const env = { DB: d1(), DEV_LOGIN: '1', ROOMS };
const ORIGIN = 'https://umdsimulator.pages.dev';
let clock = 1_800_000_000_000;
Date.now = () => clock;
const wait = (s) => { clock += s * 1000; };

// a browser: keeps its cookies
function browser() {
  const jar = {};
  async function req(method, path, data, headers = {}) {
    const h = { Cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; '), ...headers };
    if (data !== undefined) h['Content-Type'] = 'application/json';
    const res = await handle(new Request(ORIGIN + path, { method, headers: h, body: data === undefined ? undefined : typeof data === 'string' ? data : JSON.stringify(data) }), env);
    for (const c of res.headers.getSetCookie()) { const [kv] = c.split(';'); const i = kv.indexOf('='); const v = kv.slice(i + 1); if (/Max-Age=0/.test(c)) delete jar[kv.slice(0, i)]; else jar[kv.slice(0, i)] = v; }
    const text = await res.text();
    return { status: res.status, data: text ? JSON.parse(text) : null, res };
  }
  return { jar, get: (p, h) => req('GET', p, undefined, h), post: (p, d, h) => req('POST', p, d ?? {}, h) };
}
async function signedIn(as, username) {
  const b = browser();
  const r = await b.get('/api/auth/dev?as=' + as);
  assert.equal(r.status, 302); assert.ok(b.jar.sid, 'session cookie set');
  if (username) assert.equal((await b.post('/api/me/username', { username })).status, 200);
  return b;
}
async function play(b, slot, time, realSeconds = MIN_REAL + 5) {
  const s = await b.post('/api/runs/start', { slot });
  assert.equal(s.status, 200, JSON.stringify(s.data));
  wait(realSeconds);
  return b.post('/api/runs/finish', { ticket: s.data.ticket, time });
}

// --- signed out
const anon = browser();
assert.deepEqual((await anon.get('/api/me')).data.user, null);
assert.equal((await anon.post('/api/runs/start', { slot: 0 })).status, 401);
assert.equal((await anon.get('/api/nope')).status, 404);
assert.equal((await handle(new Request(ORIGIN + '/api/me'), {})).status, 503, 'no database bound');
assert.equal((await anon.get('/api/auth/google')).status, 503, 'google not configured');
assert.equal((await handle(new Request(ORIGIN + '/api/auth/dev?as=x'), { DB: env.DB })).status, 404, 'dev login off by default');

// --- usernames
const alice = await signedIn('alice');
let me = (await alice.get('/api/me')).data.user;
assert.equal(me.username, null);
assert.equal((await alice.post('/api/runs/start', { slot: 0 })).data.error, 'no_username', 'no tickets before a username');
for (const bad of ['ab', 'a'.repeat(21), 'has space', '<script>', 'émile', 42, null]) assert.equal((await alice.post('/api/me/username', { username: bad })).status, 400, 'rejects ' + bad);
assert.equal((await alice.post('/api/me/username', { username: 'Admin' })).status, 409, 'reserved');
assert.equal((await alice.post('/api/me/username', { username: 'Alice_T' })).status, 200);
const bob = await signedIn('bob');
assert.equal((await bob.post('/api/me/username', { username: 'alice_t' })).data.error, 'taken', 'names are unique ignoring case');
assert.equal((await bob.post('/api/me/username', { username: 'bobby' })).status, 200);
// the first pick is free; then one change a day (fixing the case is free)
assert.equal((await alice.post('/api/me/username', { username: 'alice_terp' })).status, 200);
assert.equal((await alice.post('/api/me/username', { username: 'alice2' })).data.error, 'too_soon');
assert.equal((await alice.post('/api/me/username', { username: 'Alice_Terp' })).status, 200, 'case change allowed');
me = (await alice.get('/api/me')).data.user;
assert.equal(me.username, 'Alice_Terp'); assert.ok(me.renameAt > Date.now() / 1000);
wait(RENAME_EVERY);
assert.equal((await alice.post('/api/me/username', { username: 'alice' })).status, 200);
assert.equal((await alice.post('/api/me/username', { username: 'Alice_T' })).status, 429);

// --- bad bodies
assert.equal((await alice.post('/api/runs/start', 'not json')).status, 400);
assert.equal((await alice.post('/api/runs/start', '[1]')).status, 400);
assert.equal((await alice.post('/api/runs/start', { slot: 'x'.repeat(5000) })).status, 413);
for (const slot of [-1, 8, 1.5, '0', null]) assert.equal((await alice.post('/api/runs/start', { slot })).status, 400, 'slot ' + slot);
assert.equal((await alice.post('/api/runs/start', { slot: 0 }, { Origin: 'https://evil.example' })).status, 403, 'cross-site write');

// --- tickets
let r = await play(alice, 0, 300);
assert.equal(r.status, 200); assert.deepEqual([r.data.best, r.data.rank, r.data.improved], [300, 1, true]);
const s0 = await alice.post('/api/runs/start', { slot: 0 }); wait(MIN_REAL + 1);
assert.equal((await alice.post('/api/runs/finish', { ticket: s0.data.ticket, time: 280 })).status, 200);
assert.equal((await alice.post('/api/runs/finish', { ticket: s0.data.ticket, time: 100 })).data.error, 'bad_ticket', 'a ticket posts once');
const s1 = await alice.post('/api/runs/start', { slot: 0 }); wait(MIN_REAL + 1);
assert.equal((await bob.post('/api/runs/finish', { ticket: s1.data.ticket, time: 100 })).data.error, 'bad_ticket', "can't spend someone else's ticket");
assert.equal((await play(alice, 0, MIN_TIME - 1)).data.error, 'too_fast');
assert.equal((await play(alice, 0, 200, MIN_REAL - 5)).data.error, 'too_fast', 'real time too short');
for (const time of [-1, 1e9, 12.5, '200']) assert.equal((await play(alice, 0, time)).status, 400, 'time ' + time);
r = await play(alice, 0, 400);
assert.deepEqual([r.data.best, r.data.improved], [280, false], 'a slower run keeps the best');

// --- the board: one row per player, top 10, your own row past the top
r = await play(bob, 0, 290);
assert.equal(r.data.rank, 2);
const others = [];
for (let i = 0; i < 12; i++) { const p = await signedIn('p' + i, 'player' + i); others.push(p); await play(p, 0, 100 + i); }
let bd = (await alice.get('/api/board?slot=0')).data;
assert.equal(bd.rows.length, TOP); assert.equal(bd.total, 14);
assert.deepEqual(bd.rows.map((x) => x.rank), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
assert.equal(bd.rows[0].username, 'player0');
assert.deepEqual([bd.me.rank, bd.me.username, bd.me.time], [13, 'alice', 280]);
bd = (await others[0].get('/api/board?slot=0')).data;
assert.equal(bd.me, null); assert.ok(bd.rows[0].me);
assert.equal((await anon.get('/api/board?slot=0')).data.me, null);
assert.equal((await anon.get('/api/board?slot=9')).status, 400);
assert.equal((await anon.get('/api/board?slot=1')).data.rows.length, 0);
// ties: the earlier time ranks higher
const tie = await signedIn('tie', 'tie_er'); r = await play(tie, 0, 100);
assert.equal(r.data.rank, 2, 'a tie ranks after the earlier one');

// --- profiles
await play(alice, 3, 500);
let pr = (await anon.get('/api/users/ALICE')).data;
assert.equal(pr.username, 'alice'); assert.equal(pr.me, false);
assert.deepEqual(pr.semesters.map((s) => [s.slot, s.best, s.rank]), [[0, 280, 14], [3, 500, 1]]);
assert.equal(pr.passed, 4, 'three Freshman Falls and a Sophomore Spring');
assert.equal((await alice.get('/api/users/alice')).data.me, true);
assert.equal((await anon.get('/api/users/nobody_here')).status, 404);
assert.equal((await anon.get('/api/users/%3Cx%3E')).status, 404);

// --- look
assert.equal((await alice.post('/api/me/look', { look: { skin: 1, hair: 2, hairStyle: 0, top: 3, bottom: 4 } })).status, 200);
assert.equal((await alice.post('/api/me/look', { look: { skin: 99 } })).status, 400);
assert.deepEqual((await anon.get('/api/users/alice')).data.look, { skin: 1, hair: 2, hairStyle: 0, top: 3, bottom: 4 });
const outfit = { skin:10, hair:10, hairStyle:12, top:15, bottom:10, eyes:5, glasses:2, face:1, topStyle:8, bottomStyle:4, shoes:10, shoeStyle:3, bag:1, pack:10, preset:3 };
assert.equal((await alice.post('/api/me/look', {look:outfit})).status,200);
assert.equal((await alice.post('/api/me/look', {look:{...outfit,bag:-1}})).status,400);
assert.equal((await alice.post('/api/me/look', {look:{...outfit,preset:99}})).status,400);
assert.deepEqual((await anon.get('/api/users/alice')).data.look,outfit);

// --- old tickets get dropped
for (let i = 0; i < 25; i++) await alice.post('/api/runs/start', { slot: 1 });
assert.ok(env.DB.raw.prepare("SELECT COUNT(*) AS n FROM tickets WHERE user_id = 'dev:alice'").get().n <= 20);

// --- multiplayer lobbies
assert.equal((await anon.get('/api/me')).data.rooms, true);
let cr = await anon.post('/api/rooms', { semMin: 2, sems: 4 });
assert.equal(cr.status, 401, 'guests join, only accounts create'); assert.equal(cr.data.error, 'signed_out'); assert.match(cr.data.message, /join one with a code/);
cr = await alice.post('/api/rooms', { semMin: 2, sems: 4 });
assert.equal(cr.status, 201); const code = cr.data.code; assert.match(code, CODE_RE);
let info = await anon.get('/api/rooms/' + code.toLowerCase());
assert.equal(info.status, 200, 'codes are case-insensitive'); assert.deepEqual(info.data.settings, { semMin: 2, sems: 4 }); assert.equal(info.data.phase, 'lobby');
const nameless = await signedIn('nameless'); // signed in, no username yet: can still host
assert.deepEqual((await anon.get('/api/rooms/' + (await nameless.post('/api/rooms', { semMin: 99, sems: -1 })).data.code)).data.settings, { semMin: 6, sems: 2 }, 'bad settings fall back to the defaults');
assert.equal((await anon.get('/api/rooms/ABC')).status, 404, 'malformed code');
assert.equal((await anon.get('/api/rooms/' + (code === 'ZZZZZ' ? 'YYYYY' : 'ZZZZZ'))).status, 404, 'no such lobby');
assert.equal((await alice.post('/api/rooms', {}, { Origin: 'https://evil.example' })).status, 403, 'cross-site lobby');
assert.equal((await anon.get(`/api/rooms/${code}/ws`)).status, 426, 'needs an upgrade');
assert.equal((await alice.get(`/api/rooms/${code}/ws`, { Upgrade: 'websocket', Origin: 'https://evil.example' })).status, 403, 'cross-site socket');
await alice.get(`/api/rooms/${code.toLowerCase()}/ws`, { Upgrade: 'websocket', Origin: ORIGIN });
let ws = sockets.at(-1);
assert.equal(ws.id, code); assert.equal(ws.headers['x-umd-uid'], 'dev:alice'); assert.equal(ws.headers['x-umd-name'], 'alice');
await anon.get(`/api/rooms/${code}/ws`, { Upgrade: 'websocket', 'X-Umd-Uid': 'dev:bob', 'X-Umd-Name': 'bobby' });
ws = sockets.at(-1);
assert.equal(ws.headers['x-umd-uid'], undefined, "a guest can't claim to be someone"); assert.equal(ws.headers['x-umd-name'], undefined);
assert.equal((await handle(new Request(ORIGIN + '/api/rooms', { method: 'POST', body: '{}' }), { DB: env.DB })).status, 503, 'no rooms bound');

// --- lobby limits per account: a few at a time, and only so many open at once
const maker = await signedIn('maker', 'maker');
const made = [];
for (let i = 0; i < CREATE_BURST; i++) {
  if (made.length >= OPEN_LOBBIES) rooms.delete(made.shift()); // (the lobby closed by itself: nobody used it)
  const r = await maker.post('/api/rooms', {}); assert.equal(r.status, 201, JSON.stringify(r.data)); made.push(r.data.code);
}
cr = await maker.post('/api/rooms', {});
assert.equal(cr.status, 429); assert.equal(cr.data.error, 'too_many', `the ${CREATE_BURST + 1}th in ${CREATE_WINDOW / 60} minutes`);
wait(CREATE_WINDOW + 1);
cr = await maker.post('/api/rooms', {});
assert.equal(cr.status, 429); assert.equal(cr.data.error, 'open_lobbies', `${OPEN_LOBBIES} still open`);
for (const c of made) assert.ok(cr.data.message.includes(c), 'names the open lobbies');
rooms.delete(made[0]);
assert.equal((await maker.post('/api/rooms', {})).status, 201, 'one closed: room for another');
assert.equal(env.DB.raw.prepare("SELECT COUNT(*) AS n FROM room_creates WHERE user_id = 'dev:maker'").get().n, CREATE_BURST + 1);
wait(86400 + 1);
const later = await signedIn('later');
assert.equal((await later.post('/api/rooms', {})).status, 201);
assert.equal(env.DB.raw.prepare("SELECT COUNT(*) AS n FROM room_creates WHERE user_id = 'dev:maker'").get().n, 0, 'rows older than a day are dropped');


// --- the multiplayer board
const game = (id, rows, players = 2) => ({ gameId: id, code: 'TERP4', endedAt: 1000 + rows.length, sems: 2, players, winner: 'x', rows });
assert.equal(await writeResults(env.DB, game('g1', [{ uid: 'dev:alice', pts: 900, place: 1, q: 5 }, { uid: 'dev:bob', pts: 400, place: 2, q: 3 }])), true);
assert.equal(await writeResults(env.DB, game('g1', [{ uid: 'dev:alice', pts: 900, place: 1, q: 5 }])), false, 'a game is written once');
await writeResults(env.DB, game('g2', [{ uid: 'dev:bob', pts: 1200, place: 1, q: 6 }], 1)); // alone in the lobby: no win
await writeResults(env.DB, game('g3', [{ uid: 'dev:alice', pts: -80, place: 2, q: 0 }], 3));
let mb = (await anon.get('/api/mpboard')).data;
assert.deepEqual(mb.rows.map((x) => [x.username, x.best, x.games, x.wins, x.points]), [['bobby', 1200, 2, 0, 1600], ['alice', 900, 2, 1, 820]]);
assert.deepEqual((await anon.get('/api/mpboard?by=wins')).data.rows.map((x) => x.username), ['alice', 'bobby']);
assert.deepEqual((await anon.get('/api/mpboard?by=points')).data.rows.map((x) => x.username), ['bobby', 'alice']);
assert.equal((await anon.get('/api/mpboard?by=nonsense')).data.by, 'best');
for (let i = 0; i < 11; i++) await writeResults(env.DB, game('g4-' + i, [{ uid: 'dev:p' + i, pts: 2000 + i, place: 1, q: 9 }]));
mb = (await alice.get('/api/mpboard')).data;
assert.equal(mb.rows.length, TOP); assert.deepEqual([mb.me.rank, mb.me.username, mb.me.best], [13, 'alice', 900]);
assert.equal((await alice.get('/api/mpboard?by=wins')).data.me.rank, 12, 'alice: 1 win, behind the 11 winners');
assert.equal(mb.total, 13);
assert.deepEqual((await anon.get('/api/users/alice')).data.mp, { games: 2, wins: 1, points: 820, best: 900 }, 'profiles show lobby games');
assert.equal((await anon.get('/api/users/tie_er')).data.mp, null, 'never played a lobby');

// --- the player count: guests and signed-in players, each browser once
assert.deepEqual((await anon.get('/api/players')).data, { players: 0, plays: 0, signedIn: 0 });
assert.equal((await anon.post('/api/play', { pid: 'nope' })).status, 400);
assert.equal((await anon.post('/api/play', {})).status, 400);
const pidA = 'a'.repeat(32), pidB = 'b'.repeat(32);
assert.equal((await anon.post('/api/play', { pid: pidA })).data.new, true);
assert.equal((await anon.post('/api/play', { pid: pidA })).data.new, false, 'the same browser is not a new player');
assert.equal((await alice.post('/api/play', { pid: pidB })).data.new, true);
assert.deepEqual((await anon.get('/api/players')).data, { players: 2, plays: 3, signedIn: 1 });
assert.equal((await anon.post('/api/play', { pid: pidB })).status, 200); // later as a guest: keeps the account link
assert.equal((await anon.get('/api/players')).data.signedIn, 1);
assert.equal(env.DB.raw.prepare('SELECT COUNT(*) AS n FROM players WHERE id = ?').get(pidA).n, 0, 'the raw id is never stored');

// --- private visitor funnel and play intervals
const admin = browser();
admin.jar.sid = 'f'.repeat(64);
const adminSession = createHash('sha256').update(admin.jar.sid).digest('hex');
env.DB.raw.prepare("INSERT INTO users (id, email, created_at) VALUES ('g:owner', 'owner@example.com', 1)").run();
env.DB.raw.prepare("INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES (?, 'g:owner', 1, ?)").run(adminSession, Math.floor(Date.now() / 1000) + 365 * 86400);
const report = async (days = 1) => (await admin.get('/api/analytics?days=' + days)).data;
assert.equal((await anon.get('/api/analytics')).status, 401);
assert.equal((await admin.get('/api/analytics')).status, 403);
env.ANALYTICS_GOOGLE_EMAIL = 'owner@example.com';
assert.equal((await anon.get('/api/analytics', { Authorization: 'Bearer ' + 'a'.repeat(64) })).status, 401);
assert.equal((await alice.get('/api/analytics')).status, 403);
assert.equal((await bob.get('/api/analytics')).status, 403);
assert.equal((await admin.get('/api/analytics')).res.headers.get('Cache-Control'), 'no-store');
assert.equal((await report(365)).days, 7);
// extra viewers: a comma-separated list beside the owner, matched without case or spaces
env.DB.raw.prepare("UPDATE users SET email = 'viewer@example.com' WHERE id = 'g:owner'").run();
assert.equal((await admin.get('/api/analytics')).status, 403);
env.ANALYTICS_EXTRA_EMAILS = 'someone@example.com, Viewer@Example.com ';
assert.equal((await admin.get('/api/analytics')).status, 200);
env.DB.raw.prepare("UPDATE users SET email = 'owner@example.com' WHERE id = 'g:owner'").run();
delete env.ANALYTICS_EXTRA_EMAILS;

// Guest reports can be submitted, but both the inbox and image bytes require the dashboard owner.
{
  const jpeg = Uint8Array.of(255, 216, 255, 224, 255, 217);
  const reportPath = '/api/analytics/feedback';
  assert.equal((await anon.post('/api/feedback', { category: 'other', message: 'Test' })).status, 400);
  assert.equal((await anon.post('/api/feedback', { category: 'bug', message: 'Test', screenshot: 'PHN2Zz4=' })).status, 400);
  assert.equal((await anon.post('/api/feedback', { category: 'bug', message: 'Pause menu bug', screenshot: btoa(String.fromCharCode(...jpeg)) })).status, 201);
  assert.equal((await alice.post('/api/feedback', { category: 'building-interior', message: '  Add a study room  ', spot: '12.5,4.25,-30,1.5708,-3.1,0.18,55,9.5,walk,' })).status, 201);
  for (const spot of ['', '1,2,3', '12.5,4.25,-30,1.5708,-3.1,0.18,55,9.5,car,', 'x,4.25,-30,1.5708,-3.1,0.18,55,9.5,walk,', '12.5,4.25,-30,1.5708,-3.1,0.18,55,9.5,walk,<b>', 7]) assert.equal((await anon.post('/api/feedback', { category: 'bug', message: 'Test', spot })).status, 400, `refuses the spot ${spot}`);
  assert.equal((await anon.get(reportPath)).status, 401);
  assert.equal((await alice.get(reportPath)).status, 403);
  const { items } = (await admin.get(reportPath)).data;
  assert.deepEqual(items.map(item => [item.category, item.message, item.has_image, item.spot]), [
    ['building-interior', 'Add a study room', 0, '12.5,4.25,-30,1.5708,-3.1,0.18,55,9.5,walk,'], ['bug', 'Pause menu bug', 1, null],
  ]);
  const imageUrl = ORIGIN + reportPath + '/' + items[1].id + '/screenshot';
  assert.equal((await handle(new Request(imageUrl), env)).status, 401);
  const screenshot = await handle(new Request(imageUrl, { headers: { Cookie: 'sid=' + admin.jar.sid } }), env);
  assert.equal(screenshot.headers.get('Content-Type'), 'image/jpeg');
  assert.deepEqual(new Uint8Array(await screenshot.arrayBuffer()), jpeg);
}

const segment = (digit, kind) => ({ id: digit.repeat(32), kind });
const menu = segment('1', 'menu'), solo = segment('2', 'solo'), multi = segment('3', 'multi');
const visit = 'c'.repeat(32);
const post = async (b, pid, current, closing = null, v = visit) => {
  const res = await b.post('/api/activity', { pid, visit: v, current, closing });
  assert.equal(res.status, 200, JSON.stringify(res.data));
};
assert.equal((await anon.post('/api/activity', {})).status, 400);
assert.equal((await anon.post('/api/activity', { pid: pidA, visit, current: segment('4', 'fake') })).status, 400);
assert.equal((await anon.post('/api/activity', {}, { Origin: 'https://example.org' })).status, 403);
assert.equal((await report()).lifetimeOpens, 0);
await anon.post('/api/open', {});
await anon.post('/api/open', {});
assert.equal((await report(30)).lifetimeOpens, 2);
await post(anon, pidA, menu);
let stats = await report();
assert.deepEqual([stats.visitors, stats.players, stats.live, stats.online], [1, 0, 0, 1]);
wait(5);
await post(anon, pidA, null, menu);
await post(alice, pidA, solo, null, 'd'.repeat(32));
wait(10);
await post(alice, pidB, multi);
wait(10);
stats = await report();
assert.deepEqual([stats.visitors, stats.players, stats.signed, stats.returning, stats.visits], [1, 1, 1, 1, 3]);
assert.deepEqual([stats.duration, stats.live, stats.peak], [20000, 1, 1], 'merge overlapping devices');
assert.equal(stats.returningPlayers, 1);
assert.equal(stats.recent[2].played, false);
assert.equal(stats.recent[2].end - stats.recent[2].joined, 5000);
assert.ok(!JSON.stringify(stats).includes('dev:alice'), 'no account identifiers in results');
assert.ok(!JSON.stringify(stats).includes(pidA));
const guest = segment('4', 'solo'), pause = segment('5', 'menu');
await post(anon, 'f'.repeat(32), guest);
wait(5);
await post(alice, pidA, pause, solo, 'd'.repeat(32));
await post(alice, pidB, null, multi);
wait(15);
assert.equal((await alice.post('/api/activity', { pid: pidB, visit, current: multi })).status, 409, 'late heartbeat');
stats = await report();
assert.deepEqual([stats.live, stats.peak, stats.online, stats.duration], [1, 2, 2, 45000]);
assert.equal(stats.trend.at(-1).peak, 2);
assert.equal(stats.plays[1].state, 'left');
assert.equal(stats.plays[1].duration, 15000);
await post(anon, 'f'.repeat(32), guest);
wait(91);
stats = await report();
assert.deepEqual([stats.visitors, stats.players, stats.live, stats.online, stats.duration], [2, 2, 0, 0, 45000]);
assert.equal(stats.plays[0].state, 'estimated');
assert.equal(stats.plays[0].end, clock - 91000);
assert.equal((await anon.post('/api/activity', { pid: 'f'.repeat(32), visit, current: guest })).status, 409);
assert.equal(env.DB.raw.prepare('SELECT count(*) AS n FROM activity WHERE browser = ? OR visit = ? OR id = ?').get(pidA, visit, solo.id).n, 0);
wait(86400);
assert.equal((await report()).visitors, 0);
assert.equal((await report(7)).visitors, 2);
wait(30 * 86400);
await post(anon, pidA, segment('6', 'menu'));
assert.equal(env.DB.raw.prepare('SELECT count(*) AS n FROM activity').get().n, 1, 'expired records removed');
assert.equal((await report()).lifetimeOpens, 2, 'opens survive cleanup and ignore tab switches');

// --- sign out
assert.equal((await alice.post('/api/auth/logout')).status, 200);
assert.equal(alice.jar.sid, undefined);
assert.equal((await alice.get('/api/me')).data.user, null);
assert.equal((await browser().get('/api/me', { Cookie: 'sid=' + 'a'.repeat(64) })).data.user, null, 'made-up session');

console.log('api tests passed');
