// The online API: Google sign-in, usernames, semester tickets, the global per-semester leaderboard and profiles, and
// the way into multiplayer lobbies (Durable Objects in the umdsim-rooms Worker, bound as env.ROOMS).
// Runs as a Cloudflare Pages Function (functions/api/[[path]].js) over a D1 database bound as env.DB.
// Plain Web APIs only (fetch, Request, Response, crypto.subtle), so tools/apitest.mjs runs it in Node too.
//
// Env: DB (D1), ROOMS (Durable Object namespace), GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET (secret), DEV_LOGIN='1' only
// in .dev.vars for local testing.
import { CODE_RE, makeCode, normCode, cleanLook } from '../src/mp/rules.js';
import { storedLook } from '../src/looks.js';
import { mpBoard } from './mpdb.js';
import { analytics, recordActivity } from './analytics.js';
import { storeFeedback, listFeedback, feedbackScreenshot } from './feedback.js';

export const SLOTS = 8;                  // Freshman Fall ... Senior Spring
export const TOP = 10;                   // rows on a board
export const MIN_TIME = 30;              // s of game time: anything faster is rejected
export const MIN_REAL = 20;              // s of real time between a ticket and its post
export const MAX_TIME = 12 * 60;         // a semester can't run longer than this (game.js SEMESTER_SECONDS)
export const TICKET_LIFE = 7 * 86400;    // a semester can be resumed days later
export const OPEN_TICKETS = 20;          // older unspent tickets are dropped past this
export const SESSION_LIFE = 60 * 86400;
export const RENAME_EVERY = 86400;
export const NAME_RE = /^[A-Za-z0-9_-]{3,20}$/;
const RESERVED = new Set(['admin', 'administrator', 'moderator', 'guest', 'anonymous', 'anonymous-terp', 'system', 'umd', 'testudo']);
const MAX_BODY = 4096;
// Lobbies: each account may create CREATE_BURST in CREATE_WINDOW s, and have OPEN_LOBBIES open at once (a lobby nobody
// is in closes within 5 to 30 minutes, server/room.js lifeFor, so this frees up by itself)
export const CREATE_BURST = 5, CREATE_WINDOW = 600, OPEN_LOBBIES = 2;
const OPEN_CHECK = 10; // the most recent lobbies of an account looked up for OPEN_LOBBIES

const now = () => Math.floor(Date.now() / 1000);
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const token = () => hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers } });
}
const fail = (status, error, message) => json({ error, message }, status);
const redirect = (to, cookies = []) => {
  const h = new Headers({ Location: to, 'Cache-Control': 'no-store' });
  for (const c of cookies) h.append('Set-Cookie', c);
  return new Response(null, { status: 302, headers: h });
};

function cookies(req) {
  const out = {};
  for (const part of (req.headers.get('Cookie') || '').split(';')) {
    const i = part.indexOf('='); if (i < 0) continue;
    out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return out;
}
function cookie(url, name, value, maxAge, path = '/') {
  return `${name}=${value}; Path=${path}; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${url.protocol === 'https:' ? '; Secure' : ''}`;
}

async function body(req) {
  const text = await req.text();
  if (text.length > MAX_BODY) throw new HttpError(413, 'too_big', 'Request too large.');
  try { const v = JSON.parse(text || '{}'); if (v && typeof v === 'object' && !Array.isArray(v)) return v; } catch { /* below */ }
  throw new HttpError(400, 'bad_json', 'Expected a JSON object.');
}
class HttpError extends Error { constructor(status, code, message) { super(message); this.status = status; this.code = code; } }

const intIn = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const parseLook = (s) => { try { return storedLook(JSON.parse(s)); } catch { return null; } };

// ------------------------------------------------------------------ sessions
async function currentUser(req, env) {
  const t = cookies(req).sid;
  if (!t || !/^[0-9a-f]{64}$/.test(t)) return null;
  return env.DB.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ? AND s.expires_at > ?')
    .bind(await sha(t), now()).first();
}
async function startSession(env, url, userId) {
  const t = token(), at = now();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(at),
    env.DB.prepare('INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').bind(await sha(t), userId, at, at + SESSION_LIFE),
  ]);
  return cookie(url, 'sid', t, SESSION_LIFE);
}
async function upsertUser(env, id, email) {
  await env.DB.prepare('INSERT INTO users (id, email, created_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET email = excluded.email')
    .bind(id, email, now()).run();
}

