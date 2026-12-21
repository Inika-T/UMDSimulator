// Interiors: rooms you walk into through a building's door (E at the door, E at the exit door to leave).
//
// A room is not carved out of its building. It is built high above it (same x and z, so the minimap still shows you
// inside the building) and only drawn while you are in it. Its floor is a walkable surface, its volume a collision
// "hollow" (ceiling + camera stay inside), and its walls and furniture are plain rectangles the player is pushed out
// of here, so nothing is added to the campus collision grid at ground level.
//
// Room coordinates: u runs across (west to east), v runs in from the entrance wall (north to south), metres.
// The entrance/exit door is in the middle of the v = 0 wall.
import * as THREE from 'three';
import { Kit, signMaterial } from './kit.js';
import { litMaterial } from './gfx.js';
import { avatar } from './friends.js';
import { ROOMS } from './rooms.js';

export const ROOM_Y = 400; // floor height of every room, far above the roofs and the jetpack's reach
const PR = 0.36; // the player's radius against walls and furniture

let _inMat = null, _glass = null;
const inMat = () => (_inMat ||= litMaterial({ vertexColors: true, unlit: true, noShadow: true,
  albedo: 'vCol * (0.84 + 0.16 * max(n.y, 0.0) + 0.05 * n.x - 0.03 * n.z) * (0.97 + 0.05 * noiseT(vWorld.xz * 3.0))' }));
const glassMat = () => (_glass ||= new THREE.MeshBasicMaterial({ color: 0xbfd6e2, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }));

