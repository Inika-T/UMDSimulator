// Things players do to each other in a lobby, just for fun (no points, nothing changes hands but a gift): X punch,
// K kiss, Z pick up, and while carrying Z drop and X throw; the passenger rides on the carrier's head and jumps off with
// Space. The room (server/room.js) checks range and who carries whom and tells everyone; this side picks who you're
// facing, shows the keys under their name tag, plays the effects, and moves every passenger with their carrier.
// A passenger is let go at a door, on the bus, when the carrier is knocked down, or when either of them leaves.
import * as THREE from 'three';
import { ACT } from './rules.js';
import { resetPose } from '../student.js';

const SEAT = -0.72; // head centre -> the passenger's feet (their hips rest on top of the head)
const SPARE_MS = 2500; // after a throw, the two of them can't knock each other down
const JUMP = 15; // m: a seat that moves this far in one frame is a teleport (a door, the bus): hold on until the drop
const _p = new THREE.Vector3(), _q = new THREE.Vector3(), _proj = new THREE.Vector3();
const blushGeo = new THREE.SphereGeometry(0.035, 8, 6), blushMat = new THREE.MeshBasicMaterial({ color: '#ff5d8f', transparent: true, opacity: 0.8 });
const angle = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

export function makeActs({ net, remotes, player, game, ui, me, nameOf, inRoom = () => false, canGive = () => false, sound }) {
  const pairs = new Map(); // carrier n -> passenger n, everyone's, as the room said
  const anim = new Map(); // n -> { punch: s, blush: s } left on a punch swing or a blush
  const fx = []; // floating emoji: { el, n, t, dur, dx, rise }
  const hits = []; // when you were punched (KO_HITS inside KO_MS and you go down)
  const kissToast = new Map(); // n -> when their last kiss was announced
  let carrying = null, carriedBy = null, target = null, askedAt = 0, lastPunch = 0, lastKiss = 0;
  let seat = null; // a passenger's last spot on the carrier's head
let spare = null, spareUntil = 0; // the other half of a throw: the flying one can't ragdoll the thrower back (n, until when)
  const near = [];

  const now = () => performance.now();
  const chOf = (n) => (n === me() ? player.ch : remotes.list.get(n)?.ch || null);
  const anims = (n) => { let a = anim.get(n); if (!a) anim.set(n, (a = { punch: 0, blush: 0 })); return a; };
  // where a passenger's feet go: on top of carrier n's head, however they're posed (walking, on a bike, flying)
  function seatOn(n, out) {
    const ch = chOf(n); if (!ch) return null;
    ch.head.getWorldPosition(out); out.y += SEAT;
    return out;
  }
  // sitting on someone's head: legs out front, arms down at their sides
  function sit(ch, pos, yaw) {
    ch.root.position.copy(pos); ch.root.rotation.y = yaw;
    resetPose(ch);
    ch.legL.rotation.set(-1.45, 0, -0.15); ch.legR.rotation.set(-1.45, 0, 0.15);
    ch.kneeL.rotation.x = ch.kneeR.rotation.x = .65;
  }

  // ------------------------------------------------------------------ who you'd act on
  // the nearest player within reach that you (or your camera) face; never your own passenger or carrier
  function pick() {
    if (carriedBy != null) return null;
    const p = player.st.pos;
    remotes.near(p.x, p.y, p.z, ACT.R, near);
    let best = null, bs = Infinity;
    for (const o of near) {
      if (o.n === carrying) continue;
      const a = Math.atan2(o.x - p.x, o.z - p.z), off = Math.min(angle(a, player.st.facing), angle(a, player.cam.yaw));
      if (off > ACT.FACE && o.d > 1.2) continue; // right next to you counts whichever way you face
      const s = o.d + off * 1.5; if (s < bs) { bs = s; best = o; }
    }
    return best;
  }

  // ------------------------------------------------------------------ your keys
  // X, K, Z (and Space while you're carried). true: the key was ours
  function key(code) {
    if (carriedBy != null) {
      if (code === 'Space') { jumpOff(); return true; }
      return code === 'KeyX' || code === 'KeyK' || code === 'KeyZ';
    }
    if (code === 'KeyZ') { if (carrying != null) letGo('drop'); else if (target) pickUp(target); return true; }
    if (code === 'KeyX') { if (carrying != null) throwIt(); else if (target) punch(target); return true; }
    if (code === 'KeyK') { if (target) kiss(target); return true; }
    return false;
  }
  function punch(o) {
    if (now() - lastPunch < ACT.PUNCH_COOL || player.st.rag) return;
    if (!net.send({ t: 'act', a: 'punch', to: o.n })) return;
    lastPunch = now(); show('punch', me(), o.n);
  }
  function kiss(o) {
    if (now() - lastKiss < ACT.KISS_COOL || player.st.rag) return;
    if (!net.send({ t: 'act', a: 'kiss', to: o.n })) return;
    lastKiss = now(); show('kiss', me(), o.n);
  }
  function pickUp(o) {
    if (player.st.rag || game.onBus || inRoom() || now() - askedAt < 1500) return;
    if (o.rag) { ui.toast("Can't pick them up", `${o.name} is down. Give them a second.`, 'warn'); return; }
    if (net.send({ t: 'carry', to: o.n })) askedAt = now();
  }
  // the carrier lets go (drop, or something made them: a door, the bus, a knockdown). The room tells the passenger.
  function letGo(how, v) {
    if (carrying == null) return;
    net.send({ t: 'drop', how, ...v });
    if (how === 'throw') { spare = carrying; spareUntil = now() + SPARE_MS; }
    pairs.delete(me()); carrying = null;
  }
  function throwIt() {
    const y = player.cam.yaw, st = player.st, r = (x) => Math.round(x * 100) / 100;
    const vx = Math.sin(y) * ACT.THROW + Math.sin(st.facing) * st.speed * 0.5, vz = Math.cos(y) * ACT.THROW + Math.cos(st.facing) * st.speed * 0.5;
    letGo('throw', { vx: r(Math.max(-ACT.MAX_V, Math.min(ACT.MAX_V, vx))), vy: ACT.UP, vz: r(Math.max(-ACT.MAX_V, Math.min(ACT.MAX_V, vz))) });
  }
  function jumpOff() {
    if (carriedBy == null) return;
    net.send({ t: 'drop', how: 'jump' });
    pairs.delete(carriedBy);
    release('jump');
  }

  // before a teleport (the map's Return to McKeldin): put your passenger down, or get off your carrier's head
  function unpair() {
    if (carrying != null) letGo('drop');
    if (carriedBy != null) { net.send({ t: 'drop', how: 'jump' }); pairs.delete(carriedBy); carriedBy = null; }
  }

  // ------------------------------------------------------------------ being carried
  function becomeCarried(by) {
    carriedBy = by; seat = null; target = null;
    game.park?.();
    if (player.st.mode !== 'walk') { player.setMode('walk'); ui.setMode?.('walk'); }
    ui.toast(`${nameOf(by)} picked you up`, 'You are on their head now. Space to jump off.', 'good');
  }
  // off the head: you fall from where you sat (a throw sends you flying; jumping off gives a hop)
  function release(how, v) {
    if (carriedBy == null) return;
    if (how === 'throw') { spare = carriedBy; spareUntil = now() + SPARE_MS; }
    carriedBy = null;
    const st = player.st;
    st.vel.set(0, how === 'jump' ? 5 : 0, 0); st.onGround = false; st.speed = 0;
    const back = st.facing + Math.PI; st.knockX = Math.sin(back) * 1.5; st.knockZ = Math.cos(back) * 1.5;
    if (how === 'throw' && v) { player.crash(v.vx, v.vy, v.vz, 1.4); ui.toast('Yeet', 'You got thrown.', 'warn'); }
    else if (how === 'left') ui.toast('Back on your feet', 'Your ride left the lobby.');
  }
  // every frame while you're carried (main.js runs this instead of your own movement): you go where their head goes
  function ride() {
    if (carriedBy == null) return false;
    const st = player.st, at = seatOn(carriedBy, _p);
    if (at && (!seat || at.distanceTo(seat) < JUMP)) seat = (seat || new THREE.Vector3()).copy(at);
    if (seat) st.pos.copy(seat);
    st.vel.set(0, 0, 0); st.speed = 0; st.onGround = false; st.knockX = st.knockZ = 0; st.dashX = st.dashZ = 0;
    const yaw = chOf(carriedBy)?.root.rotation.y ?? st.facing;
    st.facing = yaw;
    sit(player.ch, st.pos, yaw);
    return true;
  }

  // ------------------------------------------------------------------ what the room says
  const handlers = {
    act(m) {
      show(m.a, m.from, m.to);
      if (m.to !== me()) return;
      if (m.a === 'punch') punched(m.from);
      else if (now() - (kissToast.get(m.from) || 0) > 10000) { kissToast.set(m.from, now()); ui.toast(`💋 ${nameOf(m.from)} kissed you`, 'Blushing.'); }
    },
    carry(m) {
      if (m.ok === false) { askedAt = 0; ui.toast(`Can't pick ${nameOf(m.n)} up`, { busy: 'Someone is already on a head there (or they are down or on the bus).', far: 'Get closer.', gone: "They're gone." }[m.why] || 'Try again.', 'warn'); return; }
      pairs.set(m.by, m.n);
      soundAt('lift', m.by);
      if (m.by === me()) { carrying = m.n; askedAt = 0; ui.toast(`You picked up ${nameOf(m.n)}`, 'Z drops them, X throws them. Doors and the bus put them down.', 'good'); }
      else if (m.n === me()) becomeCarried(m.by);
    },
    drop(m) {
      if (pairs.get(m.by) === m.n) pairs.delete(m.by);
      soundAt(m.how === 'throw' ? 'throw' : 'drop', m.by);
      if (m.by === me() && carrying === m.n) { carrying = null; if (m.how === 'jump') ui.toast(`${nameOf(m.n)} jumped off`, ''); }
      if (m.n === me()) release(m.how, m);
    },
  };
  // a welcome (joining, a reconnect, a sync): the room's whole list
  function sync(list = []) {
    pairs.clear();
    for (const [by, n] of list) pairs.set(by, n);
    const mine = list.find(([, n]) => n === me());
    if (carriedBy != null && (!mine || mine[0] !== carriedBy)) release('left');
    if (mine && carriedBy == null) becomeCarried(mine[0]);
    carrying = list.find(([by]) => by === me())?.[1] ?? null;
  }
  function punched(from) {
    const t = now();
    hits.push(t); while (hits.length && t - hits[0] > ACT.KO_MS) hits.shift();
    if (carriedBy != null || player.st.rag) return; // up on a head (or already down): it's just for show
    const o = remotes.list.get(from)?.cur, st = player.st;
    let dx = o ? st.pos.x - o.x : -Math.sin(st.facing), dz = o ? st.pos.z - o.z : -Math.cos(st.facing);
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    if (hits.length >= ACT.KO_HITS) {
      hits.length = 0;
      if (carrying != null) letGo('rag');
      game.park?.();
      player.crash(dx * 7, 5, dz * 7, 1.6);
      sound?.play('ko');
      ui.toast('Knocked down', `${nameOf(from)} landed ${ACT.KO_HITS} in a row.`, 'bad');
    } else { st.knockX += dx * 4.5; st.knockZ += dz * 4.5; st.shake += 0.5; }
  }

  // ------------------------------------------------------------------ effects
  // play a sound where player n is (you: right here)
  function soundAt(name, n, opts) {
    const c = chOf(n); if (!c) return;
    if (n === me()) sound?.play(name, opts); else sound?.playAt(name, c.root.position.x, c.root.position.z, { ref: 8, ...opts });
  }
  function show(a, from, to) {
    if (a === 'punch') { anims(from).punch = 0.3; burst(to, '💥', 1, 0.7); soundAt('punch', to); }
    else if (a === 'kiss') { anims(to).blush = 4; burst(to, '❤️', 4, 1.6); burst(from, '💕', 1, 1.4); soundAt('kiss', to); }
  }
  function burst(n, emoji, count, dur) {
    for (let i = 0; i < count; i++) {
      const el = document.createElement('div'); el.className = 'mpfx'; el.textContent = emoji;
      remotes.layer.append(el);
      fx.push({ el, n, t: -i * 0.12, dur, dx: count > 1 ? (Math.random() - 0.5) * 0.9 : 0, rise: count > 1 ? 0.9 : 0.3 });
    }
  }
  function cheeks(ch) {
    if (ch.cheeks) return ch.cheeks;
    const g = new THREE.Group();
    for (const sx of [-0.085, 0.085]) { const c = new THREE.Mesh(blushGeo, blushMat); c.position.set(sx, -0.03, 0.125); c.scale.set(1.3, 0.7, 0.4); g.add(c); }
    g.visible = false; ch.head.add(g); ch.cheeks = g;
    return g;
  }

  // ------------------------------------------------------------------ every frame, after everyone is posed
  function update(dt, camera) {
    // carried: sit on the head as it is this frame (your carrier was just posed), and the camera comes along
    if (carriedBy != null && ride() && camera) player.updateCamera(camera, 0);
    // a carrier going through a door, onto the bus, or down puts the passenger down
    if (carrying != null) {
      if (game.onBus) letGo('bus');
      else if (inRoom()) letGo('door');
      else if (player.st.rag) letGo('rag');
    }
    // every passenger sits on their carrier's head (yours is drawn here too)
    for (const [by, n] of pairs) {
      if (n === me()) continue;
      const r = remotes.list.get(n), c = chOf(by); if (!r || !c || !seatOn(by, _q)) continue;
      sit(r.ch, _q, c.root.rotation.y);
      r.ch.root.visible = c.root.visible;
    }
    // the one you'd act on gets the keys under their name
    target = pick();
    for (const r of remotes.list.values()) {
      const text = target?.n === r.n ? [carrying == null && 'X Punch', 'K Kiss', carrying == null && 'Z Pick up', canGive() && 'G Give'].filter(Boolean).join(' · ') : '';
      remotes.setActions(r, text);
    }
    // punch swings and blushes
    for (const [n, a] of anim) {
      const ch = chOf(n);
      if (!ch) { anim.delete(n); continue; }
      if (a.punch > 0) {
        a.punch = Math.max(0, a.punch - dt);
        const extend = Math.sin(Math.PI * (1 - a.punch / .3));
        ch.armR.rotation.set(-1.55*extend,0,.09*(1-extend));
        ch.elbowR.rotation.x = -(1-extend)*(.2+2*extend);
      }
      if (a.blush > 0 || ch.cheeks?.visible) { a.blush = Math.max(0, a.blush - dt); cheeks(ch).visible = a.blush > 0; }
      if (a.punch <= 0 && a.blush <= 0) anim.delete(n);
    }
    // floating emoji over heads
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i]; f.t += dt;
      const ch = chOf(f.n);
      if (!ch || f.t >= f.dur || !camera) { f.el.remove(); fx.splice(i, 1); continue; }
      if (f.t < 0) { f.el.style.opacity = '0'; continue; }
      ch.head.getWorldPosition(_proj); _proj.y += 0.35 + f.t * f.rise; _proj.x += f.dx * f.t;
      _proj.project(camera);
      const off = _proj.z > 1 || Math.abs(_proj.x) > 1.2 || Math.abs(_proj.y) > 1.2;
      f.el.style.opacity = off ? '0' : String(Math.max(0, 1 - f.t / f.dur));
      if (!off) f.el.style.transform = `translate(${((_proj.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - _proj.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%, -50%) scale(${(1 + f.t * 0.4).toFixed(2)})`;
    }
  }

  // the bottom prompt while you carry someone or ride a head
  function hint() {
    if (carriedBy != null) return { keys: [['Space', 'Jump off']], stay: true };
    if (carrying != null) return { keys: [['Z', 'Drop'], ['X', 'Throw']], stay: true };
    return null;
  }
  // out of the lobby: everyone down, effects gone
  function reset() {
    if (carriedBy != null) release('left');
    pairs.clear(); carrying = null; target = null; seat = null; spare = null; anim.clear(); hits.length = 0;
    for (const f of fx) f.el.remove();
    fx.length = 0;
  }

  return {
    key, update, ride, hint, sync, reset, handlers, unpair,
    get target() { return target; },
    get carrying() { return carrying; },
    get carriedBy() { return carriedBy; },
    partner: () => carrying ?? carriedBy,
    spared: (n) => n === spare && now() < spareUntil,
    pairs,
  };
}
