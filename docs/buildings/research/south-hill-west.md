# South Hill west: research notes

Zone: South Campus Dining Hall and LeFrak (the plaza that has the Circle of Failure), the Caroline / Carroll / Wicomico
dorm group, Prince Frederick Hall, South Campus Commons 5-7, Susquehanna Hall, the Mowatt Lane garage, Van Munching
Hall, and some off-campus blocks along Mowatt Lane and Guilford Drive. The other South Hill dorms and SCC 1-4 are in
`south-campus.js`.

Sources used everywhere: Facilities photos `facilities.umd.edu/sites/default/files/UMDBuildings/<n>.jpg` (building
numbers from api.umd.io, or OSM `place_number` where api.umd.io has none: Carroll 065, Prince Frederick 425), OSM way
tags, and Esri World Imagery tiles at z18-19. Rule of thumb: for a pitched roof, OSM `height` is the ridge, so the
eave height in the spec is lower.

## South Campus Dining Hall (way 23891590, building 026)
- Built 1974 as the "Food Services Facility", renovated 1989 (facilities.umd.edu/node/283). Largest dining hall.
  The Diamondback and WMUC are upstairs.
- Photo 026 (north side, from the plaza): a 3-storey block in dark red/black checkered brick with glass doors at the
  top of a wide flight of steps; a taller grey stucco/precast block with Juliet balconies and a dark sloped roof
  edge; and a glass "gazebo" pavilion with a green standing-seam roof.
- Aerial: flat roofs. A raised inner block (about x -177..-141, z 299..323) sits on the lower perimeter, and the
  south part has a white roof covered in plant.
- **There is no cupola.** It is a 1970s modern building, so the cupola in `landmarks.js` was made up. The spec leaves
  it out on purpose.
- Uncertain: which end of the north front is brick and which is grey, and where the gazebo is.

## LeFrak Hall (314901003, 038)
- Dark red brick, two tall storeys, cast-stone cornice. On the south plaza front: a portico of six Ionic limestone
  columns set between the side walls, a plain pediment inscribed "SAMUEL J. LEFRAK HALL", and three doors.
- Flat roof. Where the portico sits along the 95 m south side has not been checked (the spec puts it at the middle
  of the longest south segment).

## Van Munching Hall (24006939, 039)
- Smith School of Business. The core opened in 1993, the South Wing in 2002 (103,300 sq ft) and the North Wing in
  2008 (38,000 sq ft) (rhsmith.umd.edu/about/location). Photo 039: four storeys of brick over a limestone ground floor,
  with limestone bands at every floor. A brick-and-stone clock tower stands at the south gateway.
- Photo 400 (taken from the substation) and the aerial show grey standing-seam metal gable/hip pavilion roofs. The
  north-east pavilion has a pyramid roof with a small lantern, which the spec models as a cupola at (-451, 254).
  There is also a half-round skylit rotunda at about x -497..-469, z 253..267, a fan-shaped auditorium roof in the
  south wing, and solar panels on the flat roofs.
- Simplified to one 17.5 m block plus the pyramid pavilion. Not modelled: the rotunda, the other pavilions and the
  clock tower.

## Caroline (23579434, 070), Carroll (23579432, 065), Wicomico (23579433 + 1499355454, 069)
- Neo-Georgian buildings: red brick, white trim, six-over-six sashes, slate gable roofs with white gabled dormers,
  end chimneys. They share one template, `hill()`.
- Plan from the aerial: Carroll (north) and Caroline (south) are long east-west bars. Wicomico's main block sits
  between them and faces east. Its OSM way includes two 3 m covered walks running north and south. Its west wing
  (1499355454) is an east-west dorm bar with dormers on both slopes.
- Wicomico (photo 069): two storeys, six full-height white Tuscan columns under a flat entablature with lettering,
  and a broken-pediment door. The colonnaded walks have brick lintels.
- Carroll (photo 065): two storeys plus dormers, with a six-column flat-entablature portico on the centre bay. The
  north-facing lawn is assumed to be the front.
- Caroline (photo 070): three storeys over a raised basement, plus dormers.
- The outlines of Caroline, Carroll and the Wicomico wing are simplified to rectangles (`footprint`). With the OSM
  outline, the long sides are split into 10-20 m segments, and `dormers` / `edge` features pick only the longest
  segment.

## Prince Frederick Hall (238683607, 425)
- Opened 2015, 8 storeys, L plan. Cast-stone ground floor, orange-red brick above, grey metal-panel corners and
  vertical strips, a glazed strip at the inside corner, and a steel canopy at the entrance on the lawn side.

## South Campus Commons 5 / 6 (23891608 / 23891618, 974 / 975), 7 (24942304)
- SCC 5 and 6: four storeys of brick with white bay windows, a beige-brick fifth storey and a dark mansard with
  dormers. The aerial shows a dark roof with a beige rim.
- SCC 7: 8 levels with a flat white roof (solar panels and plant) and a beige rim. Facilities photo 281 shows an
  unrelated garden apartment, so SCC 7's walls are a guess.

## Susquehanna Hall (23937386, 233)
- 1980s, four storeys of brick with dark ribbon windows, a stone band, a buff base, a brick stair tower (the bump on
  the west side of the outline) and an entrance canopy on brick piers.

## Mowatt Lane Parking Garage (23579407, 404)
- 2003, 1628 spaces. Beige precast frame with recessed brick panels and corner stair towers with pyramid metal roofs.
  Solar canopies on the top deck. The tower positions are approximate.

## Others
- **Aspen Heights 1301797596:** OSM `height=0.49` against `building:levels=9`. The aerial shadow confirms a tall
  building, so the spec sets the height to 30 m. Walls not researched. The second Aspen Heights way (1184662014,
  7 levels, 27.4 m) is left to the generic style.
- **Mowatt Substation (24306218, photo 400):** brick with cast-stone stripes, no windows, steel doors, metal gable
  roof with louvred gable ends.
- **SCUB 2 / DTP-2 (23891621):** no photo. Assumed to be a one-storey brick plant house like DTP-1.
- **Not specced (generic style is fine or nothing was found):** Rosenbloom Hillel (dark flat roof on the aerial),
  LDS Institute, Hope Lutheran Church (gabled, 7.25 m), Campus Drive Substation, the multipolygon house
  r20447091_1743 on Guilford Dr (7.97 m, a sane value, not an absolute elevation), and the small unnamed houses and
  sheds west of Mowatt Lane.
