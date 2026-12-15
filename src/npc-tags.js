// Name tags over named NPCs (James, Leeann, the cameo friends): page text, like the player tags in mp/remotes.js, so
// they stay sharp however the 3D picture is scaled. Each tag has an invisible anchor on the NPC; every frame the
// anchor is projected to the screen and the text moved there on whole device pixels.
import * as THREE from 'three';

const SHOW = 14; // m: farther than this the tag is left off (it can't tell when a wall is in the way)
const _v = new THREE.Vector3();
const snap = (v) => Math.round(v * (globalThis.devicePixelRatio || 1)) / (globalThis.devicePixelRatio || 1);

function visibleInWorld(anchor) {
  for (let node = anchor; node; node = node.parent) {
    if (!node.visible) return false;
  }
  return true;
}

export function makeNpcTags() {
  const layer = document.createElement('div'); layer.id = 'npctags';
  const view = document.getElementById('view'); if (view) view.after(layer); else document.body.append(layer);
  const list = [];
  // put a tag over `root` (a Group standing on the ground), y metres up
  function add(root, text, y = 1.95) {
    const anchor = new THREE.Object3D(); anchor.position.y = y; root.add(anchor);
    const el = document.createElement('div'); el.className = 'ptag npc'; el.textContent = text; el.hidden = true;
    layer.append(el);
    list.push({ anchor, el, w: 0 });
  }
  function update(camera, show = true) {
    layer.hidden = !show;
    if (!show) return;
    camera.updateWorldMatrix(true, false);
    for (const t of list) {
      if (!visibleInWorld(t.anchor)) { t.el.hidden = true; continue; }
      t.anchor.getWorldPosition(_v);
      const d = camera.position.distanceTo(_v);
      _v.project(camera);
      const on = d < SHOW && _v.z > -1 && _v.z < 1 && Math.abs(_v.x) < 1.1 && Math.abs(_v.y) < 1.1;
      t.el.hidden = !on;
      if (!on) continue;
      if (!t.w) t.w = t.el.offsetWidth;
      t.el.style.transform = `translate(${snap((_v.x + 1) * innerWidth / 2 - t.w / 2)}px, ${snap((1 - _v.y) * innerHeight / 2 - 24)}px)`;
      t.el.style.opacity = d > 8 ? Math.max(0.3, 1 - (d - 8) / 6) : 1;
    }
  }
  return { add, update, layer };
}
