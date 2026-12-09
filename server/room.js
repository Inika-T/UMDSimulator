// One lobby's authority: players, the shared semester clock, the quest board and who claimed what, points, the
// shared bikes and e-scooters, chat, gifts and knockdowns. Plain logic over injected I/O, so tools/roomtest.mjs runs
// it in Node; server/rooms-worker.js wraps it in a Cloudflare Durable Object with hibernatable WebSockets.
//
// Movement is the players' own (no input lag): each client streams its state ~15 times a second and the room relays
// it. Anything two players can fight over (a race quest, a parked bike, a gift) is decided here, in arrival order.
//
// io: { now(), rng(), send(conn, string), close(conn, code, reason), persist(room), alarm(atMs | null),
//       wipe(), results(data) -> Promise, log?(...) }
import {
  MP_VERSION, MAX_PLAYERS, SEM_MINUTES, SEM_COUNTS, DEFAULT_SETTINGS, START_DELAY, BREAK, MIN_CLAIM, POINTS,
  BONUS_RE, MAX_BONUS, questPoints, dealBoard, semName, MODES, STATE_LEN, RAG_LEN, cleanName, cleanChat, cleanLook,
  VEH_RE, ITEM_RE, ACT, DROPS, F,
} from '../src/mp/rules.js';

// How long a room nobody is in lives, by phase (lifeFor): never used, waiting room or results, mid-game (so people
// whose connection dropped can come back; the semester clock keeps running meanwhile)
export const LIFE_UNUSED = 5 * 60e3, LIFE_LOBBY = 10 * 60e3, LIFE_PLAY = 30 * 60e3;
export const lifeFor = (r) => (r.nextN === 1 ? LIFE_UNUSED : r.phase === 'play' ? LIFE_PLAY : LIFE_LOBBY);
// A player who does nothing for IDLE_KICK is disconnected (close code 4005), with a warning IDLE_WARN before
export const IDLE_KICK = 15 * 60e3, IDLE_WARN = 60e3;
// Messages per socket, state frames included: a token bucket refilled at FLOOD_RATE a second, holding FLOOD_BURST.
// Over it, the socket is closed (4006). A normal client sends about 15 state frames a second and a few more.
export const FLOOD_RATE = 40, FLOOD_BURST = 80;
const MOVED = 0.05; // m between two state frames that counts as moving
const CHAT_KEEP = 30, OFFER_KEEP = 80, VEH_KEEP = 3000;
const CHAT_BURST = 5, CHAT_WINDOW = 10e3; // at most 5 chat lines in any 10 s
const HIT_RANGE = 5, GIVE_RANGE = 6, HIT_COOL = 800, HIT_TAKEN_COOL = 2500, TOUR_COOL = 3000;
const QUEST_GAP = 800; // ms between two board quests from one player (a hacked client can't sweep the board)
const MAX_MSG = 2048;
const PID_RE = /^g:[a-z0-9]{8,40}$/;
const num = (v, lim) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= lim;

export class RoomCore {
  constructor(io) {
    this.io = io;
    this.room = null; // everything that survives a restart (io.persist)
    this.conns = new Map(); // player number -> socket
    this.byConn = new Map(); // socket -> { n } once it said hello, { ident } before
    this.live = new Map(); // player number -> { s, at, chat: [], hitAt, hitTakenAt, tourAt, questAt }
    this.gifts = new Map(); // gift id -> { from, to }
    this.carry = new Map(); // carrier n -> passenger n (who is on whose head; gone with the sockets, like positions)
    this.pending = []; // promises the Durable Object should wait for (the results write)
    this.sent = 0; // messages sent (tests, stats)
  }

