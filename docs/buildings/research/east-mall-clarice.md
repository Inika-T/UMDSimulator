# Zone east-mall-clarice: research notes

The zone covers both sides of Route 1 (Baltimore Ave) at the east end of campus: Turner Hall and the Rossborough Inn
on the west side; the Discovery District (The Hotel, the CHP plant, the Service Building, WeWork, Hall CP) on the east
side; and Fraternity Row plus the north end of Leonardtown to the south-east. Route 1 runs at a bearing of about
27 degrees, so most buildings here sit about 27 degrees off the grid.

No screenshots in this pass (low memory, no headless browser). Research used OSM tags and geometry, api.umd.io
building numbers, the UMD Facilities facade photos (`facilities.umd.edu/sites/default/files/UMDBuildings/<no>.jpg`),
Wikimedia Commons, and Esri World Imagery at z19/z20 with the OSM outlines drawn over it. The aerial is from the
Purple Line construction period (about 2019-21), so very recent changes may be missing.

Parts were made by clipping the OSM ring with straight lines in game metres, then converting back to lat/lon, so
they tile the footprint exactly.

## The Hotel (571025620), umd.io: none; Commons category "The Hotel at the University of Maryland"
- Opened 2017. 10 storeys, 297 rooms, 850-car garage (thebluebook project page). Blue-glass curtain wall in
  horizontal bands over a two-storey red-brick podium (retail and lobby, "THE HOTEL" lettering). Red-brick
  vertical piers/end blocks bracket the glass at the Route 1 / Paint Branch corner and at the south end. Dark grey
  stair or core volume. The porte-cochère with a glass canopy is on the south side.
- The OSM way covers both the hotel and the brick parking garage to the east (about 8 levels, open bays). It is
  split into parts: hotel 36 m and garage 23 m.
- 1184228653 is the porte-cochère roof (OSM building:part=roof, 6.65 m). It is modelled as a slab lifted to 5.8 m
  that you can walk under.
- Uncertain: the hotel block behind the Route 1 slab could be lower than 10 storeys. Shadows suggest it is tall.
- Sources: Commons files Hotel_UMD_College_Park_MD.jpg, The_Hotel_at_the_University_of_Maryland_01/02.jpg;
  thebluebook.com project page; Esri aerial.

## CHP Energy Plant (24941232), building 001
- Built 2003 (Trigen), a 27 MW gas CHP plant, decommissioned 2025-05 according to OSM. Two tall red-brick boxes with
  a light precast base storey (roll-up doors, louvres), tall vertical glazed bays, and two galvanised stacks on the
  east box. A lower middle block joins them.
- Parts: west box 20 m, middle 11 m, east box 24 m, plus the stacks as 31 m tall narrow towers.
- Uncertain: relative heights come from aerial shadows and one street photo (FAC 001).

## Turner Hall Visitor Center (23989098), building 079
- 1920s former dairy, now the Visitor Center and the Maryland Dairy. Three storeys of red brick, Georgian windows
  with white frames, and a slate gable roof. The north gable end is a stepped brick parapet with two tall chimney
  stacks, a bull's-eye window and a large "M". A white pergola/colonnade with square posts runs along the entrance
  front. The east wing is one storey with round-arched windows, a white cornice and a flat roof.
- Orientation: the aerial shows the gable on the north side, toward Lot C1. The flat light roof of the east wing is
  toward Route 1.
- Modelled as two parts: the main block (gable, ridge NNE) and the east wing (5.5 m flat). The stacks are towers, plus
  an "M" sign and the colonnade.

## Rossborough Inn (23988920 + 1499355407), building 080
- Built 1798-1812 in the Federal style, the oldest building on campus. 2.5 storeys of Flemish-bond brick with black
  shutters, a slate gable roof with pedimented dormers, end chimneys, a fanlit arched door, and steps to the Route 1
  (east) front. Lower 1.5-storey wings have dormers. Curved brick garden walls stand in front (not modelled).
- 1499355407 is the west/rear wing.
- Sources: FAC 080, Commons UMD_Rossborough_Inn.JPG.

## Service Building / University Police (1499355523), building 003
- Two storeys of red brick, Georgian, with a low slate hip roof that has a flat top (seen from the air), so it is
  modelled as a mansard. End chimneys. A tetrastyle pedimented portico set between brick antae has "SERVICE
  BUILDING" on the frieze and an arched door. It faces Route 1 (west), with a lawn in front.

## WeWork (25725637), building 006 (former Plant Operations shops)
- Two storeys of red brick with a flat roof, big dark-framed windows, a glass ground-floor entrance, a two-storey
  glazed bay, an external stair at the west end and "wework" signs. The north side faces a parking lot.
  Source: FAC 006.

## Building 011 / Hall CP (24941329)
- One storey, a pale grey panel/stucco box with a flat roof. Dark storefronts are screened by vertical cedar slat
  panels, and there is a beer garden beside it. Source: FAC 011. The wood screens are not modelled.

## Fraternity Row (23988562 KA, 23988121, 23988113, 23988166, 23988082, 23988058), buildings 126 to 131
- All are near-identical Georgian Revival houses: three storeys of red brick, a slate hip roof with gabled dormers,
  a central chimney, and a two-storey portico of six white columns with a flat entablature (no pediment). The central
  door is up 4 to 6 steps. They share one FRAT() template.
- Front edges come from the roughly 11 x 3 m porch bump in each OSM outline: KA faces SW, Beta Theta Pi faces WSW,
  and the rest face S toward the Fraternity Row road. Alpha Epsilon Pi (23988166) has no bump, so S is assumed.
- The chapter names on the UMD photos differ from OSM. FAC 128 is signed Zeta Beta Tau, and FAC 126 is "Kappa Alpha
  Order". The OSM names are kept.

## Leonardtown Housing 4, 5, 6, 12 (23988745, 23988744, 23988743, 23988742), buildings 244 to 247
- 1970s three-storey walk-up apartments in buff-orange brick (#a96a48). The plan is saw-toothed, with recessed
  balconies with white railings and a dark fascia at the roof edge. They are modelled with a low mansard to give
  that fascia. Balconies are not modelled because the recesses are part of the footprint jogs.

## Motorcycle Storage Building (25726010), building 020
- A small corrugated galvanised-steel shed with a gable roof and a roll-up door.

## Not specced (generic is fine / no information)
- 1499355428 (long 6 m flat-roof shop north of the CHP plant, unnamed), 1499355431, 1499355432, 1499355427,
  1499355429 (small annexes around the Service Building), 1184228664 (small enclosure at the CHP plant),
  1184228676 (13 m²). No names in OSM or umd.io match them.
