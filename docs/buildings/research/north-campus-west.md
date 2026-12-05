# North Campus West: research notes

Spec file: `src/bldg/specs/north-campus-west.js`. The seven North Campus dorms in this zone (La Plata 23543912, Ellicott
23502767, Hagerstown 23502732, Denton 23545038, Easton 23545068, Elkton 23502736, Oakland 120379719) are specced in
`north-campus-east.js`. The Outdoor Aquatic Center bathhouse (23545078) is in `athletics.js`.

Photos: UMD Facilities building photos `https://facilities.umd.edu/sites/default/files/UMDBuildings/<n>.jpg`. Building
numbers come from api.umd.io: Diner 257, 251 North 251, Center for Young Children 381, Apiary 156, Security Booth
(Stadium Drive) 297. Aerials: Esri World Imagery z19 and z20. I did no browser or screenshot checks (low memory), so
nothing has been compared with the rendered result.

## The Diner (23579583), now the North Campus Market
- One-storey brick dining hall in the Ellicott community, set between Ellicott (S), Hagerstown (W) and La Plata (E).
  The main walls are red-brown brick (#a0603f). The flat roof is crowded with mechanical units (aerial).
- The entrance pavilion is on the south side, facing the brick plaza toward Ellicott, at OSM bump x -433..-423. It has
  buff brick (#b88458), a cast-stone frieze with the letters "THE DINER", a round window, two pairs of white doors in a
  stone surround, and a band of clerestory windows under a white flat roof that overhangs. It is about 10.5 m tall.
  It is modelled as part 1.
- Closed as a dining hall in 2022 when Yahentamitsi replaced it. It reopened as the North Campus Market
  (today.umd.edu, fall 2023). The photo still shows "THE DINER". I don't know what the signage says now.
- Uncertain: the rear (north) service side and the real height of the hall. The 6.5 m height is a guess from the photo.

## 251 North (23899291)
- Low red brick dining hall in the Denton community. It has cast-stone coping, large white-framed windows, and doors
  in a stone surround with "24 SHOP" lettering. The south-west front faces a plaza with stone and brick paving and
  benches.
- The aerial shows lighter, lower roofs along the stepped SW front and a darker main roof covered in units. I modelled
  this as a 5.2 m outer ring plus an 8.6 m inner block inset about 4 m. Both the inset and the height are guesses.
- Uncertain: where the main dining entrance is.
- landmarks.js still adds a "251 North" monument sign and the interact point.

## Center for Young Children (24304793)
- Red brick one-storey wings with white trim, brown asphalt-shingle hip roofs and a grey block base.
- A square two-storey centre block (about 13 m) carries a white louvred cupola. Its position is from the z20 aerial,
  centred near game (-577, -830).
- The entrance is a small white portico with square columns and a pediment painted with a yellow sunburst. It sits on
  the SE side by the drop-off circle (photo plus aerial). The sunburst painting is not modelled.
- The OSM footprint is very jagged (bay windows), so the wing roofs render as an inset hip.

## CYC playground shed (238874925)
- Tagged `building=public` with no height, so the generic style made it 10 m tall. It is a small structure at the
  playground and is now specced as a 3 m brick shed with a hip roof. I couldn't identify it clearly in the aerial.

## Apiary (24941920)
- Small red brick Colonial Revival building with a grey hip roof and white six-over-six windows. The white portico has
  paired round columns, a pediment, "APIARY" on the frieze and four stone steps, plus a ramp. The portico is on the
  south side, which matches the OSM porch bump and the parking lot in front. One chimney.

## West Gate security booth (24942384)
- UMD "Security Booth (Stadium Drive)", building 297. A tiny white panelled booth with multi-pane windows between red
  brick corner piers. Cedar-shingle gable roof with a white pedimented gable end and a lunette vent. The piers are
  approximated with quoins.

## SECU Stadium west concourse (980371041)
- An unnamed crescent between the west stands and the Stadium Drive Garage: concession and restroom buildings under
  the stands, with grey-green metal roofs and a few small gabled pavilions (aerial). OSM tags it gabled, but the curved
  footprint can't take a ridge, so it is specced flat. The style matches the south concourse 980371044 in
  stamp-hornbake.js. No close photo.

## Tennis court shelter (1183444277)
- A small white-roofed building at the corner of the north campus tennis courts (aerial). Specced as a light gable.

## Skipped (generic style is fine)
- 612764382: University Golf Course building on Golf Course Road, about 14 x 11 m, dark grey hip/gable roof. The
  generic OSM gable at 4.7 m matches.
- 612764713: hidden under trees in the woods north-west of the golf course. Nothing visible.
- 612764560: thin 15 x 3 m outline by lot 2a. Nothing visible in the aerial (possibly a shelter that has been removed).