// ------------------------------------------------------------------ Google sign-in (OAuth 2 authorization code)
async function googleStart(url, env) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return fail(503, 'not_configured', 'Google sign-in is not set up on this server.');
  const state = token();
  const q = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID, redirect_uri: url.origin + '/api/auth/callback', response_type: 'code',
    scope: 'openid email', state, prompt: 'select_account',
  });
  return redirect('https://accounts.google.com/o/oauth2/v2/auth?' + q, [cookie(url, 'ost', state, 600, '/api/auth'), cookie(url, 'analytics_return', url.searchParams.get('next') === 'analytics' ? '1' : '0', 600, '/api/auth')]);
}
function decodeJwt(jwt) {
  const part = String(jwt).split('.')[1] || '';
  const b64 = part.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((part.length + 3) % 4);
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))));
}
async function googleCallback(req, url, env) {
  const next = cookies(req).analytics_return === '1' ? '/analytics' : '/';
  const clear = [cookie(url, 'ost', '', 0, '/api/auth'), cookie(url, 'analytics_return', '', 0, '/api/auth')];
  const back = (why) => redirect(next + '?auth=' + why, clear);
  const state = url.searchParams.get('state'), code = url.searchParams.get('code');
  if (url.searchParams.get('error')) return back('cancelled');
  if (!code || !state || state !== cookies(req).ost) return back('failed');
  // The ID token comes straight from Google over TLS in exchange for our secret, so its claims can be read
  // without checking the signature (Google's OpenID Connect docs allow this for the token endpoint).
  let claims;
  try {
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: url.origin + '/api/auth/callback', grant_type: 'authorization_code' }),
    });
    if (!res.ok) return back('failed');
    claims = decodeJwt((await res.json()).id_token);
  } catch { return back('failed'); }
  const issOk = claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com';
  if (!issOk || claims.aud !== env.GOOGLE_CLIENT_ID || !(claims.exp > now()) || !claims.sub || !claims.email || claims.email_verified !== true) return back('failed');
  const id = 'g:' + claims.sub;
  try { await upsertUser(env, id, String(claims.email).toLowerCase()); } catch { return back('failed'); }
  return redirect(next, [await startSession(env, url, id), ...clear]);
}
// local testing without Google: /api/auth/dev?as=alice (only when DEV_LOGIN=1, which is never set in production)
async function devLogin(url, env) {
  if (env.DEV_LOGIN !== '1') return fail(404, 'not_found', 'Not found.');
  const who = (url.searchParams.get('as') || '').toLowerCase();
  if (!/^[a-z0-9_-]{1,20}$/.test(who)) return fail(400, 'bad_name', 'Use ?as=name.');
  await upsertUser(env, 'dev:' + who, null);
  return redirect('/', [await startSession(env, url, 'dev:' + who)]);
}

