# McKeldin Mall zone: research notes

Spec file: `src/bldg/specs/mckeldin-mall.js`. McKeldin Library (way 23408799) is excluded (hand-built in `src/mckeldin.js`).

## Method and sources

- **Photos.** The main source is the UMD Facilities Management building inventory
  (https://facilities.umd.edu/info-resources/building-inventory). It has one recent, well-framed photo of the main
  facade of almost every building, at `https://facilities.umd.edu/sites/default/files/UMDBuildings/<bldg no>.jpg`.
  Building numbers: ESJ 226, Holzapfel 074, HJP 073, Jimenez 034, Health Center 140, Tydings 042,
  Chincoteague 059, Worcester 051, Morrill 040, Key 048, Taliaferro 043, Woods 047, Skinner 044, Marie Mount 046,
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

## First-pass observations

The [second exterior sweep](#second-exterior-sweep) below records the later changes and the images used to verify them.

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

### Worcester Hall (23546215)
- L-plan, three storeys, slate roof with gabled dormers. The west front has a central door up a double flight of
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

## Second exterior sweep

The photo and aerial comparisons below record the geometry in the current specs. Flight dates label the Maryland iMAP image series. The aerials show roof breaks, courts and approach paths. Ground photographs supply the column counts, entrances and trim. Measurements of ornamental features are approximate.

| Building | Exterior detail and remaining uncertainty | Reference views |
|---|---|---|
| Memorial Chapel | The east stair leads to three doors under a four-column porch. A brick base carries four clock faces, a louvered square stage, a glazed octagon and a metal spire. The final height of roughly 46 m is a photographic estimate. | 6 views · [2006 approach](https://upload.wikimedia.org/wikipedia/commons/4/49/Memorial_Chapel_at_UMCP%2C_front_view_off-center%2C_August_21%2C_2006.jpg) · [Chapel porch](https://stamp.umd.edu/sites/default/files/styles/optimized/public/2025-04/Chapel300.jpg?itok=NKzS_Mwq) · [Facilities front](https://facilities.umd.edu/sites/default/files/UMDBuildings/009.jpg) · [Student Affairs front](https://studentaffairs.umd.edu/sites/default/files/inline-images/memorial-chapel-umd.jpg) · [Spring side](https://patch.com/img/cdn/users/1026421/stock/raw/2016045717a181e61b1.JPG) · [2019–20 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.941790,38.983511,-76.940090,38.984831&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) |
| Thomas V. Miller, Jr. Administration Building | The west entrance is centered on the middle copper-roofed pavilion. Added the light-colored entrance wall, round light, ochre pediment ornament and capped brick walls beside the broad stair. The relief carving is simplified. | 6 views · [UMD Administration](https://admin.umd.edu/sites/default/files/styles/optimized/public/2021-10/MillerAdminBuilding_01222021_JC_9790.jpg?itok=8c9W91Pg) · [Winter front](https://www.zfjnews.com/2024/domestic-affairs/umdMillerAdministrationBuilding.jpg) · [2019–20 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.940683,38.985365,-76.938983,38.986685&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2010–11 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2010_2011/MapServer/export?bbox=-76.940683,38.985365,-76.938983,38.986685&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2016–17 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2016_2017/MapServer/export?bbox=-76.940683,38.985365,-76.938983,38.986685&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2013–14 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2013_2014/MapServer/export?bbox=-76.940683,38.985365,-76.938983,38.986685&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) |
| H. J. Patterson Hall | The roof deck has a white balustrade, an open eight-post lantern, a pale dome and a finial. The name is on the flat Ionic entablature. Lantern pier thickness and finial height are estimates. | 6 views · [Facilities front](https://facilities.umd.edu/sites/default/files/UMDBuildings/073.jpg) · [Spring approach](https://science.umd.edu/labs/atrium/Symposium10/images_symposium/HJP.JPG) · [Lawn view](https://s.yimg.com/ny/api/res/1.2/GH3R5mLC5Ub11840DFwBBA--/YXBwaWQ9aGlnaGxhbmRlcjt3PTEyNDI7aD04Mjg7Y2Y9d2VicA--/https%3A/media.zenfs.com/en/baltimore_sun_national_726/df1caa610002883f4c53d5092370d22b) · [Oblique front](https://marylandglobal.umd.edu/sites/default/files/styles/optimized/public/2023-09/53107225340_7fac59f9d9_k.jpg?itok=aA-R86GY) · [2023 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery/MapServer/export?bbox=-76.944345,38.986281,-76.942645,38.987601&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2019–20 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.944345,38.986281,-76.942645,38.987601&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) |
| Marie Mount Hall | The four columns frame a pale entrance wall and a fanlight sits in the pediment. Brick wing walls frame the upper approach. The rear block has a light, nearly flat roof and two mechanical housings. | 7 views · [Door bay](https://3.bp.blogspot.com/-YT9q3O5g31o/WoLuMYp2jXI/AAAAAAAAJ44/ndg0ylHDksoL15IWzPSSIvg605xX0Cr-ACEwYBhgL/s1600/marie%2Bmount%2Bhall.jpg) · [Fellows front](https://fellowsprogram.umd.edu/images/Website/admissions-hero.jpg) · [NFSC front](https://nfsc.umd.edu/sites/nfsc.umd.edu/files/styles/optimized/public/2023-01/MarieMount.jpg?itok=wfnlPkxc) · [Side approach](https://photos1.blogger.com/blogger/5672/1602/1600/Picture%20002.jpg) · [Low angle](https://wps3.dbknews.com/uploads/2022/04/IMG_6149-1.jpeg) · [Lawn approach](https://advance.umd.edu/sites/default/files/images/marie_mount.jpg) · [2023 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery/MapServer/export?bbox=-76.941668,38.984393,-76.939968,38.985713&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) |
| Morrill Hall | The central brick pavilion now ends in a steep flat-topped mansard. Paired sash windows and the shorter tower height bring the pavilion into proportion with the dormered main roof. The cap slope is approximate. | 6 views · [Facilities front](https://facilities.umd.edu/sites/default/files/UMDBuildings/040.jpg) · [Door pavilion](https://upload.wikimedia.org/wikipedia/commons/8/84/UMD_Morrill.jpg) · [Winter silhouette](https://upload.wikimedia.org/wikipedia/commons/9/9f/Morrill_Hall_in_the_Winter.jpg) · [Summer facade](https://upload.wikimedia.org/wikipedia/commons/d/d9/UMD_Morrill_Hall.JPG) · [2010–11 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2010_2011/MapServer/export?bbox=-76.945064,38.983665,-76.943364,38.984985&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2016–17 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2016_2017/MapServer/export?bbox=-76.945064,38.983665,-76.943364,38.984985&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) |
| Tydings Hall | The flat, inscribed north porch sits in the center of the U-shaped court. Its pale doorway and stone base differ from the south entrance with a round pediment light. Fine rustication is simplified. | 6 views · [Court approach](https://www.wjpitch.com/wp-content/uploads/2023/06/mwNQ9p1v2NLpfupNXXqEW8m3uHdZOMlq2gDJPTCR-900x675.png) · [Spring portico](https://www.econ.umd.edu/sites/www.econ.umd.edu/files/styles/500w/public/Tydings_Exterior_Spring2.jpg?itok=i-V7kHON) · [Frieze detail](https://bsos.umd.edu/sites/bsos.umd.edu/files/styles/featured_stories/public/2025-10/exterior%20of%20tydings%20hall%2C%20photo%20by%20john%20consoli.jpg?itok=UkkDyWpB) · [2023 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery/MapServer/export?bbox=-76.944899,38.984202,-76.943199,38.985522&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2019–20 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.944899,38.984202,-76.943199,38.985522&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2010–11 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2010_2011/MapServer/export?bbox=-76.944899,38.984202,-76.943199,38.985522&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) |
| Francis Scott Key Hall | The doorway, lettering and tall columns share the center of the flat-roofed block. A pale raised basement shows beside the long stone stair. The small door surround uses simple mouldings. | 6 views · [Oblique front](https://wps3.dbknews.com/uploads/2019/05/2014-10-7631ec92d7c1db9883e538ec8acce759-1.jpg) · [History Department](https://history.umd.edu/sites/default/files/2021-04/newsletter_embedded_option01.jpg) · [Facilities front](https://facilities.umd.edu/sites/default/files/UMDBuildings/048.jpg) · [Door bay](https://storiesbeneaththeshell.com/wp-content/uploads/2021/04/dsc_0650-2.jpg?w=1200) · [Winter stair](https://facilities.umd.edu/sites/default/files/styles/optimized/public/2023-08/KeyHall_02122010_012.jpg?itok=WxHVsVkv) · [2010–11 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2010_2011/MapServer/export?bbox=-76.943962,38.984458,-76.942262,38.985778&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) |
| Juan Ramón Jiménez Hall | Four columns stand on the limestone arcade over three distinct openings. The stair reaches the arcade and the side bays retain their brick ground storey. The glazed doors behind the arches are simplified. | 6 views · [Front elevation](https://2.bp.blogspot.com/-1ZmcIIkOiec/UNM95apAydI/AAAAAAAAJxI/oYSqNjP2HEo/s1600/34-0.jpg) · [Frieze detail](https://sllc.umd.edu/sites/default/files/2023-12/030623_jimenezhall_jd-01-2048x1365.jpg) · [Mall path](https://www.washingtonpost.com/wp-apps/imrs.php?src=https%3A%2F%2Farc-anglerfish-washpost-prod-washpost.s3.amazonaws.com%2Fpublic%2FPR5OKY4S7FN6J4WLREM7RHBLKQ_size-normalized.JPG&w=1440) · [2019–20 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.945425,38.986100,-76.943725,38.987420&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2016–17 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2016_2017/MapServer/export?bbox=-76.945425,38.986100,-76.943725,38.987420&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2013–14 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2013_2014/MapServer/export?bbox=-76.945425,38.986100,-76.943725,38.987420&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) |
| Chincoteague Hall | The north-facing porch stacks three stone arches, four pale columns, a lettered frieze and a white pediment. The stair spans the three bays. Pier depths are approximate. | 6 views · [Dusk approach](https://bsos.umd.edu/sites/bsos.umd.edu/files/styles/menu_image/public/2023-09/chincoweb.jpg?itok=QrL8i_fF) · [Facilities front](https://facilities.umd.edu/sites/default/files/UMDBuildings/059.jpg) · [CIDCM front](https://cidcm.umd.edu/sites/cidcm.umd.edu/files/CHI.jpg) · [Portico underside](https://cidcm.umd.edu/sites/cidcm.umd.edu/files/styles/max_1300x1300/public/cidcm_hero_0.jpg?itok=vhJdYHAA) · [2023 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery/MapServer/export?bbox=-76.945417,38.984610,-76.943717,38.985930&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2010–11 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2010_2011/MapServer/export?bbox=-76.945417,38.984610,-76.943717,38.985930&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) |
| Symons Hall | The centered Mall porch has a paneled door, lettering on the frieze and a small round light. The aerials distinguish the C-shaped court and Regents Drive wing from the regular dormered Mall range. | 7 views · [AREC front](https://www.arec.umd.edu/sites/arec.umd.edu/files/styles/optimized/public/2019-03/SymonsHall.jpg?itok=nOXxepHQ) · [Column detail](https://agnr.umd.edu/sites/agnr.umd.edu/files/styles/optimized/public/2019-01/Four%20Year%20Plan%20Picture_1.jpg?itok=JOhQQPc0) · [Front elevation](https://innovate.umd.edu/sites/default/files/2025-09/Symons%20Hall.png) · [Oblique front](https://agnr.umd.edu/sites/agnr.umd.edu/files/files/images/Admissions/symonshall.jpg) · [Street end](https://agnr.umd.edu/sites/agnr.umd.edu/files/files/images/History%20Page/mcirclenow400.jpg) · [Side elevation](https://agnr.umd.edu/sites/agnr.umd.edu/files/styles/optimized/public/2019-01/remsberg20170801-334.JPG?itok=hWFAKHR4) · [2019–20 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.941616,38.986405,-76.939916,38.987725&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) |
| Woods Hall | The raised approach has capped brick retaining walls on either side of the stair. A pale entrance wall, upper sash windows and fanlight sit behind and above the columns. Wall lengths are estimates. | 6 views · [Front stair](https://3.bp.blogspot.com/-uc8dN1sPXRU/V1h3MrdqG7I/AAAAAAAABcs/X_oCmrWjYRAR3HNL1eRIpue7uu1Y_8pjQCK4B/s1600/5811856553_817452811b_b.jpg) · [Wooded approach](https://static.studyusa.com/school/MD019-ipad.jpg) · [2010–11 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2010_2011/MapServer/export?bbox=-76.942719,38.984481,-76.941019,38.985801&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2016–17 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2016_2017/MapServer/export?bbox=-76.942719,38.984481,-76.941019,38.985801&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2013–14 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2013_2014/MapServer/export?bbox=-76.942719,38.984481,-76.941019,38.985801&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2020–22 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2020_2022/MapServer/export?bbox=-76.942719,38.984481,-76.941019,38.985801&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) |
| Taliaferro Hall | The winter view shows the two outer columns partly behind evergreens, giving six across the south porch. The flat entablature and inscribed name sit below the upper windows. The belt course follows the different heights of the central block and wings. | 6 views · [Winter approach](https://live.staticflickr.com/7819/46809727474_c42d5b1f85_b.jpg) · [Facilities front](https://facilities.umd.edu/sites/default/files/UMDBuildings/043.jpg) · [South entrance](https://umd-admissions.transforms.svdcdn.com/production/rich-text/CampusSpring_Students_Walking_2023-06-12-180142_oxwc.jpg?auto=compress%2Cformat&dm=1686592961&fit=crop&h=476&s=14bee241f589ecd8b9a1cf4dd03b09d6&w=1199) · [2019–20 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.944071,38.984187,-76.942371,38.985507&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2016–17 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2016_2017/MapServer/export?bbox=-76.944071,38.984187,-76.942371,38.985507&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2013–14 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2013_2014/MapServer/export?bbox=-76.944071,38.984187,-76.942371,38.985507&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) |
| Skinner Building | The limestone-coloured columns, centered inscription, door and shallow steps face south. The sculpted scene in the pediment is represented by the plain panel at game scale. | 6 views · [Facilities front](https://facilities.umd.edu/sites/default/files/UMDBuildings/044.jpg) · [Column detail](https://images.squarespace-cdn.com/content/v1/66b1390e6ab97663695a5c82/c1b0fe52-8d04-4cee-817e-fdb95d4a9b45/Skinner%2BBuilding.jpg) · [Regents Drive](https://communication.umd.edu/sites/default/files/2020-01/skinner_building_2.jpg) · [Oblique front](https://philosophy.umd.edu/sites/default/files/2021-07/skinner_11012011_4098-2.jpg) · [2023 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery/MapServer/export?bbox=-76.942829,38.984135,-76.941129,38.985455&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2019–20 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.942829,38.984135,-76.941129,38.985455&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) |
| Clarence M. Mitchell, Jr. Building | The single north entry has a round pediment light and frieze lettering. Two smaller south entries face the court. The positions of those secondary doors follow the OSM entrance nodes. | 6 views · [Admissions front](https://umd-admissions.transforms.svdcdn.com/production/rich-text/MitchellBuilding_09052018_0109-1.jpg?auto=compress%2Cformat&dm=1686605784&fit=crop&h=1080&s=9dc7d8088b11fe77afdba0dd5634cf99&w=1920) · [Student Conduct front](https://studentconduct.umd.edu/sites/default/files/styles/optimized/public/2021-01/mitchell.jpg?itok=lUqmCwW2) · [Facilities lawn](https://facilities.umd.edu/sites/default/files/UMDBuildings/052.jpg) · [Secondary door](https://static.wixstatic.com/media/580acd_ba73e0fabdee48099ca96dfe8aa7036e~mv2.jpg/v1/fill/w_980%2Ch_654%2Cal_c%2Cq_85%2Cusm_0.66_1.00_0.01%2Cenc_avif%2Cquality_auto/580acd_ba73e0fabdee48099ca96dfe8aa7036e~mv2.jpg) · [2023 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery/MapServer/export?bbox=-76.940388,38.986029,-76.938688,38.987349&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2019–20 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.940388,38.986029,-76.938688,38.987349&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) |
| Lee Building | A circular light marks the south pediment, with lettering on the entablature. The west entrance is separate and follows its mapped doorway. Dormer spacing on the far slope is approximate. | 6 views · [Facilities front](https://facilities.umd.edu/sites/default/files/UMDBuildings/071.jpg) · [Graduate School entrance](https://gradschool.umd.edu/sites/default/files/2024-12/Hero%20Image%20on%20Website%20%285%29.png) · [2023 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery/MapServer/export?bbox=-76.940346,38.984708,-76.938646,38.986028&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2019–20 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.940346,38.984708,-76.938646,38.986028&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2016–17 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2016_2017/MapServer/export?bbox=-76.940346,38.984708,-76.938646,38.986028&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2013–14 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2013_2014/MapServer/export?bbox=-76.940346,38.984708,-76.938646,38.986028&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) |
| Thurgood Marshall Hall | White fins follow the bend of the lawn facade above separate brick ground-floor piers. A post-supported roof frame and a glazed entrance mark the short west end. Fin spacing is approximate. | 6 views · [Glass elevation](https://spp.umd.edu/sites/default/files/styles/spp_spotlight_carousel_385x510_/public/2023-02/inline_ThurgoodMarshallHall_02242023.jpg?itok=XAVu_W1J) · [West entrance](https://dgi.umd.edu/sites/default/files/styles/spp_featured_image/public/2025-06/header_TMHwestB_06122025.jpg?itok=NAVeI73_) · [Inner court](https://dgi.umd.edu/sites/default/files/styles/spp_featured_image/public/2023-09/header_TMH_09122023_0.jpg?itok=nPBoFDNw) · [Brick piers](https://dgi.umd.edu/sites/default/files/styles/spp_featured_image/public/2026-03/header_TMH_03242026.jpg?itok=vBRtPEvU) · [Frieze detail](https://images.foxtv.com/static.fox5dc.com/www.fox5dc.com/content/uploads/2023/02/932/524/THURGOOD-MARSHALL-HALL-3.jpg?tl=1&ve=1) · [2023 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery/MapServer/export?bbox=-76.939554,38.984567,-76.937854,38.985887&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) |
| University Health Center | The central Campus Drive entrance has a shallow white pediment with a circular sash above it. A flat threshold and trim frame the main door. The broken pediment of the small doorcase is simplified. | 6 views · [Campus Drive elevation](https://health.umd.edu/sites/default/files/styles/optimized/public/2024-06/hero%202.JPG?itok=zdLPPFcX) · [Doorcase](https://pbs.twimg.com/profile_images/734763779641069569/qtIQLsmk.jpg) · [Facilities front](https://facilities.umd.edu/sites/default/files/UMDBuildings/140.jpg) · [2019–20 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2019_2020/MapServer/export?bbox=-76.945480,38.986571,-76.943780,38.987891&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2010–11 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2010_2011/MapServer/export?bbox=-76.945480,38.986571,-76.943780,38.987891&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2016–17 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2016_2017/MapServer/export?bbox=-76.945480,38.986571,-76.943780,38.987891&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) |
| Worcester Hall | On the west facade, the stair rises from both sides to one upper entrance, with a second door below the landing. The round light, brick cheek walls and handrails follow the entrance photographs. Tread dimensions are estimated against the model terrain. | 6 views · [Door and oculus](https://drf.umd.edu/sites/default/files/styles/optimized/public/2024-07/worcester-hall.JPG?itok=Qj9c2Hyw) · [Split stair](https://cdn.mydorm.com/images/352d920c-2e1e-42b2-929a-098a86a756f5.jpg) · [Residence Life front](https://reslife.umd.edu/sites/default/files/styles/optimized/public/2026-02/worcester-hall-card.jpeg?itok=HTJZu44N) · [2023 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery/MapServer/export?bbox=-76.945803,38.983987,-76.944103,38.985307&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2010–11 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2010_2011/MapServer/export?bbox=-76.945803,38.983987,-76.944103,38.985307&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) · [2013–14 aerial](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2013_2014/MapServer/export?bbox=-76.945803,38.983987,-76.944103,38.985307&bboxSR=4326&imageSR=3857&size=640,640&format=jpg&f=image) |
| Edward St. John Learning and Teaching Center / Holzapfel Hall | On the Mall side, six columns frame a pale wall, sash windows and a central entry below the inscribed frieze and fanlight. The close-up and distant views distinguish the historic south front from ESJ’s west portal. | 6 views · [West portal](https://umd-admissions.transforms.svdcdn.com/production/rich-text/Students_5429.jpg?auto=compress%2Cformat&dm=1682688827&fit=crop&h=4000&s=4875d2cf12f9f008c53c9bea5a4be0f1&w=2668) · [Glass link](https://www.clarkconstruction.com/sites/default/files/styles/gallery_image/public/2023-03/20170515_1-7293.1_jpg.jpg?itok=JqzOwcR1) · [Holzapfel front](https://sustainability.umd.edu/sites/default/files/styles/optimized/public/2021-08/ESJ.jpg?itok=nRJTLaht) · [Portal detail](https://tltc.umd.edu/sites/default/files/styles/optimized/public/2021-08/ESJ%20Opening%20-%2016.jpg?itok=2_i6wQcG) · [Campus Drive](https://tltc.umd.edu/sites/default/files/styles/optimized/public/2021-09/About%20Us_ESJ_Street%20Side.png?itok=02FCh-P5) · [Oblique west](https://www.clarkconstruction.com/sites/default/files/styles/gallery_image/public/2023-03/20170515_1-7297.1_jpg.jpg?itok=qXzs2NXA) |
