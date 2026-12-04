# Landmarks and map features: sources and open questions

One section per feature: what it is based on, and what still needs checking against the real campus.

## Ground resolution and surfaces

**What changed.** The core ground texture is 0.6 m a pixel, so path and road edges blurred up close. The camera now
also gets a sharp 320 m square at about 0.16 m a pixel. It is kept as 8 x 8 tiles of 40 m in one wrap-around
texture, and the nearest missing tile is repainted, one per frame, as the camera moves. On top of the painted colours,
each surface gets world-space detail that fades out with distance: grass, asphalt grain, concrete speckle and
100 x 200 mm herringbone pavers on brick-surfaced walks. Paths and roads are the same OpenStreetMap ways as before.
Only how sharply they are drawn changed.

**Height mesh unchanged.** The elevation source is Terrain Tiles zoom 15, which in College Park is upsampled 1/3
arc-second (about 10 m) USGS 3DEP data. The 4 m mesh is already finer than that data, so a denser mesh would add
triangles without adding real relief. Real 1 m lidar would need a new elevation source in `tools/bake.mjs`.

**Sources**
- OpenStreetMap ways and areas already baked in `data/world.json.gz` (geometry, `surface=*` for brick vs. other).
- Esri World Imagery aerial tiles of McKeldin Mall (zoom 18 to 20), checked by eye. The mall walks are pale
  concrete, and red brick appears only in the plaza circles, which matches the existing colours.
- USGS 3DEP via AWS Terrain Tiles (elevation resolution, above).

**Needs verification**
- Mulch beds: OpenStreetMap has no flowerbed or mulch areas on campus, so none are drawn. They need a source such
  as the campus landscape plan or new OSM mapping before they can be placed.
- Paver pattern: walks tagged as brick or paving stones get a herringbone pattern. The real laying pattern of each
  walk has not been checked.
- Sidewalk slab joints are not drawn, because the ground has no path direction to align them to.
- Road centre-line style (dashed yellow) predates this change and has not been checked against each road.

## McKeldin Mall sundial

**What it is.** The Class of 1965 sundial in the middle of McKeldin Mall, between McKeldin Library and the ODK
Fountain. A brick circle laid in concentric courses, a low white concrete pedestal with a round dial and a northern
arm of brass month plaques, and an open verdigris bronze gnomon holding a disc. The style rises toward true north at
the campus latitude (38.99 N), and the dark hour plaques sit on the real hour-line angles for a horizontal dial at that
latitude (`hourAngle` in `src/sundial.js`, checked in `tools/test.mjs`). The pedestal can be climbed, as students do.

**Placement.** The plaza centre comes from the OSM ring footway around it (way 23110391): centre about
(-59.1, 0.6) m from the fountain origin, ring diameter about 18.5 m, so the brick reaches about 8.1 m. The pedestal's
length and offset (about 10.5 m long, extending about 7.4 m north of the plaza centre) were measured on Esri World
Imagery at zoom 20.

**Sources**
- Maryland Today, "A Season of Change for UMD's Sundial" (Aug 2026): https://today.umd.edu/a-season-of-change-for-umds-sundial
- UMD Arboretum, Sundial: https://arboretum.umd.edu/sundial
- WJLA report on the 2026 month-marker fix: https://wjla.com/news/local/university-college-park-sundial-mckeldin-mall-astronomy-andrew-harris-solar-time-clock-history-science-earths-orbit-tilt-repair-wrong-fixed-landmark-marylandscience-education-restoration
- OpenStreetMap way 23110391 (ring path) and way 66574557 (ODK Fountain).
- Esri World Imagery, zoom 20, for the pedestal outline.

**Needs verification**
- Exact gnomon height (modelled 2.4 m) and disc size: estimated from photos, no published dimensions.
- Spacing of the brass month plaques along the arm: drawn evenly, the real ones follow the sun's declination.
- Pedestal height (0.45 m) and width of the arm (1.5 m): estimated from photos and the aerial.
- Number and style of the hour plaques (6 am to 6 pm drawn).

## Testudo nose rub

**What changed.** Rubbing a Testudo (E) now plays a short animation: the student steps up to the statue's nose,
reaches out and rubs it, the nose flares and a small burst of gold sparks pops off it. It takes about 1.7 s and any
movement key or Esc skips it. All seven noses also carry a soft moving glint, standing in for the bronze rubbed shiny
by students. The glint is one draw call for all statues and fades out beyond 60 m; the sparks are one pooled set of
64 points. The game effects of rubbing (blessing, quests, statues found) are unchanged.

**Sources**
- The shiny, rubbed nose of the McKeldin Testudo is a long-standing campus tradition visible in any photo of the statue.
  No geometry changed.

## Cars and students

**Cars** (`src/traffic.js`) drive only on these OSM roads, by their OSM names: Campus Drive, Regents Drive, Stadium
Drive, Baltimore Avenue (US 1), Paint Branch Drive, Union Drive, Fieldhouse Drive, Valley Drive, Mowatt Lane, Knox
Road and University Boulevard East. They keep to the right-hand lane, follow the car ahead, slow at junctions where
three or more roads meet and wait while another car crosses, and stop for the player standing in the road. They
appear and disappear only out of sight (more than 90 m away or outside the view). Divided roads come from OSM as two
ways of the same name; the baked data carries no one-way tag, so a way with a parallel twin 5 to 40 m away runs in the
direction that keeps the twin on its left (right-hand traffic). On Baltimore Avenue this gives 84 of 89 ways
one-way in the direction they are drawn, which matches the OSM convention for one-way ways. Up to 48 cars, one
instanced draw call, with headlights and tail lights at night.

**Students** (`src/npcs.js`) walk the OSM footway network (footways, pedestrian ways and steps), joined where ways
share a node. Indoor corridors are left out. They are busiest around Stamp Student Union and along McKeldin Mall and
thin out toward the edges of campus. Clothing, skin tone, hair and backpacks vary. Some sit on the grass, stand on
their phones, or talk in groups of two or three. Walkers sidestep each other and the player, and slow down when
boxed in. Up to 360 students from one pool in one instanced draw call; limbs are animated in the vertex shader, and
walkers more than 80 m away update every third frame. Settings, Crowds: Off, Few, Normal or Busy (also scales cars).

**Performance** (mall, ground level, 231 students and 26 cars): GPU render 3.40 ms before, 3.71 ms after. CPU per
frame: students about 1.0 ms, cars about 0.05 ms.

**Sources**
- OpenStreetMap road and footway ways already baked in `data/world.json.gz` (names, widths, shared nodes).
- Stamp Student Union and McKeldin Library positions from the baked landmark list.

**Needs verification**
- Real one-way streets on campus that are not divided roads: the data has no one-way tag, so these run two-way.
- Lane counts: every road uses one lane each way (Baltimore Avenue's inner lane).
- Real traffic controls (signals at Baltimore Avenue, stop signs, the Campus Drive roundabout): cars only slow and give
  way at junctions.
- Shuttle-UM buses are not modelled.
- Students do not cast shadows (the shadow pass cannot run the limb animation), and cars do not stop for students.