// ------------------------------------------------------------------ account
function meView(u) {
  const renameAt = u.username && u.renamed_at ? u.renamed_at + RENAME_EVERY : 0;
  return { id: u.id, username: u.username, email: u.email, joined: u.created_at, look: parseLook(u.look), renameAt };
}
async function setUsername(req, env, u) {
  const { username } = await body(req);
  if (typeof username !== 'string' || !NAME_RE.test(username)) return fail(400, 'bad_name', 'Usernames are 3–20 letters, numbers, _ or -.');
  if (RESERVED.has(username.toLowerCase())) return fail(409, 'taken', 'That username is taken.');
  if (u.username === username) return json({ user: meView(u) });
  const sameButCase = u.username && u.username.toLowerCase() === username.toLowerCase();
  if (u.username && !sameButCase && u.renamed_at && now() < u.renamed_at + RENAME_EVERY) {
    return fail(429, 'too_soon', 'You can change your username once a day.');
  }
  const stamp = u.username && !sameButCase ? now() : u.renamed_at; // the first pick and case fixes are free
  try {
    await env.DB.prepare('UPDATE users SET username = ?, renamed_at = ? WHERE id = ?').bind(username, stamp ?? null, u.id).run();
  } catch (e) {
    if (/UNIQUE/i.test(String(e?.message))) return fail(409, 'taken', 'That username is taken.');
    throw e;
  }
  return json({ user: meView({ ...u, username, renamed_at: stamp ?? null }) });
}
async function setLook(req, env, u) {
  const look = cleanLook((await body(req)).look);
  if (!look) return fail(400, 'bad_look', 'Bad look.');
  await env.DB.prepare('UPDATE users SET look = ? WHERE id = ?').bind(JSON.stringify(look), u.id).run();
  return json({ ok: true });
}

// ------------------------------------------------------------------ runs
async function startTicket(req, env, u) {
  if (!u.username) return fail(403, 'no_username', 'Pick a username first.');
  const { slot } = await body(req);
  if (!intIn(slot, 0, SLOTS - 1)) return fail(400, 'bad_slot', 'Bad semester.');
  const id = token(), at = now();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM tickets WHERE user_id = ? AND (started_at < ? OR id NOT IN (SELECT id FROM tickets WHERE user_id = ? ORDER BY started_at DESC LIMIT ?))')
      .bind(u.id, at - TICKET_LIFE, u.id, OPEN_TICKETS - 1),
    env.DB.prepare('INSERT INTO tickets (id, user_id, slot, started_at) VALUES (?, ?, ?, ?)').bind(id, u.id, slot, at),
  ]);
  return json({ ticket: id, slot });
}
async function rankOf(env, slot, best, bestAt) {
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM scores WHERE slot = ? AND (best < ? OR (best = ? AND best_at < ?))').bind(slot, best, best, bestAt).first();
  return (r?.n ?? 0) + 1;
}
async function finishTicket(req, env, u) {
  const { ticket, time } = await body(req);
  if (typeof ticket !== 'string' || !/^[0-9a-f]{64}$/.test(ticket)) return fail(400, 'bad_ticket', 'Bad ticket.');
  if (!intIn(time, 0, MAX_TIME)) return fail(400, 'bad_time', 'Bad time.');
  // spend the ticket first (atomically), so the same ticket can never post twice
  const t = await env.DB.prepare('DELETE FROM tickets WHERE id = ? AND user_id = ? RETURNING slot, started_at').bind(ticket, u.id).first();
  if (!t) return fail(400, 'bad_ticket', 'That semester wasn\'t started online, or was already posted.');
  const at = now();
  if (at - t.started_at > TICKET_LIFE) return fail(400, 'bad_ticket', 'That semester started too long ago.');
  if (time < MIN_TIME || at - t.started_at < MIN_REAL) return fail(400, 'too_fast', 'That time is too fast to be real.');
  const old = await env.DB.prepare('SELECT best FROM scores WHERE user_id = ? AND slot = ?').bind(u.id, t.slot).first();
  await env.DB.prepare(`INSERT INTO scores (user_id, slot, best, runs, best_at) VALUES (?, ?, ?, 1, ?)
    ON CONFLICT(user_id, slot) DO UPDATE SET runs = runs + 1,
      best_at = CASE WHEN excluded.best < best THEN excluded.best_at ELSE best_at END,
      best = MIN(best, excluded.best)`).bind(u.id, t.slot, time, at).run();
  const row = await env.DB.prepare('SELECT best, best_at FROM scores WHERE user_id = ? AND slot = ?').bind(u.id, t.slot).first();
  return json({ slot: t.slot, time, best: row.best, improved: !old || time < old.best, rank: await rankOf(env, t.slot, row.best, row.best_at) });
}

