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

## December 2026 detail pass

The Maryland six-inch aerials show the studio-roof layout and the open court at Tawes on multiple flights. The exterior photographs locate the contrasting west and east fronts and the window and porch details below. Each row counts the linked photographs and the shared aerials for its area.

- **Fine arts** (5 aerials). [2011–2013](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2011_2013/MapServer/export?bbox=-76.9490252,38.9839099,-76.9468872,38.9872380&bboxSR=4326&imageSR=3857&size=720,1432&format=jpg&f=image) · [2014–2016](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2014_2016/MapServer/export?bbox=-76.9490252,38.9839099,-76.9468872,38.9872380&bboxSR=4326&imageSR=3857&size=720,1432&format=jpg&f=image) · [2017–2019](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2017_2019/MapServer/export?bbox=-76.9490252,38.9839099,-76.9468872,38.9872380&bboxSR=4326&imageSR=3857&size=720,1432&format=jpg&f=image) · [2020–2022](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2020_2022/MapServer/export?bbox=-76.9490252,38.9839099,-76.9468872,38.9872380&bboxSR=4326&imageSR=3857&size=720,1432&format=jpg&f=image) · [2023–2024](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2023_2024_2025/MapServer/export?bbox=-76.9490252,38.9839099,-76.9468872,38.9872380&bboxSR=4326&imageSR=3857&size=720,1432&format=jpg&f=image)
- **North Hill** (5 aerials). [2011–2013](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2011_2013/MapServer/export?bbox=-76.9470028,38.9847691,-76.9451537,38.9872561&bboxSR=4326&imageSR=3857&size=750,1289&format=jpg&f=image) · [2014–2016](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2014_2016/MapServer/export?bbox=-76.9470028,38.9847691,-76.9451537,38.9872561&bboxSR=4326&imageSR=3857&size=750,1289&format=jpg&f=image) · [2017–2019](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2017_2019/MapServer/export?bbox=-76.9470028,38.9847691,-76.9451537,38.9872561&bboxSR=4326&imageSR=3857&size=750,1289&format=jpg&f=image) · [2020–2022](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2020_2022/MapServer/export?bbox=-76.9470028,38.9847691,-76.9451537,38.9872561&bboxSR=4326&imageSR=3857&size=750,1289&format=jpg&f=image) · [2023–2024](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2023_2024_2025/MapServer/export?bbox=-76.9470028,38.9847691,-76.9451537,38.9872561&bboxSR=4326&imageSR=3857&size=750,1289&format=jpg&f=image)

