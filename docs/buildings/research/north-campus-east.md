# north-campus-east: research notes

The [December 2026 detail pass](#engineering-detail-pass-december-2026) records the current engineering models and their photo references. The first survey follows below.

Zone: North Campus residence halls and dining (Heritage Community, Cambridge Community), the Regents/Stadium Drive
academic buildings north of Campus Drive (Atlantic, PSC, IPST, Kim, Clark, agriculture), and the Route 1 strip.
Spec file: `src/bldg/specs/north-campus-east.js`. Custom builders: `src/bldg/custom/north-campus-east.js`.

Also specced here (inventory zone `north-campus-west`, assigned to this agent by the task, so the north-campus-west
agent should skip them): La Plata 23543912, Ellicott 23502767, Hagerstown 23502732, Denton 23545038,
Elkton 23502736, Easton 23545068, Oakland 120379719. Not touched: The Diner 23579583, 251 North 23899291.

Method: OSM tags (API), OSM map extract around the plaza (footways, `tunnel=building_passage`, steps, entrance
nodes, the beach-volleyball pitch), umd.io building list for names of unnamed ways, Esri World Imagery z18-20 with
the game's footprints and a 25 m game-coordinate grid drawn on top, game terrain heights sampled from
`data/terrain.bin.gz`, photos from UMD Today, UMD Resident Life hall pages and Wikimedia Commons.

## Heritage Community (2021-22)

Ayers Saint Gross (design) with Holder Construction (design-build); 303,500 GSF, 902 beds, LEED Silver. Three
buildings around a central plaza with "centralized building entrances at the same elevation on the plaza level";
an elevator in the dining hall links the plaza to Stadium Drive (the plaza sits roughly 4-5 m above the street).

### Yahentamitsi Dining Hall (981881553)
- Opened fall 2022; 60,000 sf, 1,000 seats; name is Algonquian (Piscataway) for "a place to go to eat".
- Two storeys. Lower floor (University Honors Commons, servery) at Stadium Drive level; upper floor (dining)
  opens onto the plaza. A second-floor patio/balcony "overlooking athletics facilities" at the SW corner under the
  roof slab, with a wood soffit.
- Look: floor-to-ceiling glass curtain walls on both floors, slim dark mullions; a thick charcoal roof slab /
  fascia overhanging all round; a thinner dark sloped fascia between the floors; a terracotta/red brick wall
  element at the NW where the grand stair meets the building. Flat white membrane roof with mechanical units.
- Colours: fascia/metal `#2f3337`-`#3a3e43`, glass `#3d4a52`, roof `#d9d9d6`.
- Height 11.5 m above Stadium Drive (OSM 8.24 m is the plaza-side height; in the game the base sits on the slope
  and ~8.5 m shows above the plaza, which matches).
- Entrances: OSM nodes at (-261,-573) W notch, (-246,-606) north/plaza, (-267,-545) west; street entrance on the
  south. Grand stair from Stadium Drive up to the plaza in the gap between YDH and Johnson-Whittle (OSM steps
  1056440490, photo below). In the game terrain that rise happens at z -511..-531, so the stair is placed there.
- Sources: https://today.umd.edu/a-new-recipe-for-success (exterior photo YahentamitsiDiningHall_Exterior_08012022),
  https://today.umd.edu/umd-honors-piscataway-heritage-at-yahentamitsi-dining-hall-dedication,
  https://today.umd.edu/what-you-need-to-know-in-fall-2022-dining-services, ASG project page.
- Uncertain: exact position of the south street door; the SW covered terrace is not modelled.

### Pyon-Chen Hall (964453319)
- Opened fall 2021; six storeys, 131,000 sf, "between LaPlata Beach and Maryland Stadium". Named for Pyon Su and
  Chunjen Constant Chen.
- Plan: a U opening south onto the plaza; the long north bar faces La Plata Beach. OSM outline matches the aerial
  (imagery is shifted ~3 m west).
- Look: off-white panel cladding (`#ecebe5`) with recessed light-grey strips behind tall, narrow dark-framed
  windows (often paired); glazed corner bays (3x3 window grids); ground floor mostly glass on a red-brown brick
  base (`#9a4a36`); dark charcoal canopy/fascia (`#33373c`). Flat roof, small parapet.
- ARCHWAY: OSM footway `tunnel=building_passage` 981881555 runs N-S through the north bar at x -271.6, from the
  courtyard face (z -652.7) to the beach face (z -666.5); the courtyard walk (981881557) lines up with it and a
  footway continues to the beach (1052256926). The Res Life photo shows the opening: one tall storey high
  (~4.6 m), roughly 7 m wide, under a dark projecting canopy lettered "Pyon-Chen Hall", glass lounge walls on the
  left. Spec: `archway from [-271.6,-648] to [-271.8,-670], width 7, height 4.6` + canopy/sign on the courtyard face.
- Steps from the north side down to the beach: OSM steps 623184244 at x -290 (z -672..-680), game terrain drops
  7.5 -> 6.3 m there.
- Sources: OSM 964453319 / 981881555; https://reslife.umd.edu/explore-halls/residence-halls/heritage-community
  (pyon-chen-hall-card photo); https://today.umd.edu/peek-inside-pyon-chen-hall-...; UMD Today dedication photos.
- Uncertain: the `facing:` edge used for canopy/sign/glassBox should resolve to the courtyard face of the north
  bar; at=0.9 assumes that segment runs x -295 (left) to -269 (right). Check in a screenshot.

### Johnson-Whittle Hall (964453320)
- Opened fall 2022; six storeys (UMD Today). Named for Elaine Johnson Coates and Hiram Whittle.
- Plan: an L; long wing N-S on the west (x -352..-337), short wing E-W toward Stadium Drive, ending at x -282.
- Same cladding as Pyon-Chen. Main entrance under a large dark canopy with raised letters "JOHNSON-WHITTLE HALL"
  (Res Life photo), facing the plaza/grand stair at the inner corner (OSM entrance node (-295,-563)); more doors at
  the south end (-291,-523), south face (-321,-550), east (-282,-543) and west (-350,-602).
- OSM had no height; 21.4 m like Pyon-Chen.

### La Plata Beach
- OSM `leisure=park` 23579568 "La Plata Beach": the lawn between La Plata Hall (west), Pyon-Chen (south),
  Lot N4/Cumberland (east) and Valley Drive (north).
- Sand volleyball: OSM `leisure=pitch sport=beachvolleyball` 23579569, x -262.3..-231.0, z -744.5..-720.2.
  The aerial shows one sand pit with TWO courts side by side (each ~9 x 18 m, nets running E-W at z -734, long
  axis N-S), centres x -254.8 and -240.1. Specced as two `volleyball` extras, `rotation: 0`. If the renderer's
  default court has its long axis along x, use rotation 90.

## Ellicott community (1960s high-rises)
La Plata (23543912), Ellicott (23502767), Hagerstown (23502732) are near-identical slabs: red brick, white
6-over-6 sash windows in a regular grid, a one-storey limestone-clad ground floor with the hall name cut in a
frieze, double doors with limestone surrounds and lanterns, flat roofs. Photos (Res Life cards) show 9+ brick
floors over the limestone base; specced as 10 floors, 32.5 m. OSM levels: La Plata 10, Ellicott 9,
Hagerstown 6 (wrong). La Plata's entrance block projects on the east (beach) face with steps down (OSM steps
695521146/7) and a matching one on the west.

