# South-east: research notes

Zone `south-east` (inventory, 142 ids): the south row of Fraternity Row, UMPD, Landmark apartments, College Park
City Hall and the downtown garage, the Route 1 storefronts between College Ave and Knox Rd, Old Town College Park
(College Ave / Knox Rd / Princeton / Yale / Hopkins / Rhode Island Ave), St Andrew's Episcopal Church, the west end
of Leonardtown and Discovery House. (No South Campus Commons here: they are in another zone.)
131 of 142 ids specced in `src/bldg/specs/south-east.js`; custom builder `bays` in `src/bldg/custom/south-east.js`.
Not specced: the 11 small `retail` ways in the 7400 block of Route 1 (78456663-72, 697162281/2), which keep the
generic shop look (brick storefronts), which is about right.
No screenshots this run (low memory, no headless browser): placements are from OSM geometry and aerial maths only.

Photo source: `https://facilities.umd.edu/sites/default/files/UMDBuildings/<n>.jpg` (n from api.umd.io).
Aerial: Esri World Imagery z18/z19 (it shows Discovery House under construction, so it is from about 2025).

## Fraternity Row, south row (UMD #132-139)
- Photos 132-139. All the same type: 1950s Georgian Revival, red brick, two full storeys over a raised basement,
  slate hip roof with a flat deck, 3-5 pedimented dormers on the front, a central chimney, a full-height porch of
  6 white columns with a flat entablature (chapter letters on the frieze) and a central door up 4-6 steps.
- Shared template `FRAT` (eave 8.6 m). Front faces the Fraternity Row field (`facing:520,215`); Lambda Chi and
  Sig Ep (at the east end, by Leonardtown) also face the field.
- Current chapter names differ from OSM (ZBT house signed Sigma Chi, Alpha Sigma Phi house signed Gamma Phi Beta).
- The north row is in `east-mall-clarice.js` with a similar template (3 floors, 10.5 m); I counted 2 storeys + basement.

## Pocomoke Building / UMPD (#007, way 24844542)
- Photo 007: two-storey red brick, white trim, giant pedimented portico of 6 columns, "POCOMOKE BUILDING" on the
  frieze, round seal in the pediment; Landmark is visible behind it to the south, so the photo looks SE at the
  north facade and the portico sits on the 19 m bump of the north wall (x 418-438). Flat roof in the aerial.

## Landmark College Park (relation 20447087, 7501 Baltimore Ave)
- Niles Bolton project page photos: 5 storeys of student apartments over retail (Target Express, red awnings) and
  parking, opened 2015, ~843 beds. Facade alternates red-brick bays with white and blue-grey panel bays; glass
  corner towers with projecting caps on Route 1. Three courtyards (the relation's inner rings, kept as holes).
- OSM height 27.2 m is plausible for the towers but too high for the eave: eave 21.5 m, towers 24.5-25 m.
- Custom `bays` draws the light/blue-grey panel bays (with window pairs) proud of the brick on every outer edge.

## Discovery House (way 1462831192, 4646 Graduate Way)
- UMD Today / Streetcar Suburbs photos: 6 storeys, red-brick ground floor, white and light-grey panels above with
  navy-grey accent bays, beige siding in two landscaped courtyards; 741 beds, opened Aug 2026.
- OSM outline has no courtyards. Parts rebuild them: the outline was cut in a local frame along the south facade
  (origin SW corner, bearing 106 deg) into west/south/mid/east/nw/ne wings; courtyards about 22 x 35 m (west) and
  24 x 27 m (east) from the construction aerial. Each wing is a 4.4 m brick podium part + a panel part on top.

## Leonardtown (west end: #248 Housing 1, #249 Housing 3, #250 Community Center)
- 248: three-storey orange-buff brick garden apartments with recessed open stair/balcony bays and white railings,
  brown gable roofs over stepped blocks. 249: same brick, 2-3 storeys, gable roof with a glazed ridge monitor.
- 250: one-storey brick pavilion, low grey metal gable roofs, tall brick chimney (OSM height 13.6 is wrong).
- The other Leonardtown buildings are in `east-mall-clarice`.

## College Park City Hall (way 964455722 + council pavilion 1499355433)
- Wikipedia / Commons: joint City-UMD building opened 2023 at Route 1 and Knox Rd: four storeys of cream panels
  with dark-framed punched windows and a glazed ground floor, a glass stair tower, and a two-storey glass council
  chamber pavilion with a white cornice slab facing the plaza.

## Route 1 storefronts
- R.J. Bentley's (Commons photo): red-painted wooden storefront, green awnings; 2 storeys (OSM 12.3 m too tall).
- Cornerstone Grill & Loft: two-storey brick (kept like the old override). 7313 Baltimore: one-storey brick strip.
- Downtown garage (Knox Rd): 5 levels; facade material not confirmed (brick assumed).
- College Park Professional Center (4511 Knox Rd): 3-storey brick with a brown hip roof (aerial).

## Old Town sorority houses (UMD #170-176)
- Photos 170-176: 1950s-60s Colonial Revival, red brick, black/green/blue shutters, white trim, grey hip roofs
  with 6-7 gabled dormers, end chimneys, raised first floor with long steps from the sidewalk. Porches differ:
  ADPi and Alpha Phi have two-storey 4-column porches, SDT a full-width one-storey 8-column porch, Phi Sigma Sigma
  and DPhiE small pedimented stoops, AChiO an entrance canopy with iron balcony and copper-roofed bays, Delta Gamma
  an L-plan with a big front gable and chimney. Shared template `SOR` (eave 7.4 m).
- Fronts from the aerial paths: the College Ave row (AChiO, PhiSS, ADPi) faces N, the Knox Rd row (DPhiE, SDT, DG)
  faces S, Alpha Phi faces E (Princeton Ave).
- Other Greek houses (Alpha Xi Delta, Kappa Delta, Tri Delta, Theta Chi, TET, Phi Alpha Delta, ATO) are not UMD
  buildings and have no photos: same template with a stoop, front toward the street of their address. Uncertain.

## St Andrew's Episcopal Church (ways 613050415, 1499355410, 1499355409)
- Commons photos 01-05: Gothic Revival in grey fieldstone, slate roofs, lancets, rose window in the gable,
  square crenellated stone tower over the red-doored entrance on College Ave (south end of the nave); stone parish
  hall wing to the east with gabled wall dormers. The two big ways are not duplicates: 613050415 = nave,
  1499355410 = parish hall, 1499355409 = low link.

## Unnamed buildings
- ~59 residential-size buildings: Old Town houses (frame and brick, early 1900s, many student rentals) and small
  garden apartments. Template `HOUSE`: house windows, gable roof, wall colour picked from a small palette by id
  (not researched per house), OSM heights. 26 tiny ones (< 60 m2) are backyard garages/sheds: `SHED`.
- 7407 Princeton Ave (long brick house with a row of dormers) and 4517 College Ave (big brick house) got brick.

## Uncertain / not done
- No photos for the non-UMD Greek houses, Yale House, SCETA Japan Center, Chabad, Episcopal Student Center, the
  garage, or the unnamed houses; colours are assumptions.
- Imagery predates Discovery House completion; courtyard sizes approximate.
