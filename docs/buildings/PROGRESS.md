# Building redesign: progress

Branch `buildings`. Goal: research the real exterior of every UMD core-campus building (photos, OSM tags, UMD
building data, aerial imagery) and rebuild each in the game's low-poly style. Exterior only. McKeldin Library is
already done (`src/mckeldin.js`, merged from `mckeldin-library`) and is not touched. No rebake of map data:
missing or wrong footprints are patched in specs.

Format: `docs/buildings/SPEC.md`. Inventory: `docs/buildings/inventory.json` (`node tools/inventory.mjs`).

## User's list (must be covered)
- [ ] Johnson-Whittle Hall, Pyon-Chen Hall, Yahentamitsi Dining Hall: real designs, walkable stairs up
- [ ] Pyon-Chen Hall archway through to La Plata Beach (walkable)
- [ ] Edward St. John Learning and Teaching Center (ESJ)
- [ ] Eppley Recreation Center outdoor pool (swimmable)
- [ ] Sand volleyball court at La Plata Beach
- [ ] The Clarice
- [ ] Shed next to the baseball field is glitched: fix
- [ ] Glitched building at the Iribe Center inner entrance: fix

## Steps
- [x] Inventory, spec format, per-zone stub files
- [ ] Framework: `src/bldg/` renderer for specs (+ collision, walkable stairs, archways, pools, volleyball), screenshot tool
- [ ] Zones researched + specced (research note + spec file):

| zone | buildings | research + spec | rendered + checked | committed |
|---|---|---|---|---|
| mckeldin-mall | 24 | | | |
| stamp-hornbake | 37 | | | |
| north-campus-east | 75 | | | |
| engineering-iribe | 24 | | | |
| east-mall-clarice | 27 | | | |
| west-campus | 36 | | | |
| athletics | 8 | | | |
| south-campus | 56 | | | |
| north-campus-west | 19 | | | |
| east-campus | 33 | | | |
| south-hill-west | 76 | | | |
| south-east | 142 | | | |

## Also requested (street level)
- [ ] Bike racks: beside a sidewalk/road, parallel to it, close, never on it (props.js) — agent running
- [ ] Benches: parallel to the nearest path, just off it, facing it (props.js) — same agent
- [ ] Parallel sidewalks merged into one wide sidewalk (src/paths.js + terrain.js) — agent running
- [ ] Zebra crossings where sidewalks cross roads (src/paths.js + terrain.js) — same agent

## Log
- Branch created from main at c83a29a.
- 87342af: tree limbs fixed (also asked by Kerry): main limbs now grow up and out from the trunk.
- Batch 1 started: framework agent; research agents for mckeldin-mall, north-campus-east, stamp-hornbake (+ Clarice), engineering-iribe (+ Iribe 684949095 and the Iribe inner-entrance glitch).
- Next batches: east-mall-clarice, west-campus, athletics (Eppley outdoor pool, baseball-field shed glitch), south-campus; then north-campus-west, east-campus (skip Iribe), south-hill-west, south-east. Then render-check passes per zone with tools/shoot.mjs.
