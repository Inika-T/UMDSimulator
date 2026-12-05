# East campus: research notes

The [December 2026 detail pass](#engineering-detail-pass-december-2026) records the current engineering models and their photo references. The first survey follows below.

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

## Engineering detail pass, December 2026

The counts below cover the linked visual references. The Maryland iMAP links open separate aerial photography surveys at the same campus coordinates. Ground photos establish materials, doors and façade details. Roof surveys establish footprints, sightlines and the positions of additions.

### A.V. Williams Building

The surveyed rooftop volumes now supply the mechanical skyline. The tall north plant room carries five louver banks set in light precast surrounds. Repeated paired windows remain in projecting pale strips on the brick wings. The east entrance and enclosed link appear across multiple aerial surveys.

6 images. [UMD Facilities 115](<https://facilities.umd.edu/sites/default/files/UMDBuildings/115.jpg>) · [Esri aerial](<https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-76.937385,38.989818,-76.935445,38.991318&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2019–20](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.937385,38.989818,-76.935445,38.991318&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2010–11](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2010_2011/MapServer/export?bbox=-76.937385,38.989818,-76.935445,38.991318&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2016–17](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2016_2017/MapServer/export?bbox=-76.937385,38.989818,-76.935445,38.991318&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2013–14](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2013_2014/MapServer/export?bbox=-76.937385,38.989818,-76.935445,38.991318&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>).

### Computer Science Instructional Center

The tall strip of gridded glass and projecting stone frame share the west entry axis. Separate doors sit on the red-brick end wall. The bridge remains at third-floor level. The stone surround follows the bay approximately.

7 images. [Photo 1](<https://facilities.umd.edu/sites/default/files/styles/optimized/public/UMDBuildings/406.jpg?itok=76blHXL2>) · [Photo 2](<https://www.cs.umd.edu/sites/default/files/csic.jpg>) · [Esri aerial](<https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-76.937159,38.989192,-76.935219,38.990692&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2019–20](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.937159,38.989192,-76.935219,38.990692&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2010–11](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2010_2011/MapServer/export?bbox=-76.937159,38.989192,-76.935219,38.990692&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2016–17](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2016_2017/MapServer/export?bbox=-76.937159,38.989192,-76.935219,38.990692&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2013–14](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2013_2014/MapServer/export?bbox=-76.937159,38.989192,-76.935219,38.990692&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>).

### Stanley R. Zupnik Hall

The vertical fins finish at the glazed volume’s cornice. Broad copper-colored horizontal screens wrap the separate inset top floor. The massing follows the campus design perspectives and later construction photos. Those views show different construction stages and do not establish the final spacing of every blade.

6 images. [Photo 1](<https://eng.umd.edu/sites/clark.umd.edu/files/zupnik-hall-construction1500x844.jpg>) · [Photo 2](<https://facilities.umd.edu/sites/default/files/styles/optimized/public/2026-01/Zupnik-news.jpg?itok=Ftwj9HH1>) · [Photo 3](<https://innovate.umd.edu/sites/default/files/2023-11/ZupnikHall.jpg>) · [Photo 4](<https://facilities.umd.edu/sites/default/files/styles/optimized/public/2024-09/Construction_ZupnikHall_08212024_RS_8697.jpg?itok=DBpIDOK1>) · [Photo 5](<https://facilities.umd.edu/sites/default/files/inline-images/ZupnikHallRenderingWEB.png>) · [Photo 6](<https://facilities.umd.edu/sites/default/files/styles/optimized/public/2025-06/Aerials_Construction_ZupnikHall_hmpg.jpg?itok=T-4PH7k6>).
