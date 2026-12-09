// Multiplayer screens: Play (create a lobby, join one with a code, or play solo), the waiting room, the lobby bar at the
// top of the screen, the Tab scoreboard, chat (Enter), and the results. Modals reuse ui.openModal (src/ui.js).
import { SEM_MINUTES, SEM_COUNTS, DEFAULT_SETTINGS, MAX_PLAYERS, CODE_LEN, normCode, CODE_RE, semName, POINTS } from './rules.js';
import { colorOf } from './remotes.js';
import { fmt } from '../game.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const el = (id, cls, parent = document.body) => { const d = document.createElement('div'); d.id = id; if (cls) d.className = cls; d.hidden = true; parent.append(d); return d; };
const CHAT_SHOW = 12; // s a chat line stays up while you're not typing
// back into the game after a lobby screen: the click that closed it lets us take the mouse again
const lockMouse = () => document.getElementById('view')?.requestPointerLock?.()?.catch?.(() => {});

export function makeMPUI({ ui }) {
  let S = null; // the session
  const bar = el('mp-bar', 'panel');
  const score = el('mp-score', 'panel');
  const status = el('mp-status', 'panel');
  const chat = el('chat');
  chat.innerHTML = '<div id="chat-log"></div><input id="chat-in" type="text" maxlength="140" placeholder="Say something (Enter to send, Esc to cancel)" autocomplete="off" spellcheck="false" hidden>';
  const log = chat.querySelector('#chat-log'), input = chat.querySelector('#chat-in');
  let view = null; // 'lobby' | 'results' while one of those modals is up
  let fade = 0;

  const link = () => `${location.origin}${location.pathname}?join=${S.st.code}`;
  const dot = (n) => `<i class="pdot" style="--c:${colorOf(n)}"></i>`;
  const secsLeft = () => Math.max(0, (S.st.semStart + S.st.semLen - S.net.now()) / 1000);
  // one click, one answer: the button says Copied and one toast confirms. If the browser won't let us write the
  // clipboard, the link appears in a box, selected, for Ctrl+C (never a browser dialog). Clicks while it's busy do nothing.
  let copying = false;
  function copy(text, btn) {
    if (copying) return;
    copying = true;
    const label = btn?.textContent;
    const ok = () => {
      if (btn) btn.textContent = 'Copied ✓';
      ui.toast('Invite link copied', text, 'good');
      setTimeout(() => { copying = false; if (btn?.isConnected) btn.textContent = label; }, 1600);
    };
    const no = () => {
      copying = false;
      if (!btn?.isConnected) return;
      const box = document.createElement('input');
      box.type = 'text'; box.readOnly = true; box.value = text; box.className = 'mp-link'; box.title = 'Press Ctrl+C to copy';
      btn.replaceWith(box); box.focus(); box.select();
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(ok, no); else no();
  }

  // ------------------------------------------------------------------ Play: lobby or solo
  // opts: { available, solo: 'Play' | 'Continue', signedIn, canHost, name, code, onSolo, onCreate(settings), onJoin(code), onName(name), onSignIn }
  // canHost: signed in (only accounts create lobbies; guests join with a code)
  let playOpts = null;
  function playMenu(opts) {
    playOpts = opts;
    const set = { ...DEFAULT_SETTINGS };
    const seg = (k, vals, unit) => `<div class="seg" data-k="${k}">${vals.map((v) => `<button data-v="${v}" class="${set[k] === v ? 'on' : ''}">${v}${unit}</button>`).join('')}</div>`;
    const b = ui.openModal(`<h2>Play</h2>
      ${opts.available ? `
      <h3 class="mp-h">With friends <small>up to ${MAX_PLAYERS} players, same campus, same quests</small></h3>
      ${opts.signedIn ? '' : `<div class="opts"><label>Your name</label><input type="text" maxlength="20" data-name placeholder="Terp" value="${esc(opts.name)}"></div>`}
      <div class="mp-join"><input type="text" data-code maxlength="${CODE_LEN + 2}" placeholder="Lobby code" value="${esc(opts.code || '')}" autocomplete="off" spellcheck="false"><button class="primary" data-a="join">Join</button></div>
      <p class="err" data-err hidden></p>
      <details class="mp-new" ${opts.code ? '' : 'open'}><summary>Or start a new lobby</summary>
        <div class="opts"><label>Semester length</label>${seg('semMin', SEM_MINUTES, ' min')}<label>Semesters</label>${seg('sems', SEM_COUNTS, '')}</div>
        ${opts.canHost ? '<div class="actions"><button class="primary" data-a="create">Create a lobby</button></div>'
          : '<div class="actions"><button class="primary" data-a="signin">Sign in to host a lobby</button></div><p class="note">Hosting needs an account. You can still join a lobby with a code as a guest.</p>'}
      </details>` : '<p class="note">Multiplayer needs the online server, which isn\'t running here. You can still play solo.</p>'}
      <h3 class="mp-h">Solo</h3>
      <div class="actions"><button data-a="solo" ${opts.available ? '' : 'class="primary"'}>${opts.solo === 'Continue' ? 'Continue your run' : 'Start your run'}</button></div>`, () => {});
    const err = b.querySelector('[data-err]'), code = b.querySelector('[data-code]'), name = b.querySelector('[data-name]');
    const say = (t) => { if (err) { err.textContent = t; err.hidden = !t; } };
    const busy = (on) => b.querySelectorAll('[data-a]').forEach((x) => { x.disabled = on; });
    b.querySelectorAll('.seg').forEach((s) => s.addEventListener('click', (e) => {
      const v = e.target.dataset.v; if (v === undefined) return;
      s.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === e.target)); set[s.dataset.k] = +v;
    }));
    name?.addEventListener('input', () => opts.onName?.(name.value));
    code?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); b.querySelector('[data-a=join]').click(); } });
    if (opts.code && code) setTimeout(() => code.focus(), 0);
    b.addEventListener('click', async (e) => {
      const a = e.target.dataset.a; if (!a || e.target.disabled) return;
      if (a === 'solo') { ui.closeModal(); opts.onSolo(); return; }
      if (a === 'signin') { opts.onSignIn?.(); return; }
      if (name) opts.onName?.(name.value);
      say(''); busy(true);
      const r = a === 'create' ? await opts.onCreate({ ...set }) : await opts.onJoin(normCode(code.value));
      busy(false);
      if (r && !r.ok) say(r.message);
    });
    joinFailed = say;
  }
  let joinFailed = () => {};

  // ------------------------------------------------------------------ waiting room
  function lobby() {
    if (!S?.active) return;
    view = 'lobby';
    const st = S.st, host = S.isHost, set = st.settings;
    const seg = (k, vals, unit) => `<div class="seg" data-k="${k}">${vals.map((v) => `<button data-v="${v}" class="${set[k] === v ? 'on' : ''}" ${host ? '' : 'disabled'}>${v}${unit}</button>`).join('')}</div>`;
    const people = S.standings().filter((p) => p.online);
    const b = ui.openModal(`<h2>Lobby <span class="mp-code">${esc(st.code)}</span></h2>
      <p>Friends join with the code, or this link. <button class="linkbtn" data-a="copy">Copy invite link</button></p>
      <ul class="mp-players">${people.map((p) => `<li>${dot(p.n)}<b>${esc(p.name)}</b>${p.n === st.you ? ' <small>(you)</small>' : ''}${p.n === st.host ? ' <small class="host">host</small>' : ''}${p.signed ? '' : ' <small>guest</small>'}</li>`).join('')}</ul>
      <p class="note">${people.length}/${MAX_PLAYERS} players. Late arrivals can drop in after the start.</p>
      <div class="opts"><label>Semester length</label>${seg('semMin', SEM_MINUTES, ' min')}<label>Semesters</label>${seg('sems', SEM_COUNTS, '')}</div>
      <p class="note">${set.sems} semester${set.sems > 1 ? 's' : ''} of ${set.semMin} minutes, from Freshman Fall. Race quests go to whoever finishes first (${POINTS.RACE} points); everyone quests pay everyone, with a bonus for finishing first; team quests are shared.</p>
      <div class="actions">${host ? '<button class="primary" data-a="start">Start the game</button>' : '<span class="note">Waiting for the host to start…</span>'}
        <button data-a="walk">Walk around while you wait</button><button data-a="leave">Leave lobby</button></div>
      <p class="note">Press <span class="key">L</span> (or the Lobby button at the top right) to come back here.</p>`, () => { view = null; });
    document.exitPointerLock?.(); // the settings need the mouse
    b.querySelectorAll('.seg').forEach((s) => s.addEventListener('click', (e) => {
      const v = e.target.dataset.v; if (v === undefined || !host) return;
      S.setSettings({ [s.dataset.k]: +v });
    }));
    b.addEventListener('click', (e) => {
      const a = e.target.dataset.a; if (!a) return;
      if (a === 'copy') copy(link(), e.target);
      if (a === 'start' && S.start()) { ui.closeModal(); lockMouse(); } // (no connection: it stays open, with a toast)
      if (a === 'walk') { ui.closeModal(); lockMouse(); }
      if (a === 'leave') { ui.closeModal(); S.leave(); }
    });
  }
  function closeLobby() { if (view === 'lobby') ui.closeModal(); }

  // ------------------------------------------------------------------ results
  function results(res) {
    if (!S?.active || !res) return;
    view = 'results';
    document.exitPointerLock?.();
    const st = S.st, mine = res.standings.find((s) => s.n === st.you), host = S.isHost;
    const b = ui.openModal(`<h2>${mine?.place === 1 ? 'You won!' : 'Final standings'}</h2>
      ${mine ? `<div class="big">#${mine.place} · ${mine.pts}</div>` : ''}
      <table><tr><th>#</th><th>Player</th><th>Points</th><th>Quests</th></tr>${res.standings.map((s) => `<tr class="${s.n === st.you ? 'me' : ''}"><td>${s.place}</td><td>${dot(s.n)}${esc(s.name)}</td><td>${s.pts}</td><td>${s.q}</td></tr>`).join('')}</table>
      <p class="note">${res.sems} semester${res.sems > 1 ? 's' : ''}. ${mine?.signed ? 'Your score is on the multiplayer leaderboard.' : 'Sign in with Google to put your scores on the multiplayer leaderboard.'}</p>
      <div class="actions">${host ? '<button class="primary" data-a="again">Play again</button>' : '<span class="note">The host can start another game.</span>'}
        <button data-a="board">Leaderboard</button><button data-a="leave">Leave lobby</button></div>`, () => { view = null; });
    b.addEventListener('click', (e) => {
      const a = e.target.dataset.a; if (!a) return;
      if (a === 'again') S.again();
      if (a === 'board') ui.leaderboard(null, () => results(res), 0, 'mp');
      if (a === 'leave') { ui.closeModal(); S.leave(); }
    });
  }

  // ------------------------------------------------------------------ the bar, the scoreboard
  function renderBar() {
    if (!S?.active) { bar.hidden = true; return; }
    const st = S.st, me = S.you;
    let mid;
    if (st.phase === 'lobby') mid = S.isHost ? 'Waiting room: you start the game' : 'Waiting for the host';
    else if (st.phase === 'results') mid = 'Game over';
    else { const now = S.net.now(); mid = now < st.semStart ? `${semName(st.sem)} starts in ${Math.ceil((st.semStart - now) / 1000)}` : `${semName(st.sem)} · ${fmt(secsLeft())} left`; }
    const place = me ? S.standings().findIndex((p) => p.n === me.n) + 1 : 0;
    const html = `<span class="mp-code">${esc(st.code)}</span><span>${mid}</span><span>${S.onlineCount()} online</span>${me && st.phase !== 'lobby' ? `<span><b>${me.pts}</b> pts · #${place}</span>` : ''}<button data-a="menu">${st.phase === 'lobby' ? 'Lobby & settings' : 'Lobby'} <span class="key">L</span></button>`;
    if (bar.innerHTML !== html) bar.innerHTML = html;
    bar.hidden = false;
  }
  function renderScore() {
    if (score.hidden || !S?.active) return;
    const st = S.st, rows = S.standings();
    const board = st.phase === 'play' ? S.game().S.quests.filter((q) => q.board) : [];
    score.innerHTML = `<h3>Lobby ${esc(st.code)} <small>${st.phase === 'play' ? `${semName(st.sem)} · ${fmt(secsLeft())} left` : st.phase === 'lobby' ? 'waiting room' : 'game over'}</small></h3>
      <table><tr><th>#</th><th>Player</th><th>Points</th><th>Quests</th><th></th></tr>${rows.map((p, i) => `<tr class="${p.n === st.you ? 'me' : ''} ${p.online ? '' : 'off'}"><td>${i + 1}</td><td>${dot(p.n)}${esc(p.name)}${p.n === st.host ? ' <small>host</small>' : ''}</td><td>${p.pts}</td><td>${p.q || 0}</td><td>${p.online ? (p.n === st.you ? `${Math.round(S.net.stats.rtt)} ms` : '') : 'away'}</td></tr>`).join('')}</table>
      ${board.length ? `<ul class="mp-quests">${board.map((q) => `<li class="${q.done ? 'done' : ''}"><b>${esc(q.title)}</b><small>${esc(S.line(q))}</small></li>`).join('')}</ul>` : ''}`;
  }
  function showScore(on) { score.hidden = !on || !S?.active; renderScore(); }

  // ------------------------------------------------------------------ chat
  function line(m) {
    const d = document.createElement('div');
    d.innerHTML = `${dot(m.n)}<b></b> <span></span>`;
    d.querySelector('b').textContent = m.name; d.querySelector('span').textContent = m.text;
    log.append(d);
    while (log.children.length > 8) log.firstChild.remove();
    chat.hidden = false; chat.classList.remove('fade'); fade = CHAT_SHOW;
  }
  function openChat() {
    if (!S?.active) return false;
    chat.hidden = false; chat.classList.remove('fade'); input.hidden = false; input.value = ''; input.focus();
    return true;
  }
  function closeChat() { input.blur(); input.hidden = true; fade = CHAT_SHOW; }
  input.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') { S?.chat(input.value); closeChat(); e.preventDefault(); }
    else if (e.key === 'Escape') { closeChat(); e.preventDefault(); }
  });
  input.addEventListener('blur', () => { if (!input.hidden) closeChat(); });

  // ------------------------------------------------------------------ connection
  function setStatus(s, info) {
    const text = { connecting: 'Joining the lobby…', reconnecting: `Connection lost. Reconnecting${info?.tries > 1 ? ` (try ${info.tries})` : ''}…` }[s];
    status.textContent = text || ''; status.hidden = !text || (s === 'connecting' && !S?.active);
  }

  bar.addEventListener('click', (e) => { if (e.target.closest('[data-a=menu]')) api.openMenu?.(); });
  let barT = 0;
  const api = {
    openMenu: null, // set by main.js: the waiting room, or the lobby menu once the game is on
    attach(session) { S = session; },
    playMenu, lobby, closeLobby, results, showScore, openChat,
    get typing() { return !input.hidden; },
    get view() { return view; },
    copyInvite(btn) { if (S?.active) copy(link(), btn); },
    joinFailed: (t) => joinFailed(t),
    status: setStatus,
    chatLine: line,
    chatHistory(list) { log.innerHTML = ''; for (const m of list.slice(-6)) line(m); },
    lineUp() {},
    refresh() { renderBar(); renderScore(); if (view === 'lobby' && S.st.phase === 'lobby') lobby(); },
    reset() { bar.hidden = true; score.hidden = true; status.hidden = true; chat.hidden = true; log.innerHTML = ''; input.hidden = true; if (view) { view = null; ui.closeModal(); } },
    tick(dt) {
      if ((barT += dt) > 0.5) { barT = 0; renderBar(); renderScore(); }
      if (input.hidden && fade > 0 && (fade -= dt) <= 0) chat.classList.add('fade');
    },
  };
  return api;
}
