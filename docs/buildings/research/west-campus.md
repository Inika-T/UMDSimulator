# west-campus research notes

Specs: `src/bldg/specs/west-campus.js` (25 entries, 2 of them `hide`). No custom builders.
Research used: OSM API tags and outlines, UMD Facilities facade photos
(`facilities.umd.edu/sites/default/files/UMDBuildings/<n>.jpg`, n = OSM `place_number`), Wikimedia Commons, and Esri
World Imagery at z18/z19 with the OSM outlines drawn on top. No screenshots of the game yet (low-memory run; a later
pass should run `tools/shoot.mjs` on the main buildings).

Part rings in the spec file are written in game metres (copied from the OSM outlines) and converted by a local `LL()`
helper with the same projection as `tools/config.mjs`.

## Georgian halls around the Anne Arundel / Queen Anne's lawn

All: red brick (`#9a4a33` to `#a5523a`), white wood trim and cornices, 6-over-6 windows with brick flat arches,
slate or pale grey shingle roofs with pedimented dormers, brick chimneys.

- **Anne Arundel Hall** (23543512, bldg 060). Long N-S block, 3 floors + dormers, hip roof with pale grey shingles.
  East side: giant 4-column Tuscan portico with pediment (fanlight, "ANNE ARUNDEL HALL"), arched ground-floor
  windows inside it, and above it a two-stage white cupola with a copper dome and weathervane. A brick terrace wall
  runs in front. Chimneys at both ends. Portico side from the bump on the OSM east edge.
- **Queen Anne's Hall** (23891414, bldg 061). L plan: E-W range + south wing. 3 floors + slate gable roof with dormers.
  Front pavilion is a tall brick gable (to the main ridge) over a 4-column Ionic portico with flat entablature
  ("QUEEN ANNE'S HALL"), wide stone steps between brick cheek walls. Pavilion = the small north bump in OSM (inferred).
- **Somerset Hall** (23891435, bldg 063). Centre block 3 floors + dormers (hip roof, pale grey slate, 2 chimneys) with
  a giant 4-column portico and pediment with fanlight; lower 2-floor + dormer wings each side, extending south.
- **Dorchester Hall** (23585307, bldg 064). L plan; 3 floors + dormers, dark slate. Entrance in a front-gabled
  pavilion (oculus in the gable) at the west end of the south range, white door surround, steps; the slope rises
  north. Gable ridge direction checked on aerial.
- **St. Mary's Hall** (23585323, bldg 062). Centre block 3 floors + 5 dormers, pale slate hip roof, 2 chimneys; lower
  wings at both ends extending north. White pedimented door surround with two white bay windows. Front side (S)
  inferred from the centre projection.

## Fine arts cluster (west of Campus Drive)

- **Tawes Hall** (23543131, bldg 141). 1965 Tawes Fine Arts Building, converted for English (2007-09) and the theatre
  later turned into lecture halls; today a neo-Georgian brick building (Facilities photo labelled "TAWES HALL"):
  3 floors, white cornice, slate hip roofs with dormers, central white pediment pavilion on the east fountain plaza
  with three white door surrounds. Aerial: east range with dormers, centre block hipped around a flat roof, big
  hipped west block. Modelled as 3 parts. Uncertain: west block height, whether the pavilion has pilasters.
- **Parren J. Mitchell Art-Sociology Building** (23543523, bldg 146). 1970s; brown-red brick, small square dark
  windows, recessed glazed ground floor behind brick piers, green copper standing-seam roof on the 3-floor north
  block (name in bronze letters over the entrance). Large flat white roof with rows of north-light studio monitors on
  the south body (drawn as rooftop units). Part split is approximate.
- **Architecture Building** (23587113, bldg 145). 1970s, dark brown brick, 2 floors, big blank brick walls ending in
  monopitch (shed) roofs of dark slate, recessed glazed entrance reached by a bridge/ramp from Campus Drive behind a
  brick wall. North studios = sawtooth roof (ridges N-S) as an approximation; south wing flat.
