# Zone stamp-hornbake: research notes

Zone covers Stamp and its neighbours (Nyumburu, ULG garage, Jones-Hill House / Cole Field House), the stadium's
north/south edge buildings (Gossett Team House, Tyser Tower, Varsity Sports Teamhouse), the Riggs Alumni Center, the
President's residence, the Bubble, small track/field buildings, plus The Clarice (relation `r9660599_1727`).
Hornbake Library itself is not in this zone's inventory.

Method: OSM tags (API), Wikimedia Commons, architect and UMD pages, Esri World Imagery at z18-20 with the OSM
outlines and a 25 m game-metre grid drawn on top. Imagery is offset about 4 m north-west of OSM in this area; specs
follow OSM. `parts` were cut from the OSM outlines with shapely (game metres, then lat/lon) so they tile each footprint
with no overlaps.

## The Clarice Smith Performing Arts Center (`r9660599_1727`)
- Moore Ruble Yudell (design) with Ayers Saint Gross, opened 2001, 318,000 sq ft, six venues. Concept: an "academic
  village" of halls along a winding arcade/lobby spine; brick to match campus. The halls are the big boxes; low
  2-3 storey brick wings (classrooms, offices, library) fill in between.
- Materials: red-orange brick (`#a4553d`), cast-stone/limestone base course and a cream band under the parapets
  (`#e2d6bd`), white-framed glass bays and lanterns, grey standing-seam metal roofs. The roofs are grey zinc /
  standing seam in every photo (light grey `#959ca1` on the concert hall, darker `#5e646a` gables on the music wing).
  No copper seen.
- Massing, matched from the architect's site plan (rotated 90 deg so north is up) to the aerial:
  - Dekelboum Concert Hall: long box x -748..-721, z -536..-478 (game m) right behind the entrance, tall walls with
    four white vertical slot panels, hip roof (reads as a truncated hip from the drive). ~20 m eave + roof.
  - Ina & Jack Kay Theatre: plain windowless brick fly tower (tallest, ~26 m), NW of the lobby; audience block with
    six smoke hatches on the roof next to it (~18 m).
  - Cafritz Foundation Theatre block at the NE corner by the drop-off (~15 m).
  - Kogod Theatre: flat box west of the concert hall (~16 m).
  - Grand Pavilion lobby: D-shaped curved roof NE of the concert hall, clerestory skylights along the spine (~14 m).
  - School of Music wing (SE): 2-3 storeys under dark standing-seam gables, glass stair lanterns.
  - Michelle Smith Performing Arts Library (NW): low wings with pitched metal roofs around a courtyard.
  - Theatre/dance wings to the S and SW: 2-3 storey flat-roofed brick (~11.5 m).
- Entrance: off the Alumni Drive circle (NE). Glass-roofed porte-cochère on brick piers with stone caps, a wide
  shallow-stepped plaza, and "CLARICE SMITH PERFORMING ARTS CENTER" in metal letters on the brick wall to its right.
- Uncertain: the exterior "arcade". The architects' arcade is mostly the interior lobby spine; outside there are
  pergolas/loggias on the courtyards. The spec puts a low arcade on the south courtyard as an interpretation.
  Exact heights are estimated from photos (no elevations found). The OSM outline matches the aerial well.
- Sources: https://www.moorerubleyudell.com/project/clarice-smith-performing-arts-center/ (photos incl. aerial
  view from the stadium and the site plan), https://commons.wikimedia.org/wiki/File:Clarice_Smith_Performing_Arts_Center.jpg,
  https://theclarice.umd.edu/about (front photo clarice-building-front.jpg), https://arboretum.umd.edu/clarice,
  https://en.wikipedia.org/wiki/Clarice_Smith_Performing_Arts_Center.

## Adele H. Stamp Student Union (23543832)
- 1954 Georgian core, many additions. South front on Campus Drive: projecting portico of 4 giant white Tuscan
  columns, flat entablature lettered ADELE H. STAMP STUDENT UNION with a balustrade on top, broad steps (about 8)
  with railings, white double doors. Portico centre at about x -263 (from z20 imagery).
- 3 storeys of red brick, white 12-over-12 sash windows, slate roofs with gabled dormers over the S, W and E ranges;
  flat tan roofs over the infill between them and over the 1970s-2000s north half (with a curved drum by the bus loop).
