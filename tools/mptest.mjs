// Multiplayer end to end: the real game in a browser plus scripted bot players over real WebSockets, through the
// Pages API and the room Durable Object. Checks lobby flow, position accuracy, bikes, quests, gifts, knockdowns,
// chat, rejoin and the frame cost of other players. Needs both dev servers running (docs/MULTIPLAYER.md):
//   npx wrangler dev -c wrangler.rooms.toml --port 8787   and   npm run dev   (http://127.0.0.1:8788)
// Only accounts create lobbies, so the first game signs in with the dev login: .dev.vars needs DEV_LOGIN=1.
// Usage: node tools/mptest.mjs [--base http://127.0.0.1:8788] [--swiftshader] [--one] [--keep]
//   --one: skip the second real browser (it needs ~1 GB more memory)
// Playwright: `npm i -D playwright` or PLAYWRIGHT_DIR=<folder with node_modules/playwright(-core)>.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { MP_VERSION, MIN_CLAIM, START_DELAY, POINTS } from '../src/mp/rules.js';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const flag = (k) => process.argv.includes('--' + k);
const BASE = arg('base', 'http://127.0.0.1:8788');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function loadChromium() {
  for (const name of ['playwright', 'playwright-core']) { try { return (await import(name)).chromium; } catch { /* next */ } }
  const req = createRequire(path.join(process.env.PLAYWRIGHT_DIR || '.', 'node_modules', 'x.js'));
  for (const name of ['playwright', 'playwright-core']) { try { return req(name).chromium; } catch { /* next */ } }
  console.error('Playwright not found: npm i -D playwright, or set PLAYWRIGHT_DIR'); process.exit(2);
}
function chromeExe() {
  const dir = path.join(os.homedir(), 'AppData/Local/ms-playwright');
  if (!fs.existsSync(dir)) return undefined;
  for (const d of fs.readdirSync(dir).filter((x) => x.startsWith('chromium-')).sort().reverse()) {
    for (const sub of ['chrome-win64/chrome.exe', 'chrome-win/chrome.exe']) { const p = path.join(dir, d, sub); if (fs.existsSync(p)) return p; }
  }
}

// ------------------------------------------------------------------ a bot player: a WebSocket and a clock
class Bot {
  constructor(name) { this.name = name; this.pid = 'g:' + (name.toLowerCase() + 'bot').padEnd(10, 'z').replace(/[^a-z0-9]/g, 'z'); this.got = []; this.offset = 0; this.n = null; this.lag = 0; this.drop = 0; }
  async join(code) {
    this.code = code;
    this.ws = new WebSocket(BASE.replace(/^http/, 'ws') + `/api/rooms/${code}/ws`);
    this.ws.onmessage = (e) => { const m = JSON.parse(e.data); this.got.push(m); if (m.t === 'pong') this.pong(m); };
    await new Promise((ok, no) => { this.ws.onopen = ok; this.ws.onerror = () => no(new Error('bot socket failed')); });
    this.send({ t: 'hello', v: MP_VERSION, pid: this.pid, name: this.name, look: { skin: 2, hair: 3, hairStyle: 3, top: 4, bottom: 1 } });
    const w = await this.wait('welcome');
    this.n = w.you; this.offset = w.now - Date.now();
    for (let i = 0; i < 6; i++) { this.send({ t: 'ping', c: Date.now() }); await sleep(60); }
    return w;
  }
  pong(m) { const rtt = Date.now() - m.c; if (!this.best || rtt < this.best) { this.best = rtt; this.offset = m.s - (m.c + rtt / 2); } }
  now() { return Date.now() + this.offset; }
  send(m) { this.ws.send(JSON.stringify(m)); }
  // a state frame, with optional injected network trouble (lag: extra random delay ms, drop: chance to lose it)
  state(x, z, f, { mode = 0, speed = 0, y = null, t = this.now(), flags = 1 } = {}) {
    if (this.drop && Math.random() < this.drop) return;
    const s = JSON.stringify(['s', Math.round(t), +x.toFixed(2), y ?? this.y ?? 0, +z.toFixed(2), +f.toFixed(3), mode, speed, 0, 0, 0, flags]);
    if (this.lag) setTimeout(() => this.ws.readyState === 1 && this.ws.send(s), Math.random() * this.lag); else this.ws.send(s);
  }
  async wait(t, pred = () => true, ms = 5000) {
    const end = Date.now() + ms;
    for (;;) { const m = this.got.find((x) => x.t === t && pred(x)); if (m) return m; if (Date.now() > end) throw new Error(`${this.name}: no '${t}' within ${ms} ms`); await sleep(20); }
  }
  last(t) { return this.got.filter((m) => m.t === t).at(-1); }
  close() { try { this.ws.close(); } catch { /* gone */ } }
}

