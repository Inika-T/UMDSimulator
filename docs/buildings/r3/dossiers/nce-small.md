# North Campus East: unspecced buildings without a full dossier (zone north-campus-east)
Status: researched (aerial/OSM only for most)      Confidence: low-medium

39 buildings in the zone are unspecced in `north-campus-east.js`. Full dossiers: 1499355458, 1499355466, 1499355507, 302528826, 612767790, 1499355513. The rest are below.

Special case: 23545796 (Taylor Softball stands, 855 m2) is specced in `src/bldg/specs/athletics.js`, though inventory.json puts it in this zone, so checkspecs warns about the zone. Photos viewed: `.audit/r3scratch/T3c/23545796/facilities.jpg` (UMD Facilities #409, from the first-base grandstand looking W: red seats, grey aluminium bleachers, brick press box) and `.audit/r3scratch/T3c/photos/taylor_commons.jpg` (Wikimedia Commons "Robert E. Taylor Stadium at Terrapin Softball Complex.jpg", panorama from the first-base side with light towers). Both fit the existing low-stand spec; the brick press box behind third base is not modelled.

Sizes are from OSM (`docs/buildings/inventory.json`). No photos found for any row. "generic" = leave to the default generator.

| id | what it is | area m2 / h m | proposal |
|---|---|---|---|
| 1499355515 | 8153 Baltimore Ave, former BP gas station (closed), L-shaped 20 x 12 m pad | 227 / 5.0 | simple spec: tan block #d8c9a8, flat roof, 5 m |
| 612767945 | grounds-yard shed (Landscape Lane yard) | 117 / 5.7 | generic |
| 612768044 | shed near Taylor Softball Stadium | 110 / 3.5 | generic |
| 612767794 | small shed east of Paint Branch Dr | 99 / 2.9 | generic |
| 612768499 | small yard building | 90 / 4.6 | generic |
| 1499355422 | small shed | 83 / 3.5 | generic |
| 612767792 | grounds-yard shed | 82 / 4.1 | generic |
| 612767869 | shed north of the grounds yard | 74 / 3.5 | generic |
| 1499355503, 1499355495, 1499355502, 1499355478, 1499355506, 1499355447, 1499355501 | row of seven small units 7.4-7.7 m tall, 45-62 m2 each, east of Route 1 near 38.9908,-76.9320; use unverified | 45-62 / 7.4-7.7 | generic |
| 1183440456 | small shed | 50 / 5.1 | generic |
| 612768399 | small shuttle-lot booth | 41 / 4.4 | generic |
| 612768875, 612767789, 1183440428, 1183440452, 612767996, 612767883, 612768324, 612768530, 612767791, 612768724, 612767808, 612767809, 1183440430, 1183440433, 1183440468 | tiny sheds and kiosks, 12-32 m2, 2.4-5.3 m | 12-32 / 2.4-5.3 | generic |
| 1499355451 | silo (OSM building=silo), 38.9925,-76.9404 | 16 / 14.4 | simple cylinder about 4.5 m across, light grey #b8bbbd, if available; else generic |

## Render check (2026-12-16, Round 3 render worker)
1499355515 (BP pad, L-shaped flat tan block) and 1499355451 (silo, grey cone roof, sits at the corner of the red barn) rendered: .audit/1499355515/ and .audit/1499355451/ (-v1, -v2, -air). Both match outline and heights; no change. Status: render-checked