  // ------------------------------------------------------------------ lifecycle
  load(room) { this.room = room || null; }
  get exists() { return !!this.room; }
  init(code, settings) {
    if (this.room) return false;
    const now = this.io.now();
    this.room = {
      v: 1, code, created: now, epoch: now, seed: Math.floor(this.io.rng() * 2 ** 32) >>> 0,
      settings: cleanSettings(settings), phase: 'lobby', sem: 0, semStart: 0, semLen: 0, board: [], used: [],
      players: {}, nextN: 1, host: null, veh: {}, offerings: [], chat: [], game: 1, gameId: `${code}-${now}`,
      results: null, resultsWritten: false, emptySince: now,
    };
    this.save(); this.reschedule();
    return true;
  }
  info() {
    const r = this.room; if (!r) return { exists: false };
    return { exists: true, code: r.code, phase: r.phase, sem: r.sem, settings: r.settings, online: this.online().length, max: MAX_PLAYERS, host: this.player(this.hostN())?.name || null };
  }
  save() { if (this.room) this.io.persist(this.room); }
  reschedule() {
    const r = this.room; if (!r) { this.io.alarm(null); return; }
    let at = Infinity;
    if (r.phase === 'play') at = r.semStart + r.semLen;
    if (r.emptySince != null) at = Math.min(at, r.emptySince + lifeFor(r));
    for (const n of this.conns.keys()) { const l = this.live.get(n); if (l) at = Math.min(at, l.activeAt + IDLE_KICK - (l.warned ? 0 : IDLE_WARN)); }
    this.io.alarm(Number.isFinite(at) ? at : null);
  }
  alarm() {
    const r = this.room; if (!r) return;
    const now = this.io.now();
    if (r.emptySince != null && now >= r.emptySince + lifeFor(r)) { this.room = null; this.io.wipe(); return; }
    this.tick();
    this.idleCheck(now);
    this.reschedule();
  }
  // warn, then disconnect, each player who did nothing for a while (they block "everyone" quests, and an open tab
  // keeps the room awake forever)
  idleCheck(now) {
    let kicked = false;
    for (const [n, conn] of [...this.conns]) {
      const l = this.live.get(n); if (!l) continue;
      const kickAt = l.activeAt + IDLE_KICK;
      if (now >= kickAt) { this.io.close(conn, 4005, 'idle'); this.close(conn); kicked = true; }
      else if (!l.warned && now >= kickAt - IDLE_WARN) { l.warned = true; this.to(conn, { t: 'idle', at: kickAt }); }
    }
    // the whole lobby idled out mid-game: end it now, so the results are saved (the room then expires as usual)
    if (kicked && this.room?.phase === 'play' && !this.online().length) this.endGame();
  }
  // player n did something (moved, chatted, played...): the idle clock starts over
  active(n) {
    const l = this.live.get(n); if (!l) return;
    l.activeAt = this.io.now();
    if (l.warned) { l.warned = false; this.toN(n, { t: 'idle', at: 0 }); }
  }
  // the semester clock (on every message, and by alarm when the room is quiet)
  tick() {
    const r = this.room;
    if (r?.phase === 'play' && this.io.now() >= r.semStart + r.semLen) this.endSemester(false);
  }

  // ------------------------------------------------------------------ players
  player(n) { if (n == null) return null; for (const p of Object.values(this.room.players)) if (p.n === n) return p; return null; }
  online() { return Object.values(this.room.players).filter((p) => p.online); }
  hostN() { return this.room.players[this.room.host]?.n ?? null; }
  view(p) { return { n: p.n, name: p.name, look: p.look, pts: p.pts, q: p.q, online: p.online, signed: !!p.uid }; }
  boardView(e) { return { id: e.id, type: e.type, filler: e.filler, need: e.need, by: e.by, done: e.done, have: e.have, prog: e.prog }; }
  welcome(n) {
    const r = this.room, now = this.io.now();
    const states = [];
    for (const [k, l] of this.live) if (l.s && k !== n && this.player(k)?.online) states.push([k, ...l.s.slice(1)]);
    return {
      t: 'welcome', v: MP_VERSION, you: n, code: r.code, host: this.hostN(), phase: r.phase, settings: r.settings,
      sem: r.sem, semStart: r.semStart, semLen: r.semLen, epoch: r.epoch, seed: r.seed, board: r.board.map((e) => this.boardView(e)),
      players: Object.values(r.players).map((p) => this.view(p)), veh: r.veh, offerings: r.offerings, chat: r.chat,
      states, results: r.results, now, carry: [...this.carry],
    };
  }

