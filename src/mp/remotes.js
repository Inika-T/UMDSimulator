// Other players in your lobby: the same student model as yours (player.js), driven by the states they stream.
// Each remote is drawn DELAY ms in the past, between two real states (so what you see is where they actually were,
// smoothly); a late packet is bridged by extrapolating up to EXTRAP ms, then holding.
import * as THREE from 'three';
import { vehicleMeshes, DEFAULT_LOOK } from '../player.js';
import { makeCharacter, poseWalk, poseJump, poseBike, poseScooter, poseSkate, poseFlight, poseFall, interpolateKick } from '../student.js';
import { MODES, F, RAG_LEN, TRICK_SHIFT } from './rules.js';

export const DELAY = 110; // ms: covers one lost or late packet at 15 Hz
const EXTRAP = 250, KEEP_MS = 1500, SNAP = 25; // a jump this far between two states is a teleport, not a dash
export const COLORS = ['#e21833', '#ffd200', '#3b7dd8', '#3f9a4c', '#e0782a', '#9a5ac8', '#18a6a6', '#f4f1ea', '#d84a8a', '#8a6a3a'];
export const colorOf = (n) => COLORS[(n - 1) % COLORS.length];
const _q = new THREE.Quaternion(), _c = new THREE.Vector3(), _v = new THREE.Vector3();
const lerpA = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

// Name tags and the action line under them are DOM text (like chat and the HUD), not sprites in the 3D picture: the
// 3D canvas is drawn at a reduced resolution and stretched, which made sprite text soft. Each remote keeps an invisible
// anchor object on its avatar (r.bar over the head, r.actionBar for the keys under it); update() projects the anchor to
// the screen and moves the text there, on whole pixels so it stays sharp.
export const TAG_H = 36; // px: the name tag's height (the chat bubble sits above it; see .ptag in style.css)
function nameBar(name, color, layer, isHint = false) {
  const bar = new THREE.Object3D();
  bar.name = name;
  const el = document.createElement('div');
  el.className = isHint ? 'ptag hint' : 'ptag';
  el.style.borderLeftColor = color;
  el.textContent = name;
  el.hidden = true;
  layer.append(el);
  bar.el = el;
  return bar;
}

function discardBar(bar) {
  bar.removeFromParent();
  bar.el?.remove();
}

// a state array (rules.js) -> object
function parse(a) {
  const s = { t: a[1], x: a[2], y: a[3], z: a[4], f: a[5], mode: MODES[a[6]] || 'walk', speed: a[7], lean: a[8], ps: a[9], heat: a[10], flags: a[11] };
  if (a.length === RAG_LEN) s.rag = { q: [a[12], a[13], a[14], a[15]], cy: a[16], phase: a[17] };
  return s;
}

