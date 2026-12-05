# Research notes: engineering-iribe zone

The [December 2026 detail pass](#engineering-detail-pass-december-2026) records the current engineering models and their photo references. The first survey follows below.

Specs: `src/bldg/specs/engineering-iribe.js`. 24 inventory buildings in this zone, plus the Brendan Iribe Center
(684949095) and its vestibule part (698370196), which the inventory lists under `east-campus`.

Not in this zone despite the task wording: A. James Clark Hall (363185813) and Jeong H. Kim Engineering
(23937556) are `north-campus-east`; A.V. Williams (23502735), Zupnik Hall, Wind Tunnel and CSIC are `east-campus`.
They are left to those zones so each id is specced once. Their old looks in `src/buildings.js` OVERRIDES
(Clark/Kim `modernBrick`) are for those agents to replace; the Iribe override (`glass`, `#c9ced1`, h 30) is
replaced by the spec here.

Imagery: Esri World Imagery z18 to z20. It is several years old in this area (no IDEA Factory, old Chemistry
Wing One, Zupnik under construction), so anything built after about 2020 was judged from photos.

## Brendan Iribe Center for Computer Science and Engineering (684949095)

- Architect HDR (Brian Kowalchuk), opened 26 April 2019, 215,600 sq ft, six storeys, $152 M.
- **Tower:** a boomerang-plan six-storey glass tower. South bar along Campus Drive and a NW wing along Paint
  Branch Drive meet in a big curve at the SW corner. Facade: blue-grey reflective curtain wall in floor-high
  ribbons, each floor edge capped by a projecting **copper/orange sunshade band** (`#c0622f`). The west and east
  ends are flat glass walls with closely spaced vertical white/glass fins, edged by tall copper panels. A
  **silver louvred screen** about 2.5 m tall rings the roof edge (`#b7bdc1`).
- **Cantilever:** the east end of the tower floats about two storeys above the plaza facing Baltimore Ave, on
  splayed silver **V-columns**, with a silver/copper soffit. The rooftop at the east end is a garden terrace
  (lawn, timber deck, glass rail).
- **Courtyard side (north):** a low two-storey glass lobby/connector joins the tower to the **Antonoff
  Auditorium**, an elliptical drum of red Glen-Gery molded brick (Georgian and 53-DD blend; bricks laid
  parametrically so they seem to "fall out" of the wall) under a sloping, curved copper-brown standing-seam roof.
  A glass vestibule entrance sits in the corner between the tower and the drum, facing the north lawn.
- Height: 6 floors at about 4.4 m plus the screen gives about 30 m. OSM has no height (bake default 19 m).
- **Spec:** `parts` split the OSM outline along chords into the tower (west/middle, 30 m), the cantilevered east
  end (30 m, `minHeight: 9`), the glass lobby (9 m, includes the vestibule bump) and the brick drum (13 m, copper
  shed roof). Copper bands every 4.4 m and a silver top band; a Campus Drive entrance with canopy and a
  courtyard entrance.
- **Uncertain:** exact floor-to-floor height; where the cantilever starts (cut at x = 528 game m, about 18 m from
  the east face, from the photos); the drum/lobby split (the drum is taken as the OSM lobe north of z = -379).
- Sources: HDR project page and photos (auditorium, cantilever, corner, elevation, roof garden),
  Wikimedia Commons "Iribe Center UMD College Park MD.jpg", Metal Architecture, Glen-Gery Design Vault ep. 31,
  Wikipedia, OSM way 684949095.

### The "glitched building at the Iribe inner entrance" (698370196)

Every inventory building within 90 m of Iribe's centre was checked. The only one inside 60 m is **way
698370196**: 17 m², `building=yes` and `building:part=yes`, `building:levels=1`, `height=4.8`, flat roof, with an
`entrance=yes` node. It is the courtyard-side entrance vestibule. Its four nodes (6558660446, 6558660449,
6417812294, 6558660448, then back to 6558660447) are **shared with the Iribe outline**: Iribe's own ring already
goes around the vestibule (790 → 446 → 449 → 2294 → 448 → 447 → 191). The bake (`tools/bake.mjs`) turns every
closed way with a `building` tag into a building, and the `part` flag it records is never used, so the
vestibule is extruded a second time inside Iribe. Three of its walls are exactly coplanar with Iribe's walls
(z-fighting between two facade styles), its 4.8 m roof is buried inside Iribe's 19 m block, and it adds a
duplicate collision box at the doorway.

Fix: `698370196: { hide: true }`. The vestibule footprint stays in the Iribe lobby part. The east-campus agent
should skip this id too. A general fix would be to skip `building:part` ways whose outline lies inside another
rendered building, or to treat them as parts of that building.

## Engineering quad

- **Glenn L. Martin Hall (23546641):** red brick neo-Georgian engineering hall, 3 storeys over a raised basement,
  white-framed punched windows, flat roof. Its signature is a plain **limestone entrance pavilion** with
  "GLENN L. MARTIN HALL" cut in the attic, on the south (quad) side about a fifth of the way from the west end.
  Spec: 17 m, a limestone `tower` block for the pavilion, entrance with steps, sign. Source: Commons photo.
- **Engineering Laboratory Building (23546680), now the C.D. Mote Jr. Engineering Laboratory:** large 1950s brick lab
  block, flat roof full of mechanical units. From aerial only; 14 m.
- **Satellite Central Utilities Building DTP-4 (23546738):** utility plant with cooling towers on a flat roof
  (OSM says gabled, which the aerial contradicts). 12 m, slit windows.
- **E.A. Fernandez IDEA Factory (964454799) and unnamed 1499355517/424/425/426/423:** opened 2022, so not in the
  imagery. Photo: offset white precast-panel cube with a large green glass bay under a white hood, dark grey brick
  plinth walls and a monumental exterior stair, glass-walled ground floor, glass bridge to the next building.
  The M-NCPPC shapes around it (27 m, 23.6 m, 17.8 m, 8.6 m, 5.3 m) do not overlap each other (checked by sampling)
  and are specced in the same palette as parts of the complex. The green glass bay can't be expressed (glassBox
  has no colour).

