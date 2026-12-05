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

## December 2026 detail pass

These views distinguish Turner’s stepped parapet from a conventional pitched gable and show the changes in eave height along the inn. Only completed-building aerials are counted for the hotel. The plant photo from Facilities and the wider campus energy story show the exterior from different distances.

- **Turner** (5 aerials). [2011–2013](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2011_2013/MapServer/export?bbox=-76.9376880,38.9858543,-76.9368675,38.9866411&bboxSR=4326&imageSR=3857&size=720,882&format=jpg&f=image) · [2014–2016](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2014_2016/MapServer/export?bbox=-76.9376880,38.9858543,-76.9368675,38.9866411&bboxSR=4326&imageSR=3857&size=720,882&format=jpg&f=image) · [2017–2019](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2017_2019/MapServer/export?bbox=-76.9376880,38.9858543,-76.9368675,38.9866411&bboxSR=4326&imageSR=3857&size=720,882&format=jpg&f=image) · [2020–2022](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2020_2022/MapServer/export?bbox=-76.9376880,38.9858543,-76.9368675,38.9866411&bboxSR=4326&imageSR=3857&size=720,882&format=jpg&f=image) · [2023–2024](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2023_2024_2025/MapServer/export?bbox=-76.9376880,38.9858543,-76.9368675,38.9866411&bboxSR=4326&imageSR=3857&size=720,882&format=jpg&f=image)
- **Route 1** (4 aerials). [2011–2013](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2011_2013/MapServer/export?bbox=-76.9379885,38.9850404,-76.9351917,38.9865507&bboxSR=4326&imageSR=3857&size=750,518&format=jpg&f=image) · [2014–2016](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2014_2016/MapServer/export?bbox=-76.9379885,38.9850404,-76.9351917,38.9865507&bboxSR=4326&imageSR=3857&size=750,518&format=jpg&f=image) · [2017–2019](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2017_2019/MapServer/export?bbox=-76.9379885,38.9850404,-76.9351917,38.9865507&bboxSR=4326&imageSR=3857&size=750,518&format=jpg&f=image) · [2020–2022](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2020_2022/MapServer/export?bbox=-76.9379885,38.9850404,-76.9351917,38.9865507&bboxSR=4326&imageSR=3857&size=750,518&format=jpg&f=image)
- **Hotel** (2 aerials). [2017–2019](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2017_2019/MapServer/export?bbox=-76.9363127,38.9861890,-76.9338511,38.9879254&bboxSR=4326&imageSR=3857&size=750,676&format=jpg&f=image) · [2020–2022](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2020_2022/MapServer/export?bbox=-76.9363127,38.9861890,-76.9338511,38.9879254&bboxSR=4326&imageSR=3857&size=750,676&format=jpg&f=image)

| Building | Listed images | Image sources | What changed |
|---|---:|---|---|
| Turner Hall Visitor Center | 8 | Turner · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/079.jpg) · [Photo 2](https://cvs.umd.edu/sites/default/files/inline-images/TurnerHall_05102012_4021%20%28Large%29.jpg) · [Photo 3](https://extension.umd.edu/sites/extension.umd.edu/files/styles/optimized/public/2023-04/WyeFront.jpg?itok=jSBFE-Cu) | The dairy’s north gable has a stepped brick profile, two high shoulders, a white-rimmed oculus and a pale M above the entrance pergola. |
| Rossborough Inn | 9 | Route 1 · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/080.jpg) · [Photo 2](https://cvs.umd.edu/sites/default/files/styles/optimized/public/2022-06/9%20Rossborough%20Inn.JPG?itok=vOfNxfah) · [Photo 3](https://www.homesnacks.com/images/md/college-park-md-7.jpg) · [Photo 4](https://chronicle.brightspotcdn.com/dims4/default/cec019d/2147483647/strip/true/crop/1542x1028%2B0%2B0/resize/840x560%21/quality/90/?url=http%3A%2F%2Fchronicle-brightspot.s3.us-east-1.amazonaws.com%2Fb6%2Fbe%2F7dd926abaeba45e0803a58bfcdf6%2Fa79f2bfa48c9f3be3ea23ffe31d6650e.jpg) · [Photo 5](https://dm0qx8t0i9gc9.cloudfront.net/thumbnails/video/BSHk3V_Riu35zo5c/videoblocks-14430-reveal-shot-of-the-rossborough-inn_shfzuw81a_thumbnail-1080_05.png) | A taller five-bay house stands between the two lower wings. Each has its own gable roof and dormers. The east door has a glazed fanlight and the garden walls curve toward the front walk. |
| The Hotel | 9 | Hotel · [Photo 1](https://www.thehotelumd.com/content/uploads/2023/11/HUMD_OutdoorNightView_Hi_Feb18_no_signs.jpg) · [Photo 2](https://cdn.bisnow.net/fit?height=1200&sign=N7_Z4YQocij7JNfRrmKpSKw368XG0GYjyOUXLPIdBsw&type=jpeg&url=https%3A%2F%2Fs3.amazonaws.com%2Fcdn.bisnow.net%2Fcontent%2Fimages%2F2017%2F09%2F59b205c73b74a_P9079949.jpeg&width=1200) · [Photo 3](https://botaengineers.com/assets/images/projects/pdetails02.png) · [Photo 4](https://vcmp-hotels.sabre.com/image/upload/f_auto%2Cq_auto%3Abest/hotel/i/316585/cd0bevhzb23fo27dyr2f.jpg) · [Photo 5](https://www.reit.com/sites/default/files/media-images/The-Hotel-at-University-of-MD-267030_980.jpg) · [Photo 6](https://bigtenplus.umd.edu/img/bg/TheHotel.png) · [Photo 7](https://toptravelonpoints.com/wp-content/uploads/2022/11/The-Hotel-at-the-University-of-Maryland.jpg) | A tall red-brick end frame divides the Route 1 elevation into glazed bays. A second crossbeam under the top band leaves a row of large openings by the parapet. The raised south drop-off is still accessible. |
| CHP Energy Plant | 6 | Route 1 · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/001.jpg) · [Photo 2](https://facilities.umd.edu/sites/default/files/styles/optimized/public/2024-04/PowerPlant_02122020_JC_9855_1920x1080.png?itok=-n5w-hp_) | Two cylindrical metal exhaust stacks project above the east box. Each has an open-looking dark rim. Ground-floor louvre blades sit below the tall glazed bays. |

The inn garden-wall radii, parapet depth, stack diameters and intermediate louvre spacing are estimates from the elevations. Older Route 1 aerials document the historic roofs. Later images include considerable Purple Line construction.
