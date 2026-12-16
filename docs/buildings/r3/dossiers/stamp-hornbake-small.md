# Stamp-Hornbake: unspecced buildings without a full dossier (zone stamp-hornbake)
Status: researched (OSM/inventory only)      Confidence: low-medium

17 buildings were unspecced in `stamp-hornbake.js`. Full dossiers: 23546111, 1499355469. Sizes are from OSM (`docs/buildings/inventory.json`). No photos looked at for the rows below (all under 150 m2 or skipped). "generic" = leave to the default generator.

| id | what it is | area m2 / h m | proposal |
|---|---|---|---|
| 980371045 | SECU Stadium stands (OSM stadium, 14493 m2, 40.5 m) | 14493 / 40.5 | hand-built, skip: replaced by the bowl in `src/landmarks.js` (SKIP_IDS) |
| 980371039 | small outbuilding on the stadium's back wall | 271 / 9.5 | skip: in `SKIP_IDS` (dropped, inside the bowl) |
| 980371040 | small outbuilding on the stadium's back wall | 374 / 6 | skip: in `SKIP_IDS` |
| 1183444263 | small outbuilding at 38.98962,-76.9469 near the stadium | 112 / 6.6 | skip: in `SKIP_IDS` |
| 1183444254 | small tall box near the stadium (38.98898,-76.94742) | 44 / 10.9 | generic |
| 1183444275 | small shed | 28 / 5 | generic |
| 1183444264 | small shed near 1183444254 | 20 / 5.9 | generic |
| 612764347 | small building near Route 193/ Regents Dr west (38.99029,-76.95186) | 77 / 4.1 | generic |
| 613935202, 613935030 | pair of 66-67 m2 sheds, 3.8 m, on the west side (38.9882,-76.94985) | 66-67 / 3.8 | generic |
| 612768741 | small tall utility box (38.99047,-76.94432) | 25 / 13.7 | generic |
| 612768541 | tiny kiosk | 21 / 1.8 | generic |
| 612768336 | shed (OSM building=shed) | 17 / 3.3 | generic |
| 612764321, 612764320 | tiny sheds (38.98917,-76.95261) | 14-15 / 3.3-3.5 | generic |

## Render check (2026-12-16, Round 3 render worker)
23546111 and 612764382: see their dossiers and .audit/<id>/. Roofs lightened. Status: render-checked