// ------------------------------------------------------------------ player count
// Every browser that enters gameplay checks in once per page load with a random id (src/activity.js).
// Only the id's hash is stored, so one browser counts once and the count says nothing about who played.
const PID_RE = /^[0-9a-f]{32}$/;
async function trackPlay(req, env, u) {
  const { pid } = await body(req);
  if (typeof pid !== 'string' || !PID_RE.test(pid)) return fail(400, 'bad_pid', 'Bad player id.');
  const id = await sha(pid), at = now();
  const row = await env.DB.prepare(`INSERT INTO players (id, first_seen, last_seen, user_id) VALUES (?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET plays = plays + 1, last_seen = excluded.last_seen, user_id = COALESCE(excluded.user_id, user_id)
    RETURNING plays`).bind(id, at, at, u?.id ?? null).first();
  return json({ ok: true, new: row.plays === 1 });
}
async function playerCount(env) {
  const r = await env.DB.prepare('SELECT COUNT(*) AS players, COALESCE(SUM(plays), 0) AS plays, COUNT(user_id) AS signedIn FROM players').first();
  return json({ players: r.players, plays: r.plays, signedIn: r.signedIn });
}

// ------------------------------------------------------------------ boards and profiles
async function board(url, env, u) {
  const slot = Number(url.searchParams.get('slot'));
  if (!intIn(slot, 0, SLOTS - 1)) return fail(400, 'bad_slot', 'Bad semester.');
  const { results } = await env.DB.prepare(`SELECT u.username, s.best, s.best_at, s.user_id FROM scores s JOIN users u ON u.id = s.user_id
    WHERE s.slot = ? AND u.username IS NOT NULL ORDER BY s.best, s.best_at LIMIT ?`).bind(slot, TOP).all();
  const rows = results.map((r, i) => ({ rank: i + 1, username: r.username, time: r.best, at: r.best_at, me: !!u && r.user_id === u.id }));
  let me = null;
  if (u && !rows.some((r) => r.me)) {
    const s = await env.DB.prepare('SELECT best, best_at FROM scores WHERE user_id = ? AND slot = ?').bind(u.id, slot).first();
    if (s && u.username) me = { rank: await rankOf(env, slot, s.best, s.best_at), username: u.username, time: s.best, at: s.best_at, me: true };
  }
  const total = (await env.DB.prepare('SELECT COUNT(*) AS n FROM scores WHERE slot = ?').bind(slot).first())?.n ?? 0;
  return json({ slot, rows, me, total });
}
async function profile(name, env, u) {
  if (!NAME_RE.test(name)) return fail(404, 'no_user', 'No such player.');
  const p = await env.DB.prepare('SELECT id, username, look, created_at FROM users WHERE username = ?').bind(name).first();
  if (!p) return fail(404, 'no_user', 'No such player.');
  const { results } = await env.DB.prepare('SELECT slot, best, best_at, runs FROM scores WHERE user_id = ? ORDER BY slot').bind(p.id).all();
  const semesters = [];
  for (const s of results) semesters.push({ slot: s.slot, best: s.best, runs: s.runs, at: s.best_at, rank: await rankOf(env, s.slot, s.best, s.best_at) });
  const m = await env.DB.prepare('SELECT games, wins, points, best FROM mp_stats WHERE user_id = ?').bind(p.id).first(); // lobby games (server/mpdb.js)
  return json({ username: p.username, joined: p.created_at, look: parseLook(p.look), semesters, passed: semesters.reduce((a, s) => a + s.runs, 0), mp: m ? { games: m.games, wins: m.wins, points: m.points, best: m.best } : null, me: !!u && u.id === p.id });
}