## Denton community
Denton (23545038), Elkton (23502736), Easton (23545068): same era and brick, 8-9 floors. Denton has a one-storey
limestone entrance pavilion with arched windows and pedimented doors up brick-walled steps; ground-floor windows
of the tower are round-arched. Elkton: tall arched ground-floor windows with limestone surrounds, name lettered
above. Easton: limestone ground-floor band with a small pedimented door.

## Oakland Hall (120379719)
2011. Brick upper floors over a two-storey cream precast base, a cream precast + glass central tower with the
entrance, glazed corner bays, metal-clad penthouse. ~9-10 floors in the Res Life photo (OSM 8 levels).

## Cambridge Community
- Cumberland (23543927, 8 floors) and Centreville (23543957, 9 floors): long N-S brick slabs, white sash windows,
  small limestone porticos (paired columns, flat entablature, "CUMBERLAND HALL") up a flight of steps.
  Centreville has a rooftop penthouse with an antenna.
- Cambridge Hall (23543940): four floors, brick, flat roof; a giant colonnaded portico (six columns, flat
  entablature lettered "CAMBRIDGE HALL") centred on the south face (bump visible in the aerial).
- Chestertown (23543980) and Bel Air (23543989): five-floor brick blocks with white sash windows and limestone
  door surrounds.