## Science buildings

- **Hornbake Library (23580263):** 1972, red brick with limestone. Its signature is a **giant six-column Tuscan
  colonnade** in antis on the south front, with a flat entablature lettered "R. LEE HORNBAKE LIBRARY" and a
  balustrade. Limestone ground-floor band and cornice, recessed attic storey, white-framed multi-pane windows.
  The sunken plaza/courtyard in front is not modelled. Sources: two Commons photos and aerial.
- **John S. Toll Physics (23888747):** 1952 (Hall, Borden & Donaldson), brick wings with a curved lecture-hall
  wing on the east side. Generic brick, 17 m. No photo found.
- **William E. Kirwan Hall (23546586, Mathematics):** brick, flat roof, small glazed rotunda at the south end
  (aerial). 17 m. No photo found.
- **Chemistry Building (r2063641):** multi-wing brick complex around a planted courtyard. Wing One (1968) was
  replaced by the new Chemistry Building (Ballinger, 105,000 sq ft, dedicated 2024); the imagery predates it. One
  tall north-south wing on the east side casts a much longer shadow (probably 6 to 7 storeys), but it is not
  split into parts because the current geometry is uncertain.
- **J.M. Patterson (23937504), Chemical and Nuclear Engineering (r20447085, unnamed in OSM, identified from the
  UMD building list):** brick, flat roofs, 3 to 4 storeys. CHE is a U around a parking court open to the north.
- **Plant Science (24305537):** late-1960s brick labs with a flat roof full of stacks; a teal-roofed glazed block at
  the east end (greenhouse or atrium?).
- **Geology (23887405):** narrow Georgian brick block with a dark gable roof. **Patuxent (23958004):** small brick
  building with a gable roof. **Microbiology (24942368):** older Georgian brick, slate hip roofs with
  dormer/skylight rows. **Biosciences Research Building (r9681971):** neo-Georgian brick, a pitched metal roof with
  skylights on the west wing, and a round rotunda/terrace at the south entrance.
- **Regents Drive Parking Garage (23544624):** concrete multi-storey garage whose top deck is covered by dark
  solar canopies.
- Tiny ones (Physics Vortex 612768392, sheds 613049694 and 612768247) get brief shed specs.

## Uncertain / couldn't find

Wikimedia's API rate-limited us during the session, so there are no photos of Physics, Kirwan, EGL, Plant Science,
Patterson, CHE, Microbiology, BRB or Patuxent. Their specs come from the aerial plus period style and should be
checked against photos later.

## Engineering detail pass, December 2026

The counts below cover the linked visual references. The Maryland iMAP links open separate aerial photography surveys at the same campus coordinates. Ground photos establish materials, doors and façade details. Roof surveys establish footprints, sightlines and the positions of additions.

### Glenn L. Martin Hall

The entrance now stands on the mapped projection in the quad. Four pale vertical members frame three recessed window stacks below a broad limestone attic with the building name. The brick wings keep their separate low roofline. Pavilion depth is estimated.

