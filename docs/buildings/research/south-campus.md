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