- Cambridge Community Center (23547135): two-storey cross-plan brick building with grey hipped roofs (aerial only).
- Source: https://reslife.umd.edu/explore-halls/residence-halls/cambridge-community (hall photos).

## Academic buildings
- Jull Hall (23544006): small brick building, slate gable roof with dormers (aerial only).
- Atlantic Building (23579495): former Computer and Space Sciences building; brick, ~4 floors, flat roofs. The
  west wing has a pitched slate roof with a south pediment in the aerial (not modelled). No photo found.
- Physical Sciences Complex (relation 2909990, 2013): brick + glass, oval glazed atrium on the west (glassBox).
- IPST (23580194): small three-storey brick block.
- School of Public Health (23545670): large 1970s brick complex, flat roofs (aerial only).
- Terrapin Trail Parking Garage (23502762): concrete deck garage, roof covered by solar canopies.
- Kim Engineering Building (23937556, 2005): red brick wings with glass curtain bays and cast-stone trim; white
  glazed four-storey rotunda on the plaza (custom `kimRotunda`, centre [339,-548], r 8.5 m from the aerial).
  Commons photo "Jeong H Kim Engineering Bldg (4342883632)".
- A. James Clark Hall (2017): brick piers/base, large glass curtain wall with copper-coloured vertical fins, white
  metal-panel top storey. OSM has two shapes: the M-NCPPC outline 1499355421 (h 38.4) and the named, self-
  overlapping sliver 363185813 (h 29.7). Spec puts Clark Hall on 1499355421 with a clean union footprint and hides
  363185813. 1499355420 is the lower north wing. Commons photo "A. James Clark Hall at street level".
- Animal Science / Agricultural Engineering (relation 20447083, named via umd.io): 1960s brick quadrangle.
- Energy Research Facility, Biomolecular Sciences, Technology Advancement, Manufacturing, Neutral Buoyancy
  (windowless high bay), CARF, Engineering Annex (grey pitched roofs), Field Hockey & Lacrosse Complex: brief
  specs from the aerial.
- Barns along Regents Drive (Sheep, Horse, Poultry, Cattle 1499355498 via umd.io, Agriculture Shed, Animal
  Science Service): red farm buildings with grey gable roofs (Horse Barn gambrel); colours guessed.

## Route 1 (off campus, brief)
The Varsity, University View (relation 20447084, 16 floors, via umd.io), University View II (20447086), Alloy by
Alta, Spellman House, Cambria hotel, Route 1 garage (696060582, multi-storey parking), Best Western, Peter Chang,
Denny's, Taco Bell, McDonald's, Tiger Mart, CVS, Vigilante Coffee, Cypress Building: colours/heights/storefronts
from the aerial and general knowledge only.

## Not specced (generic is fine)
Small unnamed sheds and kiosks (612767794, 612768499, 1499355422, 1183440456, 1183440428, 612768324/530,
612768724, 612768399, 1183440430, 1183440468, silo 1499355451), the low Route 1 retail strip 1499355458 /
1499355466 / 1499355507 / 1499355513 / 1499355515, and the small gabled houses 1499355447/478/495/501/502/503/506.

