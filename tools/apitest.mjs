// Checks for the online API (server/api.js) against a real SQLite database through a tiny D1 stand-in.
// Usage: node tools/apitest.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { handle, MIN_TIME, MIN_REAL, TOP, RENAME_EVERY } from '../server/api.js';

// --- D1 stand-in: prepare().bind().first()/all()/run(), batch()
function d1() {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(fs.readFileSync('migrations/0001_init.sql', 'utf8'));
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => ({ meta: { changes: db.prepare(sql).run(...args).changes } }),
    exec: () => sql.trim().toUpperCase().startsWith('SELECT') ? db.prepare(sql).all(...args) : db.prepare(sql).run(...args),
  });
  return { raw: db, prepare: (sql) => stmt(sql), batch: async (list) => { db.exec('BEGIN'); try { const r = list.map((s) => s.exec()); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
}

const env = { DB: d1(), DEV_LOGIN: '1' };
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

// --- old tickets get dropped
for (let i = 0; i < 25; i++) await alice.post('/api/runs/start', { slot: 1 });
assert.ok(env.DB.raw.prepare("SELECT COUNT(*) AS n FROM tickets WHERE user_id = 'dev:alice'").get().n <= 20);

// --- sign out
assert.equal((await alice.post('/api/auth/logout')).status, 200);
assert.equal(alice.jar.sid, undefined);
assert.equal((await alice.get('/api/me')).data.user, null);
assert.equal((await browser().get('/api/me', { Cookie: 'sid=' + 'a'.repeat(64) })).data.user, null, 'made-up session');

console.log('api tests passed');