// what is known about a room before it is built
function planRoom(def, cx, cz, door) {
  const y0 = ROOM_Y + (def.elevation || 0), X = (u) => cx + u, Z = (v) => cz - def.d / 2 + v;
  return { key: def.key, name: def.name, def, door, y0, X, Z, cx, cz, start: { x: X(def.entryU || 0), z: Z(2.6) }, built: false };
}
function buildRoom(room, scene, col) {
  const { def, cx, cz, y0, X, Z } = room, { w, d, h = 4, entryU = 0 } = def;
  const k = new Kit(), group = new THREE.Group();
  group.name = 'room ' + def.key; group.visible = false;
  const blocks = [], partitions = [], spots = [], glass = [];
  const R = {
    key: def.key, name: def.short || def.name, w, d, h, y0, X, Z, group,
    // a box: su wide (across), sy tall, sv deep, centred on (u, v), its bottom at height y above the floor
    box(su, sy, sv, hex, u, y, v, ry = 0) { k.box(su, sy, sv, hex, X(u), y0 + y + sy / 2, Z(v), ry); return R; },
    cyl(r, sy, hex, u, y, v, seg = 12) { k.cyl(r, r, sy, seg, hex, X(u), y0 + y + sy / 2, Z(v)); return R; },
    // something you cannot walk through (rectangle u0..u1, v0..v1)
    block(u0, v0, u1, v1) { blocks.push([Math.min(u0, u1), Math.min(v0, v1), Math.max(u0, u1), Math.max(v0, v1)]); return R; },
    // a solid box that also blocks
    solid(su, sy, sv, hex, u, v, y = 0) { R.box(su, sy, sv, hex, u, y, v); return R.block(u - su / 2, v - sv / 2, u + su / 2, v + sv / 2); },
    // a full-height partition from (u0,v0) to (u1,v1) (axis-aligned), t thick
    wall(u0, v0, u1, v1, hex = def.wall, t = 0.2, top = h) {
      const su = Math.abs(u1 - u0) + t, sv = Math.abs(v1 - v0) + t;
      return R.solid(su, top, sv, hex, (u0 + u1) / 2, (v0 + v1) / 2);
    },
    // A faceted classroom or auditorium wall. Keep the collision on the same line as the mesh.
    partition(u0, v0, u1, v1, hex = def.wall, top = h) {
      const du = u1 - u0, dv = v1 - v0, length = Math.hypot(du, dv);
      R.box(length, top, 0.2, hex, (u0 + u1) / 2, 0, (v0 + v1) / 2, -Math.atan2(dv, du));
      partitions.push({ u0, v0, du, dv, length });
      return R;
    },
    // a glass partition (see-through, still solid) with a slim frame
    glassWall(u0, v0, u1, v1, top = 3) {
      const su = Math.abs(u1 - u0), sv = Math.abs(v1 - v0), g = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(su, sv), top), glassMat());
      g.position.set(X((u0 + u1) / 2), y0 + top / 2, Z((v0 + v1) / 2)); if (sv > su) g.rotation.y = Math.PI / 2;
      g.renderOrder = 3; glass.push(g);
      R.box(su + 0.08, 0.08, sv + 0.08, '#4a4f55', (u0 + u1) / 2, top, (v0 + v1) / 2).box(su + 0.08, 0.1, sv + 0.08, '#4a4f55', (u0 + u1) / 2, 0, (v0 + v1) / 2);
      return R.block(u0 - 0.08, v0 - 0.08, u1 + 0.08, v1 + 0.08);
    },
    // text on a wall or a sign board. face: 'S' reads from the south (v+), 'N', 'E', 'W'
    sign(text, u, y, v, face = 'S', wid = 3, hgt = 0.5, opts = {}) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(wid, hgt), signMaterial(text, { bg: '#f4f0e8', fg: '#2a2a2a', font: '700 72px Georgia, serif', unlit: true, w: 1024, h: Math.max(64, Math.round(1024 * hgt / wid)), ...opts }));
      m.position.set(X(u), y0 + y, Z(v)); m.rotation.y = { S: 0, N: Math.PI, E: Math.PI / 2, W: -Math.PI / 2 }[face]; m.name = 'room-sign';
      group.add(m); return R;
    },
    // a person standing (or sitting: lowered into a chair) at (u,v), turned to face (fu,fv)
    // Ambient students draw from the campus wardrobe. Named people keep their outfits.
    person(u, v, fu, fv, i = 0, sit = false) {
      const seat = sit ? 0.32 : 0, m = avatar(typeof i === 'object' ? i : null, seat);
      m.position.set(X(u), y0 - seat, Z(v)); m.rotation.y = Math.atan2(fu - u, fv - v); group.add(m);
      if (!sit) R.block(u - 0.25, v - 0.25, u + 0.25, v + 0.25);
      return m;
    },
    spot(u, v, label, use, r = 2.2, more = {}) { const s = { x: X(u), z: Z(v), u, v, r, label, use, ...more }; spots.push(s); return s; },
    // furniture
    table(u, v, su = 1.6, sv = 0.9, hex = '#b08a5a', top = 0.74) {
      R.box(su, 0.06, sv, hex, u, top, v);
      for (const a of [-1, 1]) for (const b of [-1, 1]) R.box(0.07, top, 0.07, '#4a4f55', u + a * (su / 2 - 0.1), 0, v + b * (sv / 2 - 0.1));
      return R.block(u - su / 2, v - sv / 2, u + su / 2, v + sv / 2);
    },
    chair(u, v, face = 'S', hex = '#3b4652') {
      const [bu, bv] = { S: [0, -0.2], N: [0, 0.2], E: [-0.2, 0], W: [0.2, 0] }[face];
      R.box(0.44, 0.06, 0.44, hex, u, 0.44, v); R.box(bu ? 0.06 : 0.44, 0.46, bv ? 0.06 : 0.44, hex, u + bu, 0.5, v + bv);
      for (const a of [-1, 1]) for (const b of [-1, 1]) R.box(0.04, 0.44, 0.04, '#2c3036', u + a * 0.18, 0, v + b * 0.18);
      return R;
    },
    counter(u, v, su, sv, hex = '#6b4a2e', topHex = '#e9e3d7', top = 1.05) { R.box(su, top - 0.05, sv, hex, u, 0, v); R.box(su + 0.1, 0.05, sv + 0.1, topHex, u, top - 0.05, v); return R.block(u - su / 2, v - sv / 2, u + su / 2, v + sv / 2); },
    plant(u, v) { R.cyl(0.28, 0.5, '#8a8f95', u, 0, v); k.sphere(0.5, '#3f6a38', X(u), y0 + 1.05, Z(v), 1, 1.25, 1); return R.block(u - 0.3, v - 0.3, u + 0.3, v + 0.3); },
    rug(u, v, su, sv, hex) { return R.box(su, 0.02, sv, hex, u, 0.005, v); },
  };

  // ---- shell: floor, ceiling, four walls, the door you came in by, ceiling lights
  const T = 0.3;
  R.box(w + 2 * T, 0.3, d + 2 * T, def.floor || '#b9ad9a', 0, -0.3, d / 2);
  R.box(w + 2 * T, 0.2, d + 2 * T, def.ceiling || '#efece6', 0, h, d / 2);
  R.box(w + 2 * T, h, T, def.wall, 0, 0, -T / 2).box(w + 2 * T, h, T, def.wall, 0, 0, d + T / 2);
  R.box(T, h, d, def.wall, -w / 2 - T / 2, 0, d / 2).box(T, h, d, def.wall, w / 2 + T / 2, 0, d / 2);
  if (def.base) { // a skirting board around the room
    R.box(w, 0.14, 0.04, def.base, 0, 0, 0.02).box(w, 0.14, 0.04, def.base, 0, 0, d - 0.02);
    R.box(0.04, 0.14, d, def.base, -w / 2 + 0.02, 0, d / 2).box(0.04, 0.14, d, def.base, w / 2 - 0.02, 0, d / 2);
  }
  // exit: a double glass door in the entrance wall, daylight behind it
  R.box(2.6, 2.9, 0.06, '#dfeaf0', entryU, 0, 0.04).box(0.08, 2.9, 0.08, '#30353a', entryU, 0, 0.08);
  for (const s of [-1, 1]) R.box(0.14, 3.0, 0.12, '#30353a', entryU + s * 1.33, 0, 0.07).box(0.05, 0.3, 0.06, '#c9ccd0', entryU + s * 0.25, 1.0, 0.12);
  R.box(2.8, 0.14, 0.12, '#30353a', entryU, 2.9, 0.07);
  R.sign('EXIT', entryU, 3.3, 0.06, 'S', 0.9, 0.3, { bg: '#1d6b3a', fg: '#ffffff', font: '700 90px Arial, sans-serif' });
  R.rug(entryU, 1.1, 2.6, 1.6, '#4a4f55');
  for (let u = -w / 2 + 2.5; u < w / 2 - 1; u += 5) for (let v = 2.5; v < d - 1; v += 5) R.box(1.3, 0.04, 1.3, '#fffdf3', u, h - 0.045, v);
  R.exit = R.spot(entryU, 1.0, `Leave ${def.short || def.name}`, null, 2.0, { exit: true });

  def.build(R);

  const mesh = k.mesh('room-' + def.key, false); mesh.material = inMat(); mesh.receiveShadow = false;
  group.add(mesh, ...glass);
  scene.add(group);

  const inBox = (x, z, m = 0) => x > X(-w / 2) - m && x < X(w / 2) + m && z > Z(0) - m && z < Z(d) + m;
  col.addSurface({ bb: [X(-w / 2) - 1, Z(0) - 1, X(w / 2) + 1, Z(d) + 1], at: () => y0 });
  col.addHollow({ y0, y1: y0 + h, contains: (x, z) => inBox(x, z) });
  // keep the player inside the walls and out of the furniture
  function clamp(p) {
    let u = p.x - cx, v = p.z - (cz - d / 2);
    for (let it = 0; it < 2; it++) {
      u = Math.max(-w / 2 + PR, Math.min(w / 2 - PR, u)); v = Math.max(PR, Math.min(d - PR, v));
      for (const [u0, v0, u1, v1] of blocks) {
        if (u <= u0 - PR || u >= u1 + PR || v <= v0 - PR || v >= v1 + PR) continue;
        const l = u - (u0 - PR), r = u1 + PR - u, n = v - (v0 - PR), s = v1 + PR - v, m = Math.min(l, r, n, s);
        if (m === l) u = u0 - PR; else if (m === r) u = u1 + PR; else if (m === n) v = v0 - PR; else v = v1 + PR;
      }
      for (const s of partitions) {
        const along = Math.max(0, Math.min(1, ((u - s.u0) * s.du + (v - s.v0) * s.dv) / s.length ** 2));
        const du = u - s.u0 - along * s.du, dv = v - s.v0 - along * s.dv;
        const distance = Math.hypot(du, dv), radius = PR + 0.1;
        if (distance >= radius) continue;
        u += (distance ? du / distance : -s.dv / s.length) * (radius - distance);
        v += (distance ? dv / distance : s.du / s.length) * (radius - distance);
      }
    }
    p.x = cx + u; p.z = cz - d / 2 + v;
    if (p.y < y0) p.y = y0;
  }
  Object.assign(room, { ...R, ...room, spots, blocks, group, clamp, built: true });
}

