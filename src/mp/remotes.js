// Other players in your lobby: the same student model as yours (player.js), driven by the states they stream.
// Each remote is drawn DELAY ms in the past, between two real states (so what you see is where they actually were,
// smoothly); a late packet is bridged by extrapolating up to EXTRAP ms, then holding. Name tags and chat bubbles are
// small DOM labels over their heads.
import * as THREE from 'three';
import { makeCharacter, vehicleMeshes, DEFAULT_LOOK } from '../player.js';
import { MODES, F, STATE_LEN } from './rules.js';

export const DELAY = 110; // ms: covers one lost or late packet at 15 Hz
const EXTRAP = 250, KEEP_MS = 1500, SNAP = 25; // a jump this far between two states is a teleport, not a dash
export const COLORS = ['#e21833', '#ffd200', '#3b7dd8', '#3f9a4c', '#e0782a', '#9a5ac8', '#18a6a6', '#f4f1ea', '#d84a8a', '#8a6a3a'];
export const colorOf = (n) => COLORS[(n - 1) % COLORS.length];
const UP = new THREE.Quaternion(), _q = new THREE.Quaternion(), _c = new THREE.Vector3(), _v = new THREE.Vector3();
const lerpA = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

// a state array (rules.js) -> object
function parse(a) {
  const s = { t: a[1], x: a[2], y: a[3], z: a[4], f: a[5], mode: MODES[a[6]] || 'walk', speed: a[7], lean: a[8], ps: a[9], heat: a[10], flags: a[11] };
  if (a.length > STATE_LEN) s.rag = { q: [a[12], a[13], a[14], a[15]], cy: a[16], phase: a[17] };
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
      const tag = document.createElement('div'); tag.className = 'tag';
      tag.innerHTML = '<b></b><span class="bubble" hidden></span>';
      const acts = document.createElement('span'); acts.className = 'acts'; acts.hidden = true; tag.prepend(acts); // the keys for X K Z G (column-reverse: under the name)
      layer.append(tag);
      r = { n: p.n, ch, V, tag, acts, buf: [], cur: null, phase: 0, time: 0, bubbleT: 0, px: 0, pz: 0, speed: 0, look: null };
      list.set(p.n, r);
    }
    r.name = p.name; r.color = colorOf(p.n);
    r.tag.querySelector('b').textContent = p.name;
    r.tag.style.setProperty('--c', r.color);
    const look = p.look || DEFAULT_LOOK, key = JSON.stringify(look);
    if (key !== r.look) { r.look = key; try { r.ch.applyLook(look); } catch { r.ch.applyLook(DEFAULT_LOOK); } }
    return r;
  }
  function remove(n) {
    const r = list.get(n); if (!r) return;
    scene.remove(r.ch.root); r.tag.remove(); // (geometry is left to the GC: the wheel-fire pieces are shared with yours)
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
        return { ...c, x: a.x + (c.x - a.x) * k, y: a.y + (c.y - a.y) * k, z: a.z + (c.z - a.z) * k, f: lerpA(a.f, c.f, k), lean: a.lean + (c.lean - a.lean) * k, heat: a.heat + (c.heat - a.heat) * k, ps: a.ps + (c.ps - a.ps) * k, rag: c.rag && a.rag ? lerpRag(a.rag, c.rag, k) : c.rag };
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
    const { ch, V } = r, b = ch.body, L = ch.legL.rotation, R = ch.legR.rotation, AL = ch.armL.rotation, AR = ch.armR.rotation;
    const moved = Math.hypot(s.x - r.px, s.z - r.pz), realSpeed = dt > 0 ? Math.min(60, moved / dt) : 0;
    r.px = s.x; r.pz = s.z; r.speed += (realSpeed - r.speed) * Math.min(1, dt * 8); r.time += dt;
    const ground = !!(s.flags & F.GROUND), mode = s.rag ? 'walk' : s.mode;
    for (const [k, v] of Object.entries(V)) v.visible = k === mode;
    ch.root.position.set(s.x, s.y, s.z); ch.root.rotation.y = s.f;
    if (s.rag) {
      const q = s.rag.q; b.quaternion.set(q[0], q[1], q[2], q[3]);
      _c.set(0, 0.95, 0).applyQuaternion(b.quaternion); b.position.set(-_c.x, s.rag.cy - _c.y, -_c.z);
      const T = r.time * 15, flail = s.rag.phase === 0 ? 1 : 0;
      L.set(-0.3 + Math.sin(T) * 0.9 * flail, 0, -0.15); R.set(-0.3 - Math.sin(T + 1) * 0.9 * flail, 0, 0.15);
      AL.set(-1.2 + Math.sin(T * 1.3) * flail, 0, -0.9); AR.set(-1.2 - Math.sin(T * 1.1) * flail, 0, 0.9);
      if (s.rag.phase === 1) { L.set(-0.1, 0, -0.3); R.set(-0.1, 0, 0.3); AL.set(-0.2, 0, -1.4); AR.set(-0.2, 0, 1.4); }
      else if (s.rag.phase === 2) { L.set(0, 0, 0); R.set(0, 0, 0); AL.set(0, 0, 0.08); AR.set(0, 0, -0.08); }
      return;
    }
    b.quaternion.copy(UP); b.position.set(0, 0, 0); b.rotation.set(0, 0, -s.lean * 0.6);
    AL.set(0, 0, 0.08); AR.set(0, 0, -0.08); L.set(0, 0, 0); R.set(0, 0, 0);
    const ps = Math.max(0, Math.min(1, s.ps)), sp = r.speed;
    const walk = () => {
      const stride = sp > 3.5 ? 1.7 : 1.25;
      if (ground) r.phase += moved / stride * Math.PI;
      const amp = Math.min(1, sp / 2.3) * (sp > 3.5 ? 0.95 : 0.6), w = Math.sin(r.phase);
      if (ground) { L.x = w * amp; R.x = -w * amp; AL.x = -w * amp * 0.8; AR.x = w * amp * 0.8; b.position.y = Math.abs(Math.cos(r.phase)) * 0.05 * amp; b.rotation.x = sp > 3.5 ? 0.12 + Math.min(0.16, (sp - 5.4) * 0.035) : 0.03; }
      else { L.x = 0.5; R.x = -0.3; AL.x = -0.8; AR.x = -0.6; AL.z = 0.5; AR.z = -0.5; }
    };
    if (mode === 'walk') walk();
    else if (mode === 'scooter') { b.position.y = 0.15; L.x = -0.05; R.x = 0.25; AL.x = -1.1; AR.x = -1.1; AL.z = 0.1; AR.z = -0.1; }
    else if (mode === 'bike') {
      r.phase += moved / 2.1 * Math.PI * 2 + ps * dt * 6;
      b.position.y = 0.05 + ps * 0.1; b.rotation.x = 0.35 + ps * 0.12 + s.heat * 0.12;
      L.x = -1.2 + Math.sin(r.phase) * 0.45; R.x = -1.2 - Math.sin(r.phase) * 0.45; AL.x = -1.25; AR.x = -1.25;
      for (const w of V.bike.wheels) w.rotation.x += moved / 0.34;
    } else if (mode === 'skate') {
      b.position.y = 0.12 - ps * 0.1; b.rotation.x = 0.06 + ps * 0.22 + s.heat * 0.18;
      L.x = -0.3 * ps; R.x = 0.85 * ps - 0.05; AL.set(-0.25 * ps, 0, -0.2); AR.set(0.25 * ps, 0, 0.2);
      if (!ground) { L.x = -0.4; R.x = -0.4; b.position.y = 0.05; }
    } else if (mode === 'jetpack') {
      const fly = !ground;
      if (fly) { L.x = 0.15; R.x = 0.05; AL.z = 0.35; AR.z = -0.35; b.rotation.x = Math.min(0.8, s.speed * 0.04); } else walk();
      const thrust = !!(s.flags & F.THRUST), boom = !!(s.flags & F.BOOM);
      for (const f of V.jetpack.flames) {
        f.visible = thrust || boom || fly;
        f.scale.y = (thrust ? 1 + Math.random() * 0.5 : 0.4) + (boom ? 2 + Math.random() : 0);
        f.scale.x = f.scale.z = boom ? 1.8 : 1;
      }
    }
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
    for (const r of list.values()) {
      const s = sample(r, t);
      if (!s) { r.ch.root.visible = false; r.tag.hidden = true; continue; }
      r.cur = s; r.at = t; // (tests compare the drawn spot with where they really were at t)
      const onBus = !!(s.flags & F.BUS);
      const d = camera.position.distanceTo(_v.set(s.x, s.y, s.z));
      r.ch.root.visible = !onBus && d < 400;
      if (r.ch.root.visible) pose(r, s, dt);
      else { r.px = s.x; r.pz = s.z; }
      // the label: over their head, smaller with distance
      r.bubbleT -= dt;
      const bubble = r.tag.lastChild;
      if (r.bubbleT <= 0 && !bubble.hidden) bubble.hidden = true;
      _v.set(s.x, s.y + (s.rag ? 1.2 : 2.15), s.z).project(camera);
      if (onBus || d > 320 || _v.z > 1 || _v.x < -1.2 || _v.x > 1.2 || _v.y < -1.2 || _v.y > 1.2) { r.tag.hidden = true; continue; }
      r.tag.hidden = false;
      const k = Math.max(0.55, Math.min(1, 30 / Math.max(1, d)));
      r.tag.style.transform = `translate(${((_v.x + 1) / 2 * W).toFixed(1)}px, ${((1 - _v.y) / 2 * H).toFixed(1)}px) translate(-50%, -100%) scale(${k.toFixed(3)})`;
      r.tag.style.opacity = d > 200 ? String(Math.max(0.35, 1 - (d - 200) / 120)) : '';
    }
  }
  function say(n, text) {
    const r = list.get(n); if (!r) return;
    const b = r.tag.lastChild; b.textContent = text; b.hidden = false; r.bubbleT = 6 + text.length / 20;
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
  return { add, remove, clear, push, update, say, near, dots, list, layer, sample: (n, t) => { const r = list.get(n); return r ? sample(r, t) : null; } };
}