- Spec: mansard main block (slate all round, flat centre), hip on the NW block, flat north part; portico + sign,
  dormers, north and east entrances with canopies. Replaces the buildings.js OVERRIDE.
- Sources: https://commons.wikimedia.org/wiki/File:UMD_Stamp.JPG, aerial z19/z20.

## Jones-Hill House / Cole Field House (23502754)
- 1955 field house turned (2019-22, CannonDesign / Gilbane) into the football facility. Preserved south front on
  Campus Drive: 3-storey red brick with white sash windows and a centre portico of square limestone piers under the
  frieze "WM. P. COLE JR. STUDENT ACTIVITIES BUILDING".
- Arena: curved-purlin (barrel) roof on steel arches, crown about 86 ft (26 m) over the field, white membrane in the
  aerial; extended 75 ft north with a glazed end wall facing the stadium. New 2-3 storey wings (brick, grey metal
  panel, glass) wrap three sides with dark flat roofs. The outdoor practice fields to the west are outside the outline.
- OSM height 41 m is too high; spec uses 15 m eave + barrel for the arena, 12 m wings, 15 m front.
- Sources: https://commons.wikimedia.org/wiki/File:Cole_Fieldhouse_OUTSIDE.jpg, https://www.cannondesign.com/work/jones-hill-house,
  https://www.enr.com/articles/41455-project-team-breathes-new-life-into-field-house.

## Samuel Riggs IV Alumni Center (23972895)
- Hugh Newell Jacobsen, 2005. Four-storey administration wing of pale, whitewashed-looking brick (`#d6bfae`) as four
  gabled pavilions with rows of dormers and end chimneys; Orem Alumni Hall, a smooth white gabled hall with deep
  arched openings; a white rotunda at the hinge; walled garden with a fountain and brick gate piers to the north.
- Uncertain: the rotunda's height/roof (shown as a white drum, flat roof).
- Sources: https://colleen-nasta.squarespace.com/umd-riggs (construction + finished photos),
  https://commons.wikimedia.org/wiki/File:UMD_Riggs_Alumni_fountain.JPG, https://alumni.umd.edu/news/the-legacy-hugh-newell-jacobsen-51.

## Nyumburu Cultural Center (23543883)
- Low brick building east of Stamp: one storey on the Stamp side, two on the lower side; buff and black zig-zag brick
  band, standing-seam grey-green pyramidal/hip roof, glazed double door under a black name sign.
- Sources: https://commons.wikimedia.org/wiki/File:Nyumburu_Cultural_Center.jpg, https://commons.wikimedia.org/wiki/File:UMD_Nyumburu.JPG.

## Smaller and unnamed buildings
- 697009883: octagonal brick pavilion with slate pyramid roof in Stamp's east plaza (OSM height 11.2 too tall -> 4.5).
- 26764609 HVAC Building: small brick box.
- 23502756 Union Lane Garage: open-top deck, ~4 levels; brick cladding assumed (no photo checked).
- 24304953 Satellite Central Utilities: brick service building, low gable (OSM roof:shape=gabled).
- 23579497 Gossett Football Team House: brick + glass, flat roofs; no close photo.
- 25215513 Tyser Tower: press box/suites tower over the south stands; glass to the field.
- 980371044: stadium concourse building under Tyser.
- 980371045 (stadium stands): already skipped by landmarks.js (`SKIP_IDS`), not specced.
- 23547219 Varsity Sports Teamhouse: 2-storey brick, flat roof; footprint trimmed off the hitting dome.
- 980367323: teal fabric barrel structure (batting cages) at Shipley Field.
- 612768245 + 612767795: two overlapping OSM copies of one dugout/bullpen shed at Shipley Field (z-fighting). The
  first gets the merged outline, the second is hidden. (Possibly the "shed next to the baseball field" glitch.)
- 612764322 President Residence: Georgian brick house; portico assumed, no photo.
- 24942385 Bubble Practice Facility: white air-supported dome.
- 24942280 Track/Soccer Ticket Booth: OSM height 15.3 m wrong for 18 m2 -> 3 m.
- 23546057: long building on the west side of Kehoe Track.
- Left generic (trivial or nothing better known): 980371039, 980371040, 23546111, 1499355469 (concourse under the
  stands north of Stamp), 1183444263/54/64/75, 612764320/21/47, 612768336/541/741, 613935030/202.
