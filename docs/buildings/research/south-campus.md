# South-campus zone: research notes

Zone contents: South Hill neo-Georgian dorm village (c. 1949-59), Shoemaker, Annapolis Hall, South Campus Commons 1-4,
and the off-campus Knox Road / Route 1 blocks. Specs in `src/bldg/specs/south-campus.js` (40 of 56 inventory ids).
Main sources: UMD Facilities facade photos `facilities.umd.edu/sites/default/files/UMDBuildings/<nnn>.jpg` (numbers
from api.umd.io), OSM tags, Esri World Imagery z18-20 with OSM outlines overlaid. No screenshots taken yet (low-memory run).

## South Hill dorms (shared look)
Red brick (~#a0503a), white wood trim and 6/6 sash windows, grey slate gable roofs with gabled dormers on both slopes,
brick chimneys, white-columned porticos carrying the hall name. Floors counted from photos: 2 storeys + dormers for
most (eave ~8 m), 3 storeys + dormers for Allegany, Calvert, Cecil, Harford (eave ~11 m). OSM/M-NCPPC heights are
roof tops, so eave heights were set lower and pitch ~42°.

| Building | FAC # | Notes |
|---|---|---|
| Allegany Hall | 024 | 3 st., 4 tall columns, flat entablature ALLEGANY, wide steps. North portico from aerial (flat white porch roof at x~43). |
| Washington Hall | 023 | 2 st., three flat-roofed porches on the north side (aerial); centre one two-storey with WASHINGTON HALL. |
| Charles Hall | 025 | L-plan, 2 st.; 6-column flat portico on north face of the east range. Split into 2 gabled parts. |
| Frederick Hall | 029 | 2 st.; small pedimented porch near the south end of the west front. |
| Howard Hall | 028 | Small; arched-pediment door porch; face guessed (east). |
| Baltimore Hall | 016 | 2 st.; pedimented 4-column portico with lunette, brick plaza; east face assumed. |
| Prince George's Hall | 021 | 2 st.; pedimented portico w/ oculus, south (gable visible in aerial). |
| Kent Hall | 022 | 2 st.; pedimented portico w/ oculus, south. |
| Talbot Hall | 030 | 2 st., hipped roof, cupola with vane, 6-column flat portico across the front, wide steps (south). |
| Garrett Hall | 031 | 2 st.; pedimented portico near the west end of the south front. |
| Cecil Hall | 017 | 3 st.; centre pavilion with hooded door + twin stairs; west face (aerial gable). |
| Calvert Hall | 015 | 3 st., irregular; curved gable ends with round windows (not expressible; pediment used). |
| Harford Hall | 014 | 3 st., bent plan; grand Ionic pedimented portico on a tall flight of steps. Face uncertain (SW assumed). |
| Montgomery Hall | 032 | U-plan as 3 OSM ways; 6-column flat portico on the bar's north (courtyard) side, small end porches. |

## Others on campus
- **Shoemaker Building** (037): cross plan, brick, hipped slate roofs, 6-column Ionic pedimented portico on the south arm
  (aerial: steps and walk run south). 3 storeys.
- **Annapolis Hall** (008): 1.5 storeys, T-plan cross gables, white-sided gable fronts, porch of slender white columns
  west of the south wing.
- **Satellite Central Utilities Building 1** (019): one-storey windowless brick plant house, low light-grey hip roof.
- **South Campus Commons 1-4** (996-999): 5 storeys red brick, cream precast corner bays and bands, grey hip roofs with
  dormers. SCC1 is a courtyard multipolygon (r9681950); **r20447092 is a duplicate M-NCPPC outline of SCC1 -> hidden**.
- **South Gate**: tiny brick pier; no photo checked.

## Off campus (Knox Road / Route 1)
- **Union on Knox** (1378242506; Greystar, 2024): rendering in UMD Today shows ~7 storeys over glass retail, light grey
  panel wings, red-brick block with charcoal top floor. E-shaped OSM ring. **1499355436 is a thin sliver ring around its
  east wing -> hidden.** 1499355543 is the 6 m courtyard podium (kept, green deck).
- **Hub College Park** (1184662013; Core Spaces, 2023, 8 storeys per press). Colours not photo-checked.
- **4209 / 4213 Knox Rd** (r20447088, r20447089): big courtyard blocks with white roofs; name unconfirmed (maybe the
  Aspen Heights development). Heights 24 / 22.8 m are plausible building heights, not elevations.
- **College Park Towers** (4313 Knox Rd condo slabs, 6 storeys), **Terrapin Row** (5 st.), Route 1 retail (shopping
  centre, Terrapin's Turf, Raising Cane's, Bank of America, 7298 and 7360 Baltimore Ave): photos not found; specs from
  aerial + general knowledge.

## Not specced (generic is fine)
Small retail 93685963/93685970/93686052-55/976500956, 1499355434/35 (small low pieces beside Union on Knox), 429358269,
Guilford Drive houses 613049550/1499355538, sheds 613049941/613050397/1184228652/1184228661.

## Uncertain
Portico faces for Harford, Baltimore, Howard, Kent; Montgomery's portico side; all off-campus colours. A screenshot pass
should check these against the FAC photos.

Sources: FAC photos above; https://api.umd.io/v1/map/buildings; OSM ways/relations; Esri World Imagery;
https://today.umd.edu/a-union-of-new-flavors-in-greater-college-park;
https://rebusinessonline.com/core-spaces-opens-new-475-bed-student-housing-community-near-university-of-maryland/

## December 2026 detail pass

Each hall was checked against the Facilities portrait, the roof and porch projection on the Maryland orthophotos, and additional street-level images where identified. The five aerials per group are distinct flights over the same buildings. The grouped Commons models share projecting window construction, with each set positioned on its own building.

- **South Hill** (5 aerials). [2011–2013](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2011_2013/MapServer/export?bbox=-76.9431890,38.9814229,-76.9399531,38.9834578&bboxSR=4326&imageSR=3857&size=720,579&format=jpg&f=image) · [2014–2016](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2014_2016/MapServer/export?bbox=-76.9431890,38.9814229,-76.9399531,38.9834578&bboxSR=4326&imageSR=3857&size=720,579&format=jpg&f=image) · [2017–2019](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2017_2019/MapServer/export?bbox=-76.9431890,38.9814229,-76.9399531,38.9834578&bboxSR=4326&imageSR=3857&size=720,579&format=jpg&f=image) · [2020–2022](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2020_2022/MapServer/export?bbox=-76.9431890,38.9814229,-76.9399531,38.9834578&bboxSR=4326&imageSR=3857&size=720,579&format=jpg&f=image) · [2023–2024](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2023_2024_2025/MapServer/export?bbox=-76.9431890,38.9814229,-76.9399531,38.9834578&bboxSR=4326&imageSR=3857&size=720,579&format=jpg&f=image)
- **Montgomery** (5 aerials). [2011–2013](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2011_2013/MapServer/export?bbox=-76.9399531,38.9816219,-76.9387050,38.9824630&bboxSR=4326&imageSR=3857&size=750,646&format=jpg&f=image) · [2014–2016](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2014_2016/MapServer/export?bbox=-76.9399531,38.9816219,-76.9387050,38.9824630&bboxSR=4326&imageSR=3857&size=750,646&format=jpg&f=image) · [2017–2019](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2017_2019/MapServer/export?bbox=-76.9399531,38.9816219,-76.9387050,38.9824630&bboxSR=4326&imageSR=3857&size=750,646&format=jpg&f=image) · [2020–2022](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2020_2022/MapServer/export?bbox=-76.9399531,38.9816219,-76.9387050,38.9824630&bboxSR=4326&imageSR=3857&size=750,646&format=jpg&f=image) · [2023–2024](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2023_2024_2025/MapServer/export?bbox=-76.9399531,38.9816219,-76.9387050,38.9824630&bboxSR=4326&imageSR=3857&size=750,646&format=jpg&f=image)
- **Shoemaker** (5 aerials). [2011–2013](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2011_2013/MapServer/export?bbox=-76.9431890,38.9834849,-76.9421605,38.9844073&bboxSR=4326&imageSR=3857&size=750,860&format=jpg&f=image) · [2014–2016](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2014_2016/MapServer/export?bbox=-76.9431890,38.9834849,-76.9421605,38.9844073&bboxSR=4326&imageSR=3857&size=750,860&format=jpg&f=image) · [2017–2019](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2017_2019/MapServer/export?bbox=-76.9431890,38.9834849,-76.9421605,38.9844073&bboxSR=4326&imageSR=3857&size=750,860&format=jpg&f=image) · [2020–2022](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2020_2022/MapServer/export?bbox=-76.9431890,38.9834849,-76.9421605,38.9844073&bboxSR=4326&imageSR=3857&size=750,860&format=jpg&f=image) · [2023–2024](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2023_2024_2025/MapServer/export?bbox=-76.9431890,38.9834849,-76.9421605,38.9844073&bboxSR=4326&imageSR=3857&size=750,860&format=jpg&f=image)
- **West Commons** (5 aerials). [2011–2013](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2011_2013/MapServer/export?bbox=-76.9448417,38.9811335,-76.9416289,38.9827343&bboxSR=4326&imageSR=3857&size=750,478&format=jpg&f=image) · [2014–2016](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2014_2016/MapServer/export?bbox=-76.9448417,38.9811335,-76.9416289,38.9827343&bboxSR=4326&imageSR=3857&size=750,478&format=jpg&f=image) · [2017–2019](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2017_2019/MapServer/export?bbox=-76.9448417,38.9811335,-76.9416289,38.9827343&bboxSR=4326&imageSR=3857&size=750,478&format=jpg&f=image) · [2020–2022](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2020_2022/MapServer/export?bbox=-76.9448417,38.9811335,-76.9416289,38.9827343&bboxSR=4326&imageSR=3857&size=750,478&format=jpg&f=image) · [2023–2024](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2023_2024_2025/MapServer/export?bbox=-76.9448417,38.9811335,-76.9416289,38.9827343&bboxSR=4326&imageSR=3857&size=750,478&format=jpg&f=image)
- **East Commons** (5 aerials). [2011–2013](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2011_2013/MapServer/export?bbox=-76.9418600,38.9808441,-76.9394677,38.9819203&bboxSR=4326&imageSR=3857&size=720,414&format=jpg&f=image) · [2014–2016](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2014_2016/MapServer/export?bbox=-76.9418600,38.9808441,-76.9394677,38.9819203&bboxSR=4326&imageSR=3857&size=720,414&format=jpg&f=image) · [2017–2019](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2017_2019/MapServer/export?bbox=-76.9418600,38.9808441,-76.9394677,38.9819203&bboxSR=4326&imageSR=3857&size=720,414&format=jpg&f=image) · [2020–2022](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2020_2022/MapServer/export?bbox=-76.9418600,38.9808441,-76.9394677,38.9819203&bboxSR=4326&imageSR=3857&size=720,414&format=jpg&f=image) · [2023–2024](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery2023_2024_2025/MapServer/export?bbox=-76.9418600,38.9808441,-76.9394677,38.9819203&bboxSR=4326&imageSR=3857&size=720,414&format=jpg&f=image)

| Building | Listed images | Image sources | What changed |
|---|---:|---|---|
| Allegany Hall | 7 | South Hill · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/024.jpg) · [Photo 2](https://reslife.umd.edu/sites/default/files/2026-02/allegany-hall-card.jpeg) | The name sits on the deep entablature above four tall porch columns. |
| Washington Hall | 7 | South Hill · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/023.jpg) · [Photo 2](https://reslife.umd.edu/sites/default/files/2026-02/washington-hall-card.jpeg) | The tall middle porch carries the hall name between two smaller side porches. |
| Charles Hall | 7 | South Hill · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/025.jpg) · [Photo 2](https://reslife.umd.edu/sites/default/files/2026-02/charles-hall-card.jpeg) | The long flat entablature bears the hall name above six columns on the east range. |
| Frederick Hall | 7 | South Hill · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/029.jpg) · [Photo 2](https://reslife.umd.edu/sites/default/files/2026-02/frederick-hall-card.jpg) | A shallow fanlight is set in the pediment over the narrower porch. |
| Howard Hall | 7 | South Hill · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/028.jpg) · [Photo 2](https://reslife.umd.edu/sites/default/files/2026-02/howard-hall-card.jpeg) | A glazed semicircular opening sits inside the small triangular hood. |
| Baltimore Hall | 7 | South Hill · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/016.jpg) · [Photo 2](https://reslife.umd.edu/sites/default/files/2026-02/baltimore-hall-card.jpg) | The pediment contains a divided lunette above the inscribed four-column portico. |
| Prince George’s Hall | 7 | South Hill · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/021.jpg) · [Photo 2](https://reslife.umd.edu/sites/default/files/2026-02/prince-georges-hall-card.jpeg) | A dark round opening pierces the pediment facing the quad. |
| Kent Hall | 7 | South Hill · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/022.jpg) · [Photo 2](https://reslife.umd.edu/sites/default/files/2026-02/kent-hall-card.jpg) | A circular attic opening and the name on the entablature distinguish its entrance. |
| Talbot Hall | 7 | South Hill · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/030.jpg) · [Photo 2](https://reslife.umd.edu/sites/default/files/2026-02/talbot-hall-card.jpg) | The lettered entablature spans six tall columns under the smaller roof cupola. |
| Garrett Hall | 7 | South Hill · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/031.jpg) · [Photo 2](https://reslife.umd.edu/sites/default/files/2026-02/garrett-hall-card.jpeg) | A small framed oculus lights the off-centre porch pediment. |
| Cecil Hall | 7 | South Hill · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/017.jpg) · [Photo 2](https://reslife.umd.edu/sites/default/files/2026-02/cecil-hall-card.jpg) | Two stair runs parallel to the front wall reach a raised door landing. The terrace and individual treads can be walked. |
| Calvert Hall | 7 | South Hill · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/015.jpg) · [Photo 2](https://reslife.umd.edu/sites/default/files/2026-02/calvert-hall-card.jpg) | The shallow round-shouldered gable above the stair bay has a stone-trimmed circular window. |
| Harford Hall | 6 | South Hill · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/014.jpg) | The inscription and round attic window sit on the large formal stair portico shown in Facilities 014. |
| Montgomery Hall | 7 | Montgomery · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/032.jpg) · [Photo 2](https://reslife.umd.edu/sites/default/files/2026-02/montgomery-hall-card.png) | The main courtyard porch carries the name above its columns. The two small end porches stand lower. |
| Shoemaker Building | 9 | Shoemaker · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/037.jpg) · [Photo 2](https://counseling.umd.edu/sites/default/files/styles/optimized/public/2024-09/CounselingCenter_08202020_SC_8661.jpg?itok=guAnTDc3) · [Photo 3](https://counseling.umd.edu/sites/default/files/styles/optimized/public/2023-01/counseling-hero-main-image-2023_1.jpg?itok=Lrr_t_ye) · [Photo 4](https://www.washingtonpost.com/wp-apps/imrs.php?h=1800&src=https%3A%2F%2Farc-anglerfish-washpost-prod-washpost.s3.amazonaws.com%2Fpublic%2FX7DOTPFUG4I6VGQ52PNRZPQHZY.jpg&w=1800) | Three interlocking hipped blocks make the cross plan legible. Pale stone lines the base and the lower portico walls. |
| South Campus Commons 1 | 6 | West Commons · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/996.jpg) | Paired cream-framed projecting bays span the second through fourth floors of the north range, beside the courtyard. |
| South Campus Commons 2 | 6 | West Commons · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/997.jpg) | Paired cream-framed projecting bays span the second through fourth floors of the long west elevation. |
| South Campus Commons 3 | 6 | East Commons · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/998.jpg) | Paired cream-framed projecting bays span the second through fourth floors of the east elevation under the mansard. |
| South Campus Commons 4 | 6 | East Commons · [Photo 1](https://facilities.umd.edu/sites/default/files/UMDBuildings/999.jpg) | Paired cream-framed projecting bays span the second through fourth floors of the south elevation under the hip roof. |

The published Harford residence card differs from Facilities 014 and was excluded from the count. Rear doors behind trees, porch depth and the precise side-stair tread count at Cecil are estimates. The player can climb either side of Cecil’s landing.
