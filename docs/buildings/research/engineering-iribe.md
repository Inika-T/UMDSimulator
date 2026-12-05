# Research notes: engineering-iribe zone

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
