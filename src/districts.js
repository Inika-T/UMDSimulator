import * as THREE from 'three';
import { litMaterial } from './gfx.js';
import { Kit, kitMaterial } from './kit.js';
import { basic, facade } from './models.js';

// Specs also place doors and colliders. Run that logic immediately, but save
// the primitive calls for the source server or a missing production model.
export class DeferredKit extends Kit {
  record(method, args) {
    this.parts.push({ method, args, decode: this.decodeColor });
    return this;
  }
  box(...a) { return this.record('box', a); }
  cyl(...a) { return this.record('cyl', a); }
  sphere(...a) { return this.record('sphere', a); }
  cone(...a) { return this.record('cone', a); }
  add(...a) { return this.record('add', a); }
  *build() {
    const large = new Kit(), fine = [], size = new THREE.Vector3();
    let i = 0;
    for (const item of this.parts) {
      if (item.method) {
        large.decodeColor = item.decode;
        large[item.method](...item.args);
      } else large.parts.push(item); // custom, already-transformed geometry
      const part = large.parts.at(-1);
      part.computeBoundingBox();
      part.boundingBox.getSize(size);
      if (Math.max(size.x, size.y, size.z) < 1) fine.push(large.parts.pop()); // under 5 px past FULL
      if (++i % 32 === 0) yield;
    }
    const middle = large.parts.reduce((n, p) => n + p.attributes.position.count, 0);
    large.parts.push(...fine);
    return { geometry: large.mesh('detail').geometry, middle };
  }
}

export function unpack(buffer, layout, count) {
  const geometry = new THREE.BufferGeometry();
  let offset = 0;
  for (const [key, width] of Object.entries(layout)) {
    geometry.setAttribute(key, new THREE.BufferAttribute(new Float32Array(buffer, offset, count * width), width));
    offset += count * width * 4;
  }
  if (offset !== buffer.byteLength) throw Error('Incorrect vertex layout');
  return geometry;
}

// Low-poly silhouettes remain behind a pending request. Windows are procedural,
// fading into plain walls at skyline distances. Detailed shells replace them atomically.
function skylineMaterial() {
  return litMaterial({
    fPre: `
      float u = dot(vWorld.xz, vec2(n.z, -n.x));
      vec2 cell = abs(fract(vec2(u, vWorld.y) / 3.8) - 0.5);
      float windows = step(cell.x, 0.18) * step(cell.y, 0.23)
        * (1.0 - smoothstep(800.0, 1000.0, distance(cameraPosition, vWorld)));
      vec3 wall = mix(vInst, vec3(0.07, 0.10, 0.13), windows * 0.65);`,
    albedo: 'mix(wall, vec3(0.21, 0.20, 0.19), step(0.5, n.y))',
  });
}