  // a socket opened. ident: { uid, uname } when the API saw a signed-in session (trusted: set by our own Worker)
  open(conn, ident = null) { this.byConn.set(conn, { ident }); }
  // after the Durable Object wakes from hibernation: put a socket back under its player
  // act: when they were last active, from the socket's attachment (null: a free grace period from now)
  restore(conn, n, ident = null, act = null) {
    if (n == null) { this.byConn.set(conn, { ident }); return; }
    this.byConn.set(conn, { n, ident }); this.conns.set(n, conn);
    if (!this.live.has(n)) { const l = liveFor(this.io.now()); if (Number.isFinite(act)) l.activeAt = l.savedAct = Math.min(act, l.activeAt); this.live.set(n, l); }
  }
  hello(conn, m) {
    const r = this.room, slot = this.byConn.get(conn);
    if (!slot || slot.n) return;
    if (m.v !== MP_VERSION) { this.to(conn, { t: 'err', code: 'version', message: 'The game was updated. Reload the page to join.' }); this.io.close(conn, 4000, 'version'); return; }
    const id = slot.ident;
    let pid, name;
    if (id?.uid) { pid = 'u:' + id.uid; name = cleanName(id.uname) || cleanName(m.name); }
    else {
      if (typeof m.pid !== 'string' || !PID_RE.test(m.pid)) { this.to(conn, { t: 'err', code: 'bad', message: 'Bad hello.' }); this.io.close(conn, 4002, 'bad'); return; }
      pid = m.pid; name = cleanName(m.name);
    }
    if (!name) name = 'Terp ' + (100 + Math.floor(this.io.rng() * 900));
    let p = r.players[pid];
    if (!p?.online && this.online().length >= MAX_PLAYERS) { this.to(conn, { t: 'err', code: 'full', message: `This lobby is full (${MAX_PLAYERS} players).` }); this.io.close(conn, 4003, 'full'); return; }
    const taken = new Set(this.online().filter((x) => x.pid !== pid).map((x) => x.name.toLowerCase()));
    for (let k = 2, base = name; taken.has(name.toLowerCase()); k++) name = `${base.slice(0, 17)} ${k}`;
    const back = !!p;
    if (p?.online) { const old = this.conns.get(p.n); if (old && old !== conn) { this.byConn.delete(old); this.io.close(old, 4001, 'replaced'); } }
    if (!p) p = r.players[pid] = { pid, n: r.nextN++, name, uid: id?.uid || null, look: null, pts: 0, q: 0, lastAt: 0, online: false, bonus: [], curse: [], joined: this.io.now() };
    p.name = name; p.look = cleanLook(m.look) || p.look; p.online = true;
    if (id?.uid) p.uid = id.uid;
    slot.n = p.n; this.conns.set(p.n, conn); this.live.set(p.n, liveFor(this.io.now()));
    if (!r.players[r.host]?.online) r.host = pid;
    r.emptySince = null;
    this.save(); this.reschedule();
    this.to(conn, this.welcome(p.n));
    this.cast({ t: 'join', p: this.view(p), back, host: this.hostN() }, p.n);
  }
  close(conn) {
    const slot = this.byConn.get(conn); this.byConn.delete(conn);
    const n = slot?.n; if (n == null || this.conns.get(n) !== conn || !this.room) return;
    this.conns.delete(n);
    const p = this.player(n), l = this.live.get(n); this.live.delete(n);
    if (!p) return;
    p.online = false;
    // a bike or e-scooter they were on stays where they left it
    for (const [id, v] of Object.entries(this.room.veh)) if (v.by === n) this.parkVeh(id, v, l?.s ? l.s[2] : v.x, l?.s ? l.s[4] : v.z, l?.s ? l.s[5] : v.ry);
    this.uncarry(n, 'left'); // a passenger is let go when either of them leaves
    for (const [gid, g] of this.gifts) if (g.to === n || g.from === n) { this.gifts.delete(gid); if (g.to === n) this.toN(g.from, { t: 'giveResult', gid, ok: false, why: 'left' }); }
    if (this.room.phase === 'lobby' && p.pts === 0) delete this.room.players[p.pid]; // left the waiting room: off the list
    if (!this.room.players[this.room.host]?.online) { const next = this.online().sort((a, b) => a.n - b.n)[0]; this.room.host = next?.pid ?? null; }
    if (!this.online().length) this.room.emptySince = this.io.now();
    this.cast({ t: 'left', n, host: this.hostN(), gone: !this.room.players[p.pid] });
    this.checkBoard();
    this.save(); this.reschedule();
  }

