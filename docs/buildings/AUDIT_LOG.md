# Round 3 audit log (for Kerry's manual audit)

Every building touched in round 3, one row per step. Side-by-side images (real photo vs in-game, same viewpoint) are
in `.audit/<id>/` (local only, gitignored). Research dossiers: `docs/buildings/r3/dossiers/<id>.md` (sources,
floor plans found or not, outline measurements, critique). Tick "Kerry OK" when you've audited a building.

| Kerry OK | id | name | zone | step | what changed | confidence | commit | side-by-sides |
|---|---|---|---|---|---|---|---|---|
|  | 23502759 | Stadium Drive Garage | athletics | research | dossier: 4 Commons photos, OSM outline checked vs z19 | medium | | |
|  | 24794773 | UMD Golf Course Clubhouse | athletics | research | dossier: no public photos; outline from OSM/aerial | low | | |
|  | 24304932 | Byrd Stadium Maintenance | athletics | research | dossier: no public photos; 1-storey service bldg | low | | |
|  | 235770846 (+7) | The Courtyards (100-700, clubhouse) | off-campus | research (draft) | OSM data only, no photos | low | | |
|  | 227830301 | Parkside at College Park | off-campus | research (draft) | OSM data only | low | | |
|  | 246733766 | Mosaic at Metro | off-campus | research (draft) | OSM data only | low | | |
|  | 746394054 (+2) | The Six Apartments | off-campus | research (draft) | OSM: 7 levels, 25.5 m, 2024 | medium | | |
|  | 495571846 | Monument Village | off-campus | research (draft) | OSM data only | low | | |
|  | 224818358 | Attick Towers | off-campus | research (draft) | OSM data only | low | | |
|  | 184499881 | Towers at University Town Center | off-campus | research (draft) | OSM: 16 storeys, 60.7 m | medium | | |
|  | r8676516_1725 | The Varsity | north-campus-east | research (sonnet) | 3 courtyards measured; red brick + black base, tan siding in courts, curved glass SW lobby; spec windows/colour wrong | medium | | |
|  | r19050997_1733 | Tempo | north-campus-east | research (sonnet) | 7 floors over 1-storey base (spec says 8); SE corner tower wood-look panel + glazed lantern; 3 courts | medium-high | | |
|  | r9674475_1728 | Alloy by Alta | north-campus-east | research (sonnet) | brick with panel bays, 2-floor podium + 5, pool terrace; spec pale grey storefront wrong | medium | | |
|  | 375608495 | Spellman House | north-campus-east | research (sonnet) | two staggered 17x46 m brick slabs, paired windows between piers, black canopy | medium | | |
|  | r20447084_1737 | University View | north-campus-east | research+spec+render | tan slab -> 5 parts (16-storey E tower on stone base, ~14 N, ~12 W, 5-level garage podium) around OSM courtyard; red brick, cream cap, UVIEW sign. Wing heights judged from photos; garage side likely misplaced | medium | | .audit/r20447084_1737/south-plaza.jpg, south-east.jpg |
|  | r20447086_1739 | University View II | north-campus-east | research+spec+render | tan 11-floor box -> 12-storey red-brick tower (36.3 m) on 2-storey cream retail/garage base | medium | | .audit/r20447086_1739/east-route1.jpg, south-east.jpg |
|  | 23502759 | Stadium Drive Garage | athletics | spec+render | grey block -> OSM crescent on the slope (baseLevel lowest), brick open bays, precast parapet, 4 brick stair towers with glazed lantern + teal pyramid roofs, walk-through arch to the stadium plaza. Bays flat, arch flat-topped, no ramps | medium | | .audit/23502759/sbs1-sw-corner-tower.jpg, sbs2-west-arch.jpg, sbs3-towers-from-nw.jpg, sbs4-aerial.jpg |
|  | 24794773 | UMD Golf Course Clubhouse | athletics | spec+render | from FAC photo 166: hip SW wing, steep gabled brick hall with portico, two bays | medium | | .audit/24794773/sbs1-front.jpg, sbs2-aerial.jpg |
|  | 24304932 | Byrd Stadium Maintenance | athletics | spec+render | from FAC photo 369: brick pentagon 22.8x16.1 m, low hip, two open bays (bay side guessed) | medium | | .audit/24304932/sbs1-bays.jpg, sbs2-aerial.jpg |
|  | 227830301 | Parkside at College Park | off-campus | spec+render | 6-storey flat Y-slab 23.2 m, brick + white panels; no ground photo (aerial only); roof colour changed after shoot, not re-shot | medium | | .audit/227830301/sbs_aerial.jpg |
|  | 235770846 + 235770843/51/41/52/48/55 | The Courtyards 100-700 | off-campus | spec (+render 100, 300) | 4 storeys, hip roof pitch 22, beige siding; aerial only, no ground photo | low | | .audit/235770846/sbs_aerial.jpg, .audit/235770851/sbs_aerial.jpg |
|  | 235770844 | Courtyard Clubhouse | off-campus | spec+render | 7.8 m eave hip | low | | .audit/235770844/sbs_aerial.jpg |
|  | 246733766 | Mosaic at Metro | off-campus | spec+render | brick + cream, hip roof, 13.4 m (some wings 5 storeys vs OSM 4) | medium | | .audit/246733766/sbs_photo.jpg, sbs_aerial.jpg |
|  | 746394054 / 1495231798 / 1495231797 | The Six (wrap building, garage, pool block) | off-campus | spec+render | 7 storeys 25.5 m red brick; garage 15.5 m (OSM 27.4); upper grey panel storeys not modelled | medium/low | | .audit/746394054/sbs_photo.jpg, sbs_aerial.jpg |
|  | 495571846 | Monument Village | off-campus | spec+render | 5 storeys 19.2 m red brick, white cornice | medium | | .audit/495571846/sbs_photo.jpg, sbs_aerial.jpg |
|  | 224818358 | Attick Towers | off-campus | spec+render | 8 storeys 29.6 m buff brick, lettered canopy (door edge guessed) | medium | | .audit/224818358/sbs_photo.jpg, sbs_aerial.jpg |
|  | 184499881 | Towers at University Town Center (Vie Towers) | off-campus | spec+render | 16 storeys 59.5 m buff brick; no ground photo | low | | .audit/184499881/sbs_aerial.jpg |
