// Doors: every "go in" spot on campus sits at a real door.
// The building specs draw the doors (src/bldg/render.js notes each `entrance` and `portico` it builds). This picks one
// of a building's doors for each place the game cares about and moves that place's E spot (lm.interact) onto its
// doorstep, so quests, map stars and the E prompt all point at a door you can see. Walking up to the door is enough
// for a quest that wants you there (game.js: doorTick); buildings with an interior are entered through the same door.

// key -> which building, and which of its doors. `near` = the door closest to that point (default: closest to where
// the monument sign's E spot was); `kind` = only that kind of door.
const DOORS = [
  { key: 'stamp', name: 'Adele H. Stamp Student Union', b: /^Adele H\. Stamp/, kind: 'portico' }, // the south front on Campus Drive
  { key: 'y', name: 'Yahentamitsi Dining Hall', b: /^Yahentamitsi/, near: [-252, -500] },
  { key: 'iribe', name: 'Iribe Center', b: /Iribe Center/ },
  { key: 'clark', name: 'A. James Clark Hall', b: /^A\. James Clark Hall$/ },
  { key: 'vanmunching', name: 'Van Munching Hall', b: /^Van Munching Hall$/ },
  { key: 'south', name: 'South Campus Dining Hall', b: /^South Campus Dining/ },
  { key: 'clarice', name: 'The Clarice', b: /^Clarice Smith/ },
  { key: 'xfinity', name: 'Xfinity Center', b: /^Xfinity Center$/, kind: 'portico' },
  { key: 'y251', name: '251 North', b: /^251 North$/ },
  { key: 'mitchell', name: 'Mitchell Building', b: /^Mitchell Building$/ },
  { key: 'hornbake', name: 'Hornbake Library', b: /^Hornbake Library$/, kind: 'portico' },
  { key: 'esj', name: 'Edward St. John Learning and Teaching Center', b: /^Edward St\. John Learning and Teaching Center$/, kind: 'portico' },
  { key: 'eppley', name: 'Eppley Recreation Center', b: /^Eppley Recreation Center$/ },
  { key: 'centreville', name: 'Centreville Hall', b: /^Centreville Hall$/, kind: 'portico' },
];
export const HOME = 'centreville'; // the player's dorm
export const DOOR_STEP = 1.8; // the E spot is this far out from the door leaf
export const DOOR_R = 5; // E works within this of the doorstep
export const DOOR_NEAR = 3.2; // walking this close is "at the door" for a quest

export function placeDoors({ lm, doors = [], col }) {
  const placed = [];
  for (const d of DOORS) {
    let it = lm.interact.find((i) => i.key === d.key);
    let opts = doors.filter((x) => d.b.test(x.name || ''));
    if (d.kind && opts.some((x) => x.kind === d.kind)) opts = opts.filter((x) => x.kind === d.kind);
    if (!opts.length) { if (!it) console.warn(`[doors] no door for ${d.name}`); continue; }
    const to = d.near || (it ? [it.x, it.z] : [opts[0].x, opts[0].z]);
    opts.sort((a, b) => Math.hypot(a.x - to[0], a.z - to[1]) - Math.hypot(b.x - to[0], b.z - to[1]));
    const door = opts[0];
    const x = door.x + door.nx * DOOR_STEP, z = door.z + door.nz * DOOR_STEP;
    if (!it) { it = { key: d.key, name: d.name }; lm.interact.push(it); }
    Object.assign(it, { x, z, r: DOOR_R, door: { x: door.x, z: door.z, nx: door.nx, nz: door.nz, y: col.groundAt(x, z, door.y + 0.6) } });
    placed.push(it);
  }
  lm.doors = placed;
  return placed;
}
