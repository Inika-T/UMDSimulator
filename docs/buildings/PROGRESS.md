# Building redesign: progress

Branch `buildings`. Goal: research the real exterior of every UMD core-campus building (photos, OSM tags, UMD
building data, aerial imagery) and rebuild each in the game's low-poly style. Exterior only. McKeldin Library is
already done (`src/mckeldin.js`, merged from `mckeldin-library`) and is not touched. No rebake of map data:
missing or wrong footprints are patched in specs.

Format: `docs/buildings/SPEC.md`. Inventory: `docs/buildings/inventory.json` (`node tools/inventory.mjs`).

## User's list (must be covered)
- [x] Johnson-Whittle Hall, Pyon-Chen Hall, Yahentamitsi Dining Hall: real designs, walkable stairs up (render-checked ee65782)
- [x] Pyon-Chen Hall archway through to La Plata Beach (walk test both ways passed)
- [x] ESJ (9 parts, west portal, walkable terrace + 21-step flight)
- [x] Eppley outdoor pool: lap + leisure pools render with water (renderer fixed ee65782), deck, fence, canopy
- [x] Sand volleyball at La Plata Beach (two courts, as in the aerial)
- [x] The Clarice (14 parts; roughly like the real building, windows generic)
- [x] Shed next to the baseball field: the whole Shipley Field seating bowl (612768251) was a 14.5 m block + a duplicate concourse roof (1499355469) z-fighting with stray roof triangles; hidden/replaced with a custom grandstand. Also two overlapping outfield-shed copies fixed in stamp-hornbake.
- [x] Glitched building at the Iribe Center inner entrance: fix (way 698370196, a building:part vestibule built twice; hidden) — needs render check

## Steps
- [x] Inventory, spec format, per-zone stub files
- [x] Framework (d926511): `src/bldg/` renderer for specs (+ collision, walkable stairs, archways, pools, volleyball), screenshot tool
- [x] Zones researched + specced (research note + spec file):

| zone | buildings | research + spec | rendered + checked | committed |
|---|---|---|---|---|
| mckeldin-mall | 24 | done 6be3545 | | yes |
| stamp-hornbake | 37 (+Clarice) | done 6be3545 | | yes |
| north-campus-east | 75 (+7 NC-west dorms) | done 6be3545 | | yes |
| engineering-iribe | 24 (+Iribe, vestibule) | done 3ca4541 | | yes |
| east-mall-clarice | 27 | done 104bf59 (20) | | yes |
| west-campus | 36 | done 104bf59 (25) | | yes |
| athletics | 8 (+Xfinity, softball) | done a5f49a1 | | yes |
| south-campus | 56 | done (40) | | yes |
| north-campus-west | 19 | done 95cb005 (8; 7 dorms in NCE) | | yes |
| east-campus | 33 | done 095be20 (31 + skybridge) | | yes |
| south-hill-west | 76 | done (16 named; rest generic) | | yes |
| south-east | 142 | done (131) | | yes |

## Also requested (street level)
- [x] Bike racks beside paths, parallel, 0.5 m gap (props.js): on-path 111 -> 0, misaligned 164 -> 2. 6 OSM racks had no legal spot and are dropped (props.placed.dropped)
- [x] Benches parallel to nearest path, 0.35 m off, facing it: on-path 210 -> 0, misaligned 313 -> 2. Parked bikes/scooters tidied at rack ends. Follow-ups: 8 of 34 bins still overlap footways; 2 benches dropped
- [x] Parallel sidewalks merged into one wide sidewalk (src/paths.js + terrain.js): 53 pairs, ~1.57 km, in 56cfc02, verified
- [x] Zebra crossings where sidewalks cross roads: 726 (382 road, 344 service), bars + stop lines on the near ground; verified. Possible follow-up: fewer zebras on parking-lot aisles; one-way roads get an extra stop line

## Log
- Branch created from main at c83a29a.
- 87342af: tree limbs fixed (also asked by Kerry): main limbs now grow up and out from the trunk.
- Batch 1 started: framework agent; research agents for mckeldin-mall, north-campus-east, stamp-hornbake (+ Clarice), engineering-iribe (+ Iribe 684949095 and the Iribe inner-entrance glitch).
- Next batches: east-mall-clarice, west-campus, athletics (Eppley outdoor pool, baseball-field shed glitch), south-campus; then north-campus-west, east-campus (skip Iribe), south-hill-west, south-east. Then render-check passes per zone with tools/shoot.mjs.
- engineering-iribe done (3ca4541). Notes for later agents: east-campus must skip 684949095 (Iribe) and 698370196 (vestibule); A.V. Williams 23502735 stays in east-campus; Clark 363185813 and Kim 23937556 are in north-campus-east. r20447085 = Chemical and Nuclear Engineering. Spec additions requested from framework: parts[].minHeight, glassBox.color, building:part duplicate handling.
- athletics agent started (Eppley outdoor pool, baseball-field shed glitch).