  // ------------------------------------------------------------------ messages
  message(conn, raw) {
    if (!this.room || typeof raw !== 'string') return;
    const slot = this.byConn.get(conn); if (!slot) return;
    if (this.flood(conn, slot)) return;
    if (raw.charCodeAt(0) === 91) { if (slot.n != null) this.state(slot.n, raw); return; } // '[': a state frame
    if (raw.length > MAX_MSG) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hello') return this.hello(conn, m);
    if (m.t === 'ping') return this.to(conn, { t: 'pong', c: m.c, s: this.io.now() });
    const n = slot.n; if (n == null) return;
    this.tick();
    const p = this.player(n); if (!p) return;
    if (typeof m.t === 'string' && Object.hasOwn(HANDLERS, m.t)) {
      if (m.t !== 'sync') this.active(n); // (before the handler: 'leave' takes the player away)
      HANDLERS[m.t].call(this, p, m, conn);
    }
  }
  // true when this socket sent too much and was closed (every message counts, before it's even parsed)
  flood(conn, slot) {
    const now = this.io.now();
    slot.tok = Math.min(FLOOD_BURST, (slot.tok ?? FLOOD_BURST) + ((now - (slot.tokAt ?? now)) * FLOOD_RATE) / 1000);
    slot.tokAt = now;
    if (slot.tok >= 1) { slot.tok--; return false; }
    this.io.close(conn, 4006, 'flood'); this.close(conn);
    return true;
  }
  // ['s', t, x, y, z, facing, mode, speed, lean, push, heat, flags, ...ragdoll]
  state(n, raw) {
    if (raw.length > 400) return;
    let a; try { a = JSON.parse(raw); } catch { return; }
    if (!Array.isArray(a) || a[0] !== 's' || (a.length !== STATE_LEN && a.length !== RAG_LEN)) return;
    for (let i = 1; i < a.length; i++) if (typeof a[i] !== 'number' || !Number.isFinite(a[i])) return;
    if (!num(a[2], 6000) || !num(a[4], 6000) || a[3] < -200 || a[3] > 3000 || !(a[6] >= 0 && a[6] < MODES.length)) return;
    const now = this.io.now();
    a[1] = Math.max(now - 2000, Math.min(now + 200, a[1])); // a sender's clock can't be far off ours
    const l = this.live.get(n); if (!l) return;
    // moving counts as activity, standing still doesn't; nor does the shuttle carrying you along
    const o = l.s;
    if (!o || a[6] !== o[6] || a[11] !== o[11] || (!(a[11] & F.BUS) && Math.hypot(a[2] - o[2], a[3] - o[3], a[4] - o[4]) > MOVED)) this.active(n);
    l.s = a; l.at = now;
    const out = JSON.stringify(['s', n, ...a.slice(1)]);
    for (const [k, c] of this.conns) if (k !== n) this.raw(c, out);
    this.tick();
  }

