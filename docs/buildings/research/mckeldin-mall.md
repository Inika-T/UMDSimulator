# McKeldin Mall zone: research notes

Spec file: `src/bldg/specs/mckeldin-mall.js`. McKeldin Library (way 23408799) is excluded (hand-built in `src/mckeldin.js`).

## Method and sources

- **Photos.** The main source is the UMD Facilities Management building inventory
  (https://facilities.umd.edu/info-resources/building-inventory). It has one recent, well-framed photo of the main
  facade of almost every building, at `https://facilities.umd.edu/sites/default/files/UMDBuildings/<bldg no>.jpg`.
  Building numbers: ESJ 226, Holzapfel 074, HJP 073, Jimenez 034, Health Center 140, Tydings 042,
  Chincoteague 059, Worchester 051, Morrill 040, Key 048, Taliaferro 043, Woods 047, Skinner 044, Marie Mount 046,
  Chapel 009, Admin 077, Symons 076, Mitchell 052, Lee 071, Thurgood Marshall 433.
- **More photos.** Wikimedia Commons, category "Buildings of the University of Maryland, College Park": HJP portico,
  Tydings north and south, Morrill (x3), Mitchell, TMH (x2), the Admin building from the reflecting pool, and Jimenez
  seen from McKeldin. For ESJ, the ESJ photo page has 21 images
  (https://esj.umd.edu/photos-and-statistics, `ESJ-Image01..21.jpg`). Image 09 (exterior from the west), 08 (west
  plaza and portal) and 18 (massing model) were the most useful.
- **Roofs, wings and spacing.** Esri World Imagery at z19/z20, overlaid with the OSM outlines and a 25 m game grid. In
  this imagery the OSM outlines sit about 2 to 4 m east of the roofs, so all geometry here follows OSM.
- **OSM.** Way XML from `https://www.openstreetmap.org/api/0.6/way/<id>/full`, used for outlines, entrance nodes
  (`building_entrance=steps` marks where steps are) and the few height tags. Hardly any of these ways have
  levels or roof tags.
- **Heights** come from counted floors (about 3.4 to 4.2 m per floor, plus a raised basement where the photo
  shows one). `height` is the eave (wall-top) height, not the ridge.
- **Colours.** Brick ranges `#9c4a35` to `#a65a42`, sampled by eye from the photos (older and shaded walls read
  darker). Trim `#efe6d6`, slate `#4e5560`, limestone `#c9c0b0`.

Typical Mall look: three storeys of red brick (Flemish or common bond), white wooden or cast-stone trim, 6/6 sash
windows with white frames and no shutters, slate hip roofs (often with dormers and chimneys), and a giant-order
white portico on the Mall front. **Not every portico has a pediment.** H. J. Patterson, Tydings (north side) and
Taliaferro have a flat entablature with the name on it. Jimenez and Chincoteague are a mirrored pair: the columns
stand on a limestone ground storey pierced by three arches.

## Buildings

### Edward St. John Learning and Teaching Center (476961971), plus duplicate part 697457105 (hidden)
- 2017, Ayers Saint Gross, LEED Gold, 187,000 GSF. It was built on the site of Shriver Hall between Holzapfel Hall,
  Symons Hall and Campus Drive, and the same project renovated Holzapfel Hall. The OSM way covers both buildings:
  new ESJ is the north and east part, and Holzapfel (1930s) is the south part facing the Mall.
- New ESJ massing, from imagery and the massing model photo:
  - North wing along Campus Drive, x -35..22 and z -157..-143 (game). Brick, slate gable roof running E-W. Its big
    gable end faces west onto the plaza and has two tiers of large multi-pane windows.
  - Central block, x -35..31 and z -143..-121. Flat roof with mechanical penthouses, a white precast/limestone
    frame and tall glass bays.
  - East wing along the walk to Symons, x 31..53 and z -160..-101. Brick, slate hip roof, ridge N-S, a penthouse
    set into the roof.
  - Low two-storey brick block with a green roof at the Mall end, z -101..-88.
  - Glass link with skylight between the north and east wings.
- Main entrance, the signature view: the **west** side (facing H. J. Patterson), not the Mall. Next to the brick
  gable is a white limestone "portal" of four tall square piers with glass between them and a solid attic lettered
  "EDWARD ST. JOHN LEARNING AND TEACHING CENTER". Beside it a glass curtain-wall atrium runs to Holzapfel's west
  wing. In front, a limestone plinth (about 4 m) holds an upper terrace, with a sunken lower-level glass vestibule
  entrance below. Stairs with stainless rails climb on the north side and ramps cross a landscaped slope. The west
  plaza has a sloping lawn and long linear stone benches.
- Holzapfel Hall: U-plan, three storeys, slate hip roofs, two chimneys. The courtyard is now roofed over as a
  two-storey ESJ space with a green roof. On the Mall front, the centre pavilion has a six-column white portico
  with a pediment and lunette, a white-painted wall behind it, "HOLZAPFEL HALL" on the frieze, and a broad flight
  of steps.
- Spec: 9 parts, a square-pier `portico` (no pediment) + `sign` + `glassBox` on the west, a lower `entrance` with
  canopy, `stairs`, a north entrance, and Holzapfel's portico on the Mall side.
- Uncertain: exact pier count of the portal (4 piers make 3 bays in the photos). The plinth terrace is not modelled.
  The window rhythm of the north gable (huge grouped windows) is only approximated by wide georgian windows.
- Way 697457105 is an OSM `building:part` with the same outline (3 levels, 16.07 m, "gabled"). It is hidden to
  avoid z-fighting.

### H. J. Patterson Hall (23585339)
- 1931. The south front faces the Mall. The centre block is three storeys, x -172..-131, with a hip roof that has
  arched dormers, a flat deck with a balustrade, and a white octagonal domed cupola with a weathervane. Giant
  six-column Ionic portico with a flat entablature lettered "H. J. PATTERSON HALL" and low steps. The wings are two
  storeys with louvred dormers. Limestone water table. The long east wing runs north to Campus Drive. Behind the
  centre is a screened cooling-tower yard (two OSM cooling towers, specced as plain grey boxes).
- Uncertain: hip-on-flat roof shape (approximated as a hip); cupola placement (photo + imagery, about x -151).

### Jimenez Hall (23578622) and Chincoteague Hall (23546179)
- A mirrored pair flanking McKeldin. Jimenez faces south across the Mall, Chincoteague north. Limestone ground
  storey with three arched openings, then a giant four-column Ionic portico with a pediment across floors 2 and 3,
  wide steps, and slate hip roofs with rows of dormers. Jimenez is two parallel bars joined by a link (parts).
- Signs: "JUAN RAMON JIMENEZ HALL" and "CHINCOTEAGUE HALL".

### UMD Health Center (23585331)
- Faces Campus Drive (north). Two storeys, lighter grey slate hip roof with dormers, and a central pedimented
  frontispiece with an oculus over a white door. The frontispiece itself can't be expressed; an entrance with
  canopy stands in.

### Tydings Hall (23546167)
- U-plan opening north, five storeys on the north (limestone ground storey) because the ground falls away. Low,
  pale grey hip roof on the main range; the wings have flat roofs.
- North court: giant four-column portico with a flat entablature "MILLARD E. TYDINGS", a rusticated base with an
  arched door, and long steps. South front: six-column portico with a pediment and oculus.

### Worchester Hall (23546215)
- L-plan, three storeys, slate roof with gabled dormers. The south front has a central door up a double flight of
  steps, with a round window above.

### Morrill Hall (24306090)
- 1898, the oldest academic building. Three storeys, Second Empire mansard roof with dormers, and a central tower
  pavilion with a taller mansard cap over an arched entrance.
- The front is assumed to be east (entrance node and imagery bump). The tower feature (pyramid roof) approximates
  the mansard cap.

### Francis Scott Key Hall (23544871) and Taliaferro Hall (24942053)
- Key Hall: flat-roofed centre with a six-column pedimented portico on the Mall (north), slate-hipped end blocks,
  and a raised basement with about 10 steps.
- Taliaferro is joined behind Key and faces south. Three-storey centre with a heavy white cornice and an Ionic
  portico with a flat entablature lettered "TALIAFERRO BUILDING". Two-storey wings with white cornices and low hip
  roofs. Column count is 4 or 6 (trees hide the ends of the row).

### Woods Hall (23502752)
- Three-storey pedimented centre with a fanlight, a giant six-column Ionic portico on a raised terrace behind a low
  brick wall, and two flights of steps. Low two-storey wings with pale hip roofs and brick pilaster strips. A rear
  wing links south to Skinner.

### Skinner Building (23579209)
- Faces south. Raised basement plus three storeys, hip roof behind a cornice, and a giant six-column portico with a
  sculpted pediment and broad steps.

### Marie Mount Hall (23544831)
- The front range on the Mall has a slate hip roof, round-headed dormers and chimneys. Giant four-column portico
  with a lunette in the pediment, on a podium about one storey high with a long single stair. A large low-hipped,
  chamfered block fills the rear. The Marie Mount cooling-tower yard (1524240276) is a low screened brick box.

### Memorial Chapel (23579314)
- 1952. Latin cross. The front is **east** (confirmed from imagery: steeple base and portico at the east end, broad
  brick steps east toward the road). Four-column white portico with a pediment. Tall white steeple with a clock
  stage and a needle spire, estimated at about 46 m. Tall round-headed side windows; chamfered west apse.

### Thomas V. Miller, Jr. Administration Building (23544752)
- Closes the east end of the Mall at the head of the reflecting pool. Long N-S range, with three pavilions under
  **green copper** hip roofs (the patina is obvious in imagery) joined by darker slate links with dormers. The centre
  pavilion faces west with a giant six-column portico and a large pediment with a carved cartouche and oculus, over
  a wide stair and brick plaza.

### Symons Hall (23937007)
- Mall front faces south. Three storeys, slate hip roof with many dormers and tall chimneys, and a giant six-column
  pedimented portico. The plan is a C opening west, with wings along Regents Drive and Campus Drive.

### Mitchell Building (23970685) and Lee Building (23891545)
- Two storeys over a raised basement, slate hip roofs with dormers, and centred four-column pedimented porticos.
  Mitchell has cross-gabled pavilions on both long sides; which side carries the columns is uncertain (Campus Drive
  side assumed). Lee's portico is on the south.

### Thurgood Marshall Hall (958049551)
- 2023, School of Public Policy, the only fully modern building here. Four storeys of glass curtain wall behind
  slender white vertical fins, a terracotta brick and glass ground floor, a floating white roof frame, and a bent
  plan.

## Couldn't confirm / format gaps
- ESJ's west plinth terrace and its sunken entrance court need a walkable raised terrace. `stairs` can climb to
  a height, but nothing can stand on top except building roofs.
- Hip-on-flat roofs (HJP centre, Admin centre rear) and mansard-capped towers (Morrill) aren't expressible.
- Frontispieces (pedimented wall gables without columns: Health Center, Worchester) aren't a feature type.
- Double/two-sided entrance stairs (Worchester) are modelled as straight steps.