- **Knight Hall** (25202315, bldg 417). 2010, journalism. 3 tall floors, red brick with precast bands/coping, gabled
  brick parapets at the entrance bay and corners, glass entrance bay with "KNIGHT HALL" panel, flat roof with
  mechanical penthouse. Entrance side (W, Alumni Drive) inferred.
- **Benjamin Building** (r9692235_1731, bldg 143). 1940s Georgian, orange-red brick, 3 floors, white cornice, centre
  pavilion with white shingled pediment and oculus, small 4-column portico with flat entablature lettered
  "BENJAMIN BUILDING", arched door. Low slate hips around a flat centre with a light well (mansard approximates).
  Front (E) inferred.
- **SCUB V / DTP-5** (613935283, bldg 416). Brick box about 5 m, topped by a 3 m grey louvred equipment screen.

## Off campus to the west

- **University United Methodist Church** (r9724109_1732). Brick sanctuary with a gable roof (ridge E-W) whose east gable
  is faced with pale marble panels between tall glass strips; thin white spire on the ridge; lower brick education
  wings around a courtyard to the south. OSM `r20402516_1735` is that courtyard tagged as a building with
  height 58.8 (an absolute elevation): hidden.
- **University Baptist Church** (26368319). Buff brick, flat roofs, standing-seam metal canopy over a glazed entrance,
  2 cell-tower monopoles behind (not modelled).
- **The Domain** (r9621713_1726). 5-storey apartments around a pool courtyard, flat roof. No photo checked; materials
  guessed. OSM `r20402515_1734` is the courtyard tagged as a building with height 69.5 (absolute elevation): hidden.
  The Domain's outline has no hole, so the courtyard is roofed over.
- **Garden apartments** (26764749, 26764772). 3-storey brick, dark hipped/gable roofs, white flat-roofed stair blocks.
- **Purple Line TPSS Q5** (1564583661). Prefab traction power substation; height 4.5 (OSM location tentative).

## UMGC (Adelphi Road)

Neo-Georgian orange-red brick, white cornices, brown-grey shingle roofs with arched or pedimented dormers.
- **Garage** (24305863, bldg 347): 4 levels, brick spandrels with precast bands, brick stair towers with tall glazing.
- **Inn & Conference Center** (24305843, 1495484498; bldg 345): flat-roofed conference core; dormered gable wing to the
  west with a cupola.
- **Student & Faculty Services Center** (24305857, 1495484497; bldg 346): diagonal chain of gabled pavilions with a
  cupola (24305857); east wing (1495484497) with a big gable end holding a limestone-framed arched window over the
  glass entrance (photo labelled "Administration Building"). Which gable end is inferred.
- **Marriott** (26764779, bldg 348): 6 floors, brick with precast bands, signage tower, porte-cochere. Aerial shows
  brown hipped roof edges, so a low mansard.

## Not specced (generic style is fine)
1495484499 (small UMGC link), 613935066, 613935244, 613935240 (houses), 1184225534, 613935233, 613935167,
613935053, 1184225496, 613935227, 613935257 (sheds, garages, kiosks).

## Sources
- OSM: https://www.openstreetmap.org/way/<id> and /relation/<id> for every id above
- Facilities photos: https://facilities.umd.edu/sites/default/files/UMDBuildings/{060,061,062,063,064,141,143,145,146,345,346,347,348,416,417}.jpg
- https://commons.wikimedia.org/wiki/File:University_United_Methodist_Church,_College_Park,_Maryland._01.jpg (and ._03)
- https://commons.wikimedia.org/wiki/File:University_Baptist_Church,_College_Park,_Maryland_01.jpg
- https://today.umd.edu/whatever-happened-to-tawes-theatre
- Esri World Imagery tiles, z18 and z19