  // ------------------------------------------------------------------ the game: semesters and the board
  beginSemester(sem, delay) {
    const r = this.room, now = this.io.now();
    r.sem = sem; r.phase = 'play'; r.semStart = now + delay; r.semLen = r.settings.semMin * 60e3;
    r.board = dealBoard(sem, r.used, r.settings.sems, this.io.rng).map((e) => ({ ...e, by: null, at: 0, done: [], have: [], prog: {} }));
    r.used.push(...r.board.map((e) => e.id));
    for (const p of Object.values(r.players)) { p.bonus = []; p.curse = []; }
    this.cast({ t: 'sem', sem, semStart: r.semStart, semLen: r.semLen, board: r.board.map((e) => this.boardView(e)), now });
    this.save(); this.reschedule();
  }
  endSemester(early) {
    const r = this.room; if (r.phase !== 'play') return;
    if (early) for (const p of this.online()) this.award(p, POINTS.CLEAR_BOARD, 'board');
    this.cast({ t: 'semEnd', sem: r.sem, early, name: semName(r.sem), standings: this.standings() });
    if (r.sem + 1 < r.settings.sems) this.beginSemester(r.sem + 1, BREAK);
    else this.endGame();
  }
  standings() {
    return Object.values(this.room.players).filter((p) => p.online || p.pts || p.q)
      .sort((a, b) => b.pts - a.pts || (a.lastAt || Infinity) - (b.lastAt || Infinity) || a.n - b.n)
      .map((p, i) => ({ place: i + 1, n: p.n, name: p.name, pts: p.pts, q: p.q, signed: !!p.uid }));
  }
  endGame() {
    const r = this.room, now = this.io.now();
    r.phase = 'results';
    if (!this.online().length) r.emptySince = now; // ended with nobody in: the results get their full lifetime
    const standings = this.standings();
    r.results = { gameId: r.gameId, at: now, sems: r.settings.sems, standings };
    this.cast({ t: 'results', results: r.results });
    const signed = standings.map((s) => ({ ...s, uid: this.player(s.n)?.uid })).filter((s) => s.uid);
    if (signed.length && !r.resultsWritten) {
      const data = { gameId: r.gameId, code: r.code, endedAt: Math.floor(now / 1000), sems: r.settings.sems, players: standings.length, winner: standings[0]?.name || null, rows: signed };
      this.pending.push(Promise.resolve(this.io.results(data)).then(() => { if (this.room?.gameId === data.gameId) { this.room.resultsWritten = true; this.save(); } }, (e) => this.io.log?.('results write failed', e)));
    }
    this.save(); this.reschedule();
  }
  resolved(e) {
    if (e.type === 'race') return e.by != null;
    if (e.type === 'team') return e.have.length >= e.need;
    const on = this.online();
    return on.length > 0 && on.every((p) => e.done.includes(p.n));
  }
  checkBoard() {
    const r = this.room;
    if (r?.phase !== 'play' || this.io.now() < r.semStart || !r.board.length) return;
    if (r.board.every((e) => this.resolved(e))) this.endSemester(true);
  }
  award(p, d, why, extra) {
    if (!d) return;
    p.pts += d; if (d > 0) p.lastAt = this.io.now();
    this.cast({ t: 'pts', n: p.n, pts: p.pts, d, why, ...extra });
  }
  liveQuest(p, m) { // the board entry a quest message is about, or null (and why) if it can't count now
    const r = this.room, now = this.io.now();
    if (r.phase !== 'play' || m.sem !== r.sem) return [null, 'stale'];
    if (now < r.semStart + MIN_CLAIM) return [null, 'early'];
    const e = r.board.find((x) => x.id === m.qid);
    return e ? [e, null] : [null, 'unknown'];
  }

  // ------------------------------------------------------------------ helpers
  to(conn, msg) { this.raw(conn, JSON.stringify(msg)); }
  toN(n, msg) { const c = this.conns.get(n); if (c) this.to(c, msg); }
  raw(conn, s) { try { this.io.send(conn, s); this.sent++; } catch { /* closing */ } }
  cast(msg, except = null) { const s = JSON.stringify(msg); for (const [k, c] of this.conns) if (k !== except) this.raw(c, s); }
  dist(a, b) { const sa = this.live.get(a)?.s, sb = this.live.get(b)?.s; return sa && sb ? Math.hypot(sa[2] - sb[2], sa[3] - sb[3], sa[4] - sb[4]) : Infinity; }
  // the pair n is part of (as carrier or passenger), or null
  pairOf(n) { for (const [by, p] of this.carry) if (by === n || p === n) return [by, p]; return null; }
  uncarry(n, how, v = {}) { const pr = this.pairOf(n); if (!pr) return; this.carry.delete(pr[0]); this.cast({ t: 'drop', by: pr[0], n: pr[1], how, ...v }); }
  flags(n) { return this.live.get(n)?.s?.[11] ?? 0; }
  parkVeh(id, v, x, z, ry) {
    v.by = null;
    if (num(x, 6000) && num(z, 6000)) { v.x = +x.toFixed(2); v.z = +z.toFixed(2); v.ry = num(ry, 100) ? +ry.toFixed(3) : 0; }
    this.cast({ t: 'veh', id, by: null, x: v.x, z: v.z, ry: v.ry });
  }
}

