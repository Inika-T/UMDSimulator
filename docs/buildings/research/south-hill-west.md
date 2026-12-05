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

## December 2026 detail pass

Four dated Maryland aerials show the Smith entrance court and clock plinth on the south-east side, joined to the main east entrance by a walk. The camera-facing tower in the school photographs has a narrow brick shaft and a rectangular stone clock stage. Only the two flights taken after Prince Frederick opened are counted for that hall.

- **Smith** (4 aerials). [2011–2013](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2011_2013/MapServer/export?bbox=-76.9482162,38.9821464,-76.9460782,38.9839552&bboxSR=4326&imageSR=3857&size=750,811&format=jpg&f=image) · [2014–2016](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2014_2016/MapServer/export?bbox=-76.9482162,38.9821464,-76.9460782,38.9839552&bboxSR=4326&imageSR=3857&size=750,811&format=jpg&f=image) · [2017–2019](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2017_2019/MapServer/export?bbox=-76.9482162,38.9821464,-76.9460782,38.9839552&bboxSR=4326&imageSR=3857&size=750,811&format=jpg&f=image) · [2020–2022](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2020_2022/MapServer/export?bbox=-76.9482162,38.9821464,-76.9460782,38.9839552&bboxSR=4326&imageSR=3857&size=750,811&format=jpg&f=image)
- **Plaza** (5 aerials). [2011–2013](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2011_2013/MapServer/export?bbox=-76.9445759,38.9818480,-76.9429810,38.9841180&bboxSR=4326&imageSR=3857&size=750,1364&format=jpg&f=image) · [2014–2016](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2014_2016/MapServer/export?bbox=-76.9445759,38.9818480,-76.9429810,38.9841180&bboxSR=4326&imageSR=3857&size=750,1364&format=jpg&f=image) · [2017–2019](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2017_2019/MapServer/export?bbox=-76.9445759,38.9818480,-76.9429810,38.9841180&bboxSR=4326&imageSR=3857&size=750,1364&format=jpg&f=image) · [2020–2022](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2020_2022/MapServer/export?bbox=-76.9445759,38.9818480,-76.9429810,38.9841180&bboxSR=4326&imageSR=3857&size=750,1364&format=jpg&f=image) · [2023–2024](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2023_2024_2025/MapServer/export?bbox=-76.9445759,38.9818480,-76.9429810,38.9841180&bboxSR=4326&imageSR=3857&size=750,1364&format=jpg&f=image)
- **Residence quad** (4 aerials). [2011–2013](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2011_2013/MapServer/export?bbox=-76.9467139,38.9823996,-76.9449226,38.9844978&bboxSR=4326&imageSR=3857&size=750,1123&format=jpg&f=image) · [2014–2016](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2014_2016/MapServer/export?bbox=-76.9467139,38.9823996,-76.9449226,38.9844978&bboxSR=4326&imageSR=3857&size=750,1123&format=jpg&f=image) · [2017–2019](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2017_2019/MapServer/export?bbox=-76.9467139,38.9823996,-76.9449226,38.9844978&bboxSR=4326&imageSR=3857&size=750,1123&format=jpg&f=image) · [2020–2022](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2020_2022/MapServer/export?bbox=-76.9467139,38.9823996,-76.9449226,38.9844978&bboxSR=4326&imageSR=3857&size=750,1123&format=jpg&f=image)
- **Lawn** (2 aerials). [2017–2019](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2017_2019/MapServer/export?bbox=-76.9467139,38.9823996,-76.9449226,38.9844978&bboxSR=4326&imageSR=3857&size=750,1123&format=jpg&f=image) · [2020–2022](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2020_2022/MapServer/export?bbox=-76.9467139,38.9823996,-76.9449226,38.9844978&bboxSR=4326&imageSR=3857&size=750,1123&format=jpg&f=image)
- **Commons** (5 aerials). [2011–2013](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2011_2013/MapServer/export?bbox=-76.9449803,38.9812059,-76.9439980,38.9831864&bboxSR=4326&imageSR=3857&size=720,1855&format=jpg&f=image) · [2014–2016](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2014_2016/MapServer/export?bbox=-76.9449803,38.9812059,-76.9439980,38.9831864&bboxSR=4326&imageSR=3857&size=720,1855&format=jpg&f=image) · [2017–2019](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2017_2019/MapServer/export?bbox=-76.9449803,38.9812059,-76.9439980,38.9831864&bboxSR=4326&imageSR=3857&size=720,1855&format=jpg&f=image) · [2020–2022](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2020_2022/MapServer/export?bbox=-76.9449803,38.9812059,-76.9439980,38.9831864&bboxSR=4326&imageSR=3857&size=720,1855&format=jpg&f=image) · [2023–2024](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2023_2024_2025/MapServer/export?bbox=-76.9449803,38.9812059,-76.9439980,38.9831864&bboxSR=4326&imageSR=3857&size=720,1855&format=jpg&f=image)
- **Susquehanna** (5 aerials). [2011–2013](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2011_2013/MapServer/export?bbox=-76.9441829,38.9817395,-76.9433855,38.9824177&bboxSR=4326&imageSR=3857&size=720,783&format=jpg&f=image) · [2014–2016](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2014_2016/MapServer/export?bbox=-76.9441829,38.9817395,-76.9433855,38.9824177&bboxSR=4326&imageSR=3857&size=720,783&format=jpg&f=image) · [2017–2019](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2017_2019/MapServer/export?bbox=-76.9441829,38.9817395,-76.9433855,38.9824177&bboxSR=4326&imageSR=3857&size=720,783&format=jpg&f=image) · [2020–2022](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2020_2022/MapServer/export?bbox=-76.9441829,38.9817395,-76.9433855,38.9824177&bboxSR=4326&imageSR=3857&size=720,783&format=jpg&f=image) · [2023–2024](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2023_2024_2025/MapServer/export?bbox=-76.9441829,38.9817395,-76.9433855,38.9824177&bboxSR=4326&imageSR=3857&size=720,783&format=jpg&f=image)