| Building | Listed images | Image sources | What changed |
|---|---:|---|---|
| Tawes Hall | 11 | Fine arts · [Photo 1](https://umdgeo2020.files.wordpress.com/2020/01/tawes-hall-1672x1254-1.jpg) · [Photo 2](https://intranet.english.umd.edu/sites/default/files/styles/optimized/public/2022-11/tawes.jpg?itok=szUERVpl) · [Photo 3](https://intranet.english.umd.edu/sites/default/files/styles/optimized/public/2022-11/home%20page%201.png?itok=eLqrGvbJ) · [Photo 4](https://english.umd.edu/sites/default/files/styles/max_650x650/public/2025-12/2025.12.12_Tawes_landscape.jpg?itok=H1MPn-Sd) · [Photo 5](https://intranet.english.umd.edu/sites/default/files/styles/optimized/public/2020-11/TawesHall_SC_05102018_6813.jpg?itok=pjAccMuZ) · [Photo 6](https://i.pinimg.com/736x/fb/dc/73/fbdc73cd0f2cb5aa60da386d3014881f.jpg) | Three doorcases face the fountain. On the opposite side a deep columned entrance fronts the former theatre. The teaching wings now frame the open paved court. |
| Parren J. Mitchell Art-Sociology | 9 | Fine arts · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/146.jpg) · [Photo 2](https://bsos.umd.edu/sites/bsos.umd.edu/files/2023-10/SOCYwebcard_0.jpg) · [Photo 3](https://campusvisitorguides.com/umd/wp-content/uploads/sites/22/2022/09/ParrenMitchellBuilding_12032015_9140-fixed.jpg) · [Photo 4](https://umd-today.transforms.svdcdn.com/production/images/today/5-Campus_Fall_10262023_JD_3539-web.jpg?dm=1754704276&fit=max&fm=webp&h=1920&q=80&s=244f5c3b8417c85006d14a649f81183d&w=1920) | Brick piers frame the recessed north glazing. Eight north-light roof monitors sit in two rows on the western studio block. |
| Architecture Building | 6 | Fine arts · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/145.jpg) | Two long end sheds flank three pairs of raised studio roof lights. The recessed entrance approach runs between low, stone-capped brick walls. |
| Knight Hall | 8 | Fine arts · [Photo 1](https://4.bp.blogspot.com/-bnwJgwpUCE4/T2EwOxNRxCI/AAAAAAAAATk/hg9utcUEEuo/s1600/Knight%2BHall.jpg) · [Photo 2](https://facilities.umd.edu/sites/default/files/UMDBuildings/417.jpg) · [Photo 3](https://apos-grimmparker-prod.s3.us-east-1.amazonaws.com/attachments/d30hh3l3u77gwxparvw4hidx-20628-n89-newwebsite-0-64-2000-1125.jpg) | A brick gable and jambs frame the tall entrance bay, with ten horizontal metal blades below the name panel. |
| Benjamin Building | 10 | Fine arts · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/143.jpg) · [Photo 2](https://education.umd.edu/sites/default/files/uploads/2024/10/BenjaminBuilding_banner.png) · [Photo 3](https://education.umd.edu/sites/default/files/styles/tile/public/uploads/BenjaminBuilding_09282006_025-min.jpg?h=d550b773&itok=OezUeLbP) · [Photo 4](https://education.umd.edu/sites/default/files/styles/tile/public/uploads/BenjaminBuildingApril2019_0.JPG?h=45af69eb&itok=XNVv3OTu) · [Photo 5](https://terpfamily.campusesp.com/uploads/terpfamily/post/2557/image/4dac7bfbfebea049332d79664f076307.jpeg) | A framed round opening sits high in the shingled pediment above the small four-column porch. |
| Anne Arundel Hall | 10 | North Hill · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/060.jpg) · [Photo 2](https://drf.umd.edu/sites/default/files/styles/optimized/public/2024-07/anne-arundel-hall.JPG?itok=wfCGL76X) · [Photo 3](https://reslife.umd.edu/sites/default/files/styles/optimized/public/2026-02/anne-arundel-hall-card.png?itok=T78Xc6sx) · [Photo 4](https://arhu.umd.edu/sites/default/files/2022-09/Anne%20arundel%20hall%20spring.png) · [Photo 5](https://drf.umd.edu/sites/default/files/styles/optimized/public/2024-12/AnneArundel_03052015_3597.jpg?itok=wSvsk6gW) | The east portico has a radial fanlight below the two-stage cupola. |
| Queen Anne’s Hall | 9 | North Hill · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/061.jpg) · [Photo 2](https://s.abcnews.com/images/US/queen-anne-hall-univ-md1-ht-mem-180906_hpMain_1x1_608.jpg) · [Photo 3](https://s.abcnews.com/images/US/queen-anne-hall-univ-md1-ht-mem-180906_hpMain.jpg) · [Photo 4](https://drf.umd.edu/sites/default/files/styles/optimized/public/2024-07/queen-annes-hall.jpg?itok=5y1z3lfY) | The white flat-roofed porch stands below a steep brick front gable. The hall lettering sits on the porch fascia. |
| Somerset Hall | 8 | North Hill · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/063.jpg) · [Photo 2](https://drf.umd.edu/sites/default/files/styles/optimized/public/2024-07/somerset-hall_0.JPG?itok=_ZTzCnJz) · [Photo 3](https://cdn.mydorm.com/images/0c81d8ed-1451-41bd-8724-5ed8bf10cd9e.jpg) | The centre pavilion has a recessed-looking semicircular attic light above the portico inscription. Lower hipped wings flank it. |
| Dorchester Hall | 8 | North Hill · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/064.jpg) · [Photo 2](https://reslife.umd.edu/sites/default/files/styles/optimized/public/2025-07/dorchester-hall.jpeg?itok=x13Baapi) · [Photo 3](https://wps3.dbknews.com/uploads/2021/10/Doorchester_Hall_KL-small.jpg) | A semicircular window lights the front gable. Separate hips carry the dormer rows on the long range and north return. |
| St. Mary’s Hall | 8 | North Hill · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/062.jpg) · [Photo 2](https://storage.googleapis.com/clio-images/medium_1762552026665_IMG_9859.jpg) · [Photo 3](https://drf.umd.edu/sites/default/files/styles/optimized/public/2024-07/st-mary-hall.JPG?itok=FTsMw8MH) | The lawn entrance has two shallow white-framed projecting window bays below the sash-window range. |

The archival and facilities views give the roof spans and street-facing profiles. Roof pitch, the depth of the small glazed bays, and the height of the Architecture approach walls are estimates. The north-light profiles follow the aerial footprints. The photographs show their glass faces less clearly than the plan.
