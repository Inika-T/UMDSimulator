# Athletics zone: research notes

Spec file: `src/bldg/specs/athletics.js`. Custom builders: `src/bldg/custom/athletics.js` (`shipleyGrandstand`,
`eppleyPoolDeck`). Aerial imagery: Esri World Imagery z18-20 (tiles stitched with OSM outlines drawn on top).

Ids taken from other zones: 23545078 (pool bathhouse, was north-campus-west), 1499355469 (Shipley concourse roof,
was stamp-hornbake), 23544340 (Xfinity Center, not in inventory.json: its centroid falls outside the campus ring).
Already specced elsewhere and left alone: Jones-Hill House/Cole 23502754, Gossett 23579497, Tyser Tower 25215513,
980371044, Varsity Sports Teamhouse 23547219, hitting-facility dome 980367323, dugout shed 612768245/612767795,
Bubble 24942385, ticket booth 24942280 (stamp-hornbake); 612768247 (engineering-iribe); Field Hockey and Lacrosse
24303317 (north-campus-east).

## Eppley Outdoor Aquatic Center (user item 1)
- West end of Eppley, south of the hill, north of Valley Drive / Lot SS2. RecWell calls it the Outdoor Aquatic Center
  (OAC): lap swimming, sand volleyball, pool deck. Seasonal (late April to early October).
- From z20 imagery: an L-shaped main pool (about 23 x 29 m: a 25 m lap pool with the deeper diving well as the narrow
  southern leg, diving boards on its south edge), a round leisure/spray pool (r about 6.4 m, red mushroom fountain) inside the
  rounded west end of the deck, a large pale concrete deck, black picket fence, a green shade canopy on the north
  deck, red umbrellas and white loungers (RecWell photos). A sand volleyball court and a basketball half court sit
  in the fenced lawn west of the deck.
- Bathhouse = OSM 23545078 (UMD bldg 399 "Aquatics Center"): one-storey orange-red brick, flat roof, an open walk-through
  passage under a black "OUTDOOR AQUATIC CENTER" sign leading from the Eppley side onto the deck. Specced with an
  E->W archway (walkable) and the sign. Where the passage sits along the wall is a guess (mid-length).
- Specced as two `pool` extras (main depth 2.2 m, leisure 0.9 m), a custom `eppleyPoolDeck` (deck slab with holes,
  fence on every edge except the bathhouse side, canopy, umbrellas, loungers) and a `volleyball` extra.
- Sources: https://recwell.umd.edu/outdoor-aquatic-center (carousel photos FR1A9891, FR1A9908, FR1A9918), aerials.

## "Shed next to the baseball field is bugged out" (user item 2)
Shipley Field at Bob "Turtle" Smith Stadium. Two problems by the field, one already handled:
1. **The grandstand (fixed here).** OSM maps the whole seating bowl as one way 612768251 (`building=stadium`, no
   height), so the game extruded a 14.5 m solid brick block with windows over the seats. A 2026 M-NCPPC import then
   added the colonnaded concourse roof behind the top row as its own full building, 1499355469
   (`building=yes, height=4.54, roof:shape=gabled`). It is a thin 16-point crescent that **shares the bowl's back edge
   vertex for vertex**. The bake ignores what a roof/shelter is, so both were built. The shared walls were coplanar
   (z-fighting between the brick block and the grey "shed"), and the crescent is too thin for the generic roof code:
   more than 12 points rules out a gable, so it fell back to an inset "mansard", and the inset of a 2-3 m wide curved
   strip turns inside out, giving roof triangles that stick out. That is the glitchy "shed" seen from the street side.
   Fix: `hide` 1499355469; re-use 612768251's id for the small flat-roofed field house behind home plate (footprint from
   aerials, 4.2 m); build the bowl with the custom `shipleyGrandstand` extra: 7 sections of 8 stepped red seat rows
   from the field wall up to street level, aisles, a green padded wall cap, the concourse behind home plate (floor,
   white Tuscan columns every about 4 m, dark roof, white entablature, back rail) and the two silver barrel-roofed dugouts
   with red fascia (from ballparkbrothers photos). Seats, concourse floor and stands are walkable surfaces.
