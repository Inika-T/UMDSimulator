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
- The [North American Sundial Society registry](https://sundials.org/index.php/sundial-registry/onedial/260) gives a tip height of 6 ft 6 in. The model estimates the ring and seal sizes from its photo.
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

## Seasons

**What changed.** One config per season in `src/seasons.js` (summer, fall, winter, spring) drives tree colours and
bare winter branches, snow on lawns, roofs, ledges and conifers, lawn colour, the sun's path (declination), sky
colour, what falls through the air (leaves, cherry petals, snow), and how many students are out and what they wear.
The season follows UMD's calendar through each semester: the fall semester opens in late August (summer), runs
through the fall colours of September to November and ends in December (winter); the spring semester starts in
winter (January and February) and turns to spring from March. Settings, Season, can hold any season instead. The
clock shows the month. Fall is the existing mid-October look, unchanged.

- Winter: deciduous crowns drop (their shadows too) and show their limbs; conifers keep their needles and catch snow.
  Walks and roads stay cleared, with a little snow along their edges. Greyer sky, lower sun, falling snow.
- Spring: fresh greens, and cherries flower in March and April where the Arboretum says they are: Yoshinos framing
  Reckord Armory, Okame cherries near the Iribe Center and at the edge of the Denton community. Petals drift down
  from those trees.
- Summer: deep greens and fewer students (about 45 percent).

**Performance**, elevated view over McKeldin Mall: fall 3.90 ms, winter 3.65 ms, spring 3.70 ms, summer 4.01 ms (GPU,
differences are within run-to-run noise). Leaves and snow are two point clouds animated on the GPU (+2 draw calls).

**Sources**
- UMD Arboretum and Botanical Garden, "University of Maryland Cherry Tree Blossoms" story map:
  https://storymaps.arcgis.com/stories/e71a6044c8a54dcb8d1334f7425a301b
- Maryland Today, "Cherry Cheer, Right Here" (2024): https://today.umd.edu/cherry-cheer-right-here
- Solar declination for mid-month dates (standard solar geometry), used for the sun's path.

**Needs verification**
- The Higan cherries at the traffic circle by the Clarice (Stadium Drive and Alumni Drive): the two roads do not meet
  in the baked OSM data, so the circle could not be placed and has no blossoms.
- Which trees near the armory, Iribe and Denton are really cherries: OSM has no species tags on campus, so every
  modelled tree within 40 to 45 m of those buildings flowers.
- Whether the ODK Fountain runs in winter (it is drawn with water in every season).
- Day length still follows October (sunrise and sunset times do not change with the season).

## Campus squirrels

Eastern gray squirrels forage around the trees near you (up to 24 at once, within 70 m, pooled, one instanced mesh
plus a point cloud for their eyes). They notice you inside about 11 m, rear up on their hind legs and stare, creep
closer, and bolt for their tree and up the trunk if you run at them. At night their eyes catch the light.

**Mechanic.** Visiting a food spot (Yahentamitsi, South Campus Dining, 251 North, Stamp) or a bar (Cornerstone, Terrapin's Turf, Looney's) now sends you
off with a snack for about two and a half minutes. A squirrel that notices you while you carry it stops staring and
charges; if it reaches you the snack is gone ("Squirrel!") and the theft is counted in the save. Without food they
only stare and creep, so they are a nuisance, not a hazard. Running at one makes it flee.

**Testudo offerings.** Leaving an offering at a Testudo takes ten seconds to set down. The nearest squirrels (up to
two, within 45 m) charge at you, and one that reaches you in time snatches that offering: it disappears from the
statue, the blessing it gave is lost and the theft is counted. Once it is set down it is safe, and offerings
already on a statue are never taken. Run at a squirrel to scare it off. Squirrels only ever go after the player,
never the students.

**Performance**, McKeldin Mall at ground level with 24 squirrels: 3.73 ms with and 3.73 ms without (GPU), +2 draw
calls, about 23 k triangles. Their update costs 0.05 ms a frame.

**Sources**
- Maryland DNR, Eastern Gray Squirrel: https://dnr.maryland.gov/wildlife/pages/plants_wildlife/easterngraysquirrel.aspx
  (16 to 20 in long, grey with a flattened bushy tail).
- Maryland Biodiversity Project, Eastern Gray Squirrel: https://www.marylandbiodiversity.com/species/787 (head and
  body 23 to 30 cm, tail 19 to 25 cm), used for the model's proportions.

