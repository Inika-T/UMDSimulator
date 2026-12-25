// A multiplayer session: your lobby's connection (net.js), its players (remotes.js), the shared semester clock and
// quest board, and the hooks game.js calls while you're in a lobby (offerings, rides, quest steps and finishes...).
// The room (server/room.js) decides anything players could fight over; this side shows its answers.
import { makeNet } from './net.js';
import { makeRemotes, colorOf } from './remotes.js';
import { makeMPUI } from './ui.js';
import { makeActs } from './acts.js';
import { MODES, F, TRICK_SHIFT, SEND_HZ, IDLE_HZ, POINTS, MIN_CLAIM, semName, questPoints, QUEST_BY_ID } from './rules.js';
import { SEMESTER_SECONDS, fmt } from '../game.js';
import { ITEMS } from '../items.js';
import { online } from '../online.js';

const PID_KEY = 'umdsim.roomPid', SAVE_KEY = 'umdsim.mp';
const GIVE_R = 3.5, GIFT_WAIT = 10000;
const START_WAIT = 4000; // ms after pressing Start with no semester from the room: say so and reopen the waiting room
const HEAL_EVERY = 1000, SYNC_GAP = 5000; // ms between checks that your quest list is the lobby's board; between asks for the picture
const WHY = { race: 'race won', quest: 'quest', 'team-add': 'Testudo for the team', team: 'team quest', bonus: 'bonus quest', 'curse-cleared': 'curse cleared', 'circle-near': 'near the Circle', 'circle-mid': 'the Circle of Failure', board: 'board cleared early' };
const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } }, del(k) { try { localStorage.removeItem(k); } catch { /* private mode */ } } };

function myPid() {
  let p = store.get(PID_KEY);
  if (!p || !/^g:[a-z0-9]{8,40}$/.test(p)) { p = 'g:' + Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join(''); store.set(PID_KEY, p); }
  return p;
}