## North edge follow-up (inventory widened)
The wider inventory box added ~29 ids along the north edge. Research with curl/WebFetch/WebSearch only (no
screenshots: machine low on memory). Building numbers, years and floor areas from the Facilities building inventory
(https://facilities.umd.edu/info-resources/building-inventory) and umd.io; photos from
facilities.umd.edu/sites/default/files/UMDBuildings/<n>.jpg; layout from Esri World Imagery z19.
Note: OSM's place_number tags swap 124/328. Facilities: 124 = Grounds Material & Equipment (7,372 sf), 328 = Grounds
Operations & Maintenance (3,157 sf); matched to the OSM ways by area. Most inventory heights here (11.8 to 13.6 m on
one-storey sheds, 10.6 m on a hoop house, 12.5 m on the car wash) were defaults or wrong and are overridden.

Grounds yard off Landscape Lane (west of Xfinity Center):
- Environmental Services Facility (24941716, bldg 344, 1985): one-storey beige block box (~5 m) with a flat roof full of
  ducts/fans, behind a barbed-wire fence.
- Wye Oak Building (24941728, bldg 428, 2013): two storeys (~8.4 m), red-brick ground floor, light grey horizontal
  metal siding above, flat roof, recessed glass lobby under the cantilevered upper floor at the north end (east side,
  assumed). Modelled as two stacked parts (brick 0-4 m, siding 4-8.4 m).
- Grounds Material and Equipment Building (26764679, bldg 124, 1988): 49 m long one-storey painted-block garage with
  ~7 roll-up bays and a grey shingle gable roof.
- Grounds Operations and Maintenance (24941788, bldg 328, 1988): pre-engineered grey ribbed-metal shed with brown
  trim and low-pitch metal roof, attached to the east end of 124.
- Heavy Equipment Building (368483993, bldg 426, 2012): ~9 m high bay in light grey horizontal ribbed metal with three
  big white roll-up doors (north, inferred), plus a lower west wing with a canopied door.
- Herbicide/Pesticide Storage (1183440429, bldg 327): tiny white block shed with a weathered dark gable.
- 612768078: round ~16 m structure with a ribbed conical roof (aerial) = probably the road-salt dome; cone roof.
- 699660033: white hoop house by the research greenhouses; barrel roof ~3.8 m.
Shuttle-UM Base (612767793, bldg 424, 2012): one-storey red-brick building, grey split-face base, brick pilasters with
cast-stone caps through a flat parapet, grey four-pane windows. OSM roof:shape=gabled is wrong.

Route 1 north end (brief, aerial + public info):
- Tempo (relation 19050997, 8430 Baltimore Ave, Gilbane, 2022, 8 storeys, 296 units): off-white panel bays with
  charcoal recessed strips, dark masonry/retail base, glazed corner tower with a vertical "TEMPO" panel. Only a
  developer rendering found (hyattsvillewire.com 2020-11-04); tower placed at the SE corner on Route 1 (uncertain).
- 7-Eleven (612768053), College Park Car Wash (700437469, long low gable-roofed wash bays), 8505 Baltimore Ave
  (302528831, two-storey building with brown gable roof).

Not specced (generic is fine): 302528826 (two-storey flat-roofed retail, 8507 Baltimore Ave), the long dark-roofed
yard shed 612767790, 612767945, and small sheds/kiosks 612767789, 612767791, 612767792, 612767808, 612767809,
612767869, 612767883, 612767996, 612768044, 612768875, 1183440433, 1183440452 (softball/turf field sheds, shuttle-lot
booths, yard sheds). Ids listed as skipped in the section above remain skipped.

## Engineering detail pass, December 2026

The counts below cover the linked visual references. The Maryland iMAP links open separate aerial photography surveys at the same campus coordinates. Ground photos establish materials, doors and façade details. Roof surveys establish footprints, sightlines and the positions of additions.

### A. James Clark Hall

Copper-colored horizontal blades wrap four surveyed edges above the glazed lobby. Their varying gaps break up the long street elevation. The terra-cotta sign band, yellow-framed entry and pale penthouse sit at separate elevations. Louver spacing is estimated from the photographs. The north annex retains its lower profile.

6 images. [Photo 1](<https://sustainability.umd.edu/sites/default/files/styles/optimized/public/2021-08/ajamesclark.jpg?itok=trEc5rwT>) · [Photo 2](<https://website-media.com/wft-engineering/wft-engineering-2024/2017/10/20014232/UMD-AJC-9-scaled.jpg>) · [Photo 3](<https://facilities.umd.edu/sites/default/files/UMDBuildings/429.jpg>) · [Photo 4](<https://images.squarespace-cdn.com/content/v1/62f430098500ea7391741592/5c0b5fff-2b0f-49be-a40f-156db5cdc151/UMD_at_night_3.10.21-6.JPG>) · [Photo 5](<https://website-media.com/wft-engineering/wft-engineering-2024/2017/10/20014235/UMD-AJC-6.jpg>) · [Esri aerial](<https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/200387/150095>). Ballinger identifies the solar screen’s DNA motif. [Architect’s design account](https://www.ballinger.com/design/a-james-clark-hall/).

### Jeong H. Kim Engineering Building

The white cylindrical entrance now rises through the main cornice. Its radius follows the mapped arc. Slim piers and silver bands separate four floors of muted glass, and the glazed courtyard wing meets the drum. The rear elevation is less well documented.

8 images. [Photo 1](<https://calce.umd.edu/sites/calce.umd.edu/files/XALCE.jpg>) · [Photo 2](<https://phoqus.us/images/keb.jpeg>) · [Photo 3](<https://images.squarespace-cdn.com/content/v1/58d121b2579fb3b3c01bfd0f/7b548637-d502-47e0-8397-c2b63939336f/KimBuilding.jpg>) · [Photo 4](<https://blog.umd.edu/nanophotonics-lab/files/2020/09/Kim-Building.jpeg>) · [UMD Facilities 225](<https://facilities.umd.edu/sites/default/files/UMDBuildings/225.jpg>) · [Esri aerial](<https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-76.939011,38.990202,-76.937071,38.991702&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2019–20](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.939011,38.990202,-76.937071,38.991702&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2016–17](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2016_2017/MapServer/export?bbox=-76.939011,38.990202,-76.937071,38.991702&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>).

### Physical Sciences Complex

The building now wraps a red-and-clear glass ellipse laid out from the surveyed courtyard ring. Two overhead links let pedestrians enter from the north and leave to the south. The four levels of glass carry alternating panels. Panel sequence and mullion spacing approximate the photographs.

9 images. [Photo 1](<https://indico.cern.ch/event/1248281/attachments/2583965/4457298/PSC_5.jpg>) · [Photo 2](<https://qlab.umd.edu/sites/default/files/inline-images/PSC_Ellipse_10162017_9310-1s.jpg>) · [Photo 3](<https://wps3.dbknews.com/uploads/2019/04/e77c2f8b67575921005b4e61bc433b5c.jpeg>) · [Photo 4](<https://hiddenumd.weebly.com/uploads/2/3/1/8/23183626/9963389_orig.jpg>) · [Esri aerial](<https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-76.942536,38.990138,-76.940596,38.991638&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [Latest iMAP](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery/MapServer/export?bbox=-76.942536,38.990138,-76.940596,38.991638&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2019–20](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.942536,38.990138,-76.940596,38.991638&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2016–17](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2016_2017/MapServer/export?bbox=-76.942536,38.990138,-76.940596,38.991638&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2013–14](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2013_2014/MapServer/export?bbox=-76.942536,38.990138,-76.940596,38.991638&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>). The architect describes the north–south passage and its use as a campus route. [HDR project](https://www.hdrinc.com/portfolio/university-maryland-physical-sciences-complex).

### Institute for Physical Science and Technology

A stone entrance surround and low name panel sit below two rows of narrow sash. A pale sill course runs across the red-brick elevation. The free-standing rectangular plan is clear across the aerial surveys. Window rhythm on the service side is inferred.

6 images. [UMD Facilities 085](<https://facilities.umd.edu/sites/default/files/UMDBuildings/085.jpg>) · [Esri aerial](<https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-76.941942,38.990136,-76.940002,38.991636&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2019–20](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.941942,38.990136,-76.940002,38.991636&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2010–11](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2010_2011/MapServer/export?bbox=-76.941942,38.990136,-76.940002,38.991636&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2016–17](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2016_2017/MapServer/export?bbox=-76.941942,38.990136,-76.940002,38.991636&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2013–14](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2013_2014/MapServer/export?bbox=-76.941942,38.990136,-76.940002,38.991636&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>).

### Atlantic Building

The west wing faces a paved plaza with a round green-glass entrance bay, recessed brick arcade and raised central pediment. The hip roof surrounds a flat mechanical deck. The classroom wings to the east keep their flat roofs. Bay width and the arcade setback are estimated.

7 images. [Photo 1](<https://facilities.umd.edu/sites/default/files/UMDBuildings/224.jpg>) · [Photo 2](<https://mariajmolina.github.io/IMG_fun2025.jpg>) · [Esri aerial](<https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-76.943415,38.990199,-76.941475,38.991699&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2019–20](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.943415,38.990199,-76.941475,38.991699&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2010–11](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2010_2011/MapServer/export?bbox=-76.943415,38.990199,-76.941475,38.991699&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2016–17](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2016_2017/MapServer/export?bbox=-76.943415,38.990199,-76.941475,38.991699&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2013–14](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2013_2014/MapServer/export?bbox=-76.943415,38.990199,-76.941475,38.991699&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>).

### School of Public Health

The high glazed entrance sits between brick volumes on the south side. Three steel posts on stone bases support the slightly pitched wood-lined canopy. The historic photos show changes to the eastern wing. The distance from the canopy edge to the plaza is estimated.

8 images. [Photo 1](<https://facilities.umd.edu/sites/default/files/styles/optimized/public/UMDBuildings/255.jpg?itok=Om_s9GcR>) · [Photo 2](<https://sph.umd.edu/sites/default/files/2020-11/%20Box-IMG_8134-SPH-Building-600x600.JPG>) · [Photo 3](<https://sph.umd.edu/sites/default/files/styles/optimized/public/2021-02/FLK-43566318905-sph-builing-press-release-ft-image.jpg?itok=M3CHJTf1>) · [Esri aerial](<https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-76.944081,38.992664,-76.942141,38.994164&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2019–20](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.944081,38.992664,-76.942141,38.994164&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2010–11](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2010_2011/MapServer/export?bbox=-76.944081,38.992664,-76.942141,38.994164&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2016–17](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2016_2017/MapServer/export?bbox=-76.944081,38.992664,-76.942141,38.994164&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2013–14](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2013_2014/MapServer/export?bbox=-76.944081,38.992664,-76.942141,38.994164&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>).

### Jull Hall

A white four-column porch supports a pediment and name frieze on the central projection toward the road. The low sash-window wings and dormers follow the original rectangular mass. Trees screen much of the side elevations.

7 images. [UMD Facilities 227](<https://facilities.umd.edu/sites/default/files/UMDBuildings/227.jpg>) · [Esri aerial](<https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-76.944580,38.990034,-76.942640,38.991534&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [Latest iMAP](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery/MapServer/export?bbox=-76.944580,38.990034,-76.942640,38.991534&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2019–20](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.944580,38.990034,-76.942640,38.991534&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2010–11](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2010_2011/MapServer/export?bbox=-76.944580,38.990034,-76.942640,38.991534&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2016–17](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2016_2017/MapServer/export?bbox=-76.944580,38.990034,-76.942640,38.991534&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2013–14](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2013_2014/MapServer/export?bbox=-76.944580,38.990034,-76.942640,38.991534&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>).
