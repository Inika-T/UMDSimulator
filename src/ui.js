// HUD, minimap, banners, menus, settings, character editor, graduation and the leaderboard.
import { LOOKS } from './player.js';
import { fmt, SEMESTER_SECONDS, ON_TIME, LUCK, questView } from './game.js';
import { ITEMS } from './items.js';
import { decodeRing } from './data.js';
import { loadBoard, SLOTS } from './leaderboard.js';
import { online } from './online.js';
// The popups (Controls, Settings, Your student, the trivia quiz) and the quest list are React components: src/react/
import { showControls, showSettings, showCustomize, showQuiz, mountQuestList, closeSheet } from './react/mount.jsx';
import { questStore } from './react/store.js';

const $ = (s) => document.querySelector(s);

export function makeUI() {
  const ui = {};
  // Timers run even while gameplay is paused. Reusing a popup gives the new message its full time.
  const expiry = new WeakMap();
  function showPopup(el, duration, remove = false) {
    clearTimeout(expiry.get(el));
    el.classList.remove('out');
    el.hidden = false;
    expiry.set(el, setTimeout(() => {
      el.classList.add('out');
      expiry.set(el, setTimeout(() => {
        if (remove) el.remove();
        else el.hidden = true;
        expiry.delete(el);
      }, 400));
    }, duration));
  }
  // which sound a toast makes, by its title: outcomes get their own (a quest, a finished semester, a squirrel...), anything
  // else just chimes by kind (good / bad / warn / tick). First match wins.
  const TOAST_FX = [
    [/Quest complete|You got it first|Team quest complete|First to finish|board cleared|Senior panic: handled|Retake passed/, 'quest'],
    [/Finals passed/, 'semester'], [/graduated/i, 'grad'], [/ begins$/, 'go'],
    [/Semester over|Ice cream lost|^You lose|Retake failed|Forfeit|time's up|beat you to it|Squirrel thief/, 'fail'],
    [/Step \d+\/|Signed up|Kiosk \d|Team progress|is ahead|Handed over|Testudos rubbed|Testudo found|Second place/, 'coin'],
    [/Picked up|^To go/, 'pick'], [/Snack break/, 'eat'], [/Offering left|Finals Shrine/, 'offer'], [/rub Testudo/, 'rub'],
    [/overstimulated|not impressed|Their point|Circle of Failure|^Warning|^Sputter/, 'groan'],
    [/FIRE ALARM/, 'siren'], [/8 AM Survival/, 'alarm'],
    [/SQUIRREL!|^Squirrel!/, 'snatch'], [/Squirrel fight/, 'chitter'],
    [/GOAL|Your team wins|^You win|RUSH THE FIELD|SNOW DAY\?!|Your point|Student section/, 'cheer'],
    [/Pickup volleyball|Back in the game|^🏐 Game/, 'whistle'], [/STRIKE|TACKLED/, 'hit'],
    [/Diamondback|This is the place/, 'page'], [/Laundry/, 'laundry'], [/Maryland Dairy/, 'icecream'],
    [/Shuttle-UM|You made it/, 'busDoor'], [/ joined$| is back$/, 'join'], [/ left$|Left the lobby/, 'leave'],
    [/^🎁 From/, 'gift'], [/^Lobby [A-Z0-9]{5}$/, 'join'], [/Spring is here/, 'tweet'], [/Henson/, 'sparkle'],
  ];
  const toastFx = (title, kind) => { for (const [re, fx] of TOAST_FX) if (re.test(title)) return fx; return kind === 'good' ? 'good' : kind === 'bad' ? 'bad' : kind === 'warn' ? 'warn' : 'tick'; };
  const toasts = $('#toasts');
  // key: a toast with the same key that is still on screen just stays longer (and pulses) instead of stacking a new one
  ui.toast = (title, text = '', kind = '', { key } = {}) => {
    const same = key && [...toasts.children].find((e) => e.dataset.key === key && !e.classList.contains('out'));
    if (same) { toasts.append(same); same.classList.remove('bump'); void same.offsetWidth; same.classList.add('bump'); showPopup(same, kind === 'bad' ? 12000 : 9000, true); return same; }
    const d = document.createElement('div');
    if (key) d.dataset.key = key;
    d.className = 'toast panel ' + kind;
    d.innerHTML = `<b></b><span></span>`;
    d.querySelector('b').textContent = title; d.querySelector('span').textContent = text;
    const fx = toastFx(title, kind);
    ui.sound?.(fx);
    if (fx === 'rub' && /\+1 luck/.test(text)) ui.sound?.('luck');
    if (fx === 'quest' || fx === 'semester' || fx === 'grad') ui.musicDuck?.();
    toasts.append(d); // newest at the bottom, older ones above it
    // toasts stay twice as long as they used to, so keep the stack to three: four long ones reach the middle of the screen
    while (toasts.children.length > 3) toasts.firstChild.remove();
    showPopup(d, kind === 'bad' ? 12000 : 9000, true);
    return d;
  };
  ui.flash = (kind) => { const f = $('#flash'); f.className = ''; void f.offsetWidth; f.className = kind; };
  ui.splash = (at) => { ui.flash('splash'); ui.sound?.('splash'); if (at) ui.splashFx?.(at); }; // at: { x, y: water level, z }
  ui.showCatch = (text) => {
    const message = $('#catch-message');
    message.textContent = text;
    showPopup(message, 1500);
  };
  ui.setCircleWarning = (k) => { $('#circlefx').style.opacity = String(Math.max(0, Math.min(1, k)) * 0.9); };
  ui.setAttend = (q, f) => {
    const a = $('#attend');
    if (!q) { a.hidden = true; return; }
    a.hidden = false; a.querySelector('span').textContent = `${q.title}: stay for the game`; a.querySelector('i').style.width = (f * 100).toFixed(0) + '%';
  };
  // a generic progress meter in the attend panel (e.g. ice cream melting); null hides it
  // slot 'ice' is a second bar stacked above the first, so ice cream and a bonus quest can both show
  const iceBar = $('#attend').cloneNode(true); iceBar.id = 'attend2'; $('#attend').after(iceBar);
  ui.setMeter = (text, f, slot) => {
    const a = slot === 'ice' ? iceBar : $('#attend');
    if (text == null) { a.hidden = true; return; }
    a.hidden = false; a.querySelector('span').textContent = text; a.querySelector('i').style.width = (Math.max(0, Math.min(1, f)) * 100).toFixed(0) + '%';
  };
  // the same banner, but gold and glowing, and it stays up longer (free tuition)
  ui.glow = (small, big) => { ui.banner(small, big); const b = $('#banner'); b.classList.add('glow'); setTimeout(() => b.classList.remove('glow'), 5200); showPopup(b, 5000); };
  ui.banner = (small, big) => {
    const b = $('#banner');
    b.classList.toggle('bldg', small === 'Building'); // building names are a little smaller
    b.querySelector('small').textContent = small;
    b.querySelector('b').textContent = big;
    showPopup(b, 3200);
  };

  ui.mode = 'walk';
  ui.setMode = (m) => {
    const was = ui.mode;
    if (was !== m) $('#tip').hidden = true;
    ui.mode = m;
    if (m === 'scooter' && was !== 'scooter') showTip('scooter'); // hopping on an e-scooter: how to ride it
    for (const item of document.querySelectorAll('#modes [data-m]')) item.classList.toggle('on', item.dataset.m === m);
    $('#fuel').hidden = true;
    // R is the go-faster key everywhere: sprint on foot, go faster on a ride
    $('#rhint').hidden = false;
    $('#rhint').lastChild.textContent = m === 'walk' ? 'Sprint' : 'Go faster';
  };
  const TIPS = {
    huss: ['Press R to huss', ['Hold <b>R</b> while moving to keep speeding up.'], 'Tip'],
    skate: ['Skateboard', ['Hold <b>R</b> to keep pushing, or tap for one push. Release to coast.', '<b>S</b> brakes, <b>Space</b> ollies.', '<b>E</b> or <b>1</b> picks your board back up.']],
    scooter: ['E-scooter', ['Hold <b>R</b> to throttle, let go to slow down.', '<b>S</b> brakes.', '<b>E</b> or <b>1</b> parks it. <b>E</b> or <b>3</b> next to a parked one hops on.', '<b>I</b> shows these controls again.']],
    bike: ['Bike', ['Hold <b>R</b> to keep pedaling, or tap for one stroke. Release to coast.', '<b>S</b> brakes.', '<b>E</b> or <b>1</b> gets off. <b>E</b> or <b>4</b> next to a parked one hops on.']],
    jetpack: ['Jetpack', ['<b>J</b> or <b>5</b> switches to the jetpack. Hold <b>Space</b> or <b>J</b> to take off and thrust, let go to drop.', 'Tap <b>R</b> to boom forward once, or hold it to repeat.', 'Unlimited fuel. Land and you are back on foot, or press <b>5</b> or <b>1</b> to take it off.']],
  };
  ui.showQuests = () => { $('#questlist').hidden = false; };
  ui.showRideTip = (mode) => {
    showTip(mode === 'walk' ? 'huss' : mode);
  };
  ui.startHud = (game, player, hour) => {
    $('#questlist').hidden = false; // a semester starts with its quests showing (Q hides them)
    ui.hud(game, player, hour);
    $('#tip').hidden = true;
  };
  function showTip(m) {
    const [title, lines, kicker = 'Controls'] = TIPS[m], el = $('#tip');
    el.innerHTML = `<small>${kicker}</small><b>${title}</b>${lines.map((l) => `<p>${l}</p>`).join('')}`;
    showPopup(el, 7500);
  }

  // "Huss!" popups at the rider's screen position, flung in a random direction (kept small, capped in number)
  const hussLayer = $('#huss');
  ui.huss = (x, y, text = 'Huss') => {
    const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 60;
    const el = document.createElement('div'); el.className = 'huss';
    el.style.left = x + 'px'; el.style.top = y + 'px';
    el.style.setProperty('--dx', (Math.cos(a) * d).toFixed(0) + 'px');
    el.style.setProperty('--dy', (Math.sin(a) * d).toFixed(0) + 'px');
    el.style.setProperty('--r', ((Math.random() - 0.5) * 30).toFixed(0) + 'deg');
    const sp = document.createElement('span'); sp.textContent = text; el.append(sp);
    setTimeout(() => el.remove(), 900);
    hussLayer.append(el);
    while (hussLayer.children.length > 12) hussLayer.firstChild.remove();
  };

  // HUD refresh (a few times per second)
  mountQuestList($('#questlist'));
  let questSig = '';
  ui.hud = (game, player, hour) => {
    const S = game.S;
    $('#semname').textContent = game.semName(S.sem);
    $('#week').textContent = `Week ${Math.min(14, 1 + Math.floor((S.semTime / SEMESTER_SECONDS) * 14))} of 14`;
    $('#sembar').style.width = ((S.semTime / SEMESTER_SECONDS) * 100).toFixed(1) + '%';
    const late = S.required - ON_TIME;
    const o = $('#outlook'), mh = game.mp && game.mpHud?.();
    if (mh) { o.textContent = mh.outlook; $('#runtime').textContent = mh.time; o.classList.remove('late'); }
    else {
      $('#runtime').textContent = fmt(S.runTime);
      o.textContent = late > 0 ? `Graduating ${late} semester${late > 1 ? 's' : ''} late` : `Semester ${S.sem + 1} of ${ON_TIME}: on time`;
      o.classList.toggle('late', late > 0);
    }
    $('#blessrow').hidden = !S.blessing; $('#bless').textContent = `${'✦'.repeat(S.blessing)} +${Math.round(S.blessing * LUCK.BLESS * 100)}% rolls`;
    $('#luck').textContent = `${S.luck}${S.luck >= LUCK.CAP ? ' (max)' : ''} · Testudos rubbed ${S.rubbed.length}/7`;
    $('#rubs').textContent = S.rubsSem >= LUCK.RUB_MAX ? 'Testudo needs a break' : `Rubs ${S.rubsSem}/${LUCK.RUB_MAX}`;
    const snack = S.snack ? `<span class="snack" title="${esc(S.snack.name)} (F to eat)">${ITEMS.snack.icon}</span>` : '';
    const bag = snack + S.inv.map((id) => `<span title="${esc(ITEMS[id]?.name || id)}">${ITEMS[id]?.icon || '?'}</span>`).join('') + '<span class="empty">·</span>'.repeat(Math.max(0, S.slots - S.inv.length));
    if ($('#bag').innerHTML !== bag) $('#bag').innerHTML = bag;
    const quests = S.quests.map((q) => {
      const v = questView(q), small = [];
      if (q.steps && !q.done) small.push(`Step ${q.prog + 1}/${q.steps.length}: ${v.stepTitle}`);
      if (v.kind === 'ride' && !q.done) small.push(`${Math.floor(S.rideDist[v.mode] || 0)} / ${v.dist} m`);
      if (v.kind === 'statues' && !q.done) small.push(`${S.statues.length} / ${v.n} found`);
      if (v.hint && !q.done && !q.steps) small.push(v.hint);
      if (v.kind === 'crawl' && !q.done) small.push(['McKeldin', 'Hornbake', 'Michelle Smith'].map((l) => `${l} ${q.libs?.includes(l) ? '✓' : '·'}`).join('  '));
      if (v.kind === 'laundrypick' && !q.done && q.pieces) small.push(`${q.pieces.filter((x) => x.got).length}/${q.pieces.length} picked up`);
      if (v.kind === 'heist' && !q.done) small.push(`Cookie ${q.got?.cookie ? '✓' : '·'}  Fruit ${q.got?.fruit ? '✓' : '·'}${q.caught ? `  ·  caught ${q.caught}×` : ''}`);
      if (v.kind === 'gauntrun' && !q.done) small.push(`Flyers ${q.flyers || 0}/3`);
      if (v.kind === 'snow' && !q.done && q.kiosks) small.push(q.kiosks.map((k) => `${k.name} ${k.done ? '✓' : '·'}`).join('  '));
      if (v.kind === 'waitlist' && !q.done && q.n != null) small.push(`Waitlist #${q.n} · ${q.refreshes} refreshes`);
      if (v.kind === 'rubbed7' && !q.done) small.push(`Testudos rubbed: ${S.rubbed.length}/7`);
      if (v.timed && !q.done && game.clockHeld) small.push('Needs the running clock: Settings → Time of day → Runs');
      if (q.board && game.mpLine) small.push(game.mpLine(q));
      const state = [q.done && 'done', q.curse && 'curse', q.event && 'event', q.lostTo && 'lost', q.won && 'won'].filter(Boolean);
      return { id: q.id, title: q.title, state, lines: small };
    });
    // a lobby with no quests yet (the waiting room): say when they come, rather than an empty list
    if (!quests.length && mh?.wait) quests.push({ id: 'mp-wait', title: mh.wait, state: ['note'], lines: [] });
    // the <QuestList> component redraws only when something on the list actually changed
    const sig = JSON.stringify(quests);
    if (sig !== questSig) { questSig = sig; questStore.set(quests); }
    const h = Math.floor(hour), mm = Math.floor((hour - h) * 60);
    $('#clock').textContent = `${((h + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'} · ${ui.month || 'Oct'}`;
    $('#fuel i').style.width = (player.st.fuel * 100).toFixed(0) + '%';
  };
  let lastPrompt = '';
  ui.prompt = (action, passenger = false) => {
    const bar = $('#modes'), prompt = $('#prompt');
    bar.classList.toggle('passenger', passenger);
    const keys = action?.keys || (action ? [[action.key || 'E', action.label], ...(action.alt ? [['O', action.alt]] : [])] : []);
    const html = keys.map(([key, label]) => `<span><span class="key">${esc(key)}</span>${esc(label)}</span>`).join('');
    if (html !== lastPrompt) { prompt.innerHTML = html; lastPrompt = html; }
  };

  // ------------------------------------------------------------------ minimap
  ui.initMap = async (world, coreCanvas, coreBox, lm, props) => {
    const S = 1024;
    const base = document.createElement('canvas'); base.width = base.height = S;
    // Rasterize the static map once during loading. Live HUD frames then draw a single image.
    const c = base.getContext('2d', { willReadFrequently: true });
    c.drawImage(coreCanvas, 0, 0, S, S);
    const sx = S / (coreBox.x1 - coreBox.x0), sz = S / (coreBox.z1 - coreBox.z0);
    c.fillStyle = 'rgba(122, 58, 42, .92)'; c.strokeStyle = 'rgba(60, 26, 18, .9)'; c.lineWidth = 1;
    for (const b of world.buildings) {
      if (b.far) continue;
      const r = decodeRing(b.p); c.beginPath();
      r.forEach(([x, z], i) => { const px = (x - coreBox.x0) * sx, py = (z - coreBox.z0) * sz; i ? c.lineTo(px, py) : c.moveTo(px, py); });
      c.closePath(); c.fill(); c.stroke();
    }
    const image = typeof createImageBitmap === 'function' ? await createImageBitmap(base).catch(() => base) : base;
    ui.map = { base: image, sx, sz, coreBox, lm, props, mini: $('#minimap').getContext('2d') };
  };
  ui.drawMinimap = (px, pz, yaw, facing, targets) => {
    const M = ui.map; if (!M) return;
    const ctx = M.mini, W = 220, scale = 1.6; // px per base-pixel
    ctx.save();
    ctx.clearRect(0, 0, W, W);
    ctx.beginPath(); ctx.arc(W / 2, W / 2, W / 2, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#7f9a4c'; ctx.fillRect(0, 0, W, W);
    ctx.translate(W / 2, W / 2);
    ctx.rotate(Math.PI + yaw); // camera forward is up
    ctx.scale(scale, scale);
    const bx = (px - M.coreBox.x0) * M.sx, bz = (pz - M.coreBox.z0) * M.sz;
    ctx.drawImage(M.base, -bx, -bz);
    // scooters, bikes, Testudos, quest targets
    const dot = (x, z, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc((x - M.coreBox.x0) * M.sx - bx, (z - M.coreBox.z0) * M.sz - bz, r, 0, Math.PI * 2); ctx.fill(); };
    for (const s of M.props.scooters) if (!s.taken && Math.abs(s.x - px) < 150 && Math.abs(s.z - pz) < 150) dot(s.x, s.z, 1.3, '#e21833');
    for (const s of M.props.bikes) if (!s.taken && Math.abs(s.x - px) < 150 && Math.abs(s.z - pz) < 150) dot(s.x, s.z, 1.3, '#2d6ad8');
    for (const t of M.lm.testudos) { dot(t.x, t.z, 3.2, '#111'); dot(t.x, t.z, 2.2, '#ffd200'); }
    for (const b of ui.buses?.() || []) { dot(b.x, b.z, 4, '#fff'); dot(b.x, b.z, 2.8, '#a51e2a'); } // every Shuttle-UM bus
    ctx.restore();
    // quest markers clamped to the rim
    ctx.save();
    for (const t of targets) {
      if (t.x === undefined) continue;
      let dx = (t.x - px) * M.sx * scale, dz = (t.z - pz) * M.sz * scale;
      const a = Math.PI + yaw, ca = Math.cos(a), sa = Math.sin(a);
      let rx = dx * ca - dz * sa, ry = dx * sa + dz * ca;
      const d = Math.hypot(rx, ry), lim = W / 2 - 12;
      if (d > lim) { rx *= lim / d; ry *= lim / d; }
      questAt.set(t.q.id, { x: t.x, z: t.z });
      star(ctx, W / 2 + rx, W / 2 + ry, t.q.curse ? '#e21833' : '#ffd200');
    }
    // the others in your lobby: a dot in their colour, on the rim when they're off the map
    for (const o of M.others?.() || []) {
      let dx = (o.x - px) * M.sx * scale, dz = (o.z - pz) * M.sz * scale;
      const a = Math.PI + yaw, ca = Math.cos(a), sa = Math.sin(a);
      let rx = dx * ca - dz * sa, ry = dx * sa + dz * ca;
      const d = Math.hypot(rx, ry), lim = W / 2 - 8, far = d > lim;
      if (far) { rx *= lim / d; ry *= lim / d; }
      ctx.fillStyle = '#1c1c1c'; ctx.beginPath(); ctx.arc(W / 2 + rx, W / 2 + ry, far ? 5 : 6, 0, 7); ctx.fill();
      ctx.fillStyle = o.color; ctx.beginPath(); ctx.arc(W / 2 + rx, W / 2 + ry, far ? 3.5 : 4.5, 0, 7); ctx.fill();
    }
    // player arrow
    ctx.translate(W / 2, W / 2); ctx.rotate(facing - yaw);
    ctx.fillStyle = '#fbf7ef'; ctx.strokeStyle = '#1c1c1c'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(7, 7); ctx.lineTo(0, 3); ctx.lineTo(-7, 7); ctx.closePath(); ctx.stroke(); ctx.fill();
    ctx.restore();
  };
  // What students actually call each place (the map has no room for "Edward St. John Learning and Teaching Center")
  const SHORT = { stamp: 'Stamp', y: 'Yahentamitsi', iribe: 'Iribe', clark: 'Clark', vanmunching: 'Van Munching', south: 'South Dining', clarice: 'Clarice', xfinity: 'Xfinity',
    y251: '251 North', mitchell: 'Mitchell', cornerstone: 'C-Stone', turf: 'Turfs', looneys: 'Looneys', secu: 'SECU', hornbake: 'Hornbake', esj: 'ESJ', eppley: 'Eppley', centreville: 'Centreville' };
  const shortName = (it) => SHORT[it.key] || (it.bar ? it.name.toLowerCase().replace(/(^|s)S/g, (m) => m.toUpperCase()) : it.name);
  // where each quest's star last was, so a finished quest can leave a green star behind (this session only)
  const questAt = new Map();
  // The map follows the player while open.
  ui.drawBigMap = (px, pz, targets, yaw = 0) => {
    const M = ui.map; const cv = $('#bigmap canvas');
    const S = Math.floor(Math.min(innerWidth * 0.92, innerHeight * 0.84));
    if (cv.width !== S) cv.width = cv.height = S;
    const ctx = cv.getContext('2d');
    ctx.drawImage(M.base, 0, 0, cv.width, cv.height);
    const k = cv.width / M.base.width;
    const P = (x, z) => [(x - M.coreBox.x0) * M.sx * k, (z - M.coreBox.z0) * M.sz * k];
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center';
    for (const t of M.lm.testudos) { const [x, y] = P(t.x, t.z); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); ctx.fillStyle = '#ffd200'; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 7); ctx.fill(); }
    for (const s of M.props.scooters) if (!s.taken) { const [x, y] = P(s.x, s.z); ctx.fillStyle = '#e21833'; ctx.beginPath(); ctx.arc(x, y, 2, 0, 7); ctx.fill(); }
    for (const s of M.props.bikes) if (!s.taken) { const [x, y] = P(s.x, s.z); ctx.fillStyle = '#2d6ad8'; ctx.beginPath(); ctx.arc(x, y, 2, 0, 7); ctx.fill(); }
    const label = (n, x, y) => { ctx.fillStyle = 'rgba(28,22,19,.75)'; const w = ctx.measureText(n).width + 10; ctx.fillRect(x - w / 2, y - 18, w, 16); ctx.fillStyle = '#fbf7ef'; ctx.fillText(n, x, y - 6); };
    for (const it of M.lm.interact) { if (it.greek) continue; const [x, y] = P(it.x, it.z); label(shortName(it), x, y); }
    if (M.lm.circle) { const [x, y] = P(M.lm.circle.x, M.lm.circle.z); ctx.fillStyle = '#3a2f2a'; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); label('Circle of Failure', x, y); }
    if (M.lm.stands?.ludwig) { const [x, y] = P(M.lm.stands.ludwig.cx, M.lm.stands.ludwig.cz); label('Ludwig Field', x, y); }
    const done = ui.doneQuests?.() || [];
    for (const id of done) { const at = questAt.get(id); if (at) { const [x, y] = P(at.x, at.z); star(ctx, x, y, '#3fae5a', 8); } }
    // every Shuttle-UM bus, and its stops
    for (const s of ui.busStops?.() || []) { const [bx, by] = P(s.x, s.z); ctx.fillStyle = '#fff'; ctx.fillRect(bx - 5, by - 5, 10, 10); ctx.fillStyle = '#a51e2a'; ctx.fillRect(bx - 3, by - 3, 6, 6); }
    for (const b of ui.buses?.() || []) { const [bx, by] = P(b.x, b.z); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx, by, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#a51e2a'; ctx.beginPath(); ctx.arc(bx, by, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '700 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('UM', bx, by + 3); }
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    for (const o of M.others?.() || []) {
      const [x, y] = P(o.x, o.z);
      ctx.fillStyle = '#1c1c1c'; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); ctx.fillStyle = o.color; ctx.beginPath(); ctx.arc(x, y, 5.5, 0, 7); ctx.fill();
      const w = ctx.measureText(o.name).width + 10; ctx.fillStyle = 'rgba(28,22,19,.8)'; ctx.fillRect(x - w / 2, y + 9, w, 16); ctx.fillStyle = '#fbf7ef'; ctx.fillText(o.name, x, y + 21);
    }
    for (const t of targets) { questAt.set(t.q.id, { x: t.x, z: t.z }); const [x, y] = P(t.x, t.z); star(ctx, x, y, t.q.curse ? '#e21833' : '#ffd200', 9); }
    // you: a view cone where the camera looks (+x right, +z down; the camera looks along (sin yaw, cos yaw)), then the dot and a pointer
    const [x, y] = P(px, pz), a = Math.atan2(Math.cos(yaw), Math.sin(yaw));
    const cone = ctx.createRadialGradient(x, y, 4, x, y, 60);
    cone.addColorStop(0, 'rgba(255,255,255,.55)'); cone.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cone; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, 60, a - 0.5, a + 0.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e21833'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.stroke(); ctx.fill();
    const tip = (r, da) => [x + Math.cos(a + da) * r, y + Math.sin(a + da) * r];
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(...tip(17, 0)); ctx.lineTo(...tip(9, 0.6)); ctx.lineTo(...tip(9, -0.6)); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(28,22,19,.7)'; ctx.fillRect(8, cv.height - 24, 196, 18); ctx.fillStyle = '#fbf7ef'; ctx.textAlign = 'left'; ctx.fillText('© OpenStreetMap contributors', 14, cv.height - 11);
    // the key, top left: one row per thing drawn on the map
    const disc = (x, y, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
    const rows = [
      ['You', (x, y) => { disc(x, y, 6, '#fff'); disc(x, y, 4.5, '#e21833'); }],
      ['Quest', (x, y) => star(ctx, x, y, '#ffd200', 7)],
      ['Curse quest', (x, y) => star(ctx, x, y, '#e21833', 7)],
      ['Quest done', (x, y) => star(ctx, x, y, '#3fae5a', 7)],
      ['Testudo', (x, y) => { disc(x, y, 5, '#111'); disc(x, y, 3.5, '#ffd200'); }],
      ['Shuttle-UM', (x, y) => { disc(x, y, 6, '#fff'); disc(x, y, 4.5, '#a51e2a'); }],
      ['Bus stop', (x, y) => { ctx.fillStyle = '#fff'; ctx.fillRect(x - 5, y - 5, 10, 10); ctx.fillStyle = '#a51e2a'; ctx.fillRect(x - 3, y - 3, 6, 6); }],
      ['E-scooter', (x, y) => disc(x, y, 3, '#e21833')],
      ['Bike', (x, y) => disc(x, y, 3, '#2d6ad8')],
    ];
    if ((M.others?.() || []).length) rows.push(['Friend', (x, y) => { disc(x, y, 6, '#1c1c1c'); disc(x, y, 4.5, '#ffd200'); }]);
    ctx.fillStyle = 'rgba(28,22,19,.82)'; ctx.fillRect(8, 8, 128, rows.length * 19 + 28);
    ctx.fillStyle = '#ffd200'; ctx.font = '700 11px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillText('MAP KEY', 16, 24);
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    rows.forEach(([label, draw], i) => { const y = 42 + i * 19; draw(24, y - 4); ctx.fillStyle = '#fbf7ef'; ctx.textAlign = 'left'; ctx.fillText(label, 40, y); });
  };

  // ------------------------------------------------------------------ modals
  const modal = $('#modal');
  let body = modal.querySelector('.body');
  let onClose = null;
  // every modal gets a fresh body: click handlers added by one screen (or by an earlier draw of the same screen) must
  // not pile up and fire again on the next one
  ui.openModal = (html, close) => { closeSheet(); const b = body.cloneNode(false); body.replaceWith(b); body = b; body.innerHTML = html; modal.hidden = false; onClose = close; return body; };
  ui.closeModal = () => { modal.hidden = true; closeSheet(); const c = onClose; onClose = null; c && c(); };
  modal.querySelector('.close').onclick = () => ui.closeModal();
  modal.addEventListener('mousedown', (e) => { if (e.target === modal) ui.closeModal(); });
  ui.modalOpen = () => !modal.hidden;

  // The next four popups are React components (src/react/): the modal body is their mount point.
  // multiple choice, one question at a time; done(score) when you close the results (closing early scores nothing)
  ui.quiz = (qs, done) => {
    let score = 0, answered = 0;
    showQuiz(ui.openModal('', () => { if (answered >= qs.length) done(score); }), qs, (s) => { score = s; answered++; }, () => ui.closeModal());
  };
  ui.controls = (close) => showControls(ui.openModal('', close));
  ui.settings = (settings, apply, close) => showSettings(ui.openModal('', close), settings, apply);
  ui.customize = (look, applyLook, close) => showCustomize(ui.openModal('', close), look, LOOKS, applyLook, () => ui.closeModal());

  // Two leaderboards: Global (each player's best per semester, top 10, plus your own place) and This computer (every
  // semester passed in this browser). One semester per tab. highlight: { slot, id } of a local row to mark (yours, just now)
  let boardTab = 'global', mpBy = 'best', modalReq = 0;
  const when = (unix) => new Date(unix * 1000).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  ui.leaderboard = (highlight, close, slot = highlight?.slot ?? 0, tab) => {
    if (tab) boardTab = tab;
    const t = online.available ? boardTab : 'local', req = ++modalReq;
    const tabs = online.available ? `<div class="seg tabs">${[['global', 'Global'], ['mp', 'Multiplayer'], ['local', 'This computer']].map(([k, n]) => `<button data-tab="${k}" class="${k === t ? 'on' : ''}">${n}</button>`).join('')}</div>` : '';
    const sems = `<div class="seg">${SLOTS.map((n, i) => `<button data-slot="${i}" class="${i === slot ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    let html;
    if (t === 'mp') {
      html = `<p>Lobby games, for players signed in with Google: the best score in one game, games won (against at least one other player), or every point added up.</p>
        ${online.me?.username ? '' : `<p class="note">${online.me ? 'Pick a username on the title screen' : 'Sign in on the title screen'} to get on this board.</p>`}
        <div class="seg">${[['best', 'Best game'], ['wins', 'Wins'], ['points', 'Total points']].map(([k, n]) => `<button data-by="${k}" class="${k === mpBy ? 'on' : ''}">${n}</button>`).join('')}</div><div data-board><p class="note">Loading…</p></div>`;
    } else if (t === 'local') {
      const rows = loadBoard(slot);
      html = `<p>Fastest semesters on this computer. Every time you pass finals, that semester's time is saved here (it pauses while the game is paused).</p>
        ${online.me ? '' : `<div class="opts"><label>Guest name</label><input type="text" maxlength="24" placeholder="Anonymous Terp" value="${esc(localStorage.getItem('umdsim.name') || '')}" data-name></div>`}
        ${sems}${rows.length ? `<table><tr><th>#</th><th>Name</th><th>Time</th><th>Date</th></tr>${rows.slice(0, 15).map((r, i) => `<tr class="${highlight && r.id === highlight.id ? 'me' : ''}"><td>${i + 1}</td><td>${esc(r.name || 'Anonymous Terp')}</td><td>${fmt(r.time)}</td><td>${esc(r.date)}</td></tr>`).join('')}</table>` : `<p>Nobody has finished ${SLOTS[slot]} on this computer yet.</p>`}`;
    } else {
      html = `<p>Every player's best time for each semester. The clock pauses while the game is paused.</p>
        ${online.me?.username ? '' : `<p class="note">${online.me ? 'Pick a username on the title screen' : 'Sign in on the title screen'} to get on this board.</p>`}
        ${sems}<div data-board><p class="note">Loading…</p></div>`;
    }
    const b = ui.openModal(`<h2>Leaderboard</h2>${tabs}${html}`, close);
    const nameBox = b.querySelector('[data-name]');
    const keepName = () => { if (nameBox) try { localStorage.setItem('umdsim.name', nameBox.value.trim().slice(0, 24)); } catch { /* private mode */ } };
    if (nameBox) nameBox.onchange = keepName; // used for your next semesters
    const again = (sl, tb) => { keepName(); ui.leaderboard(highlight, close, sl, tb); };
    b.querySelectorAll('[data-slot]').forEach((x) => { x.onclick = () => again(+x.dataset.slot); });
    b.querySelectorAll('[data-tab]').forEach((x) => { x.onclick = () => again(slot, x.dataset.tab); });
    b.querySelectorAll('[data-by]').forEach((x) => { x.onclick = () => { mpBy = x.dataset.by; again(slot, 'mp'); }; });
    if (t === 'mp') {
      online.mpBoard(mpBy).then((r) => {
        const box = b.querySelector('[data-board]');
        if (req !== modalReq || modal.hidden || !box) return;
        if (!r.ok) { box.innerHTML = `<p class="err">${esc(r.message)}</p>`; return; }
        const row = (x) => `<tr class="${x.me ? 'me' : ''}"><td>${x.rank}</td><td><button class="who" data-who="${esc(x.username)}">${esc(x.username)}</button></td><td>${x.best}</td><td>${x.wins}</td><td>${x.games}</td><td>${x.points}</td></tr>`;
        const { rows, me, total } = r.data;
        box.innerHTML = rows.length
          ? `<table><tr><th>#</th><th>Player</th><th>Best</th><th>Wins</th><th>Games</th><th>Points</th></tr>${rows.map(row).join('')}${me ? `<tr class="gap"><td colspan="6">⋯</td></tr>${row(me)}` : ''}</table><p class="note">${total} player${total === 1 ? '' : 's'} on this board.</p>`
          : '<p>No lobby games on the board yet. Start one from Play.</p>';
        box.querySelectorAll('[data-who]').forEach((x) => { x.onclick = () => ui.profile(x.dataset.who, close, () => ui.leaderboard(highlight, close, slot, 'mp')); });
      });
      return;
    }
    if (t !== 'global') return;
    online.board(slot).then((r) => {
      const box = b.querySelector('[data-board]');
      if (req !== modalReq || modal.hidden || !box) return; // moved on to another tab or closed
      if (!r.ok) { box.innerHTML = `<p class="err">${esc(r.message)}</p>`; return; }
      const row = (x) => `<tr class="${x.me ? 'me' : ''}"><td>${x.rank}</td><td><button class="who" data-who="${esc(x.username)}">${esc(x.username)}</button></td><td>${fmt(x.time)}</td><td>${when(x.at)}</td></tr>`;
      const { rows, me, total } = r.data;
      box.innerHTML = rows.length
        ? `<table><tr><th>#</th><th>Player</th><th>Time</th><th>Date</th></tr>${rows.map(row).join('')}${me ? `<tr class="gap"><td colspan="4">⋯</td></tr>${row(me)}` : ''}</table><p class="note">${total} player${total === 1 ? '' : 's'} on this board.</p>`
        : `<p>Nobody has finished ${SLOTS[slot]} yet. Be the first.</p>`;
      box.querySelectorAll('[data-who]').forEach((x) => { x.onclick = () => ui.profile(x.dataset.who, close, () => ui.leaderboard(highlight, close, slot, 'global')); });
    });
  };

  // a player's page: best time and global place for each semester; yours also lets you rename and sign out
  ui.profile = (name, close, back) => {
    const req = ++modalReq;
    const backBtn = back ? '<button data-back>Back</button>' : '';
    const b = ui.openModal(`<h2>${esc(name)}</h2><p class="note">Loading…</p>`, close);
    online.profile(name).then((r) => {
      if (req !== modalReq || modal.hidden) return;
      if (!r.ok) { b.innerHTML = `<h2>${esc(name)}</h2><p class="err">${esc(r.message)}</p><div class="actions">${backBtn}</div>`; }
      else {
        const p = r.data, by = new Map(p.semesters.map((x) => [x.slot, x]));
        const swatch = (k) => (p.look && LOOKS[k][p.look[k]]) ? `<i style="background:${LOOKS[k][p.look[k]]}"></i>` : '';
        const look = p.look ? `<span class="look" title="Skin, hair, top, bottoms">${['skin', 'hair', 'top', 'bottom'].map(swatch).join('')}</span>` : '';
        const now = Date.now() / 1000, me = p.me ? online.me : null;
        const rename = me ? (me.renameAt > now
          ? `<p class="note">You can change your username again on ${when(me.renameAt)}.</p>`
          : `<div class="opts"><label>New username</label><input type="text" maxlength="20" autocomplete="off" spellcheck="false" value="${esc(p.username)}" data-u></div><p class="err" data-err hidden></p>`) : '';
        b.innerHTML = `<h2>${esc(p.username)} ${look}</h2>
          <p>Joined ${when(p.joined)}. Semesters passed: ${p.passed}.${me?.email ? ` Signed in as ${esc(me.email)} (only you see this).` : ''}</p>
          ${p.mp ? `<p>Lobby games: ${p.mp.games}, won ${p.mp.wins}. Best game ${p.mp.best} points, ${p.mp.points} in all.</p>` : ''}
          <table><tr><th>Semester</th><th>Best</th><th>Place</th><th>Passed</th></tr>${SLOTS.map((n, i) => { const x = by.get(i); return `<tr><td>${n}</td><td>${x ? fmt(x.best) : '—'}</td><td>${x ? '#' + x.rank : ''}</td><td>${x ? x.runs : ''}</td></tr>`; }).join('')}</table>
          ${rename}<div class="actions">${me && me.renameAt <= now ? '<button class="primary" data-rename>Change username</button>' : ''}${me ? '<button data-signout>Sign out</button>' : ''}${backBtn}</div>`;
        const u = b.querySelector('[data-u]'), err = b.querySelector('[data-err]');
        const doRename = async () => {
          const r2 = await online.setUsername(u.value.trim());
          if (r2.ok) ui.profile(online.username, close, back);
          else { err.textContent = r2.message; err.hidden = false; }
        };
        b.querySelector('[data-rename]')?.addEventListener('click', doRename);
        u?.addEventListener('keydown', (e) => { if (e.key === 'Enter') doRename(); });
        b.querySelector('[data-signout]')?.addEventListener('click', async () => { await online.signOut(); ui.closeModal(); });
      }
      b.querySelector('[data-back]')?.addEventListener('click', back);
    });
  };

  // first sign-in: the name you'll have on the global board
  ui.pickUsername = (close) => {
    ++modalReq;
    const b = ui.openModal(`<h2>Pick a username</h2>
      <p>This is your name on the global leaderboard and your profile. 3–20 letters, numbers, _ or -. Nobody else can have it, and you can change it once a day.</p>
      <div class="opts"><label>Username</label><input type="text" maxlength="20" autocomplete="off" spellcheck="false" data-u></div>
      <p class="err" data-err hidden></p>
      <div class="actions"><button class="primary" data-ok>Save</button><button data-later>Later</button></div>`, close);
    const u = b.querySelector('[data-u]'), err = b.querySelector('[data-err]'), ok = b.querySelector('[data-ok]');
    const show = (m) => { err.textContent = m; err.hidden = !m; };
    const save = async () => {
      const v = u.value.trim();
      if (!/^[A-Za-z0-9_-]{3,20}$/.test(v)) return show('Use 3–20 letters, numbers, _ or -.');
      ok.disabled = true; show('');
      const r = await online.setUsername(v);
      ok.disabled = false;
      if (r.ok) ui.closeModal(); else show(r.message);
    };
    ok.onclick = save;
    u.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
    b.querySelector('[data-later]').onclick = () => ui.closeModal();
    setTimeout(() => u.focus(), 0);
  };

  ui.graduation = (entry, S) => {
    document.exitPointerLock?.();
    const late = entry.semesters - ON_TIME;
    const splits = (S.semTimes || []).map((t, i) => `<tr><td>${i + 1}</td><td>${fmt(t)}</td></tr>`).join('');
    const b = ui.openModal(`<h2>${late > 0 ? 'You graduated!' : 'You graduated on time!'}</h2>
      <div class="big">${fmt(entry.time)}</div>
      <p>${entry.semesters} semesters${late > 0 ? ` (${late} late${S.cursed ? `, ${S.cursed} from the Circle of Failure` : ''})` : ''}. Testudos found: ${S.statues.length}/7. Offerings left: ${S.offerings.length}.${entry.bonus ? ` Senior Year Panic handled: −${entry.bonus} s.` : ''} Each semester you passed is already on the leaderboard.</p>
      ${splits ? `<table><tr><th>Semester</th><th>Time</th></tr>${splits}</table>` : ''}
      <div class="actions"><button class="primary" data-board>Leaderboard</button><button data-again>New run</button></div>`);
    b.querySelector('[data-board]').onclick = () => { ui.onNewRun?.(); ui.leaderboard(S.lastBoard || null); };
    b.querySelector('[data-again]').onclick = () => { ui.closeModal(); ui.onNewRun?.(); };
  };

  return ui;
}

function star(ctx, x, y, col, r = 6) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = col; ctx.strokeStyle = '#1c1c1c'; ctx.lineWidth = 1.5; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
}
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