export function makeSession({ scene, game, player, props, ui, tour, shuttle, events, input, getLook, getName, onEnter, onLeave, spawn, inRoom, sound }) {
  const st = { code: null, you: null, host: null, phase: null, settings: null, sem: 0, semStart: 0, semLen: 1, epoch: 0, seed: 0, board: [], results: null, status: 'closed', started: false };
  const players = new Map(); // n -> { n, name, look, pts, q, online, signed }
  let active = false, lastSend = 0, lastSent = null, countdown = null, lastSync = 0;
  let idleToast = null; // the "still there?" warning, taken down when you move
  let startAt = 0, healAt = 0, unknownSem = -1; // when you pressed Start; the next board check; the semester we warned about
  const claims = new Map(); // qid -> { msg, at } claims to send again (a "too early" / "too fast" answer)
  const gifts = new Map(); // gid -> { item, label, to, at } things you're handing over
  const touched = new Map(); // ride -> { x, z, ry } where a bike or scooter stood before the lobby moved it
  const told = new Set(); // rival progress already announced

  const net = makeNet({ onMessage, onStatus });
  const remotes = makeRemotes({ scene, now: () => net.now() });
  const mui = makeMPUI({ ui, session: null });
  // punch, kiss, pick up and carry (src/mp/acts.js)
  const acts = makeActs({ net, remotes, player, game, ui, sound, inRoom, me: () => st.you, nameOf: (n) => nameOf(n), canGive: () => !!giftable() });

  const me = () => players.get(st.you);
  const nameOf = (n) => players.get(n)?.name || 'Someone';
  const worldSec = () => (net.now() - st.epoch) / 1000;
  const vehId = (s) => `${s.kind}:${s.i}`;
  const vehOf = (id) => { const [k, i] = id.split(':'); return props.rides[k]?.[+i] || null; };
  const myQuest = (qid) => game.S.quests.find((q) => q.board && q.id === qid);
  const entry = (qid) => st.board.find((e) => e.id === qid);

  // ------------------------------------------------------------------ joining and leaving
  function join(code) {
    if (active || st.status === 'connecting') net.close();
    st.code = code; st.status = 'connecting';
    net.connect(code, { pid: myPid(), name: getName(), look: getLook() });
  }
  function leave(quiet) {
    if (!st.code) return;
    net.close();
    active = false; st.code = null; st.phase = null; st.status = 'closed';
    acts.reset();
    remotes.clear(); players.clear(); claims.clear(); told.clear();
    for (const [gid, g] of gifts) { restoreGift(g); gifts.delete(gid); }
    tour?.setClock?.(null); shuttle?.setClock?.(null); events?.setClock?.(null);
    game.leaveMP();
    for (const [s, o] of touched) props.setRide(s, o.x, o.z, o.ry); // the bikes go back to their racks
    touched.clear();
    mui.reset();
    history.replaceState(null, '', location.pathname);
    if (!quiet) onLeave?.();
  }

  function onStatus(s, info) {
    st.status = s;
    mui.status(s, info);
    if (s === 'refused') {
      const why = { 4000: 'The game was updated. Reload the page to keep playing.', 4001: 'You joined this lobby from another tab.', 4003: 'The lobby is full.', 4004: "That lobby doesn't exist any more.", 4005: 'You were idle for 15 minutes.', 4006: 'Too many messages: the lobby disconnected you.' }[info?.code] || 'The lobby refused the connection.';
      const wasIn = active;
      leave(true);
      ui.toast('Left the lobby', why, 'bad');
      if (wasIn) onLeave?.(); else mui.joinFailed(why);
    }
  }

  // ------------------------------------------------------------------ messages from the room
  function onMessage(m) {
    if (Array.isArray(m)) { if (m[0] === 's') remotes.push(m); return; }
    const h = HANDLERS[m.t]; if (!h) return;
    // one bad message must not leave you half in a semester: log it and ask the room for the whole picture again
    try { h(m); } catch (e) { console.error(`[lobby] ${m.t} message failed`, e); askSync(); }
  }
  function askSync() { if (performance.now() - lastSync < SYNC_GAP) return; lastSync = performance.now(); net.send({ t: 'sync' }); }
  const HANDLERS = {
    welcome(m) {
      const first = !active;
      Object.assign(st, { code: m.code, you: m.you, host: m.host, phase: m.phase, settings: m.settings, sem: m.sem, semStart: m.semStart, semLen: m.semLen, epoch: m.epoch, seed: m.seed, board: m.board, results: m.results });
      players.clear(); remotes.clear();
      for (const p of m.players) { players.set(p.n, p); if (p.n !== st.you && p.online) remotes.add(p); }
      for (const s of m.states) remotes.push(['s', ...s]);
      acts.sync(m.carry);
      if (first) {
        active = true;
        let saved = null;
        try { const x = JSON.parse(store.get(SAVE_KEY)); if (x?.code === m.code && x.you === m.you) saved = x.S; } catch { /* none */ }
        game.enterMP(api, saved);
        for (const [ti, kind] of m.offerings) game.placeOffering(ti, kind, true);
        tour?.setClock?.(worldSec); shuttle?.setClock?.(worldSec); events?.setClock?.(worldSec, m.seed);
        history.replaceState(null, '', '?join=' + m.code);
        onEnter?.(saved ? 'back' : 'new');
        mui.chatHistory(m.chat);
      }
      for (const [id, v] of Object.entries(m.veh)) applyVeh(id, v);
      applyPhase(first);
      mui.refresh();
    },
    join(m) {
      players.set(m.p.n, m.p); st.host = m.host;
      if (m.p.n !== st.you) { remotes.add(m.p); ui.toast(m.back ? `${m.p.name} is back` : `${m.p.name} joined`, `${onlineCount()} in the lobby.`); }
      mui.refresh();
    },
    left(m) {
      const p = players.get(m.n); st.host = m.host;
      if (p) { p.online = false; if (m.gone) players.delete(m.n); ui.toast(`${p.name} left`, m.n === st.host ? '' : `${onlineCount()} in the lobby.`); }
      remotes.remove(m.n);
      mui.refresh();
    },
    settings(m) { st.settings = m.settings; mui.refresh(); },
    sem(m) {
      startAt = 0;
      Object.assign(st, { phase: 'play', sem: m.sem, semStart: m.semStart, semLen: m.semLen, board: m.board, results: null });
      told.clear(); claims.clear();
      applyPhase(false);
      if (m.sem === 0) {
        const waiting = mui.view === 'lobby';
        mui.closeLobby();
        if (waiting && !document.pointerLockElement) ui.toast('The game is starting', 'Click the game to look around.');
      }
    },
    semEnd(m) {
      const place = m.standings.find((s) => s.n === st.you);
      ui.toast(m.early ? `${m.name}: board cleared!` : `${m.name}: time's up`, place ? `You're #${place.place} of ${m.standings.length} with ${place.pts} points.` : '', 'good');
    },
    results(m) { st.phase = 'results'; st.results = m.results; game.S.started = false; mui.results(m.results); },
    quest(m) {
      const e = entry(m.qid); if (!e) return;
      const q = myQuest(m.qid), title = q?.title || m.qid;
      if (m.type === 'race') {
        e.by = m.n; e.at = m.at;
        if (m.n === st.you) { if (q) { q.pending = false; q.won = true; game.save(); } ui.toast('🏆 You got it first', `${title}. +${POINTS.RACE}`, 'good'); }
        else { game.mpClose(q, { lostTo: nameOf(m.n), pending: false }); ui.toast(`${nameOf(m.n)} claimed it`, `${title}. That race is over.`, 'warn'); }
      } else {
        if (!e.done.includes(m.n)) e.done.push(m.n);
        if (m.n === st.you) ui.toast(m.place === 0 ? '🥇 First to finish' : `Finished #${m.place + 1}`, `${title}. +${questPoints(e, m.place)}`, 'good');
        else if (m.place === 0) ui.toast(`${nameOf(m.n)} finished first`, title);
      }
      mui.refresh();
    },
    claim(m) { // the room said no
      const q = myQuest(m.qid), c = claims.get(m.qid);
      if (m.why === 'taken') {
        claims.delete(m.qid);
        game.mpClose(q, { lostTo: nameOf(m.by), pending: false });
        ui.toast(`${nameOf(m.by)} beat you to it`, `${q?.title || 'That quest'}, by ${(m.late / 1000).toFixed(1)} s.`, 'bad');
      } else if ((m.why === 'early' || m.why === 'fast') && c) {
        c.at = Math.max(performance.now() + 900, performance.now() + (st.semStart + MIN_CLAIM - net.now()) + 150); // send it again
      } else claims.delete(m.qid);
    },
    prog(m) {
      const e = entry(m.qid); if (!e) return;
      e.prog[m.n] = m.step;
      const key = `${m.qid}:${m.n}:${m.step}`, q = myQuest(m.qid);
      if (!told.has(key) && q && !q.done) { told.add(key); ui.toast(`${nameOf(m.n)} is ahead`, `${q.title}: step ${m.step + 1} of ${q.steps?.length || 1}.`, 'warn'); }
      mui.refresh();
    },
    team(m) {
      const e = entry(m.qid); if (!e) return;
      e.have = m.have;
      const q = myQuest(m.qid);
      if (m.done) { game.mpClose(q, { teamDone: true }); ui.toast('Team quest complete', `${q?.title || ''}. +${POINTS.TEAM} for everyone.`, 'good'); }
      else if (m.n !== st.you) ui.toast('Team progress', `${nameOf(m.n)} added one: ${m.have.length}/${m.need}.`);
      mui.refresh();
    },
    pts(m) {
      const p = players.get(m.n); if (p) p.pts = m.pts;
      if (m.n === st.you && m.why !== 'race' && m.why !== 'quest') ui.toast(`${m.d > 0 ? '+' : ''}${m.d} points`, WHY[m.why] || '', m.d > 0 ? 'good' : 'bad');
      if (p && (m.why === 'race' || m.why === 'quest' || m.why === 'team')) p.q = (p.q || 0) + 1;
      mui.refresh();
    },
    veh(m) { applyVeh(m.id, m); },
    ride(m) { // grabbed a bike someone else got first
      const s = vehOf(m.id); if (!s) return;
      game.mpLoseRide(s);
      ui.toast(`${nameOf(m.by)} is on that ${s.kind === 'bike' ? 'bike' : 'e-scooter'}`, 'Find another one.', 'warn');
    },
    chat(m) { mui.chatLine(m); if (m.n !== st.you) { remotes.say(m.n, m.text); sound?.play('chat'); } },
    gift(m) {
      const S = game.S, it = ITEMS[m.item];
      let ok = false;
      if (m.item === 'snack' && !S.snack) { S.snack = { name: m.label || 'a snack', t: 150 }; ok = true; }
      else if (it && m.item !== 'snack' && S.inv.length < S.slots) { S.inv.push(m.item); ok = true; }
      net.send({ t: 'giftAck', gid: m.gid, ok });
      if (ok) { game.save(); ui.toast(`🎁 From ${m.name}`, `${m.name} gave you ${m.label || it?.a || 'something'}.`, 'good'); }
      else ui.toast(`${m.name} tried to give you something`, m.item === 'snack' ? 'Your hands are full: eat your snack first (F).' : 'Your bag is full.', 'warn');
    },
    giveResult(m) {
      const g = gifts.get(m.gid); if (!g) return;
      gifts.delete(m.gid);
      if (m.ok) ui.toast('Handed over', `${nameOf(g.to)} has ${g.label} now.`, 'good');
      else { restoreGift(g); ui.toast("Couldn't give it", { full: `${nameOf(g.to)} has no room.`, far: 'Get closer.', gone: "They're gone." }[m.why] || 'Try again.', 'warn'); }
    },
    hit(m) {
      if (player.st.rag || acts.carriedBy != null || acts.spared(m.from)) return; // (up on a head, a bump can't reach you; nor the one you just threw)
      game.park();
      player.crash(m.vx, m.vy, m.vz, 1.6);
      ui.toast('Ooof', `${nameOf(m.from)} ran you over.`, 'bad');
    },
    offer(m) { game.placeOffering(m.ti, m.kind, true); },
    ...acts.handlers, // act, carry, drop
    tour(m) { tour?.scatterAt?.(m.x, m.z); },
    // the room is about to drop you for doing nothing (at: when); at 0: you moved, never mind
    idle(m) {
      idleToast?.remove(); idleToast = null;
      if (m.at) idleToast = ui.toast('Still there?', `You'll leave the lobby in ${Math.max(1, Math.round((m.at - net.now()) / 1000))} s. Move to stay.`, 'warn');
    },
    err(m) {
      ui.toast(m.code === 'start' ? "The game didn't start" : 'Lobby', m.message || m.code, 'warn');
      if (m.code === 'start') { startAt = 0; if (st.phase === 'lobby') mui.lobby(); }
    },
  };

  // the semester as the room has it: waiting room, a semester (maybe still counting down), or the results
  // heal: only putting your quest list back in step with the board (no countdown toast, no lining up again)
  function applyPhase(first, heal = false) {
    const S = game.S;
    if (st.phase === 'lobby') {
      game.mpLobby(st.settings.sems);
      if (first || mui.view === 'results') mui.lobby(); // a new lobby, or the host pressed Play again
      return;
    }
    if (st.phase === 'results') { S.started = false; mui.results(st.results); return; }
    const running = net.now() >= st.semStart;
    const fresh = game.mpSemester(st.sem, st.settings.sems, st.board, running);
    // a board from a newer (or older) version of the game, e.g. a preview deploy sharing the lobby server: say so
    // instead of quietly showing fewer quests
    const unknown = st.board.filter((e) => !QUEST_BY_ID.has(e.id));
    if (unknown.length && unknownSem !== st.sem) { unknownSem = st.sem; ui.toast('Reload the page', `This lobby runs a newer version of the game: ${unknown.length} of its ${st.board.length} quests are missing here.`, 'warn'); }
    // the room's view of the board: races already claimed, team progress, what you already finished
    for (const e of st.board) {
      const q = myQuest(e.id); if (!q) continue;
      if (e.type === 'race' && e.by != null) { if (e.by === st.you) { q.done = true; q.won = true; q.pending = false; } else game.mpClose(q, { lostTo: nameOf(e.by), pending: false }); }
      if (e.type === 'all' && e.done.includes(st.you)) q.done = true;
      if (e.type === 'team' && e.have.length >= e.need) q.done = true;
    }
    if (fresh && heal) console.warn('[lobby] your quest list was out of step with the lobby board: dealt it again');
    if (fresh && !heal) {
      if (st.sem === 0 && !first) spawn?.(st.you); // everyone lines up on McKeldin Mall for the start
      const races = st.board.filter((e) => e.type === 'race').length;
      ui.toast(`${semName(st.sem)} begins`, `${st.board.length} quests for the lobby${races ? `, ${races} of them races: first to finish wins` : ''}.`, 'good');
    }
    countdown = running ? null : -1;
  }

  // a bike or scooter as the room has it: ridden by someone (hidden here, they carry it), or parked somewhere
  function applyVeh(id, v) {
    const s = vehOf(id); if (!s) return;
    if (!touched.has(s)) touched.set(s, { x: s.x, z: s.z, ry: s.ry });
    if (v.by != null) {
      if (v.by === st.you) return;
      if (game.riding === s) game.mpLoseRide(s);
      if (!s.taken) props.setRide(s);
    } else if (v.x != null && game.riding !== s) props.setRide(s, v.x, v.z, v.ry ?? s.ry);
  }

  // ------------------------------------------------------------------ the hooks game.js calls
  const api = {
    save(S) { store.set(SAVE_KEY, JSON.stringify({ code: st.code, you: st.you, S })); },
    offer(ti, kind) { net.send({ t: 'offer', ti, kind }); },
    teamHave(qid) { return entry(qid)?.have; },
    teamAdd(kind, name) {
      const q = game.S.quests.find((x) => x.board && x.mpType === 'team' && !x.done && x.kind === kind);
      if (q) net.send({ t: 'team', qid: q.id, sem: st.sem, add: [name] });
    },
    tourHit(x, z) { net.send({ t: 'tour', x: r2(x), z: r2(z) }); },
    ride(s) {
      if (s.taken) return false;
      if (!touched.has(s)) touched.set(s, { x: s.x, z: s.z, ry: s.ry });
      net.send({ t: 'ride', id: vehId(s), x: r2(s.x), z: r2(s.z), ry: r3(s.ry) });
      return true;
    },
    park(s, x, z, ry) { net.send({ t: 'park', id: vehId(s), x: r2(x), z: r2(z), ry: r3(ry) }); },
    step(q) { if (q.mpType === 'race') net.send({ t: 'prog', qid: q.id, sem: st.sem, step: q.prog }); },
    done(q) {
      if (q.board) {
        if (q.mpType === 'race') q.pending = true;
        const msg = { t: 'quest', qid: q.id, sem: st.sem };
        claims.set(q.id, { msg, at: 0, sem: st.sem });
        net.send(msg);
      } else if (q.event || q.curse || q.id === 'f-chase') net.send({ t: 'bonus', qid: q.id, sem: st.sem });
    },
    curse(kind) { net.send({ t: 'curse', kind, sem: st.sem }); },
  };

  // ------------------------------------------------------------------ every frame
  function update(dt, camera, playing) {
    if (!active) return;
    const S = game.S, now = net.now();
    if (st.phase === 'play') {
      S.semTime = Math.max(0, Math.min(1, (now - st.semStart) / st.semLen)) * SEMESTER_SECONDS;
      if (!S.started && now >= st.semStart) { S.started = true; ui.banner(semName(st.sem), 'GO!'); }
      if (now < st.semStart) { const k = Math.ceil((st.semStart - now) / 1000); if (k !== countdown && k <= 5) { countdown = k; ui.banner(semName(st.sem), String(k)); } }
    } else S.semTime = 0;
    // the semester should be over and the room hasn't said so (a missed message, a late alarm): ask for the picture
    if (st.phase === 'play' && now > st.semStart + st.semLen + 3000) askSync();
    const t = performance.now();
    // your quest list is the room's board, whatever happened to it in between (a failed message, a stray reset)
    if (st.phase === 'play' && t >= healAt) {
      healAt = t + HEAL_EVERY;
      const want = st.board.filter((e) => QUEST_BY_ID.has(e.id)).map((e) => e.id).join();
      if (S.quests.filter((q) => q.board).map((q) => q.id).join() !== want) applyPhase(false, true);
    }
    // pressed Start and nothing came back (a dropped line, or the room said no and that got lost too)
    if (startAt && t - startAt > START_WAIT) {
      startAt = 0;
      if (st.phase === 'lobby') { ui.toast("The game didn't start", 'The lobby never answered. Check your connection and press Start again.', 'warn'); mui.lobby(); }
    }
    // claims the room asked us to send again
    for (const [qid, c] of claims) { if (c.sem !== st.sem) { claims.delete(qid); continue; } if (c.at && t >= c.at) { c.at = 0; net.send(c.msg); } }
    for (const [gid, g] of gifts) if (t - g.at > GIFT_WAIT) { gifts.delete(gid); restoreGift(g); }
    sendState(playing);
    remotes.update(dt, camera);
    acts.update(dt, camera);
    mui.tick(dt);
  }
  function sendState(playing) {
    const p = player.st, t = performance.now();
    const mode = Math.max(0, MODES.indexOf(p.mode));
    let flags = (p.onGround ? F.GROUND : 0) | (p.mode === 'jetpack' && input.jump ? F.THRUST : 0) | (p.boomT > 0 ? F.BOOM : 0) | (game.onBus ? F.BUS : 0) | (p.rag ? F.RAG : 0) | (p.inWater || p.swim ? F.WATER : 0) | (acts.carriedBy != null ? F.CARRIED : 0);
    const a = ['s', Math.round(net.now()), r2(p.pos.x), r2(p.pos.y), r2(p.pos.z), r3(p.facing), mode, r2(p.speed), r3(p.lean), r2(p.mode === 'skate' ? p.kick : p.pushT > 0 ? Math.sin(Math.PI * (1 - p.pushT)) : 0), r2(p.heat), flags];
    if (p.trick) { a[11] |= p.trick << TRICK_SHIFT; a[9] = r2(p.trickT); }
    if (p.rag) {
      const q = player.ch.body.quaternion, cy = player.ch.body.position.y + 0.95 * (1 - 2 * (q.x * q.x + q.z * q.z)); // body centre height
      a.push(r3(q.x), r3(q.y), r3(q.z), r3(q.w), r2(cy), p.rag.phase === 'fly' ? 0 : p.rag.phase === 'lie' ? 1 : 2);
    }
    const L = lastSent;
    const changed = !L || L.length !== a.length || Math.abs(L[2] - a[2]) > 0.01 || Math.abs(L[3] - a[3]) > 0.02 || Math.abs(L[4] - a[4]) > 0.01 || Math.abs(L[5] - a[5]) > 0.005 || L[6] !== a[6] || L[11] !== a[11] || a[9] > 0 || a.length > 12;
    const every = 1000 / (changed && playing !== false ? SEND_HZ : IDLE_HZ);
    if (t - lastSend < every - 2) return;
    if (net.sendState(a)) { lastSend = t; lastSent = a; }
  }

  // ------------------------------------------------------------------ giving and bumping
  const nearOut = [];
  function giftable() {
    const S = game.S;
    if (S.snack) return { item: 'snack', label: S.snack.name };
    const id = S.inv[0]; return id ? { item: id, label: ITEMS[id]?.a || id } : null;
  }
  // the bottom prompt: carrying someone or riding a head (the keys for a player you face are under their name)
  function hint() { return active ? acts.hint() : null; }
  function give() {
    if (!active || acts.carriedBy != null) return false;
    const p = player.st.pos, o = acts.target || remotes.near(p.x, p.y, p.z, GIVE_R, nearOut).find((x) => x.n !== acts.carrying);
    if (!o) { ui.toast('Nobody to give it to', 'Stand next to another player and press G.', 'warn'); return false; }
    const g = giftable();
    if (!g) { ui.toast('Nothing to give', 'Your bag is empty.', 'warn'); return false; }
    const S = game.S;
    if (g.item === 'snack') S.snack = null; else S.inv.shift();
    const gid = Math.random().toString(36).slice(2, 10);
    gifts.set(gid, { ...g, to: o.n, at: performance.now() });
    net.send({ t: 'give', to: o.n, item: g.item, label: g.label, gid });
    game.save();
    return true;
  }
  function restoreGift(g) {
    const S = game.S;
    if (g.item === 'snack') { if (!S.snack) S.snack = { name: g.label, t: 150 }; }
    else if (S.inv.length < S.slots) S.inv.unshift(g.item);
    game.save();
  }
  function hit(n, vx, vy, vz) { net.send({ t: 'hit', to: n, vx: r2(vx), vy: r2(vy), vz: r2(vz) }); }

  const onlineCount = () => [...players.values()].filter((p) => p.online).length;
  const session = {
    st, players, remotes, net, api, ui: mui,
    game: () => game,
    get active() { return active; },
    get isHost() { return active && st.host === st.you; },
    get you() { return me(); },
    onlineCount, nameOf, colorOf, join, leave, update, hint, give, hit, acts,
    get carried() { return active && acts.carriedBy != null; },
    unpair: () => active && acts.unpair(), // before a teleport: nobody on your head, you on nobody's
    ride: () => active && acts.ride(), // while carried: put you on your carrier's head (main.js, instead of moving you)
    key: (code) => active && st.phase !== null && acts.key(code),
    // false (and a toast) when the message couldn't go out: the waiting room stays open
    start() {
      if (!net.send({ t: 'start' })) { ui.toast("Couldn't start", 'The connection to the lobby dropped. Wait a moment and press Start again.', 'warn'); return false; }
      startAt = performance.now();
      return true;
    },
    again() { net.send({ t: 'again' }); },
    setSettings(s) { net.send({ t: 'settings', ...s }); },
    chat(text) { if (text.trim()) net.send({ t: 'chat', text: text.trim().slice(0, 140) }); },
    // other players to bump into: never the one on your head (or whose head you're on)
    near(x, z, r, out) { remotes.near(x, player.st.pos.y, z, r, out); for (let k = out.length - 1; k >= 0; k--) if (out[k].n === acts.partner() || acts.spared(out[k].n)) out.splice(k, 1); return out; },
    dots: () => remotes.dots(),
    standings() { return [...players.values()].filter((p) => p.online || p.pts).sort((a, b) => b.pts - a.pts || a.n - b.n); },
    // the line under a board quest in the quest list
    line(q) {
      const e = entry(q.id); if (!e) return '';
      if (e.type === 'race') {
        if (q.won) return `🏆 You won this race · +${POINTS.RACE}`;
        if (q.lostTo) return `${q.lostTo} got it first`;
        if (q.pending) return 'Claiming…';
        const ahead = Object.entries(e.prog || {}).filter(([n]) => +n !== st.you).sort((a, b) => b[1] - a[1])[0];
        return `RACE · first to finish wins ${POINTS.RACE}${ahead ? ` · ${nameOf(+ahead[0])} on step ${ahead[1] + 1}` : ''}`;
      }
      if (e.type === 'team') return `TEAM · ${e.have.length}/${e.need} for the lobby · ${POINTS.TEAM} each`;
      const others = e.done.filter((n) => n !== st.you).map(nameOf);
      return `EVERYONE · ${questPoints(e, 0)} first, ${questPoints(e, e.done.length)} now${others.length ? ` · done: ${others.slice(0, 3).join(', ')}${others.length > 3 ? '…' : ''}` : ''}`;
    },
    debugState: () => ({ ...st, players: [...players.values()], remotes: [...remotes.list.keys()], rtt: net.stats.rtt }),
  };
  mui.attach(session);
  game.mpLine = (q) => session.line(q);
  // the semester card in a lobby: your points and place, and the time left
  game.mpHud = () => {
    const p = me(); if (!p) return null;
    if (st.phase === 'lobby') return { outlook: session.isHost ? `Lobby ${st.code}: press L to change settings or start` : `Lobby ${st.code}: waiting for the host (L for the lobby)`, time: '', wait: session.isHost ? 'Quests are dealt when you start the game (L).' : 'Quests are dealt when the host starts the game.' };
    const place = session.standings().findIndex((x) => x.n === p.n) + 1;
    const left = st.phase === 'play' ? fmt(Math.max(0, (st.semStart + st.semLen - net.now()) / 1000)) + ' left' : 'game over';
    return { outlook: `${p.pts} points · #${place} of ${session.standings().length} · semester ${st.sem + 1} of ${st.settings.sems}`, time: left, wait: st.phase === 'play' ? 'Dealing the lobby\'s quests…' : null };
  };
  return session;
}
