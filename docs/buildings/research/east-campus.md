# East campus: research notes

Zone `east-campus` (inventory). Iribe Center (684949095) and its vestibule (698370196) are in
`engineering-iribe.js`, not here. 31 of the 33 zone ids are specced in `src/bldg/specs/east-campus.js` plus 1 extra
(AVW-CSIC skybridge). Custom builders in `src/bldg/custom/east-campus.js`: `piers` (vertical precast strips / fins
on every long edge, optionally with stacked windows) and `roofBoxes` (rooftop penthouses).
No screenshots this run (low memory, no headless browser): placements are from OSM geometry and aerial maths only.

Photo source: `https://facilities.umd.edu/sites/default/files/UMDBuildings/<n>.jpg` (n from api.umd.io).
Aerial: Esri World Imagery z19 (it predates Zupnik Hall's completion; offset vs OSM about 3.5 m north).

## A.V. Williams Building (AVW, #115, way 23502735)
- Photo 115.jpg (east facade from the parking loop). 4 storeys, orange-red brick (#a5563c) with full-height
  precast concrete strips (#cfc7b7) every ~6 m, each holding paired windows per floor; no windows in the brick
  panels; precast coping band; cream precast penthouses on the roof (tallest with louvres at the north).
- OSM: levels 4, height 21.56 (includes penthouses), flat. Outline is a C (north bar, east bar, south bar) around
  the courtyard holding the Engineering Annex (hipped U-shaped building, not in this zone).
- Penthouses from aerial: north 12 x 32 m, two smaller ones on the south half of the east bar.
- Entrances: OSM nodes at the jog of the east wall (with steps) and at the west end of the north wall (steps);
  level-3 entrance on the south wall = skybridge to CSIC.
- Uncertain: whether the north/south bars and courtyard sides have the same strip treatment (assumed).

## Computer Science Instructional Center (CSI, #406, way 23591142)
- Photo 406.jpg + Commons "(west)". 4 storeys, brown-red brick (#93503a), limestone string course and trim,
  white-framed punched windows, tall glass curtain-wall bay above a curved limestone entrance portal on the west
  (brick-paved plaza) side; a brick fin rises above the roof at the NW corner; white skybridge to AVW at level 3.
- Skybridge: OSM level-3 entrance nodes on AVW (38.9902661,-76.9362249) and CSIC (38.9901285,-76.9362246) give
  its line; modelled as an `extra` building with minHeight 8.4, top 12.2.

## Wind Tunnel Building (WTU, #081, way 23972957)
- Photo 081.jpg. 2 storeys, darker red brick, white-framed 6-over-6 windows, a flat concrete loggia on 6 square
  posts along Paint Branch Drive (west) with "WIND TUNNEL BUILDING" on the fascia; 1-storey brick wing at the north;
  silver tank at the NW. Aerial: flat green-grey membrane roofs with a higher central volume (tunnel circuit, not
  modelled). Footprint overridden only to drop a collinear vertex so the west facade is one edge.

## Stanley R. Zupnik Hall (way 1577597019)
- Engineering interdisciplinary building, ~160,000 sf, groundbreaking Nov 2022, net-zero target, opened 2026.
- Rendering (eng.umd.edu zupnik-hall-aerial): 5 glass storeys with dense white vertical fins, recessed glass
  ground floor, 6-level glass atrium at an entrance corner with plaza steps and a roof terrace, and a set-back top
  floor clad in terracotta/copper louvres with brick end walls and PV on the roof.
- Model: part 1 = OSM outline 23 m curtain wall + `piers` fins; part 2 = outline inset 4 m, minHeight 23, top 29,
  terracotta. Entrances at the OSM entrance nodes (rounded SW corner, SE end of the south facade).
- Uncertain: architect not found; which corner the rendering shows; real heights.

## Gate House (#299, way 24942379) and North Gate (#295, way 24942439)
- Gate House: colonial-revival brick lodge, dark shingle gable roof, 2 chimneys, bronze university seal on the
  gable, flanked by brick gate piers and arches (piers not modelled, they are not OSM buildings).
- North Gate: tiny dark-brick guard booth, slate gable, white bargeboards, round-headed sash window.

## College Park Fire Station Company 12 (#802, way 24924692) — off campus, Route 1
- Commons photo + 802.jpg. Red brick, grey standing-seam metal gable roofs, clerestory band, parapeted brick gable
  ends with stone coping; south gable has a large recessed half-round window over the entrance and a tall square
  hose tower (~15.6 m); smaller chimney-tower at the north gable. 52 m apparatus hall along Route 1 (bays west),
  lower east wing with three bays facing the south apron. Modelled as two gabled parts + 2 towers.

## Other off-campus buildings
- 375608482 (4701 Melbourne Place): commercial, white flat roof; brief storefront spec, use not identified.
- 612768599: 16 m2 shed by the fire station.
- 21 townhouse units on Lakeland Road / 48th Avenue (1499355xxx): attached 2-storey rows, ~6.7 x 13.8 m units,
  brown gable roofs with ridges along the rows (`ridge: 'short'` per unit), OSM ridge heights ~7.5 m. Wall colour
  assumed (brick-red).
- 612767851: one-storey 4 m block against AVW's south wall west of the skybridge (OSM M-NCPPC planimetry);
  purpose unknown.

## Not found / open questions
- No web search was available for part of the run (usage limit), so building dates and architects are mostly
  unverified (AVW construction year, CSIC ~1990s, fire station ~1990s from style).
