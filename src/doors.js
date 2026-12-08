// Doors: every "go in" spot on campus sits at a real door.
// The renderer records the door positions it draws. Map stars and quests use the main doorstep;
// buildings with interiors accept E at any of their entrances.

// key -> which building, and which of its doors. `near` = the door closest to that point (default: closest to where
// the monument sign's E spot was); `kind` = only that kind of door.
const DOORS = [
  { key: 'stamp', name: 'Adele H. Stamp Student Union', b: /^Adele H\. Stamp/, kind: 'portico' }, // the south front on Campus Drive
  { key: 'y', name: 'Yahentamitsi Dining Hall', b: /^Yahentamitsi/, near: [-268.8, -569.3] },
  { key: 'iribe', name: 'Iribe Center', b: /Iribe Center/, near: [498.6, -328.1] }, // the Campus Drive entrance (OSM node 6417808817), not the courtyard vestibule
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
  { key: 'turf', name: "Terrapin's Turf", b: /^Terrapin's Turf$/ },
  { key: 'centreville', name: 'Centreville Hall', b: /^Centreville Hall$/, kind: 'portico' },
];
export const HOME = 'centreville'; // the player's dorm
// the building a door key belongs to (a name pattern for world.buildings), or null
export const doorBuilding = (key) => DOORS.find((d) => d.key === key)?.b || null;
// the short name a building goes by at its door ("Iribe Center"), from its full name, or null
export const doorName = (full) => DOORS.find((d) => d.b.test(full))?.name || null;
export const DOOR_STEP = 1.8; // the E spot is this far out from the door leaf
export const DOOR_R = 5; // E works within this of the doorstep
export const DOOR_NEAR = 3.2; // walking this close is "at the door" for a quest

export function placeDoors({ lm, doors = [], col }) {
  const placed = [];
  for (const d of DOORS) {
    let it = lm.interact.find((i) => i.key === d.key);
    const opts = doors.filter((x) => d.b.test(x.name || ''));
    if (!opts.length) { if (!it) console.warn(`[doors] no door for ${d.name}`); continue; }
    const to = d.near || (it ? [it.x, it.z] : [opts[0].x, opts[0].z]);
    // Keep the original map/quest destination first, but retain every physical entrance.
    opts.sort((a, b) => Number(b.kind === d.kind) - Number(a.kind === d.kind)
      || Math.hypot(a.x - to[0], a.z - to[1]) - Math.hypot(b.x - to[0], b.z - to[1]));
    const entrances = opts.map((door) => {
      const x = door.x + door.nx * DOOR_STEP, z = door.z + door.nz * DOOR_STEP;
      return { x, z, door: { ...door, y: col.groundAt(x, z, door.y + 0.6) } };
    });
    if (!it) { it = { key: d.key, name: d.name }; lm.interact.push(it); }
    Object.assign(it, entrances[0], { r: DOOR_R, entrances });
    placed.push(it);
  }
  lm.doors = placed;
  return placed;
}