export function makeRemotes({ scene, now }) {
  const list = new Map(); // n -> remote
  const layer = document.createElement('div'); layer.id = 'tags';
  const view = document.getElementById('view'); if (view) view.after(layer); else document.body.append(layer); // under the HUD

  function add(p) {
    let r = list.get(p.n);
    if (!r) {
      const ch = makeCharacter(), V = vehicleMeshes();
      ch.root.name = 'remote-' + p.n;
      for (const v of Object.values(V)) { v.visible = false; ch.root.add(v); }
      ch.body.add(V.jetpack);
      ch.root.visible = false; // until its first state arrives
      scene.add(ch.root);
      const bubble = document.createElement('div'); bubble.className = 'mp-chat-bubble'; bubble.hidden = true;
      layer.append(bubble);
      r = { n: p.n, ch, V, bubble, buf: [], cur: null, phase: 0, time: 0, bubbleT: 0, px: 0, pz: 0, speed: 0, look: null };
      list.set(p.n, r);
    }
    if (!r.bar || r.name !== p.name) {
      if (r.bar) discardBar(r.bar);
      r.name = p.name; r.color = colorOf(p.n);
      r.bar = nameBar(r.name, r.color, layer);
      r.ch.root.add(r.bar);
    }
    const look = p.look || DEFAULT_LOOK, key = JSON.stringify(look);
    if (key !== r.look) { r.look = key; try { r.ch.applyLook(look); } catch { r.ch.applyLook(DEFAULT_LOOK); } }
    return r;
  }
  function remove(n) {
    const r = list.get(n); if (!r) return;
    discardBar(r.bar);
    if (r.actionBar) discardBar(r.actionBar);
    r.ch.dispose(); scene.remove(r.ch.root); r.bubble.remove(); // (geometry is left to the GC: the wheel-fire pieces are shared with yours)
    list.delete(n);
  }
  function clear() { for (const n of [...list.keys()]) remove(n); }

  // a state from the room: ['s', n, t, x, ...]
  function push(arr) {
    const r = list.get(arr[1]); if (!r) return;
    const s = parse([arr[0], ...arr.slice(2)]);
    const prev = r.buf.at(-1);
    if (prev && s.t <= prev.t) return; // out of order
    if (prev && Math.hypot(s.x - prev.x, s.y - prev.y, s.z - prev.z) > SNAP) s.snap = true;
    r.buf.push(s);
  }

  // where remote r was at server time t
  function sample(r, t) {
    const b = r.buf; if (!b.length) return null;
    while (b.length > 2 && b[1].t < t - KEEP_MS) b.shift();
    if (t <= b[0].t) return b[0];
    for (let i = b.length - 1; i > 0; i--) {
      const a = b[i - 1], c = b[i];
      if (t >= a.t && t < c.t) {
        if (c.snap) return a;
        const k = (t - a.t) / (c.t - a.t);
        const sameTrick = (a.flags >> TRICK_SHIFT) === (c.flags >> TRICK_SHIFT);
        const skating = a.mode === 'skate' && c.mode === 'skate' && !(c.flags >> TRICK_SHIFT);
        const ps = !sameTrick ? c.ps*k : skating ? interpolateKick(a.ps, c.ps, k) : a.ps + (c.ps - a.ps)*k;
        return { ...c, x: a.x + (c.x - a.x) * k, y: a.y + (c.y - a.y) * k, z: a.z + (c.z - a.z) * k, f: lerpA(a.f, c.f, k), lean: a.lean + (c.lean - a.lean) * k, heat: a.heat + (c.heat - a.heat) * k, ps, rag: c.rag && a.rag ? lerpRag(a.rag, c.rag, k) : c.rag };
      }
    }
    // past the newest: carry on at its velocity for a moment, then hold
    const c = b.at(-1), a = b.at(-2);
    if (!a || c.snap || c.rag || c.flags & F.BUS) return c;
    const span = (c.t - a.t) / 1000; if (span <= 0 || span > 0.6) return c;
    const e = Math.min(t - c.t, EXTRAP) / 1000;
    return { ...c, x: c.x + (c.x - a.x) / span * e, y: c.y + (c.y - a.y) / span * e * 0.5, z: c.z + (c.z - a.z) / span * e };
  }
  function lerpRag(a, c, k) {
    _q.set(...a.q).slerp(new THREE.Quaternion(...c.q), k);
    return { q: [_q.x, _q.y, _q.z, _q.w], cy: a.cy + (c.cy - a.cy) * k, phase: c.phase };
  }

  // pose the student and their ride, like player.js does for you
  function pose(r, s, dt) {
    const { ch, V } = r, b = ch.body;
    const moved = Math.hypot(s.x - r.px, s.z - r.pz), realSpeed = dt > 0 ? Math.min(60, moved / dt) : 0;
    const vertical = dt > 0 && r.py != null ? (s.y-r.py)/dt : 0;
    r.py = s.y;
    r.px = s.x; r.pz = s.z; r.speed += (realSpeed - r.speed) * Math.min(1, dt * 8); r.time += dt;
    const ground = !!(s.flags & F.GROUND), mode = s.rag ? 'walk' : s.mode;
    for (const [k, v] of Object.entries(V)) v.visible = k === mode;
    ch.root.position.set(s.x, s.y, s.z); ch.root.rotation.y = s.f;
    if (s.rag) {
      const q = s.rag.q; b.quaternion.set(q[0], q[1], q[2], q[3]);
      _c.set(0, 0.95, 0).applyQuaternion(b.quaternion); b.position.set(-_c.x, s.rag.cy - _c.y, -_c.z);
      r.rise = s.rag.phase === 2 ? Math.min(1,(r.rise || 0)+dt/.6) : 0;
      poseFall(ch,['fly','lie','up'][s.rag.phase],r.time,r.rise);
      return;
    }
    const ps = Math.max(0, Math.min(1, s.ps)), sp = r.speed;
    const walk = () => {
      if (!ground) return poseJump(ch,vertical);
      r.phase += moved / (sp > 3.5 ? 1.7 : 1.25) * Math.PI;
      poseWalk(ch,r.phase,sp,r.time);
    };
    if (mode === 'walk') walk();
    else if (mode === 'scooter') poseScooter(ch,V.scooter,sp,r.time,moved);
    else if (mode === 'bike') {
      r.phase += moved / 2.1 * Math.PI * 2 + ps * dt * 6;
      poseBike(ch, V.bike, r.phase, ps, s.heat, moved);
    } else if (mode === 'skate') poseSkate(ch,ps,s.heat,ground,r.time,V.skate,s.flags >> TRICK_SHIFT,ps);
    else if (mode === 'jetpack') {
      const fly = !ground;
      const thrust = !!(s.flags & F.THRUST), boom = !!(s.flags & F.BOOM);
      if (fly) poseFlight(ch,r.time,s.speed,boom ? 1 : 0,vertical);
      else walk();
      ch.bag.visible = false;
      for (const f of V.jetpack.flames) {
        f.visible = thrust || boom || fly;
        f.scale.y = (thrust ? 1 + Math.random() * 0.5 : 0.4) + (boom ? 2 + Math.random() : 0);
        f.scale.x = f.scale.z = boom ? 1.8 : 1;
      }
    }
    b.rotation.z -= s.lean * .45;
    const fires = V[mode]?.fires;
    if (fires) {
      const show = s.heat > 0.04 && ground;
      for (const f of fires) {
        f.visible = show; if (!show) continue;
        const flick = 0.8 + Math.random() * 0.4, rr = 0.03 + 0.07 * s.heat;
        f.scale.set(rr * flick, rr * flick, (0.25 + 1.8 * s.heat) * flick);
      }
    }
  }

  // every frame: place everyone, then their labels
  function update(dt, camera) {
    const t = now() - DELAY, W = innerWidth, H = innerHeight;
    camera.updateWorldMatrix(true, false); // labels project before the renderer updates the camera
    for (const r of list.values()) {
      const s = sample(r, t);
      if (!s) { r.ch.root.visible = false; r.bubble.hidden = true; r.on = false; r.bar.el.hidden = true; continue; }
      r.cur = s; r.at = t; // (tests compare the drawn spot with where they really were at t)
      const onBus = !!(s.flags & F.BUS);
      const d = camera.position.distanceTo(_v.set(s.x, s.y, s.z));
      r.ch.root.visible = !onBus && d < 400;
      if (r.ch.root.visible) pose(r, s, dt);
      else { r.px = s.x; r.pz = s.z; }
      r.bubbleT -= dt;
      const { bar, bubble, ch } = r;
      bar.visible = !onBus && d <= 320;
      r.on = false;
      if (bar.visible) {
        // Head in avatar-local coordinates, with vertical clearance even during a ragdoll.
        bar.position.copy(ch.head.position).applyQuaternion(ch.body.quaternion).add(ch.body.position);
        bar.position.y += 0.34;
        bar.getWorldPosition(_v).project(camera);
        r.on = _v.z > -1 && _v.z < 1 && Math.abs(_v.x) < 1.2 && Math.abs(_v.y) < 1.2;
        r.sx = snap((_v.x + 1) * W / 2); r.sy = snap((1 - _v.y) * H / 2);
        r.fade = d > 200 ? Math.max(0.35, 1 - (d - 200) / 120) : 1;
      }
      place(bar, r, -TAG_H);
      if (!r.on || r.bubbleT <= 0) { bubble.hidden = true; continue; }
      bubble.hidden = false;
      bubble.style.transform = `translate(${snap(r.sx - bubble.offsetWidth / 2)}px, ${snap(r.sy - TAG_H - 4 - bubble.offsetHeight)}px)`;
      bubble.style.opacity = r.fade;
    }
  }
  // a CSS length rounded to a whole DEVICE pixel (on a 125% or 200% screen a whole CSS pixel is not one)
  const snap = (v) => Math.round(v * (globalThis.devicePixelRatio || 1)) / (globalThis.devicePixelRatio || 1);
  // put a label's text on whole screen pixels (a half pixel makes text soft): dy is its top edge relative to the anchor
  function place(bar, r, dy) {
    const el = bar.el, show = !!bar.visible && r.on === true;
    el.hidden = !show;
    if (!show) return;
    if (!bar.wpx) bar.wpx = el.offsetWidth;
    el.style.transform = `translate(${snap(r.sx - bar.wpx / 2)}px, ${snap(r.sy + dy)}px)`;
    el.style.opacity = r.fade;
  }
  // the keys you can press on the player in front of you, under their name tag
  function setActions(r, text) {
    if (!text) {
      if (r.actionBar) { r.actionBar.visible = false; r.actionBar.el.hidden = true; }
      return;
    }
    if (r.actionBar?.name !== text) {
      if (r.actionBar) discardBar(r.actionBar);
      r.actionBar = nameBar(text, r.color, layer, true);
      r.ch.root.add(r.actionBar);
    }
    r.actionBar.visible = r.bar.visible;
    place(r.actionBar, r, 0);
  }
  function say(n, text) {
    const r = list.get(n); if (!r) return;
    r.bubble.textContent = text; r.bubbleT = 6 + text.length / 20;
  }
  // Remotes within reach of the player, including their elevation inside buildings.
  function near(x, y, z, rad, out = []) {
    out.length = 0;
    for (const r of list.values()) {
      const s = r.cur; if (!s || !r.ch.root.visible) continue;
      const d = Math.hypot(s.x - x, s.y - y, s.z - z);
      if (d < rad) out.push({ n: r.n, name: r.name, x: s.x, y: s.y, z: s.z, d, mode: s.mode, rag: !!s.rag });
    }
    return out.sort((a, b) => a.d - b.d);
  }
  // for the maps
  function dots() {
    const out = [];
    for (const r of list.values()) if (r.cur && !(r.cur.flags & F.BUS)) out.push({ n: r.n, name: r.name, x: r.cur.x, z: r.cur.z, f: r.cur.f, color: r.color });
    return out;
  }
  // tests: how far the drawn position is from a state at server time t
  return { add, remove, clear, push, update, setActions, say, near, dots, list, layer, sample: (n, t) => { const r = list.get(n); return r ? sample(r, t) : null; } };
}