// ------------------------------------------------------------------ run
const chromium = await loadChromium();
const browser = await chromium.launch({ executablePath: chromeExe(), args: flag('swiftshader') ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
// note every mouse capture and release (headless has no real mouse to capture)
await page.addInitScript(() => {
  window.__pl = [];
  const rq = HTMLCanvasElement.prototype.requestPointerLock, ex = Document.prototype.exitPointerLock;
  HTMLCanvasElement.prototype.requestPointerLock = function (...a) { window.__pl.push('lock'); try { return rq.apply(this, a); } catch { return Promise.resolve(); } };
  Document.prototype.exitPointerLock = function () { window.__pl.push('free'); return ex.call(this); };
});
const errors = [];
let dialogs = 0; page.on('dialog', (d) => { dialogs++; d.dismiss(); });
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(e.message));
const ev = (f, a) => page.evaluate(f, a);
const until = (f, a, ms = 8000) => page.waitForFunction(f, a, { timeout: ms, polling: 50 });
const bots = [];
const results = [];
async function step(name, f) {
  const t0 = Date.now();
  try { const note = await f(); results.push(['ok', name, Date.now() - t0, note]); console.log(`ok   ${name}${note ? ' · ' + note : ''}`); }
  catch (e) { results.push(['FAIL', name, Date.now() - t0, e.message]); console.log(`FAIL ${name}\n     ${e.stack?.split('\n').slice(0, 3).join('\n     ')}`); process.exitCode = 1; }
}
// the remote's drawn spot compared with where the bot really was at the time it was drawn for, every frame
const startTrace = (n) => ev((n) => { const r = sim.session.remotes.list.get(n); window.__trace = []; const f = () => { if (!window.__trace) return; if (r.cur) window.__trace.push([r.at, r.cur.x, r.cur.z]); requestAnimationFrame(f); }; requestAnimationFrame(f); }, n);
const stopTrace = () => ev(() => { const t = window.__trace; window.__trace = null; return t; });
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };

let code, A, me;
const click = async (sel) => { const b = await page.locator(sel).first().boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
const mouse = () => ev(() => window.__pl.splice(0));
await step('boot', async () => {
  const t0 = Date.now();
  // signed in (only accounts create lobbies; the second game below joins as a guest)
  await page.goto(BASE + '/api/auth/dev?as=tester'); // redirects to the game
  await until(() => window.sim && !document.querySelector('#menu').hidden, null, 180000);
  const bootMs = Date.now() - t0;
  await until(() => sim.online.ready && sim.online.rooms, null, 20000);
  assert.ok(await ev(() => !!sim.online.me), 'signed in with the dev login (DEV_LOGIN=1 in .dev.vars)');
  return `title screen in ${bootMs} ms, multiplayer available`;
});
await step('create a lobby from the Play menu', async () => {
  await click('[data-act=play]');
  await until(() => document.querySelector('[data-a=create]'));
  await click('[data-k=semMin] [data-v="2"]'); await click('[data-k=sems] [data-v="2"]');
  await mouse(); await click('[data-a=create]'); // a real click: the browser would let the game take the mouse
  await until(() => sim.session.active && document.querySelector('#modal .mp-code'));
  await sleep(300);
  assert.ok(!(await mouse()).includes('lock'), 'the waiting room keeps the mouse free for its settings');
  code = await ev(() => sim.session.st.code);
  me = await ev(() => sim.session.st.you);
  assert.deepEqual(await ev(() => sim.session.st.settings), { semMin: 2, sems: 2 });
  assert.equal(await ev(() => new URLSearchParams(location.search).get('join')), code, 'the URL is the invite link');
  return `lobby ${code}, waiting room open`;
});
await step('a bot joins and shows up with its name', async () => {
  A = new Bot('Alpha'); bots.push(A);
  const w = await A.join(code);
  assert.equal(w.players.length, 2);
  A.y = await ev(() => sim.player.st.pos.y);
  A.state(36, -8, 0);
  await until((n) => sim.session.remotes.list.get(n)?.cur && sim.session.remotes.list.get(n).ch.root.visible, A.n);
  assert.equal(await ev((n) => {
    const r = sim.session.remotes.list.get(n);
    return r.bar.el.className === "ptag" && !r.bar.el.hidden && r.bar.parent === r.ch.root && r.bar.el.textContent;
  }, A.n), 'Alpha');
  await until(() => document.querySelector('#modal .mp-players')?.textContent.includes('Alpha'));
  return `player ${A.n}, in the waiting room list`;
});
await step('copy invite link: one answer however often the room redrew, never a browser dialog', async () => {
  for (const v of [12, 2]) { await click(`#modal [data-k=semMin] [data-v="${v}"]`); await until((v) => sim.session.st.settings.semMin === v && document.querySelector(`#modal [data-k=semMin] [data-v="${v}"]`)?.classList.contains('on'), v); } // redraws
  await click('#modal [data-a=copy]'); await sleep(300);
  for (let i = 0; i < 3; i++) if (await ev(() => !!document.querySelector('#modal [data-a=copy]'))) await click('#modal [data-a=copy]');
  await sleep(300);
  const toasts = await ev(() => [...document.querySelectorAll('#toasts .toast b')].filter((b) => b.textContent === 'Invite link copied').length);
  const box = await ev(() => document.querySelector('#modal input.mp-link')?.value || null);
  assert.equal(dialogs, 0, 'no browser dialogs'); assert.ok(toasts === 1 || (toasts === 0 && box?.includes('?join=' + code)), `toasts ${toasts}, box ${box}`);
  return toasts ? 'copied, one toast' : 'clipboard blocked here: the link is shown to copy, no dialog';
});
await step('the waiting room: Walk around takes the mouse; L and the Lobby button bring it back', async () => {
  await click('#modal [data-a=walk]'); await sleep(150);
  assert.ok(await ev(() => document.querySelector('#modal').hidden)); assert.ok((await mouse()).includes('lock'), 'Walk around captures the mouse');
  await page.keyboard.press('KeyL');
  await until(() => document.querySelector('#modal .mp-code'));
  assert.ok((await mouse()).includes('free'), 'L frees the mouse');
  await click('#modal [data-a=walk]'); await sleep(150); await ev(() => document.exitPointerLock());
  await until(() => !document.querySelector('#modal').hidden); // releasing the mouse opens the lobby menu
  await click('#mp-bar [data-a=menu]'); // the bar's button sits above it
  await until(() => document.querySelector('#modal .mp-code'));
  await ev(() => sim.ui.closeModal()); await mouse();
  return 'ok';
});
await step('clock sync', async () => {
  await sleep(1800); // the browser's ping burst
  // two players' ideas of the room's clock should agree (the browser's vs the bot's; both measured from here)
  const reads = [];
  for (let i = 0; i < 3; i++) { const t0 = Date.now(), seen = await ev(() => sim.session.net.now()), t1 = Date.now(); reads.push(seen - (A.now() - (t1 - t0) / 2)); await sleep(150); }
  const err = reads.sort((a, b) => a - b)[1]; // the middle of three
  // A reply that waits for the busy render thread makes the game think the room's clock is a little earlier than it is,
  // never later. Behind only adds to the 110 ms others are drawn behind (src/mp/remotes.js DELAY); ahead would make
  // the game guess past what it has heard, so that side is held tight.
  assert.ok(err > -100 && err < 25, `browser clock off by ${err.toFixed(1)} ms`);
  return `browser vs bot ${err.toFixed(1)} ms, browser rtt ${(await ev(() => sim.session.net.stats.rtt)).toFixed(1)} ms`;
});
async function trackRun(label, speed, turn, opts = {}) {
  A.lag = opts.lag || 0; A.drop = opts.drop || 0;
  const t0 = A.now(), x0 = 30, z0 = -12, path = (t) => { const s = (t - t0) / 1000; const a = turn * s; return turn ? { x: x0 + Math.sin(a) * speed / turn, z: z0 + (1 - Math.cos(a)) * speed / turn, f: a + Math.PI / 2 } : { x: x0 + speed * s, z: z0, f: Math.PI / 2 }; };
  const iv = setInterval(() => { const t = A.now(), p = path(t); A.state(p.x, p.z, p.f, { speed, t }); }, 1000 / 15);
  await sleep(500); await startTrace(A.n); await sleep(3000);
  clearInterval(iv); A.lag = 0; A.drop = 0;
  const tr = (await stopTrace()).filter(([t]) => t > t0 + 200);
  const errs = tr.map(([t, x, z]) => { const p = path(t); return Math.hypot(x - p.x, z - p.z); });
  return { frames: tr.length, p50: pct(errs, 0.5), p95: pct(errs, 0.95), max: Math.max(...errs) };
}
await step('position accuracy: straight line, 4 m/s', async () => {
  const r = await trackRun('walk', 4, 0);
  assert.ok(r.p95 < 0.05, `p95 ${r.p95.toFixed(3)} m`);
  return `${r.frames} frames, error p50 ${(r.p50 * 100).toFixed(1)} cm, p95 ${(r.p95 * 100).toFixed(1)} cm, max ${(r.max * 100).toFixed(1)} cm`;
});
await step('position accuracy: bike speed in a curve, 15 m/s', async () => {
  const r = await trackRun('bike', 15, 0.6);
  assert.ok(r.p95 < 0.15, `p95 ${r.p95.toFixed(3)} m`);
  return `error p50 ${(r.p50 * 100).toFixed(1)} cm, p95 ${(r.p95 * 100).toFixed(1)} cm, max ${(r.max * 100).toFixed(1)} cm`;
});
await step('position accuracy: bad network (0–80 ms jitter, 10% loss), 15 m/s curve', async () => {
  const r = await trackRun('bike', 15, 0.6, { lag: 80, drop: 0.1 });
  assert.ok(r.p95 < 0.6, `p95 ${r.p95.toFixed(3)} m`);
  return `error p50 ${(r.p50 * 100).toFixed(1)} cm, p95 ${(r.p95 * 100).toFixed(1)} cm, max ${(r.max * 100).toFixed(1)} cm`;
});
let bike;
await step('a bot rides a bike: gone from the rack, ridden, parked somewhere new', async () => {
  bike = await ev(() => { const p = sim.player.st.pos; const b = [...sim.props.bikes].sort((a, c) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(c.x - p.x, c.z - p.z))[0]; return { i: b.i, x: b.x, z: b.z, ry: b.ry }; });
  A.send({ t: 'ride', id: 'bike:' + bike.i, x: bike.x, z: bike.z, ry: bike.ry });
  await until((i) => sim.props.bikes[i].taken, bike.i);
  A.state(bike.x + 3, bike.z, 0, { mode: 2, speed: 8 });
  await until((n) => sim.session.remotes.list.get(n).V.bike.visible, A.n);
  A.send({ t: 'park', id: 'bike:' + bike.i, x: bike.x + 6, z: bike.z + 1, ry: 1.2 });
  await until((i) => !sim.props.bikes[i].taken, bike.i);
  const b = await ev((i) => ({ x: sim.props.bikes[i].x, z: sim.props.bikes[i].z }), bike.i);
  assert.deepEqual([b.x, b.z], [+(bike.x + 6).toFixed(2), +(bike.z + 1).toFixed(2)]);
  return `bike:${bike.i} parked 6 m away`;
});
await step('you ride that bike: the bot sees it taken and cannot grab it', async () => {
  await ev(() => sim.ui.closeModal());
  await ev((i) => { const b = sim.props.bikes[i]; sim.teleport(b.x + 1, b.z); sim.game.takeRide(b); }, bike.i);
  await A.wait('veh', (m) => m.id === 'bike:' + bike.i && m.by === me);
  A.send({ t: 'ride', id: 'bike:' + bike.i });
  const no = await A.wait('ride', (m) => m.id === 'bike:' + bike.i && m.ok === false);
  assert.equal(no.by, me);
  await ev(() => sim.game.park());
  await A.wait('veh', (m) => m.id === 'bike:' + bike.i && m.by === null);
  return 'refused while you ride; parked when you got off';
});
let board;
await step('the host starts: countdown, same board and clock for everyone', async () => {
  await ev(() => sim.session.start());
  const sem = await A.wait('sem');
  board = sem.board;
  const quests = await ev(() => sim.game.S.quests.map((q) => q.id));
  assert.deepEqual(quests, board.map((e) => e.id));
  assert.equal(await ev(() => sim.game.S.started), false, 'counting down');
  await until(() => sim.game.S.started, null, START_DELAY + 3000);
  const semTime = await ev(() => sim.game.S.semTime), want = (A.now() - sem.semStart) / sem.semLen * 720;
  assert.ok(Math.abs(semTime - want) < 1, `semester clock ${semTime.toFixed(2)} vs ${want.toFixed(2)}`);
  return `${board.map((e) => `${e.id} (${e.type})`).join(', ')}`;
});
await step('race quest: the bot finishes first; you are told and it closes for you', async () => {
  const race = board.find((e) => e.type === 'race'); assert.ok(race, 'a race on the board');
  await sleep(MIN_CLAIM + 300);
  A.send({ t: 'quest', qid: race.id, sem: 0 });
  await until((id) => sim.game.S.quests.find((q) => q.id === id).lostTo === 'Alpha', race.id);
  // you finish it a moment later anyway: the room says no, it stays Alpha's
  await ev((id) => sim.game.debug.step(id), race.id);
  await until((id) => { const q = sim.game.S.quests.find((x) => x.id === id); return q.done && !q.pending && q.lostTo === 'Alpha'; }, race.id);
  const pts = await ev((n) => sim.session.players.get(n).pts, A.n);
  assert.equal(pts, POINTS.RACE);
  return `${race.id}: Alpha +${pts}, yours closed`;
});
await step('everyone quest: you finish first and get the place bonus; the bot gets less', async () => {
  const e = board.find((x) => x.type === 'all');
  await ev((id) => { for (let i = 0; i < 6 && !sim.game.S.quests.find((q) => q.id === id).done; i++) sim.game.debug.step(id); }, e.id);
  const q = await A.wait('quest', (m) => m.qid === e.id && m.n === me);
  assert.equal(q.place, 0);
  await sleep(900);
  A.send({ t: 'quest', qid: e.id, sem: 0 });
  await A.wait('quest', (m) => m.qid === e.id && m.n === A.n);
  await until((n) => sim.session.players.get(n).pts > 0, me);
  const mine = await ev((n) => sim.session.players.get(n).pts, me);
  assert.ok(mine >= 150, `your points ${mine}`);
  return `you ${mine} points`;
});
await step('give: your item goes into the bot\'s bag; the bot gives one back', async () => {
  const p = await ev(() => { sim.game.S.inv.length = 0; sim.game.S.snack = null; sim.game.give('apple', true); return { x: sim.player.st.pos.x, z: sim.player.st.pos.z }; });
  A.state(p.x + 1.5, p.z, 0); await sleep(400);
  await ev(() => sim.session.give());
  const gift = await A.wait('gift');
  assert.equal(gift.item, 'apple');
  A.send({ t: 'giftAck', gid: gift.gid, ok: true });
  await until(() => sim.game.S.inv.length === 0);
  A.state(p.x + 1.5, p.z, 0); A.send({ t: 'give', to: me, item: 'candle', gid: 'bg1' });
  await until(() => sim.game.S.inv.includes('candle'));
  assert.equal((await A.wait('giveResult', (m) => m.gid === 'bg1')).ok, true);
  return 'apple out, candle in';
});
await step('knockdown: the bot hits you, you ragdoll', async () => {
  await sleep(2600); // the room's cooldown on being hit
  const p = await ev(() => ({ x: sim.player.st.pos.x, z: sim.player.st.pos.z })); // the room checks the hitter is next to you
  A.state(p.x + 1, p.z, 0); await sleep(400);
  A.send({ t: 'hit', to: me, vx: 6, vy: 4, vz: 0 });
  await until(() => !!sim.player.st.rag, null, 5000);
  await until(() => !sim.player.st.rag, null, 8000);
  return 'down and back up';
});
await step('chat both ways, with a bubble over the bot', async () => {
  A.send({ t: 'chat', text: 'hi from Alpha' });
  await until(() => document.querySelector('#chat-log')?.textContent.includes('hi from Alpha'));
  assert.equal(await ev((n) => {
    const remotes = sim.session.remotes, r = remotes.list.get(n), camera = sim.camera.clone();
    const anchor = r.bar.getWorldPosition(new sim.THREE.Vector3());
    camera.position.copy(anchor); camera.position.z += 6; camera.lookAt(anchor);
    remotes.update(0, camera);
    return !r.bubble.hidden && r.bubble.textContent;
  }, A.n), 'hi from Alpha');
  await ev(() => sim.session.chat('<b>hello</b> bot'));
  assert.equal((await A.wait('chat', (m) => m.n === me)).text, '<b>hello</b> bot');
  assert.equal(await ev(() => document.querySelector('#chat-log b + span')?.innerHTML.includes('<b>')), false, 'chat is text, not HTML');
  return 'ok';
});
await step('your connection drops: it reconnects by itself, same player, quests intact', async () => {
  const before = await ev(() => ({ you: sim.session.st.you, quests: sim.game.S.quests.map((q) => q.id + (q.done ? '+' : '')).join() }));
  await ev(() => sim.session.net.drop());
  await until(() => sim.session.st.status === 'reconnecting', null, 3000);
  await until(() => sim.session.st.status === 'online' && sim.session.net.online, null, 10000);
  const after = await ev(() => ({ you: sim.session.st.you, quests: sim.game.S.quests.map((q) => q.id + (q.done ? '+' : '')).join(), remotes: sim.session.remotes.list.size }));
  assert.equal(after.you, before.you); assert.equal(after.quests, before.quests); assert.equal(after.remotes, 1);
  return 'back online as the same player';
});
await step('the bot drops and rejoins: same player, same points', async () => {
  const pts = await ev((n) => sim.session.players.get(n).pts, A.n);
  A.close();
  await until((n) => !sim.session.remotes.list.has(n), A.n);
  const B = new Bot('Alpha'); bots.push(B);
  const w = await B.join(code);
  assert.equal(w.you, A.n); assert.equal(w.players.find((p) => p.n === A.n).pts, pts);
  B.y = A.y; B.state(36, -8, 0);
  await until((n) => sim.session.remotes.list.has(n), A.n);
  A = B;
  return `player ${A.n} back with ${pts} points`;
});
await step('frame cost of 7 other players riding around you', async () => {
  await ev(() => sim.setQuality('high'));
  const crowd = [A];
  for (let i = 0; i < 6; i++) { const b = new Bot('Crowd' + i); bots.push(b); await b.join(code); b.y = A.y; crowd.push(b); }
  const p = await ev(() => ({ x: sim.player.st.pos.x, z: sim.player.st.pos.z }));
  const t0 = Date.now();
  const iv = setInterval(() => { const s = (Date.now() - t0) / 1000; crowd.forEach((b, k) => { const a = s * 0.5 + k; b.state(p.x + Math.cos(a) * (6 + k), p.z + Math.sin(a) * (6 + k), a, { mode: k % 3 === 0 ? 2 : 0, speed: 4 }); }); }, 1000 / 15);
  await sleep(1500);
  await until((k) => [...sim.session.remotes.list.values()].filter((r) => r.ch.root.visible).length >= k, crowd.length);
  // The same view with the other players hidden and shown in turn, and the middle result of each: another program
  // using the graphics card can move a single measurement by 20 ms.
  const { base, loaded } = await ev(() => {
    const them = [...sim.session.remotes.list.values()].filter((r) => r.ch.root.visible), runs = [[], []];
    for (let i = 0; i < 14; i++) { const on = (i + (i >> 1)) % 2; for (const r of them) r.ch.root.visible = !!on; runs[on].push(sim.bench(10)); }
    for (const r of them) r.ch.root.visible = true;
    const [base, loaded] = runs.map((l) => l.sort((a, b) => a.ms - b.ms)[l.length >> 1]);
    return { base, loaded };
  });
  // the real loop: frames over 3 s
  const fps = await ev(() => new Promise((ok) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else ok(n / ((performance.now() - t0) / 1000)); }; requestAnimationFrame(f); }));
  clearInterval(iv);
  const extra = loaded.ms - base.ms;
  assert.ok(extra < 4, `${extra.toFixed(2)} ms more per frame`);
  return `render ${base.ms} → ${loaded.ms} ms/frame (${extra < 0 ? '' : '+'}${extra.toFixed(2)}), draw calls ${base.calls} → ${loaded.calls}, live loop ${fps.toFixed(0)} fps`;
});
await step('a second real game joins mid-semester through the invite link: same world on both screens', async () => {
  if (flag('one')) return 'skipped (--one)';
  for (const b of bots.slice(1)) b.close();
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const B = await ctx.newPage();
  B.on('pageerror', (e) => errors.push('second game: ' + e.message));
  await B.goto(await ev(() => location.href));
  await B.waitForFunction(() => window.sim && sim.online.rooms && document.querySelector('[data-code]'), null, { timeout: 180000 });
  await B.evaluate(() => sim.setQuality('low'));
  await B.fill('[data-name]', 'Second');
  await B.evaluate(() => document.querySelector('[data-a=join]').click());
  await B.waitForFunction(() => sim.session.active && sim.game.S.started, null, { timeout: 15000 });
  const bn = await B.evaluate(() => sim.session.st.you);
  await until((n) => sim.session.remotes.list.get(n)?.cur, bn);
  await B.waitForFunction((n) => sim.session.remotes.list.get(n)?.cur, me, { timeout: 8000 });
  await ev(() => sim.teleport(12, 18, 0));
  await B.waitForFunction((n) => { const c = sim.session.remotes.list.get(n).cur; return Math.hypot(c.x - 12, c.z - 18) < 0.05; }, me, { timeout: 5000 }).catch(() => { /* the check below says where it was */ });
  const seen = await B.evaluate((n) => { const r = sim.session.remotes.list.get(n); return [r.cur.x, r.cur.z]; }, me);
  assert.ok(Math.hypot(seen[0] - 12, seen[1] - 18) < 0.05, `the second game sees you at ${seen}`);
  // each game says where the bus and the tour are and at what room time; a busy page answers late, so the distance
  // allowed is what they move between the two answers (the bus at most ~10 m/s, the tour 1.1 m/s), plus a little.
  // Both are moved to the current room time first: a slow page's last frame can be a quarter of a second old.
  const world = (p) => p.evaluate(() => (sim.shuttle.update(0), sim.tour.update(0), { t: sim.session.net.now(), bus: [sim.shuttle.st.x, sim.shuttle.st.z], guide: [sim.tour.guide.x, sim.tour.guide.z], board: sim.game.S.quests.filter((q) => q.board).map((q) => q.id).join(), sem: sim.game.S.semTime }));
  const [wa, wb] = await Promise.all([world(page), world(B)]);
  const dt = Math.abs(wa.t - wb.t) / 1000, bus = Math.hypot(wa.bus[0] - wb.bus[0], wa.bus[1] - wb.bus[1]), guide = Math.hypot(wa.guide[0] - wb.guide[0], wa.guide[1] - wb.guide[1]);
  assert.equal(wb.board, wa.board); assert.ok(bus < 0.5 + 10 * dt, `shuttle ${bus.toFixed(2)} m apart, ${(dt * 1000).toFixed(0)} ms between reads`); assert.ok(guide < 0.2 + 1.2 * dt, `tour ${guide.toFixed(2)} m apart`); assert.ok(Math.abs(wa.sem - wb.sem) < 1 + 2 * dt);
  await ctx.close();
  await until((n) => !sim.session.remotes.list.has(n), bn);
  return `player ${bn}; shuttle ${bus.toFixed(2)} m, tour ${guide.toFixed(2)} m apart (reads ${(dt * 1000).toFixed(0)} ms apart); same board and clock`;
});
await step('reload: the invite link puts you back in, same player', async () => {
  for (const b of bots.slice(1)) b.close();
  await page.reload();
  await until(() => window.sim && sim.session?.active, null, 180000);
  assert.equal(await ev(() => sim.session.st.you), me);
  assert.equal(await ev(() => sim.session.st.phase), 'play');
  const after = await ev(() => sim.game.S.quests.map((q) => `${q.id}${q.board ? '' : ' (personal)'}${q.done ? ' done' : ''}`));
  console.log('     after reload:', after.join(', '));
  assert.deepEqual(await ev(() => sim.game.S.quests.filter((q) => q.board).map((q) => q.id)), board.map((e) => e.id));
  return `back as player ${me}, board kept`;
});
await step('leave: solo run back as it was', async () => {
  await ev(() => sim.session.leave());
  assert.equal(await ev(() => sim.session.active), false);
  assert.equal(await ev(() => location.search), '');
  assert.equal(await ev(() => sim.game.mp), null);
  assert.ok(await ev(() => sim.game.S.quests.length > 0 && !sim.game.S.quests.some((q) => q.board)), 'solo quests are back');
  assert.equal(await ev(() => sim.props.bikes.every((b) => !b.taken)), true, 'every bike back in its rack');
  return 'ok';
});
await step('no console errors', async () => { assert.deepEqual(errors, []); return 'none'; });

for (const b of bots) b.close();
if (!flag('keep')) await browser.close();
const bad = results.filter((r) => r[0] !== 'ok').length;
console.log(bad ? `multiplayer tests FAILED (${bad} of ${results.length})` : `multiplayer tests passed (${results.length})`);
process.exit(bad ? 1 : 0);