2. **Outfield shed (already fixed by stamp-hornbake).** 612768245 and 612767795 are two overlapping M-NCPPC copies of
   one small shed by the left-field/turf-field corner; aerial z20 shows one structure with a two-part roof. That one
   z-fought too and is merged/hidden in stamp-hornbake.js. The user's "shed" could be either; both are fixed now.
- Also seen: the teal hitting-facility dome 980367323 (gable-tagged, overlapping the Varsity Sports Teamhouse) is
  specced by stamp-hornbake as a barrel.
- Sources: https://www.ballparkbrothers.com/bob-smith-stadium (photos: red seats, Tuscan columns carrying the concourse
  roof, curved dugout roofs), https://commons.wikimedia.org/wiki/File:Shipley_Field.jpg, OSM ways, aerials.

## Xfinity Center (23544340)
- Not in inventory.json (its centroid is outside the campus ring) but it is in the baked world; specced here and
  replaces the `buildings.js` OVERRIDE. Lower ring: red brick with cream precast pylons, tall glass slots, a portico
  of square columns over the main entrance and a huge stair on the SE "M" plaza. Upper bowl: grey corrugated metal
  under a shallow curved roof (three E-W bays in aerials; one barrel here, 25 m eave + 5 m rise). Glass rotunda
  (Heritage Hall) at the east end. Parts: brick ring 12 m (OSM outline), arena 25 m, rotunda 16 m.
- Sources: Commons "Comcast Center OUTSIDE.jpg", "Comcast Center at UMCP, main entrance, August 21, 2006.jpg", aerials.

## Eppley Recreation Center (23545077)
- Orange-red brick, flat roofs with precast bands, ribbon windows; a long glazed barrel-vault skylight spine runs
  E-W along the roof (white strip in aerials, glass vault seen from the pool deck). Natatorium at the west end has a
  curved trussed roof (not modelled). Entrance side (S, toward La Plata Beach) and position are guesses.
- Sources: RecWell pages and OAC photos, aerials.

## Ritchie Coliseum (23988568)
- 1931, red brick, limestone pilasters at the corners, round-arched ground-floor windows, pedimented engaged
  portico with 6 Tuscan columns, crest in the pediment, three arched doors, "RITCHIE COLISEUM" on the frieze. Faces
  Route 1 (W). Hip roof with a central skylight monitor (monitor not modelled).
- Source: Commons "Ritchie Coliseum OUTSIDE.jpg", aerials.

## Reckord Armory (143466875)
- 1944 (Hopkins and Fletcher), red brick, long drill hall under an E-W gable (aerials), entrance toward Route 1 (E),
  two mortars out front (not modelled). No usable exterior photo found: windows and entrance are guesses.

## Preinkert Field House (23579420)
- Red brick, white cornice bands, small white flat-roofed porch; one-storey front range in front of a two-storey
  gym/pool block (single 9.3 m mass here). Source: Commons "0049-0050 - UMD - Preinkert Field House.jpg".

## Robert E. Taylor Softball Stadium (23545796)
- Outside the inventory ring. OSM maps the L of aluminium bleachers as one building=stadium without height, so the
  game drew a 13.9 m solid block. Replaced by two low shed-roofed stands (3B and 1B lines). The small press box,
  dugout and storage sheds there (6127679xx/6127680xx) are left generic.

## Left generic
- Stadium Drive Garage 23502759 (generic garage style is right), Byrd Stadium Maintenance 24304932 (1-storey service
  building), UMD Golf Course Clubhouse 24794773 (no photos found; OSM gable over a 29-point outline, leave as is).

## Renderer issue seen while checking
- Pools: in `tools/shoot.mjs` snapshots the pool basin and water never show. The pool meshes exist (pool-deck,
  pool-basin, pool-mask, pool-water with sane bounds, deck at y 4.8, water 4.4, terrain inside about 4.5), but the
  inside of the coping shows the lawn; with the ground meshes hidden it shows the clear colour instead, so the basin
  and water are not drawn after the mask. The `_test.js` pool shows the same thing. This needs fixing in
  `src/bldg/render.js` (mask/order), not in the specs.
- The custom deck slab sits at the highest terrain under the whole deck + 0.1 (about 5.1 m), so it is about 0.3 m
  above each pool's own 1 m deck ring (pool() samples only its own vertices); a concrete step is drawn there.
- `validateZone` warns "unknown field" for every extra field a custom builder reads (front, back, dugouts, pools...);
  they are kept and used, the warnings are just noise.