| Building | Listed images | Image sources | What changed |
|---|---:|---|---|
| Van Munching Hall | 11 | Smith · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/039.jpg) · [Photo 2](https://www.rhsmith.umd.edu/sites/default/files/news/featured/2021/05/van-munching-hall-building-48.jpg) · [Photo 3](https://www.rhsmith.umd.edu/sites/default/files/programs/msa/msa--contact-us.jpg) · [Photo 4](https://media.licdn.com/dms/image/v2/D4E22AQEd_57VAoc2BQ/feedshare-shrink_800/feedshare-shrink_800/0/1724079401581?e=2147483647&t=MvcQGQRjPwbecefWGzQ7oGse4Y-C8RO9RiCrt2Dd7d0&v=beta) · [Photo 5](https://www.rhsmith.umd.edu/sites/default/files/xyz/slideshow/van-munching-hall-clock-tower.jpg) · [Photo 6](https://www.rhsmith.umd.edu/sites/default/files/front/undergraduate.jpg) · [Photo 7](https://www.rhsmith.umd.edu/sites/default/files/news/2021/vmh.jpg) | The north rotunda and the fan-shaped south auditorium carry raised metal roofs. Glazed ridges span the wings. Two metal-roofed pavilions and the freestanding two-faced clock mark distinct parts of the complex. |
| South Campus Dining Hall | 10 | Plaza · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/026.jpg) · [Photo 2](https://static.wixstatic.com/media/580acd_88c7d800a3574a55a8765cd8a5f3400e~mv2.jpg/v1/fill/w_980%2Ch_943%2Cal_c%2Cq_85%2Cusm_0.66_1.00_0.01%2Cenc_avif%2Cquality_auto/580acd_88c7d800a3574a55a8765cd8a5f3400e~mv2.jpg) · [Photo 3](https://dining.umd.edu/sites/default/files/styles/optimized/public/2021-03/hero-img-south2.png?itok=uLl0ngiD) · [Photo 4](https://dining.umd.edu/sites/default/files/styles/optimized/public/2021-07/South%20Campus%20dining%20Hall%202.jpeg?itok=qJDXMw3T) · [Photo 5](https://campuspantry.umd.edu/sites/default/files/styles/optimized/public/2022-08/DiningServices_12012016_3062.JPG?itok=4PnrQoDz) | The glass entrance pavilion is framed in pale metal below a sloping green standing-seam roof with the dining hall name on its front. |
| LeFrak Hall | 10 | Plaza · [Photo 1](https://facilities.umd.edu/sites/default/files/styles/optimized/public/UMDBuildings/038.jpg?itok=SJqZ6JoR) · [Photo 2](https://geog.umd.edu/sites/geog.umd.edu/files/styles/card_grid_row_rounded/public/2024-06/LeFrakwebcard.jpg?itok=O1QwM6ta) · [Photo 3](https://hesp.umd.edu/sites/hesp.umd.edu/files/styles/bsos_grid_large/public/2021-08/lefrak%20hall_0.JPG?itok=QTGqpzk5) · [Photo 4](https://hesp.umd.edu/sites/hesp.umd.edu/files/LeFrak%202.jpg) · [Photo 5](https://hesp.umd.edu/sites/hesp.umd.edu/files/styles/500w/public/IMG_6818.png?itok=gkdFVXcI) | Three doors face the plaza between the limestone columns. The inscription sits on the projecting entablature. |
| Caroline Hall | 6 | Residence quad · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/070.jpg) · [Photo 2](https://reslife.umd.edu/sites/default/files/2026-02/caroline-hall-card.jpg) | The raised-basement brick range has a small pedimented doorcase on the north side. |
| Carroll Hall | 6 | Residence quad · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/065.jpg) · [Photo 2](https://reslife.umd.edu/sites/default/files/2026-02/carroll-hall-card.jpeg) | A half-round fanlight lights the door beneath the flat-entablature porch. |
| Wicomico Hall | 6 | Residence quad · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/069.jpg) · [Photo 2](https://reslife.umd.edu/sites/default/files/2026-02/wicomico-hall-card.jpeg) | A white door hood sits between the six columns. The name is now on the projecting beam facing the quad. |
| Prince Frederick Hall | 9 | Lawn · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/425.jpg) · [Photo 2](https://www.wdgarch.com/storage/upload/projects/content/trellis-detail.jpg) · [Photo 3](https://drf.umd.edu/sites/default/files/styles/optimized/public/2024-07/prince-frederick-hall.jpg?itok=tJjsUrpI) · [Photo 4](https://i.pinimg.com/originals/33/fb/d0/33fbd0e09a5ea0470e4319072b27bde8.jpg) · [Photo 5](https://mlauzurique.com/images/prince-frederick/1.jpg) · [Photo 6](https://www.wdgarch.com/storage/upload/projects/content/Garage-Wide-Shot2_Doctored.jpg) · [Photo 7](https://images.squarespace-cdn.com/content/v1/5f203712ca184157915042e1/1610470398144-AXKFO8E1X7UWWJEFIOI8/Prince%2B05.jpg) | Five vertical sets of metal spandrels and paired panes face the lawn above the cast-stone ground floor. The entry canopy is at the inside corner. |
| South Campus Commons 5 | 7 | Commons · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/974.jpg) · [Photo 2](https://katohousing.org/__l5e/assets-v1/30feeb98-121f-41dd-958d-560ed68c5173/south-campus-commons.png) | Cream projecting bays rise through the middle three floors of the red-brick street front. |
| South Campus Commons 6 | 7 | Commons · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/975.jpg) · [Photo 2](https://katohousing.org/__l5e/assets-v1/30feeb98-121f-41dd-958d-560ed68c5173/south-campus-commons.png) | The opposite street front repeats the paired windows, cream bay frames and buff-brick upper storey. |
| South Campus Commons 7 | 9 | Commons · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/981.jpg) · [Photo 2](https://sustainability.umd.edu/sites/default/files/styles/optimized/public/2021-08/umcp_bldg_7-SouthCommons.jpg?itok=On8ln7VK) · [Photo 3](https://qtxasset.com/cdn-cgi/image/w%3D850%2Ch%3D478%2Cg%3D0.5x0.5%2Cf%3Dauto%2Cfit%3Dcrop/https%3A/qtxasset.com/quartz/qcloud1/media/mfeahf/sites/3/2025/05/199-99-umcp-south-campus-commons-n56-adobe-tcm23-947050.jpg?VersionId=URqMnJfZb7Dhhd1Dp4wAqx7JzwjaTwfw) · [Photo 4](https://s3.amazonaws.com/s3.timetoast.com/public/uploads/photo/19189030/image/medium-5e5ad0710e3b6af1006f9a49e13017de.jpg) | The taller later building has a white vertical window bay against its red brick. Facilities image 981 identifies it and replaces the earlier uncertain attribution. |
| Susquehanna Hall | 6 | Susquehanna · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/233.jpg) | Two narrow cast-stone horizontal courses mark the break below the top ribbon and the floor above the base. The brick stair tower remains visible above the parapet. |

The [clock installer](https://www.coastalclockandchime.com/university_maryland_campus) identifies two faces. Its plinth centre is approximately game x −404.5, z 396.4 from the aerial. Tower dimensions, rotunda roof pitch and window-reveal depths are estimates. The CSU and plant volumes behind the dining hall are much less visible at street level than the glazed public entrance.