// Detail kits keep their old reach (55% of the building view distance), so steeples
// and cupolas stay on the skyline. Ordinary shells give way to boxes past 400 m.
const SHELL = 400, FULL = 220;
export function districts(group, material, jobs, manifest, bake) {
  const cells = [], stats = { loads: 0, hits: 0, fallbacks: 0, evicted: 0 };
  let pending = 0, queue = [], last, ahead, dirty = true, skyline = null, shown = '';
  function add(key, bounds, build, instances) {
    const info = manifest?.[key], detail = !instances;
    if (bake) { bake(key, build(), detail); return; }
    const c = { key, bounds: info?.bounds || bounds, detail, build, info, mesh: null, proxied: false };
    if (instances) {
      c.mats = new Float32Array(instances.length * 16); c.cols = new Float32Array(instances.length * 3);
      instances.forEach(({ matrix, color }, i) => { matrix.toArray(c.mats, i * 16); color.toArray(c.cols, i * 3); });
    }
    cells.push(c);
  }
  // Every distant box shares one draw. Rewrite the compact list only when the set of cells changes.
  function boxes(list) {
    if (!skyline) {
      const n = Math.max(1, cells.reduce((s, c) => s + (c.mats ? c.mats.length / 16 : 0), 0));
      skyline = new THREE.InstancedMesh(new THREE.BoxGeometry(), skylineMaterial(), n);
      skyline.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
      skyline.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      skyline.frustumCulled = false; skyline.count = 0; skyline.name = 'skyline';
      group.add(skyline);
    }
    const key = list.map(c => c.key).join();
    if (key === shown) return;
    shown = key;
    let n = 0;
    for (const c of list) { skyline.instanceMatrix.array.set(c.mats, n * 16); skyline.instanceColor.array.set(c.cols, n * 3); n += c.mats.length / 16; }
    skyline.count = n;
    for (const a of [skyline.instanceMatrix, skyline.instanceColor]) {
      a.clearUpdateRanges();
      if (n) { a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
    }
  }
  function install(c, { geometry, middle }) {
    c.middle = middle;
    const mesh = c.mesh = new THREE.Mesh(geometry, c.detail ? kitMaterial() : material);
    mesh.name = (c.detail ? 'bkit ' : 'bchunk ') + c.key;
    mesh.visible = false;
    mesh.receiveShadow = true;
    group.add(mesh);
    c.task = null; dirty = true;
  }
  function load(c) {
    const { file, bytes, count, middle } = c.info;
    const url = new URL('data/' + file, document.baseURI).href;
    c.pending = true; pending++; stats.loads++;
    jobs.model({ url, bytes, key: c.key }).then(({ buffer, cached }) => {
      if (cached) stats.hits++;
      if (c.wanted) install(c, { geometry: unpack(buffer, c.detail ? basic : facade, count), middle });
    }).catch(() => {
      stats.fallbacks++;
      c.info = null; // use the original builder on subsequent visits to this cell
    }).finally(() => { pending--; c.pending = false; dirty = true; pump(); });
  }
  // No backlog of network requests from old flyover stops. Local fallback
  // generators are advanced only by update(), under a per-frame time budget.
  function pump() {
    for (const c of queue) {
      if (pending >= 4) break;
      if (c.info && !c.pending && !c.mesh) load(c);
    }
  }
  const gap = ([l,t,r,b], x, z) => Math.hypot(Math.max(l-x,x-r,0), Math.max(t-z,z-b,0));
  function update(x, z, range, next, budget = 2) {
    if (dirty || !last || last.range !== range || Math.hypot(x-last.x,z-last.z) > 8 || next !== ahead) {
      last = { x, z, range }; ahead = next; dirty = false; queue = [];
      const proxied = [];
      for (const c of cells) {
        const d = gap(c.bounds, x, z), predicted = next ? gap(c.bounds, ...next) : Infinity, soon = Math.min(d, predicted);
        const reach = c.detail ? Math.max(SHELL, range * 0.55) : SHELL;
        c.priority = Math.min(d, predicted + 150);
        c.wanted = soon < reach + 60;
        if (!c.wanted) c.task = null;
        if (c.mesh && soon > reach + 220) {
          group.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh = null; stats.evicted++;
        }
        if (c.mesh) {
          c.mesh.visible = d <= reach + (c.mesh.visible ? 30 : 0);
          c.mesh.castShadow = d < 160;
          if (c.detail) {
            c.full = d < FULL + (c.full ? 20 : 0);
            c.mesh.geometry.setDrawRange(0, c.full ? Infinity : c.middle);
          }
        } else if (c.wanted) queue.push(c);
        c.proxied = !!c.mats && !c.mesh?.visible && d < range + (c.proxied ? 50 : 0);
        if (c.proxied) proxied.push(c);
      }
      boxes(proxied);
      queue.sort((a,b) => a.priority - b.priority);
      pump();
    }
    const until = performance.now() + budget;
    for (const c of queue) {
      if (c.info || c.pending || c.mesh) continue;
      c.task ??= c.build();
      while (performance.now() < until) {
        const result = c.task.next();
        if (result.done) { install(c, result.value); break; }
      }
      if (performance.now() >= until) break;
    }
  }
  return { add, update, stats, cells, get waiting() { return queue.length; } };
}