**Needs verification**
- Gray squirrels' eyeshine is weak in real life; the glow is a game effect, exaggerated on purpose.

## Purple Line and steam

The Purple Line as it stands in December 2026: more than 90 percent complete, test trains running through campus
since September 2026, passenger service planned for December 2027. So the track is drawn finished, not half built.

- **Track**: both tracks from OpenStreetMap, embedded in Campus Drive through the core of campus (concrete slab,
  standard 1435 mm gauge), from Adelphi Road past Stamp and the M, to Baltimore Avenue at Rossborough Lane, then
  east along Campus Drive toward the College Park Metro. Overhead wires on poles: a centre pole with two arms where
  the tracks run side by side, side poles where they split.
- **Stations**: Campus Drive–UMD (side platforms on Campus Drive west of Library Lane, south of Cole Field House)
  and Baltimore Avenue–UMD (side platforms flanking Rossborough Lane just east of Route 1). Concrete platforms with
  a yellow tactile edge, two bus-shelter-style canopies each (UMD: stations "look similar to large bus shelters")
  and a purple name sign. Platform tops are walkable.
- **Work zones** on three of the stretches in UMD's periodic lane and sidewalk closure notice (8/29/26 to
  1/26/27): Campus Drive between Union Drive and the M, Baltimore Avenue between Hotel Drive and Fraternity Row,
  and Campus Drive between Rossborough Lane and River Road. Each has jersey walls, orange safety fence, a drum
  taper at both ends, cones, ROAD WORK and SIDEWALK CLOSED signs, a gravel pile and a light tower whose lamps and
  ground pool light up at night. The walls and tower block the player, and students keep out: footpath pieces
  through a fenced strip are closed, so walkers turn back, and nobody stands or sits inside one.
- **Steam** rises from the campus heating network where OSM tags it: two steam manholes off Campus Drive east of
  Route 1, and two pairs of short vent stacks beside heat manholes north of the mall. Puffs grow, fade and drift
  with the shared wind; strongest in winter (1.0), then fall (0.6), spring (0.4) and summer (0.2).

**Performance** (GPU frame time, line and steam hidden / shown): Campus Drive station at ground level 5.53 / 5.60
ms, elevated view over the mall 5.19 / 5.21 ms, Campus Drive east work zone 6.55 / 6.39 ms (noise). +10 draw calls,
+35 k triangles, 240 steam points, no per-frame CPU work (everything is static or animated on the GPU).

**Sources**
- OpenStreetMap, Purple Line ways 740537321 and 740537323 (light rail, 1435 mm gauge, 1500 V overhead line,
  opening 12/2027); steam and heat manholes and vent stacks (nodes 8790577312, 8790603536, 13685854947-62);
  CHP Energy Plant tagged disused since 2025-05, so its stacks are left cold.
- UMD Division of Administration, The Purple Line and Purple Line FAQs (five stations on or around campus, track
  embedded in the roadway through the core of campus, overhead wires, stations like large bus shelters, opening
  December 2027): https://admin.umd.edu/initiatives-and-projects/purple-line
- UMD, Campus Construction and Testing Notices (lane and sidewalk closures 8/29/26 to 1/26/27):
  https://admin.umd.edu/initiatives-and-projects/purple-line/campus-construction-and-testing-notices
- Wikipedia, Campus Drive–UMD station and Baltimore Avenue–UMD station (platform layout and coordinates);
  Purple Line (Maryland) (over 90 percent complete July 2026, testing September 2026).

**Needs verification**
- Platform length (60 m used) and height (0.36 m used); shelter count, size and exact look; sign style.
- Pole positions and spacing (45 m used) and centre versus side poles at each spot.
- Where inside each listed closure stretch the work actually is on a given day, and what equipment is there; no
  cranes or excavators are drawn because none could be confirmed for the current work.
- Height of the two vent stacks north of the mall near (413, -218) (0.5 m used, as tagged for the other pair).
- Whether the heat manholes vent visibly; only the steam manholes and the stacks give off steam here.
- No light-rail vehicle runs yet, although test trains do run on campus.
