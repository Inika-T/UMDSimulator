# Zone stamp-hornbake: research notes

Zone covers Stamp and its neighbours (Nyumburu, ULG garage, Jones-Hill House / Cole Field House), the stadium's
north/south edge buildings (Gossett Team House, Tyser Tower, Varsity Sports Teamhouse), the Riggs Alumni Center, the
President's residence, the Bubble, small track/field buildings, plus The Clarice (relation `r9660599_1727`).
Hornbake Library itself is not in this zone's inventory.

Method: OSM tags (API), Wikimedia Commons, architect and UMD pages, Esri World Imagery at z18-20 with the OSM
outlines and a 25 m game-metre grid drawn on top. Imagery is offset about 4 m north-west of OSM in this area; specs
follow OSM. `parts` were cut from the OSM outlines with shapely (game metres, then lat/lon) so they tile each footprint
with no overlaps.

The following field notes record the first pass. Revised elevations and sources appear in the [second detail pass](#second-detail-pass).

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

## Second detail pass

### The Clarice Smith Performing Arts Center

The square brick piers and canopy ribs mark the Alumni Drive entrance. Above them are the Grand Pavilion clerestory, the flat-topped hip over Dekelboum and four tall, white-framed window panels on its east wall. Cafritz has broad expanses of brick. Short square posts line the courtyard walk. The hall heights and depth of the covered walk are estimated.

The twelve wing footprints share surveyed edges around the open School of Music courtyard. The map outline includes part of the drop-off canopy. Its roof and piers are modeled separately so players can walk under it to the glazed lobby doors. Ground-level camera checks cover the east facade and both courtyard approaches.

**8 views.** [Facilities drop-off](https://facilities.umd.edu/sites/default/files/UMDBuildings/386.jpg) · [Architect’s elevated exterior and plan](https://www.moorerubleyudell.com/project/clarice-smith-performing-arts-center/) · [Front wall](https://theclarice.umd.edu/sites/default/files/styles/header/public/2025-04/clarice-building-front.jpg) · [Clarice court](https://arboretum.umd.edu/sites/default/files/styles/UMDDL_image/public/2022-11/201009_DavidAndrews_TheClarice_ClariceCourtyard_Plants_DSC_4446.jpg) · [Library court](https://arboretum.umd.edu/sites/default/files/styles/UMDDL_image/public/2022-11/201009_DavidAndrews_TheClarice_MSPAL_LibraryCourtyard_Plants_DSC_4489.jpg) · [Music court](https://arboretum.umd.edu/sites/default/files/styles/UMDDL_image/public/2022-11/201009_DavidAndrews_TheClarice_SOMCourtyard_Plants_DSC_4476.jpg) · [Aerial](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-76.9521121,38.9894908,-76.9490622,38.9918775&bboxSR=4326&imageSR=3857&size=600,600&format=jpg&f=image)

### Adele H. Stamp Student Union

The Campus Drive portico has an open white balustrade with larger square posts, and the lettering sits on its outer frieze. The north entrance has a blue-green glass wall, a red projecting door surround and a thin metal canopy. The roof outline follows the existing slate and flat-roofed ranges. The exact position of the new vestibule along the north wall is estimated.

**7 views.** [Facilities](https://facilities.umd.edu/sites/default/files/UMDBuildings/163.jpg) · [Portico close-up](https://commons.wikimedia.org/wiki/File:UMD_Stamp.JPG) · [North vestibule](https://www.dpr.com/projects/university-of-maryland-stamp-student-union-north-entrance-renovation) · [South elevation](https://studentaffairs.umd.edu/sites/default/files/inline-images/exterior-stamp-student-union.png) · [Campus Drive](https://conferences.sigcomm.org/hotnets/2025/imgs/UMD_stamp.jpg) · [South entrance](https://www.tripadvisor.de/Attraction_Review-g41078-d26661325-Reviews-Jim_Henson_Statue_and_Memorial_Garden-College_Park_Maryland.html) · [Aerial](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-76.9454877,38.9875632,-76.9438986,38.9888067&bboxSR=4326&imageSR=3857&size=600,600&format=jpg&f=image)

### Jones-Hill House

The pale field-house vault rises 11 m above the eaves. Its north end wall has tall glass bays with horizontal transoms whose height follows the curved soffit. Four square limestone supports frame the older Campus Drive entrance. Pane spacing and pier depth are estimated.

**7 views.** [Facilities](https://facilities.umd.edu/sites/default/files/UMDBuildings/162.jpg) · [Historic south front](https://commons.wikimedia.org/wiki/File:Cole_Fieldhouse_OUTSIDE.jpg) · [Glass wall from inside](https://www.cannondesign.com/img/1f79e0fa-9056-4677-b298-af0333f07001/004800_00_N84_cdwebsite.jpg) · [Glazing at the walk](https://www.cannondesign.com/img/c3b84f03-0ac8-4534-87c3-2f430a97239e/004800_00_N100_cdwebsite.jpg) · [North elevation](https://www.cannondesign.com/img/c3b84f03-0ac8-4534-87c3-2f430a97239e/004800_00_N71_cdwebsite.jpg) · [Field and roof trusses](https://www.cannondesign.com/img/8dd99615-11a4-4401-978c-1ccf91da0c54/004800_00_N17_cdwebsite.jpg) · [Aerial](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-76.9488854,38.9868256,-76.9454091,38.9895460&bboxSR=4326&imageSR=3857&size=600,600&format=jpg&f=image)

### Samuel Riggs IV Alumni Center

The office wing steps back and forward in four gabled pavilions. Dormers rise on each garden and street roof slope. Paired chimneys mark the ends. A white gallery runs along Orem Hall toward the garden and rotunda. The small round openings and individual garden gates are simplified.

**7 views.** [Facilities gallery elevation](https://facilities.umd.edu/sites/default/files/UMDBuildings/407.jpg) · [Four construction and completion views (oculus, end gable, garden, hall shell)](https://colleen-nasta.squarespace.com/umd-riggs) · [Garden and office facade](https://commons.wikimedia.org/wiki/File:UMD_Riggs_Alumni_fountain.JPG) · [Aerial](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-76.9494783,38.9887926,-76.9477228,38.9901664&bboxSR=4326&imageSR=3857&size=600,600&format=jpg&f=image)

### Gossett Hall

The drive approaches a one-storey recessed court. Four wall segments follow the concave entrance, with a continuous cream fascia, square piers and the current GOSSETT HALL lettering. The brick wing toward the stadium rises above it. Roof heights and fascia curvature are estimated.

**7 views.** [Facilities, older lettering](https://facilities.umd.edu/sites/default/files/UMDBuildings/379.jpg) · [Front court](https://umterps.com/news/2023/5/10/the-barry-mary-gossett-center-for-academic-personal-excellence-ten-maryland-teams-earn-perfect-academic-progress-rate-scores) · [Entry and foreground statue](https://www.mdsg.umd.edu/fellowship-experiences/intro-grad-school-class) · [Central doors](https://umterps.com/sports/2013/4/9/about-academic-support.aspx) · [Frontage from the drive](https://umpd.umd.edu/about-us/our-units-and-offices) · [Statuary and fascia](https://umterps.com/news/2024/3/20/the-barry-mary-gossett-center-for-academic-personal-excellence-2023-24-maryland-winter-academic-all-big-ten-honorees-announced) · [Aerial](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-76.9469317,38.9892801,-76.9456501,38.9902831&bboxSR=4326&imageSR=3857&size=600,600&format=jpg&f=image)

### Tyser Tower and the south concourse

The tower has five horizontal bands of glazed suites toward the field. The glazing follows each turn in the bowl, while the street elevation has brick bays, punched windows, a pale parapet and Maryland lettering. The low concourse has brick walls and an overhanging roof edge. The suite mullion spacing and concourse openings are approximate.

**7 views.** [Facilities field side](https://facilities.umd.edu/sites/default/files/UMDBuildings/361.jpg) · [Clark street elevation](https://www.clarkconstruction.com/our-work/projects/umd-tyser-tower) · [Street perspective, oblique rear, garden and night game](https://www.ballparchitecture.com/tyser-tower-at-secu-maryland-stadium) · [Aerial](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-76.9486485,38.9891255,-76.9470444,38.9903807&bboxSR=4326&imageSR=3857&size=600,600&format=jpg&f=image)

### University House

The residence has a tall two-storey central range under a steep roof, short links and two lower cross wings. Paired end chimneys and a small white porch with a flat top flank the entrance view. The side and rear roof intersections are estimated from the aerial and published site plan.

**7 views.** [Facilities front](https://facilities.umd.edu/sites/default/files/UMDBuildings/164.jpg) · [Front at dusk](https://umdarchives.wordpress.com/wp-content/uploads/2015/02/university_house_090913_cropped.jpg?w=640) · [Front elevation](https://somd.com/news/headlines/2012/images/14852-1.jpg) · [Site plan](https://somd.com/news/headlines/2012/images/14852-2.jpg) · [Fanlight and porch](https://driskellcenter.umd.edu/sites/default/files/2020-10/university-house.jpg) · [Side approach](https://sustainability.umd.edu/sites/default/files/2021-08/UniversityHouse.jpg) · [Aerial](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-76.9533116,38.9886217,-76.9522403,38.9894601&bboxSR=4326&imageSR=3857&size=600,600&format=jpg&f=image)