// activeAt: the last activity (idle kick), warned: told about the kick, savedAct: activeAt as the socket's attachment has it
function liveFor(now) { return { s: null, at: 0, chat: [], hitAt: 0, hitTakenAt: 0, tourAt: 0, questAt: 0, actAt: {}, activeAt: now, warned: false, savedAct: now }; }
export function cleanSettings(s) {
  const semMin = SEM_MINUTES.includes(s?.semMin) ? s.semMin : DEFAULT_SETTINGS.semMin;
  const sems = SEM_COUNTS.includes(s?.sems) ? s.sems : DEFAULT_SETTINGS.sems;
  return { semMin, sems };
}

// one handler per message type: (player, message, socket), `this` the room
const HANDLERS = {
  // ---- the host
  settings(p, m) {
    const r = this.room;
    if (r.host !== p.pid || r.phase !== 'lobby') return;
    r.settings = cleanSettings({ ...r.settings, ...m });
    this.cast({ t: 'settings', settings: r.settings }); this.save();
  },
  start(p, m, conn) {
    const r = this.room;
    // a refused Start is answered, so the game never sits in a "started" lobby with no quests
    if (r.phase !== 'lobby') return this.to(conn, this.welcome(p.n)); // already going: the whole picture again
    if (r.host !== p.pid) return this.to(conn, { t: 'err', code: 'start', message: `Only the host (${this.player(this.hostN())?.name || 'nobody yet'}) can start the game.` });
    r.gameId = `${r.code}-${this.io.now()}`;
    this.beginSemester(0, START_DELAY);
  },
  again(p) {
    const r = this.room;
    if (r.host !== p.pid || r.phase !== 'results') return;
    r.phase = 'lobby'; r.sem = 0; r.semStart = 0; r.semLen = 0; r.board = []; r.used = []; r.results = null; r.resultsWritten = false; r.game++;
    for (const [pid, x] of Object.entries(r.players)) { if (!x.online) delete r.players[pid]; else Object.assign(x, { pts: 0, q: 0, lastAt: 0, bonus: [], curse: [] }); }
    this.save(); this.reschedule();
    for (const [n, c] of this.conns) this.to(c, this.welcome(n));
  },
  leave(p, m, conn) { this.io.close(conn, 1000, 'left'); this.close(conn); },
  // a game whose clock says the semester is over but heard nothing: the whole picture again (tick() ran first)
  sync(p, m, conn) { this.to(conn, this.welcome(p.n)); },

  // ---- quests
  quest(p, m) {
    const [e, why] = this.liveQuest(p, m);
    if (!e) return this.toN(p.n, { t: 'claim', qid: m.qid, ok: false, why });
    const l = this.live.get(p.n), now = this.io.now();
    if (now - l.questAt < QUEST_GAP) return this.toN(p.n, { t: 'claim', qid: m.qid, ok: false, why: 'fast' });
    if (e.type === 'race') {
      if (e.by != null) return this.toN(p.n, { t: 'claim', qid: e.id, ok: false, why: 'taken', by: e.by, late: now - e.at });
      l.questAt = now; e.by = p.n; e.at = now; p.q++;
      this.cast({ t: 'quest', qid: e.id, type: 'race', n: p.n, at: now });
      this.award(p, questPoints(e), 'race', { qid: e.id });
    } else if (e.type === 'all') {
      if (e.done.includes(p.n)) return;
      l.questAt = now;
      const place = e.done.length; e.done.push(p.n); p.q++;
      this.cast({ t: 'quest', qid: e.id, type: 'all', n: p.n, place, at: now });
      this.award(p, questPoints(e, place), 'quest', { qid: e.id, place });
    } else return; // team quests complete through 'team'
    this.save();
    this.checkBoard();
  },
  prog(p, m) { // a step of a multi-step quest: shown to rivals
    const [e] = this.liveQuest(p, m);
    if (!e || e.type !== 'race' || e.by != null || !Number.isInteger(m.step) || m.step < 0 || m.step > 9) return;
    e.prog[p.n] = m.step;
    this.cast({ t: 'prog', qid: e.id, n: p.n, step: m.step }, p.n);
  },
  team(p, m) {
    const [e] = this.liveQuest(p, m);
    if (!e || e.type !== 'team' || e.have.length >= e.need || !Array.isArray(m.add)) return;
    const added = [];
    for (const a of m.add.slice(0, 10)) {
      const s = cleanChat(a).slice(0, 40); if (!s || e.have.includes(s)) continue;
      e.have.push(s); added.push(s);
      if (e.have.length >= e.need) break;
    }
    if (!added.length) return;
    this.award(p, POINTS.TEAM_ADD * added.length, 'team-add', { qid: e.id });
    const done = e.have.length >= e.need;
    this.cast({ t: 'team', qid: e.id, have: e.have, need: e.need, n: p.n, done });
    if (done) { e.at = this.io.now(); for (const x of this.online()) { x.q++; this.award(x, POINTS.TEAM, 'team', { qid: e.id }); } }
    this.save();
    this.checkBoard();
  },
  bonus(p, m) {
    const r = this.room;
    if (r.phase !== 'play' || m.sem !== r.sem || typeof m.qid !== 'string' || !BONUS_RE.test(m.qid)) return;
    if (p.bonus.includes(m.qid) || p.bonus.length >= MAX_BONUS) return;
    p.bonus.push(m.qid);
    this.award(p, m.qid.startsWith('c-') ? POINTS.CURSE_CLEARED : POINTS.BONUS, m.qid.startsWith('c-') ? 'curse-cleared' : 'bonus', { qid: m.qid });
    this.save();
  },
  curse(p, m) {
    const r = this.room;
    if (r.phase !== 'play' || m.sem !== r.sem || (m.kind !== 'near' && m.kind !== 'mid') || p.curse.includes(m.kind)) return;
    p.curse.push(m.kind);
    this.award(p, m.kind === 'mid' ? POINTS.CIRCLE_MID : POINTS.CIRCLE_NEAR, 'circle-' + m.kind);
    this.save();
  },

  // ---- bikes and e-scooters: one rider each; where it's parked is the room's
  ride(p, m) {
    const r = this.room;
    if (typeof m.id !== 'string' || !VEH_RE.test(m.id)) return;
    const v = r.veh[m.id];
    if (v?.by != null && v.by !== p.n && this.player(v.by)?.online) return this.toN(p.n, { t: 'ride', id: m.id, ok: false, by: v.by });
    for (const [id, o] of Object.entries(r.veh)) if (o.by === p.n && id !== m.id) { const s = this.live.get(p.n)?.s; this.parkVeh(id, o, s?.[2] ?? o.x, s?.[4] ?? o.z, s?.[5] ?? o.ry); }
    if (!v && Object.keys(r.veh).length >= VEH_KEEP) return;
    const w = r.veh[m.id] = v || {};
    if (!('x' in w) && num(m.x, 6000) && num(m.z, 6000)) { w.x = m.x; w.z = m.z; w.ry = num(m.ry, 100) ? m.ry : 0; } // where it was parked from the start
    w.by = p.n;
    this.cast({ t: 'veh', id: m.id, by: p.n });
    this.save();
  },
  park(p, m) {
    const v = this.room.veh[m.id];
    if (!v || v.by !== p.n) return;
    this.parkVeh(m.id, v, m.x, m.z, m.ry);
    this.save();
  },

  // ---- talking, giving, bumping
  chat(p, m) {
    const text = cleanChat(m.text); if (!text) return;
    const l = this.live.get(p.n), now = this.io.now();
    l.chat = l.chat.filter((t) => now - t < CHAT_WINDOW);
    if (l.chat.length >= CHAT_BURST) return this.toN(p.n, { t: 'err', code: 'slow', message: 'Slow down: a few messages at a time.' });
    l.chat.push(now);
    const line = { n: p.n, name: p.name, text, at: now };
    const r = this.room; r.chat.push(line); if (r.chat.length > CHAT_KEEP) r.chat.splice(0, r.chat.length - CHAT_KEEP);
    this.cast({ t: 'chat', ...line });
    this.save();
  },
  give(p, m) {
    const to = this.player(m.to), gid = String(m.gid || '').slice(0, 16);
    const no = (why) => this.toN(p.n, { t: 'giveResult', gid, ok: false, why });
    if (!gid || typeof m.item !== 'string' || !ITEM_RE.test(m.item)) return no('bad');
    if (!to?.online || to.n === p.n) return no('gone');
    if (this.dist(p.n, to.n) > GIVE_RANGE) return no('far');
    this.gifts.set(gid, { from: p.n, to: to.n });
    this.toN(to.n, { t: 'gift', gid, from: p.n, name: p.name, item: m.item, label: cleanChat(m.label).slice(0, 40) || undefined });
  },
  giftAck(p, m) {
    const g = this.gifts.get(String(m.gid || '')); if (!g || g.to !== p.n) return;
    this.gifts.delete(String(m.gid));
    this.toN(g.from, { t: 'giveResult', gid: String(m.gid), ok: !!m.ok, to: p.n, why: m.ok ? undefined : 'full' });
  },
  hit(p, m) {
    const to = this.player(m.to), now = this.io.now();
    if (!to?.online || to.n === p.n || !num(m.vx, 40) || !num(m.vy, 40) || !num(m.vz, 40)) return;
    const a = this.live.get(p.n), b = this.live.get(to.n);
    if (now - a.hitAt < HIT_COOL || now - b.hitTakenAt < HIT_TAKEN_COOL || this.dist(p.n, to.n) > HIT_RANGE) return;
    a.hitAt = now; b.hitTakenAt = now;
    this.toN(to.n, { t: 'hit', from: p.n, vx: m.vx, vy: m.vy, vz: m.vz });
  },
  // ---- just for fun: punch, kiss, pick up and carry (src/mp/acts.js). No points, nothing changes hands.
  act(p, m) {
    const to = this.player(m.to), now = this.io.now(), a = m.a;
    if ((a !== 'punch' && a !== 'kiss') || !to?.online || to.n === p.n || this.dist(p.n, to.n) > ACT.SERVER_R) return;
    const l = this.live.get(p.n);
    if (now - (l.actAt[a] || 0) < (a === 'punch' ? ACT.PUNCH_COOL : ACT.KISS_COOL) - 50) return; // (a little slack for jitter)
    l.actAt[a] = now;
    this.cast({ t: 'act', a, from: p.n, to: to.n }, p.n);
  },
  carry(p, m) {
    const to = this.player(m.to), no = (why) => this.toN(p.n, { t: 'carry', ok: false, n: m.to, why });
    if (!to?.online || to.n === p.n) return no('gone');
    if (this.pairOf(p.n) || this.pairOf(to.n)) return no('busy');
    if ((this.flags(p.n) | this.flags(to.n)) & (F.BUS | F.RAG)) return no('busy');
    if (this.dist(p.n, to.n) > ACT.SERVER_R) return no('far');
    this.carry.set(p.n, to.n);
    this.cast({ t: 'carry', by: p.n, n: to.n });
  },
  // either of the two can end it: the carrier drops or throws, the passenger jumps off; doors, the bus, a knockdown
  drop(p, m) {
    const pr = this.pairOf(p.n); if (!pr || !DROPS.includes(m.how) || m.how === 'left') return;
    if (m.how === 'throw') {
      if (pr[0] !== p.n || !num(m.vx, ACT.MAX_V) || !num(m.vy, ACT.MAX_V) || !num(m.vz, ACT.MAX_V)) return;
      return this.uncarry(p.n, 'throw', { vx: m.vx, vy: m.vy, vz: m.vz });
    }
    this.uncarry(p.n, m.how);
  },
  // a Testudo offering: everyone sees it on the statue
  offer(p, m) {
    if (!Number.isInteger(m.ti) || m.ti < 0 || m.ti > 6 || typeof m.kind !== 'string' || !ITEM_RE.test(m.kind)) return;
    const r = this.room; r.offerings.push([m.ti, m.kind]); if (r.offerings.length > OFFER_KEEP) r.offerings.shift();
    this.cast({ t: 'offer', n: p.n, ti: m.ti, kind: m.kind }, p.n);
    this.save();
  },
  // someone scattered the campus tour on an e-scooter: everyone sees it fly
  tour(p, m) {
    const l = this.live.get(p.n), now = this.io.now();
    if (!num(m.x, 6000) || !num(m.z, 6000) || now - l.tourAt < TOUR_COOL) return;
    l.tourAt = now;
    this.cast({ t: 'tour', n: p.n, x: m.x, z: m.z }, p.n);
  },
};