// ------------------------------------------------------------------ multiplayer lobbies
// A lobby is a Durable Object named by its code. The API makes them, says whether a code exists, and hands the game's
// WebSocket to the right one, with who you are (from the session cookie) in headers only this Worker can set.
const roomStub = (env, code) => env.ROOMS.get(env.ROOMS.idFromName(code));
const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
const noRooms = () => fail(503, 'no_rooms', 'Multiplayer is not available on this server.');
async function createRoom(req, env, u) {
  if (!u) return fail(401, 'signed_out', 'Sign in to create a lobby. You can still join one with a code.');
  const b = await body(req);
  const settings = { semMin: b.semMin, sems: b.sems }, at = now();
  const recent = (await env.DB.prepare('SELECT COUNT(*) AS n FROM room_creates WHERE user_id = ? AND created_at > ?').bind(u.id, at - CREATE_WINDOW).first())?.n ?? 0;
  if (recent >= CREATE_BURST) return fail(429, 'too_many', `You've made ${CREATE_BURST} lobbies in ${CREATE_WINDOW / 60} minutes. Wait a bit, or join one with a code.`);
  const { results: mine } = await env.DB.prepare('SELECT code FROM room_creates WHERE user_id = ? AND created_at > ? ORDER BY created_at DESC LIMIT ?').bind(u.id, at - 86400, OPEN_CHECK).all();
  const open = [];
  for (const { code } of mine) {
    if (open.includes(code)) continue;
    const info = await (await roomStub(env, code).fetch('https://room/info')).json();
    if (info.exists) open.push(code);
  }
  if (open.length >= OPEN_LOBBIES) return fail(429, 'open_lobbies', `You already have ${open.length} open lobbies (${open.join(', ')}). Rejoin one of those.`);
  for (let i = 0; i < 6; i++) { // a fresh code; on the rare clash with a live lobby, another
    const code = makeCode(rnd);
    const r = await roomStub(env, code).fetch('https://room/init', { method: 'POST', body: JSON.stringify({ code, settings }) });
    if (!r.ok) continue;
    await env.DB.batch([
      env.DB.prepare('DELETE FROM room_creates WHERE created_at < ?').bind(at - 86400),
      env.DB.prepare('INSERT OR IGNORE INTO room_creates (code, user_id, created_at) VALUES (?, ?, ?)').bind(code, u.id, at),
    ]);
    return json({ code }, 201);
  }
  return fail(503, 'busy', 'Could not make a lobby. Try again.');
}
async function roomInfo(env, code) {
  const info = await (await roomStub(env, code).fetch('https://room/info')).json();
  return info.exists ? json(info) : fail(404, 'no_room', `No lobby with the code ${code}.`);
}
function roomSocket(req, url, env, u, code) {
  if ((req.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return fail(426, 'upgrade', 'Expected a WebSocket.');
  // browsers always send Origin on a WebSocket: another site can't open one with your cookie
  const origin = req.headers.get('Origin');
  if (origin && origin !== url.origin) return fail(403, 'bad_origin', 'Cross-site request refused.');
  const headers = { Upgrade: 'websocket' };
  if (u) { headers['X-Umd-Uid'] = u.id; if (u.username) headers['X-Umd-Name'] = u.username; }
  return roomStub(env, code).fetch(new Request('https://room/ws', { headers }));
}

// ------------------------------------------------------------------ router
export async function handle(req, env) {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, '');
  const m = req.method;
  try {
    if (!env.DB) return fail(503, 'no_db', 'The database is not connected.');
    // cookies are SameSite=Lax; also refuse writes whose Origin is another site
    const origin = req.headers.get('Origin');
    if (m !== 'GET' && m !== 'HEAD' && origin && origin !== url.origin) return fail(403, 'bad_origin', 'Cross-site request refused.');

    if (m === 'GET' && path === '/api/auth/google') return googleStart(url, env);
    if (m === 'GET' && path === '/api/auth/callback') return googleCallback(req, url, env);
    if (m === 'GET' && path === '/api/auth/dev') return devLogin(url, env);

    if (m === 'POST' && path === '/api/open') {
      await env.DB.prepare('UPDATE page_opens SET loads = loads + 1 WHERE id = 1').run();
      return json({ ok: true });
    }
    const u = await currentUser(req, env);
    if (m === 'GET' && path === '/api/me') return json({ user: u ? meView(u) : null, google: !!env.GOOGLE_CLIENT_ID, dev: env.DEV_LOGIN === '1', rooms: !!env.ROOMS });
    if (m === 'GET' && path === '/api/players') return playerCount(env);
    if (m === 'POST' && path === '/api/activity') {
      const ok = await recordActivity(env.DB, u, await body(req), sha);
      if (ok === 'expired') return fail(409, 'expired', 'Start a new interval.');
      return ok ? json({ ok }) : fail(400, 'bad_activity', 'Invalid activity.');
    }
    if (m === 'POST' && path === '/api/feedback') {
      const status = await storeFeedback(req, env.DB, u, sha);
      if (status === 201) return json({ ok: true }, 201);
      if (status === 429) return fail(429, 'feedback_limit', 'Too many reports this hour. Please try again later.');
      return fail(400, 'bad_feedback', 'Choose a category and enter up to 4,000 characters. Screenshots must be small JPEGs, and a position must be one the game made.');
    }
    const feedbackImage = /^\/api\/analytics\/feedback\/([1-9]\d*)\/screenshot$/.exec(path);
    if (m === 'GET' && (path === '/api/analytics' || path === '/api/analytics/feedback' || feedbackImage)) {
      // the owner's email plus any extra viewers (comma-separated); none set means nobody gets in
      const viewers = [env.ANALYTICS_GOOGLE_EMAIL, env.ANALYTICS_EXTRA_EMAILS].join(',').split(',')
        .map(e => e?.trim().toLowerCase()).filter(Boolean);
      if (!viewers.length || !u?.id.startsWith('g:') || !viewers.includes(u.email)) {
        return fail(u ? 403 : 401, 'private', 'Private dashboard.');
      }
      if (feedbackImage) {
        return await feedbackScreenshot(env.DB, Number(feedbackImage[1])) ||
          fail(404, 'not_found', 'Screenshot not found.');
      }
      if (path === '/api/analytics/feedback') {
        const before = Number(url.searchParams.get('before') ?? Number.MAX_SAFE_INTEGER);
        if (!Number.isSafeInteger(before) || before < 1) return fail(400, 'bad_cursor', 'Invalid feedback page.');
        return json(await listFeedback(env.DB, before));
      }
      return json(await analytics(env.DB, url.searchParams.get('days')));
    }
    if (m === 'POST' && path === '/api/play') return trackPlay(req, env, u);
    if (m === 'GET' && path === '/api/board') return board(url, env, u);
    if (m === 'GET' && path.startsWith('/api/users/')) return profile(decodeURIComponent(path.slice('/api/users/'.length)), env, u);
    if (m === 'GET' && path === '/api/mpboard') return json(await mpBoard(env.DB, url.searchParams.get('by'), u));
    if (path === '/api/rooms' && m === 'POST') return env.ROOMS ? createRoom(req, env, u) : noRooms();
    const rm = /^\/api\/rooms\/([^/]+)(\/ws)?$/.exec(path);
    if (rm && m === 'GET') {
      if (!env.ROOMS) return noRooms();
      const code = normCode(decodeURIComponent(rm[1]));
      if (!CODE_RE.test(code)) return fail(404, 'no_room', 'Lobby codes are 5 letters and numbers.');
      return rm[2] ? roomSocket(req, url, env, u, code) : roomInfo(env, code);
    }

    if (m === 'POST' && path === '/api/auth/logout') {
      const t = cookies(req).sid;
      if (t && /^[0-9a-f]{64}$/.test(t)) await env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(await sha(t)).run();
      return json({ ok: true }, 200, { 'Set-Cookie': cookie(url, 'sid', '', 0) });
    }
    const write = { 'POST /api/me/username': setUsername, 'POST /api/me/look': setLook, 'POST /api/runs/start': startTicket, 'POST /api/runs/finish': finishTicket }[`${m} ${path}`];
    if (write) return u ? await write(req, env, u) : fail(401, 'signed_out', 'Sign in first.');
    return fail(404, 'not_found', 'Not found.');
  } catch (e) {
    if (e instanceof HttpError) return fail(e.status, e.code, e.message);
    console.error(e);
    return fail(500, 'server', 'Something went wrong on the server.');
  }
}
