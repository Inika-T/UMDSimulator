// The gold "!" over each quest destination, and the flyer-team speech bubble. Page text, like the player name tags in
// mp/remotes.js, not sprites in the 3D picture: that picture is drawn at a reduced resolution and stretched, which made
// sprite lettering soft. update() (a few times a second) says what to mark; frame() (every frame) projects each spot to
// the screen and puts the text there on whole device pixels. Like the old sprites they show through walls.
import * as THREE from 'three';

const _v = new THREE.Vector3();
const snap = (v) => Math.round(v * (globalThis.devicePixelRatio || 1)) / (globalThis.devicePixelRatio || 1);
const NEAR = 0.85, FAR_K = 0.065, SHOW = 45; // a mark is 0.85 m tall up close and a fixed look beyond 13 m, shown within 45 m

export function makeQuestMarkers() {
  const layer = document.createElement('div'); layer.id = 'qmarks';
  const view = document.getElementById('view'); if (view) view.after(layer); else document.body.append(layer);
  const marks = []; // { el, x, y, z, size, on }
  let used = 0;
  const bubble = document.createElement('div'); bubble.className = 'qbubble'; bubble.hidden = true; layer.append(bubble);
  let call = null, bubbleText = '';

  function update(targets, player, flyer) {
    used = 0;
    for (const t of targets) {
      const d = Math.hypot(t.x - player.x, t.y - player.y, t.z - player.z);
      if (d > SHOW) continue;
      if (used === marks.length) {
        const el = document.createElement('div'); el.className = 'qmark'; el.textContent = '!'; el.hidden = true; layer.append(el);
        marks.push({ el, x: 0, y: 0, z: 0, size: 1 });
      }
      const m = marks[used++], size = Math.max(NEAR, d * FAR_K);
      m.x = t.x; m.y = t.y + 2.4 + size / 2; m.z = t.z; m.size = size;
    }
    const p = flyer?.position;
    const distance = p ? Math.hypot(p.x - player.x, p.y - player.y, p.z - player.z) : Infinity;
    if (distance < 25) {
      call = { x: p.x, y: p.y, z: p.z, scale: Math.max(1, distance / 9) };
      if (bubbleText !== flyer.text) { bubbleText = flyer.text; bubble.textContent = flyer.text; }
    } else call = null;
  }

  // every frame: where each mark and the bubble are on the screen
  function frame(camera) {
    const W = innerWidth, H = innerHeight, k = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    camera.updateWorldMatrix(true, false);
    for (let i = 0; i < marks.length; i++) {
      const m = marks[i], el = m.el;
      if (i >= used) { el.hidden = true; continue; }
      _v.set(m.x, m.y, m.z); const d = camera.position.distanceTo(_v); _v.project(camera);
      const on = _v.z > -1 && _v.z < 1 && Math.abs(_v.x) < 1.1 && Math.abs(_v.y) < 1.1;
      el.hidden = !on; if (!on) continue;
      const px = Math.round(m.size * k / d); // the world height of the mark, in screen pixels (whole, so the glyph is crisp)
      el.style.fontSize = px + 'px';
      el.style.transform = `translate(${snap((_v.x + 1) * W / 2)}px, ${snap((1 - _v.y) * H / 2)}px) translate(-50%, -50%)`;
    }
    if (!call) { bubble.hidden = true; return; }
    _v.set(call.x, call.y + 2 + 0.4 * call.scale, call.z); _v.project(camera);
    const on = _v.z > -1 && _v.z < 1 && Math.abs(_v.x) < 1.2 && Math.abs(_v.y) < 1.2;
    bubble.hidden = !on; if (!on) return;
    bubble.style.transform = `translate(${snap((_v.x + 1) * W / 2 - bubble.offsetWidth / 2)}px, ${snap((1 - _v.y) * H / 2 - bubble.offsetHeight)}px)`;
  }
  // main.js shows them only while playing
  const group = { set visible(v) { layer.hidden = !v; }, get visible() { return !layer.hidden; } };
  return { group, update, frame, layer };
}