6 images. [Photo 1](<https://eng.umd.edu/sites/clark.umd.edu/files/internal-hero-images/GLMartinHallFallTrees.jpg>) · [Photo 2](<https://me.umd.edu/sites/enme.umd.edu/files/500x800_me-labs_generic.png>) · [Photo 3](<https://sauretlab.umd.edu/images/location/engineering_martin_hall.jpg>) · [UMD Facilities 088](<https://facilities.umd.edu/sites/default/files/UMDBuildings/088.jpg>) · [Quad in winter](<https://commons.wikimedia.org/wiki/File:Glenn_L_Martin_Hall.jpg>) · [Esri aerial](<https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/200392/150094>).

### C. Daniel Mote Jr. Engineering Laboratory

The long service-court face now reads as a high-bay laboratory. A low brick sill supports narrow silver mullions and horizontal transoms, with a small personnel door toward the end. Aerials resolve the mechanical roof. The undocumented service-door spacing is approximate.

6 images. [UMD Facilities 089](<https://facilities.umd.edu/sites/default/files/UMDBuildings/089.jpg>) · [Esri aerial](<https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-76.939220,38.988427,-76.937280,38.989927&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2019–20](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.939220,38.988427,-76.937280,38.989927&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2010–11](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2010_2011/MapServer/export?bbox=-76.939220,38.988427,-76.937280,38.989927&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2016–17](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2016_2017/MapServer/export?bbox=-76.939220,38.988427,-76.937280,38.989927&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2013–14](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2013_2014/MapServer/export?bbox=-76.939220,38.988427,-76.937280,38.989927&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>).

### E.A. Fernandez IDEA Factory

The Kim Plaza elevation now has a two-sided white hood framing a tall multicolored window above the second-floor café. The broad stair rises west beside the low pavilion toward its terrace. The glass link to Kim clears the footpath. The panel colors approximate one daylight view of the dichroic glass.

7 images. [Photo 1](<https://www.clarkconstruction.com/sites/default/files/styles/gallery_image/public/2023-03/2022_06_06_EYPIdea10_C_jpg.jpg?itok=7ju1s1Zj>) · [Photo 2](<https://eng.umd.edu/sites/clark.umd.edu/files/TERRACE%20CROPPED.png>) · [Photo 3](<https://cdn.prod.website-files.com/64d298d4470c69e184573798/64db870e7e11925104bfd4ce_idea%202%201.png>) · [Photo 4](<https://static.wixstatic.com/media/b3c3a0_c1c648d2ecb24940abdf427c81144a5e~mv2.png/v1/fill/w_674%2Ch_486%2Cal_c%2Clg_1%2Cq_85%2Cenc_avif%2Cquality_auto/b3c3a0_c1c648d2ecb24940abdf427c81144a5e~mv2.png>) · [Photo 5](<https://www.clarkconstruction.com/sites/default/files/styles/gallery_image/public/2023-03/2022_06_06_EYPIdea11_E_jpg.jpg?itok=c3OY8eDX>) · [UMD Facilities 228](<https://facilities.umd.edu/sites/default/files/UMDBuildings/228.jpg>) · [Plaza staircase](<https://commons.wikimedia.org/wiki/File:IDEA_Factory_UMD_College_Park_MD.jpg>). The university places the café terrace one level above Kim Plaza. [Clark School project overview](https://eng.umd.edu/facilities/idea-factory).

### John S. Toll Physics Building

The Campus Drive entrance has a flat, lettered entablature on four full-height white columns. The wings keep their punched windows and low pale cornice, with the curved lecture room at the east side of the footprint. Portico depth is estimated.

7 images. [Photo 1](<https://facilities.umd.edu/sites/default/files/UMDBuildings/082.jpg>) · [Photo 2](<https://physics.umd.edu/cuwip/images/physics_building.JPG>) · [Esri aerial](<https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-76.940990,38.987987,-76.939050,38.989487&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2019–20](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.940990,38.987987,-76.939050,38.989487&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2010–11](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2010_2011/MapServer/export?bbox=-76.940990,38.987987,-76.939050,38.989487&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2016–17](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2016_2017/MapServer/export?bbox=-76.940990,38.987987,-76.939050,38.989487&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2013–14](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2013_2014/MapServer/export?bbox=-76.940990,38.987987,-76.939050,38.989487&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>).

### Chemistry and Biochemistry, including Wing One

The older wings keep the central courtyard. Along Chemistry Lane the replacement wing gains a continuous brick crown, a glazed projecting end bay and tall silver fins along the laboratory face. The changing orientation of each fin and the irregularities of the clerestory are approximated.

6 images. [Photo 1](<https://cmns.umd.edu/sites/default/files/articles/Chem-building-vertical.jpg>) · [Photo 2](<https://innovate.umd.edu/sites/default/files/2024-09/Chemistry%20Building.png>) · [Photo 3](<https://chem.umd.edu/sites/default/files/gallery-article/Exterior_UMD_Chem_Bldg_DS_4346.jpg>) · [Photo 4](<https://chem.umd.edu/sites/default/files/gallery-article/Exterior_UMD_Chem_Bldg_RS_3278.jpg>) · [Photo 5](<https://chem.umd.edu/sites/default/files/gallery-article/Exterior_UMD_Chem_Bldg_FL.jpg>) · [UMD Facilities 091](<https://facilities.umd.edu/sites/default/files/UMDBuildings/091.jpg>). The construction plan locates the replacement wing beside Chemistry Lane. [UMD site plan](https://facilities.umd.edu/sites/default/files/%5Bdocuments/service-impact/UMDChemistryCurtainWallLogisticsPlan.pdf).

### R. Lee Hornbake Library

The six-column entrance now looks west over Hornbake Plaza and Frederick Douglass Square. The nameplate sits on the entablature with a low stone balustrade above it. The south wing has its own entrance. The sunken plaza landscaping remains approximate.

6 images. [Photo 1](<https://www.imls.gov/sites/default/files/hornbake_library.jpg>) · [Photo 2](<https://static.wixstatic.com/media/580acd_6961c9e76b9548a7b671a71b3e71398b~mv2.jpeg/v1/fill/w_980%2Ch_735%2Cal_c%2Cq_85%2Cusm_0.66_1.00_0.01%2Cenc_avif%2Cquality_auto/580acd_6961c9e76b9548a7b671a71b3e71398b~mv2.jpeg>) · [Photo 3](<https://innovate.umd.edu/sites/default/files/2025-09/Hornbake.jpg>) · [Photo 4](<https://sph.umd.edu/sites/default/files/2021-01/UMDBP_CampusAerials_06052018_4381%20Hornbake%20Library-600x600_0.jpg>) · [UMD Facilities 147](<https://facilities.umd.edu/sites/default/files/UMDBuildings/147.jpg>) · [Esri aerial](<https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/200394/150089>). A measured survey independently identifies the west entrance. [University of Maryland Libraries, Figure 11](https://api.drum.lib.umd.edu/server/api/core/bitstreams/e2282d34-4c14-4b5c-88e4-ce1e85f3479d/content#page=38).

### Plant Sciences Building

Grouped punched windows sit between pale stone courses and a longer cornice, with a stone-framed entry on the east range. The flat laboratory roof carries mechanical equipment. The interior use of the turquoise roof section is unresolved.

7 images. [UMD Facilities 036](<https://facilities.umd.edu/sites/default/files/UMDBuildings/036.jpg>) · [Esri aerial](<https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-76.942637,38.988005,-76.940697,38.989505&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [Latest iMAP](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery/MapServer/export?bbox=-76.942637,38.988005,-76.940697,38.989505&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2019–20](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.942637,38.988005,-76.940697,38.989505&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2010–11](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2010_2011/MapServer/export?bbox=-76.942637,38.988005,-76.940697,38.989505&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2016–17](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2016_2017/MapServer/export?bbox=-76.942637,38.988005,-76.940697,38.989505&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2013–14](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2013_2014/MapServer/export?bbox=-76.942637,38.988005,-76.940697,38.989505&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>).

### Chemical and Nuclear Engineering Building

A projecting lettered stone beam and square brick supports mark the south entrance court. Paired sash replace the continuous ribbon on the two principal window levels. The exact depth of the entry recess is estimated.

6 images. [Photo 1](<https://facilities.umd.edu/sites/default/files/UMDBuildings/090.jpg>) · [Esri aerial](<https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-76.940208,38.989840,-76.938268,38.991340&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2019–20](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.940208,38.989840,-76.938268,38.991340&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2010–11](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2010_2011/MapServer/export?bbox=-76.940208,38.989840,-76.938268,38.991340&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2016–17](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2016_2017/MapServer/export?bbox=-76.940208,38.989840,-76.938268,38.991340&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2013–14](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2013_2014/MapServer/export?bbox=-76.940208,38.989840,-76.938268,38.991340&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>).

### Biosciences Research Building

A semicircular balcony projects from the brick entrance gable above tall cream columns, with a thin railing around its edge. Ground-level collision follows the posts, leaving the center of the porch open. Portico radius is estimated.

8 images. [Photo 1](<https://images.squarespace-cdn.com/content/v1/516d98fde4b0f84b63148a3b/1539322673669-W1P6BAFKN9AFSTWM09N9/BRB.jpeg?format=1500w>) · [Photo 2](<https://i.pinimg.com/originals/09/5b/6e/095b6e0810e8970a679cd59036c4559d.jpg>) · [Esri aerial](<https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=-76.943840,38.988272,-76.941900,38.989772&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [Latest iMAP](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery/MapServer/export?bbox=-76.943840,38.988272,-76.941900,38.989772&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2019–20](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.943840,38.988272,-76.941900,38.989772&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2010–11](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2010_2011/MapServer/export?bbox=-76.943840,38.988272,-76.941900,38.989772&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2016–17](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2016_2017/MapServer/export?bbox=-76.943840,38.988272,-76.941900,38.989772&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>) · [2013–14](<https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2013_2014/MapServer/export?bbox=-76.943840,38.988272,-76.941900,38.989772&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image>).