// The rooms, above their own building. doors: lm.doors (src/doors.js), which give each its place. A room is only built
// when you first walk in, or in a quiet moment before that: `todo` holds a job for each one not built yet.
export function buildInteriors({ scene, col, lm }) {
  const rooms = new Map();
  for (const def of ROOMS) {
    const it = (lm.doors || []).find((d) => d.key === (def.building || def.key));
    if (!it) { console.warn(`[interiors] no door for ${def.key}`); continue; }
    // centred a room's half-depth in from the door, so the minimap shows you inside the building
    const cx = it.door.x - it.door.nx * (def.d / 2 + 2), cz = it.door.z - it.door.nz * (def.d / 2 + 2);
    const room = planRoom(def, cx, cz, it);
    if (!def.building) it.room = room;
    rooms.set(def.key, room);
  }
  // the room ready to walk into, or null if it can't be built (then its door works like any other)
  function ready(room) {
    if (room && !room.built) {
      try { buildRoom(room, scene, col); }
      catch (e) { console.error(`[interiors] ${room.key} failed:`, e); rooms.delete(room.key); if (room.door.room === room) room.door.room = null; return null; }
    }
    return room || null;
  }
  let cur = null, returnDoor = null;
  function show(room) { if (cur) cur.group.visible = false; cur = room; if (cur) cur.group.visible = true; }
  return {
    rooms, ready,
    get todo() { return [...rooms.values()].filter((r) => !r.built).map((r) => () => ready(r)); },
    get current() { return cur; },
    has: (key) => rooms.has(key),
    // which room a position is in (by height and footprint), or null
    at: (p) => (cur && p.y > cur.y0 - 2 ? cur : null),
    enter(key, player, entrance) {
      const room = ready(rooms.get(entrance?.door?.interiorFloor || key)); if (!room) return null;
      returnDoor = entrance || room.door;
      show(room);
      player.teleport(room.start.x, room.start.z, 0);
      player.st.pos.y = room.y0 + 0.02; player.st.onGround = true;
      if (player.cam) { player.cam.yaw = 0; player.cam.pitch = 0.12; }
      return room;
    },
    changeFloor(key, player) {
      const room = ready(rooms.get(key)), landing = room?.spots.find((s) => s.toFloor === cur?.key);
      if (!cur || room?.door !== cur.door || !landing) return false;
      show(room);
      player.teleport(landing.x, landing.z, landing.arrivalYaw);
      if (player.cam) player.cam.yaw = landing.arrivalYaw;
      player.st.pos.y = room.y0 + 0.02;
      player.st.onGround = true;
      return true;
    },
    leave(player) {
      const room = cur; if (!room) return null;
      // Keep the arrival entrance when it serves this floor. After a floor change
      // (or a reload upstairs/downstairs), use the exterior entrance for the current floor.
      const building = room.door;
      const servesFloor = (entrance) => (entrance.door.interiorFloor || building.key) === room.key;
      const it = servesFloor(returnDoor) ? returnDoor : building.entrances.find(servesFloor);
      const D = it.door;
      player.teleport(it.x, it.z, Math.atan2(D.nx, D.nz));
      player.st.pos.y = D.y + 0.02;
      if (player.cam) player.cam.yaw = Math.atan2(D.nx, D.nz);
      show(null);
      return room;
    },
    // every frame: walls and furniture, and a way out if the player ends up somewhere they should not be
    tick(player) {
      if (!cur) return;
      const p = player.st.pos;
      if (p.y < cur.y0 - 2) { show(null); return; } // teleported away (debug, shuttle, a new semester)
      cur.clamp(p);
    },
  };
}