## STOPPED 2026-12-04 ~22:00: account usage limit (resets 10:50pm ET); system low on memory killed the dev servers
State at 56cfc02 (all files pass node --check; WIP not render-verified):
- Framework (src/bldg/index.js, schema.js, render.js, README, _test.js, tools/shoot.mjs; edits in buildings.js, collision.js, landmarks.js, main.js): cut off while checking screenshots. TODO when resuming:
  * schema.js validateZone rejects relation ids like 'r9660599_1727' (Clarice + 6 north-campus-east specs dropped): accept /^r\d+_\d+$/ and look up by string id.
  * requested: parts[].minHeight (cantilevers), glassBox.color, building:part duplicate handling, tools/checkspecs.mjs, custom-builder ctx docs.
  * features on multi-part buildings: confirm 'facing:x,z' picks the nearest edge; volleyball rotation convention; stairs from=bottom to=top.
  * spec gaps raised by agents: walkable terraces/plinths, hip roof with flat deck, mansard tower cap, columnless pediment gable.
- Sidewalk merge + zebra crossings (src/paths.js, src/terrain.js, tools/pathcheck.mjs): merge logic written; crossings/painting state unknown. Resume and verify.
- Bench/rack placement (src/props.js, tools/propcheck.mjs): agent was mid-rewrite of the placement section. Resume and verify.
- athletics research: cut off early; restart. Shipley shed: stamp-hornbake specced 612767795 hide + 612768245 merged outline (likely the baseball-shed glitch) -> athletics agent must not duplicate those ids.
- Ownership notes: north-campus-east specced La Plata 23543912, Ellicott 23502767, Hagerstown 23502732, Denton 23545038, Elkton 23502736, Easton 23545068, Oakland 120379719 (north-campus-west must skip). Clark 363185813/1499355421 and Kim 23937556 done in north-campus-east.
- Load time measured (headless software GL): main 28.9 s, working tree 30.8 s; 'Raising buildings' 12 s -> 18 s with specs. The earlier "won't load" was render.js being imported before it existed (404), fixed once the file was written.
- Remaining zones not started: east-mall-clarice, west-campus, south-campus, north-campus-west, east-campus (skip Iribe 684949095 + 698370196), south-hill-west, south-east. Then render-check passes per zone.
- 2026-12-05: resumed after the limit reset. Dev server restarted. ~2 GB free RAM, so max ONE headless browser per agent and at most two browser-using agents at a time. Running: framework (resumed), athletics (resumed), east-mall-clarice + west-campus research (no browsers). Queued: sidewalk/crossing agent and bench/rack agent (resume after framework), then remaining zones and render checks.
- d926511 framework done: relation ids, minHeight, glassBox.color, terrace, pediment, roof deck, tower mansard/dome, auto-skip of duplicate building:part ways, checkspecs + shoot tools. NOTE: hand-built landmark cupolas (South Campus Dining, Van Munching, Stamp) are dropped when a spec exists -> those specs need a cupola feature (check in render pass). Pitched roofs need >=80% rectangular footprints, else hipped inset / flat.
- 104bf59 east-mall-clarice + west-campus. Render pass TODO: west-campus used square porticos where a columnless pediment was meant (Tawes, Benjamin) — switch to `pediment` now supported.
- Running: sidewalk/crossing + bench/rack (resumed), athletics (resumed), south-campus, north-campus-west, east-campus. Queued: south-hill-west, south-east, then per-zone render checks.
- 2026-12-05 (2nd limit, reset 6:20am): a5f49a1 athletics; 5cdf4b7 WIP north-campus-west. Inventory box widened north (z > -1200): 587 buildings (Xfinity, softball stands now included). Resumed: render-check (+ pool render bug, dome in schema, custom-field warnings, Shipley check), south-campus, north-campus-west, east-campus research. Queued: south-hill-west, south-east; render checks of the other zones.
- 95cb005 north-campus-west. The widened inventory put ~29 new north-edge buildings into north-campus-east (75 -> 104): needs a follow-up research pass for the new NCE ids. 251 North: landmarks.js monument sign/interact point may overlap the specced building (check in render pass). south-hill-west research started.
- 095be20 east-campus (custom builders piers/roofBoxes untested in renderer). south-east research started (last zone). Render-pass TODO: renderer should merge collinear consecutive footprint edges when resolving compass edges (OSM splits straight walls; several agents hit this).
- south-campus done (40 incl. most South Hill dorms, SCC 1-4, Knox Rd). south-hill-west told to skip those ids (duplicate risk). Render pass: check portico sides of Harford, Baltimore, Howard, Kent, Montgomery against facilities photos.
- south-hill-west done (16). South Campus Dining Hall has no real cupola (1974 modern), so the old hand-built one is gone on purpose. Aspen Heights 1301797596 OSM height 0.49 fixed to 30 m.
- south-east done (131: Frat Row south, Pocomoke/police, Landmark, Discovery House, City Hall, Route 1, Old Town, St Andrew's). Render-pass TODO: Frat Row north row (east-mall-clarice, 10.5 m eave, 3 floors) vs south row (8.6 m, 2 storeys over raised basement per UMD photos) - reconcile.
- a54eca5 north-edge follow-up (+13). RESEARCH PHASE COMPLETE: 420 buildings specced in 12 zones, 0 errors. Remaining: render-check agent (pool bug, collinear edges, user's named buildings) in progress; then per-zone render checks one at a time (memory), Frat Row height reconcile.
- ee65782 render-check of the user's named buildings; e80f4f4 fixed roof colours lost to duplicate `roof` keys (~210 specs; now roofColor). Final render pass over all remaining zones started (one browser at a time); it appends a line here per zone.
- render-checked stamp-hornbake (rest): 1 fixed (Nyumburu roof colour lighter per photo); Cole/Jones-Hill, Riggs, President's residence, Gossett, Tyser, small buildings look right vs photos/imagery
- render-checked engineering-iribe (rest): 1 fixed (Iribe copper bands no longer wrap the Antonoff brick drum: new per-part `noBands` + band `parts` option in render.js/schema.js/SPEC.md); Kirwan, Martin, Mote, Hornbake, Toll, Chemistry, Biosciences, IDEA Factory, small ones OK
- render-checked north-campus-east (rest): 0 fixed; dorms, Kim, Clark (glass reads dark vs photo, acceptable), PSC, Cambridge CC, Jull, barns, grounds yard, Shuttle-UM, Route 1 all render sanely
- render-checked athletics: 0 fixed; Xfinity, Eppley, Ritchie (portico W), Reckord, Preinkert, softball stands look right (pools/Shipley checked in the earlier pass)
- render-checked east-mall-clarice: 7 fixed: Frat Row north row reconciled with the south row and UMD photos 126/127/129 (2 storeys over raised basement, 8.6 m eave, hip with deck, front dormers, doric portico); all 13 Frat Row houses (both rows) now drop the OSM ~11x3 m porch bump from the footprint so the portico stands centred in its place (was off-centre/past corners); Hotel porte-cochere got steel posts (custom `posts`, east-mall-clarice custom builder). Rossborough, Turner, CHP, Leonardtown, WeWork, Hall CP OK.
- render-checked west-campus: 2 fixed (Tawes and Benjamin centre pavilions now columnless `pediment` instead of a fake square-pier portico; Tawes entrance gets its 3 steps). Others OK.
- Kerry feedback (2026-12-05): redo (1) Yahentamitsi exterior should read as glass all round, (2) ESJ entrance built wrong, (3) Pyon-Chen arch must be flush with the surrounding wall. Sent to the render agent as top priority before it continues the zone pass.
- render-checked south-campus (partial, paused for priority fixes): 1 fixed (SCC 1 courtyard ring was falling back to a flat roof: split into 4 hipped bars, dormers now drawn); portico sides of Harford (SW), Baltimore (E), Howard (E), Kent (S), Montgomery (N) checked against Esri z19 + FAC photos: consistent, kept. TODO: rest of sweep already looked OK in aerials.
- PRIORITY user fixes (render pass 2): Yahentamitsi now all glass (lighter glass tint, thin dark mullions, facade starts at Stadium Drive via new spec option baseLevel:'lowest' so the lower storey is glass, dark inter-floor band removed, brick wall element slimmed 7->3.2 m, plaza doors ground:true); ESJ west entrance rebuilt as custom esjWest (limestone plinth + 4-pier portal with glazed bays and lettered attic, glass vestibule of the lower entrance, upper terrace before the brick gable with a stair down to the court and a flight to the plaza; old 21-step block, square-pier portico and misplaced at-values removed; sign gets new 'offset' option); Pyon-Chen archway flush (canopy+posts and glassBox removed, flat archways no longer get a protruding lintel frame in render.js, band moved above the opening); walk-through tested both ways.
- render-checked south-hill-west: 3 fixed (Van Munching limestone ground-floor band was centred on y 0 -> half buried; SCC 3 (south-campus) and Dorchester (west-campus) hips on irregular outlines fell back to flat so their dormers were dropped -> shallow mansard + Dorchester dormers pinned to part 1). South Campus Dining, LeFrak, Susquehanna, Prince Frederick, Wicomico/Carroll/Caroline, SCC 5-7, Aspen Heights OK.
- render-checked north-campus-west: 1 fixed (Dorchester, west-campus: L-shaped range split into two hipped parts so the roof is really pitched and the dormers draw). 251 North: landmarks.js monument sign stands ~7 m clear of the specced footprint (checked in game, no overlap; interact point at -659,-772 outside the mass). The Diner, Center for Young Children, small booths OK.
- render-checked east-campus: 0 fixed. A.V. Williams `piers` custom builder renders correctly (precast piers proud of the brick on every long facade, roof boxes on the eave); AVW-CSIC skybridge renders as a white ribbon-window bridge at ~8.4 m between the two, walkable underneath; Zupnik fins, CSIC, Wind Tunnel, fire station, Lakeland townhouses OK.
- render-checked south-east: 0 further fixes (Frat Row south row fixed earlier with the north row). Pocomoke/UMPD, Landmark, City Hall, Discovery House, downtown garage, Route 1 shops, St Andrew's (stone tower over the College Ave door, matches Commons photo), Leonardtown, Old Town houses OK. RENDER PASS 2 COMPLETE for all 12 zones.
- ALL 12 ZONES RESEARCHED, SPECCED AND RENDER-CHECKED (420 buildings). Known leftovers: St Andrew's tower lacks battlements; some irregular hip roofs still fall back to inset/flat (only dormer-losing ones fixed); the Clarice's windows generic; Iribe V-columns missing; ESJ sunken court is the natural slope.

## Detail pass (second sweep, 2026-12-05)
Brief: docs/buildings/DETAIL_BRIEF.md. 6-10+ images per building, higher-fidelity rebuilds of well-documented buildings. Four agents, disjoint files, no browsers (render pass afterwards):
- engineering: engineering-iribe, east-campus, north-campus-east (Kim, Clark, PSC, IPST, Atlantic, Public Health, Jull only)
- mall: mckeldin-mall
- stamp-athletics: stamp-hornbake, athletics
- arts-south: west-campus, south-hill-west, south-campus, east-mall-clarice
- 039746b removed the bench in front of South Campus Dining Hall (props.js NO_BENCH).
- Kerry: Iribe is already good: the detail pass leaves the Iribe Center (684949095) and vestibule untouched.

### Completed exterior detail sweep

| Area | Changed map entries | Details visible from the street or air | Photo records |
| --- | ---: | --- | --- |
| McKeldin Mall | 19 | Memorial Chapel's clock, belfry and spire, the three arches beneath the Jiménez and Chincoteague porches, the lantern at H. J. Patterson, Worcester's split stair and the screen at Thurgood Marshall Hall | [Mall](research/mckeldin-mall.md#second-exterior-sweep) |
| Engineering and sciences | 22 | Clark Hall's copper sunshades, the IDEA Factory's multicolored glass and stair, Kim's rotunda, the elliptical courtyard at Physical Sciences and Zupnik's fins | [Engineering](research/engineering-iribe.md#engineering-detail-pass-december-2026), [east campus](research/east-campus.md#engineering-detail-pass-december-2026), [north campus](research/north-campus-east.md#engineering-detail-pass-december-2026) |
| Stamp, Clarice and athletics | 14 | The glazed end of Cole Field House, the Shipley gateway arches, Ritchie's fanlights, the Eppley pool wing and Clarice's entrance glazing | [Stamp and Clarice](research/stamp-hornbake.md), [athletics](research/athletics.md) |
| Arts and south campus | 44 | The open court at Tawes, Art–Sociology's studio rooflights, Van Munching's skylights and freestanding clock, the South Campus Dining vestibule, and the porches and rooflines of the South Hill residences | [West campus](research/west-campus.md), [South Hill](research/south-hill-west.md), [south campus](research/south-campus.md), [east Mall](research/east-mall-clarice.md) |

The 99 entries cover 95 buildings or complexes. The IDEA Factory occupies four map entries, and the stadium entry covers Tyser Tower and its south concourse. The zone notes document 670 reference views across the building records, including ground photographs and dated aerial surveys. Some service elevations have only one confirmed ground photograph. Dimensions and screened details estimated from those views are identified in the notes.

All 99 changed entries were checked in the simulator from oblique and overhead views. Street-level checks also covered the principal entrances, Smith's clock and the Physical Sciences courtyard. Player collision tests reached the upper Worcester landing from both stairs, passed through both Shipley arches and crossed the Physics courtyard at ground level. The nearest bench to the South Campus Dining Hall front-step exclusion is 59.9 m away.

The game-logic tests passed. The complete campus validated with 420 building specs, zero errors and the same 12 inventory-zone warnings as before this pass. The production bundle ran in Chromium with no WebGL errors.
