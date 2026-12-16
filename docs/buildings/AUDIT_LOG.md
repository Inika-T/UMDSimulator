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
|  | 23408799 | McKeldin Library (hand-built, src/mckeldin.js) | mckeldin-mall | Kerry edit H1 | herringbone brick plaza around Testudo (walkable), 3 steps from the doors, 5-step 12 m flight with rails + cheek walls down to the Mall, low brick/granite Mall-edge wall + stone benches, octagonal brick planters with bushes either side of Testudo, 3 blind arches per pavilion side. TODO: Testudo pedestal should be tan stone (is dark grey); stone base greyer/rusticated; real Mall-edge wall taller with lower tier | medium | | .audit/23408799/plaza-testudo-view.jpg, facade-from-mall.jpg, pavilion-side-arches.jpg, pavilion-front-planter.jpg |
|  | - | Sundial circle bench | mckeldin-mall | Kerry edit H1 | removed the off-ring bench on the E side (-48, 5.6) via NO_BENCH; another off-ring bench at (-61, -13) on the N path kept. Confirm it's the one you meant | high | | |
|  | r20447084_1737 | University View | north-campus-east | critic | must-fix: garage = 5-level open deck at SE foot (15.5 m, orange brick + stone piers); cream crown on every wing; east tower extends S to ~38.99222; entrance + UVIEW sign on S face; N wing ~46.5 m, W wing ~40.5 m; bigger bluish paired windows | medium | | |
|  | r20447086_1739 | University View II | north-campus-east | critic | must-fix: photos were mixed with UV; no lower south block; cream crown 29.6-36.3 m; fewer quoins; garage doors S, retail E only; sign unsupported | medium | | |
|  | 1301797596 + 1184662014 | Aspen Heights College Park | south-hill-west | research (sonnet) | two separate 9-storey buildings over Knox Rd (BSB Design); U-shape open S; dark brick 2-storey base + light grey panels, coloured reveals; current spec a bare white box | medium | | |
|  | r9621713_1726 | The Domain | west-campus | research (sonnet) | courtyard hole from mistagged way r20402515_1734 (pool court roofed over now); 5 storeys + podium on S/W; brick + grey stucco bays, barrel pediments, Campus Dr retail | medium | | |
|  | 23408799 | McKeldin Library plaza | mckeldin-mall | gameplay check | Walked down the central Mall flight and back up using normal W/S controls. Player descended from 9.25 m to 8.34 m and returned to 9.25 m without jumping. | high for tested route | a00199d | .audit/23408799/plaza-testudo-view.jpg |
|  | 23502759 | Stadium Drive Garage | athletics | independent critique | Crescent broadly matches. Rework west gateway arches, stepped wall and street arcade. Stadium-side deck levels remain unverified. | medium | | .audit/23502759/sbs2-west-arch.jpg |
|  | 24794773 | Golf Course Clubhouse | athletics | independent critique | Fix the teal hipped front canopy and unsupported white facade band. Only one ground photo. | medium for front | | .audit/24794773/sbs1-front.jpg |
|  | 24304932 | Byrd Stadium Maintenance | athletics | independent critique | Bay grouping and roof differ. Establish facade bearing before changing the chamfer or opening positions. | partial | | .audit/24304932/sbs1-bays.jpg |
|  | 235770846 (+ complex) | The Courtyards | off-campus | exterior evidence | Operator image and leasing guide show brick lower levels and white upper siding. Site map supports a Building 1 pool-side view; other block identities remain open. | medium | | .audit/235770846/guide-courtyards-exteriors.png |
|  | 184499881 | Vie Towers | off-campus | exterior evidence | Howard's entrance-court photo shows red-orange brick wings and a glazed base. Rooftop pool independently pictured. Entrance bearing remains open. | partial | | .audit/184499881/howard-property-sign.jpg |
|  | 23585339 | H J Patterson Hall | mckeldin-mall | H3 research | centre block gabled brick ends + chimneys (not hip); portico ~20 m (not 16); dormer/window spacing off. South side only | medium | | |
|  | 23578622 | Jimenez Hall | mckeldin-mall | H3 research | dormers one per 3.6 m bay; windows 3.6 m / floors 4.0 m; stair ~15 m with landing | medium | | |
|  | 23546179 | Chincoteague Hall | mckeldin-mall | H3 research | porch depth 3.9 m; windows 3.6 / floors 4.0; lighter roof; 1 chimney; add string course | medium | | |
|  | 23544871 | Francis Scott Key Hall | mckeldin-mall | H3 research | centre block extends E to x -97; portico ~18 m; basement + 3 taller floors (needs render line-up); ~20-riser two-flight stair | medium | | |
|  | 24942053 | Taliaferro Hall | mckeldin-mall | H3 research | 6-column portico ~18.9 m; heights may be far taller than spec (wings ~14, centre ~19-20 vs 10/13.5): confirm by render first | low-medium | | |
|  | 23546167 | Tydings Hall | mckeldin-mall | H3 research | U-plan right; window pitch 2.6 m, floors 3.9 m; white dentil cornice; paler roof; 3 doors under S portico | medium-high | | |
|  | 23546215 | Worcester Hall | mckeldin-mall | H3 research | rows right; lighter roof + green copper gutter; no dark base band; swan-neck doorcase + octagonal window | medium | | |
|  | 24306090 | Morrill Hall | mckeldin-mall | H3 research | front is E; flat-top mansard, 6 dormers; tower ~4 m wide, taller cap; 8 steps; dark belt course | medium | | |
|  | 23585331 | UMD Health Center | mckeldin-mall | H3 research | paired arched dormers; window pitch 3.7 m; 13 m pediment pavilion projecting 2 m; level entry | medium | | |
|  | 23937007 | Symons Hall | mckeldin-mall | H3 research | lighter slate roof; portico 9.8 m with full-height shafts; 9-tread ~15 m stair; dormers every slope; gabled E bay | medium | | |
|  | 476961971 (+697457105) | ESJ + Holzapfel | mckeldin-mall | H3 research | lower heights to match portal (N wing eave ~11.8, ridge 16.07); Holzapfel W range uniform 8.5 m hip; Mall portico 11 steps; W entrance verified (Kerry-approved) | medium-high | | |
|  | 23970685 | Mitchell Building | mckeldin-mall | H3 research | rebuild: 65.5x13.8 m hip range + 3 S pavilions + N portico bump; ~10 steps + brick terrace; darker brick | medium | | |
|  | 23544752 | Miller Administration Building | mckeldin-mall | H3 research | portico stair ~22 treads (~4 m rise, ~24 m wide); pedimented 4-column porches on both end pavilions; recheck heights | medium | | |
|  | 23891545 | Lee Building | mckeldin-mall | H3 research | windows 4.3 m spacing x1.6; 2 floors x 4.2 + basement; portico 12x4, 8 steps; lettered hood W door | medium | | |
|  | 958049551 | Thurgood Marshall Hall | mckeldin-mall | H3 research | brick base W arm; glass colonnade E arm with round columns + lettered beam; cantilevered glass box + pergola W end; blank white E wall | medium-high | | |
|  | 23502752 | Woods Hall | mckeldin-mall | H3 research | wings basement + 1 floor (~7 m); central pavilions 3 rows, flat roof, corner chimneys; portico 13.9 m | medium | | |
|  | 23579209 | Skinner Building | mckeldin-mall | H3 research | slate vent boxes not chimneys; pitch ~18 behind tall stone cornice; 3 floors + basement; portico 15x4.5, 6 steps | medium | | |
|  | 23544831 | Marie Mount Hall | mckeldin-mall | H3 research | front range stone base + 2 floors, eave ~11.5 m (spec 15 m / 4 floors); darker brick, paler roof; drop quoins | medium | | |
|  | 23579314 | Memorial Chapel | mckeldin-mall | H3 research | nave/transept pitch 40 -> ~28; steeple ~45 m verified; side windows 2.1 m | medium-high | | |
|  | 19 Mall buildings (see dossiers) | McKeldin Mall | mckeldin-mall | H3 spec pass (NOT rendered) | evidence-backed fixes applied to 18 (porticoes, stairs, window/dormer spacing, roof pitch/colours, Marie Mount eave 15->11.5, Chapel pitch 40->28, Woods wings 6.8 m, Skinner chimneys->none); render-dependent items deferred (Taliaferro/Key/Symons heights, ESJ heights, Mitchell + Marshall parts rewrites). Check Key portico lands at x -112 | medium | | render pending |
|  | r9681950_1729 | South Campus Commons 1 | south-campus | T2d research | mansard (not pitch-30 hips); cream top storey on corner towers; cornice + belt bands; brick #a65540 | medium | | |
|  | 23972962 | South Campus Commons 2 | south-campus | T2d research | mansard; window bays on long faces (not W end); cream tower tops | medium | | |
|  | 23987843 | South Campus Commons 3 | south-campus | T2d research | split ring into W block, E C-block + connector with ~7x6.5 m passage under it; buff top storey; pavilion bays ~13.3 m; mansard | medium | | |
|  | 23987842 | South Campus Commons 4 | south-campus | T2d research | mansard rim + flat deck; S-slope dormers 4.5 m; 8 pavilion bays; portals | medium | | |
|  | 23891608 | South Campus Commons 5 | south-hill-west | T2d research | window bays on long W face; portals at arm ends; SW tower cap | medium | | |
|  | 23891618 | South Campus Commons 6 | south-hill-west | T2d research | 2-floor cream portal + 5 steps; bays; hip-capped corner towers | medium | | |
|  | 24942304 | South Campus Commons 7 | south-hill-west | T2d research | canted SW portal ~8 steps; stepped top (~24 m wings, 27.3 m centre); warmer brick | medium | | |
|  | 511269249 (+1184661584, 964801939, 511269725) | Terrapin Row | south-campus | T2b research | 3 Terrapin Row ways missing from the game (6-storey light-well block, garage-wrapped 6-storey block, 4-storey 14.8 m); L height 18 -> 19.81 (OSM) | medium | | |
|  | 1184662013 | Hub College Park | south-campus | T2b research | 9 storeys ~2.86 m (8 brick + charcoal top), brick #7a4338, corner balcony cages, storefront canopy + mural | medium | | |
|  | 245394203 + 245394270 | College Park Towers | south-campus | T2b research | punched windows, cream gabled portico N face of 270, white balconies, grey top-floor bays; only 2 photos (both of 270); heights conflict | low-medium | | |
|  | 429358269 | apartments at 4300 Knox Rd | south-campus | T2b research | no photo/height; leave generic until a street photo is found | low | | |
|  | SCC 1-4 (r9681950_1729, 23972962, 23987843, 23987842) | South Campus Commons 1-4 | south-campus | spec pass (NOT rendered) | shared: brick #a65540, eave 16 m + 3 m mansard (checked offline: no flat fallback), belts; SCC 4 S dormers only. Deferred: cream towers, portals, SCC 3 passage, bay placement | medium | | render pending |
|  | 511269249 + 511269725 + extras 1184661584, 964801939 | Terrapin Row | south-campus | spec pass (NOT rendered) | L height 19.81; 4-storey block 511269725 added to inventory + specced; 2 missing 6-storey blocks added as extras (22 m estimated) | medium/low | | render pending |
|  | 1184662013 | Hub College Park | south-campus | spec pass (NOT rendered) | brick #7a4338, 9 floors 25.76 m, storefront base, charcoal top band | medium | | render pending |
|  | 245394203 + 245394270 | College Park Towers | south-campus | spec pass (NOT rendered) | tan brick, white punched windows, 203 height 17.76; portico deferred | low-medium | | render pending |
|  | 26367663 | Rosenbloom Hillel (old, 7612 Mowatt Ln) | south-hill-west | T3b research | 2-storey flat-roof brick, tan canopy; front only | low-medium | | |
|  | 26366694 | Hope Lutheran Church | south-hill-west | T3b research | brick, mono-pitch roof, 4-column porch, no steeple (OSM gabled wrong) | medium | | |
|  | 26367231 | LDS Institute of Religion | south-hill-west | T3b research | gabled + SW low wing; aerial only | low | | |
|  | 384614322 | Campus Drive Substation | south-hill-west | T3b research | flat grey box 9 m; aerial only | low | | |
|  | 613935073 | former St. Mark school (College Park Academy) | south-hill-west | T3b research | connected flat wings + taller gym; aerial only | low | | |
|  | r20447091_1743 | Catholic Student Center | south-hill-west | T3b research | Georgian brick, slate hips, 2-storey house + portico, 1-storey wings + chapel, 2020s flat additions in court | medium | | |
|  | 613935425 | St. Mark the Evangelist Church | south-hill-west | T3b research | brick, green metal cruciform roofs, SE brick bell tower, 18 m | medium | | |
|  | 23988742 (+43/44/45/47/49/58) | Leonardtown apartments + community center | east-mall-clarice / south-east | T2e research | 7 FAC photos; 1982, 3 storeys (249 is 2); replace mansard on 42-45 with low gable + brown fascia, dark frames, redder brick, balconies | medium | | |
|  | 613049571 | Smith Manor Apartments | south-east | T2e research | no exterior photo; likely 3 floors + hip (spec 2) | low | | |
|  | 1462831192 | Discovery House | south-east | T2e research | 6 storeys, two courtyards; entrance mid-W facade (not S); charcoal centre section, tan court siding; brick podium only in part | medium-high | | |
|  | 23988742 (+43/44/45/47/49/58) | Leonardtown | east-mall-clarice / south-east | spec pass (NOT rendered) | red-brown brick, dark frames, 9.3 m, low dark-brown gables (mansard gone), 244 W balconies, community centre tan hip + chimney | medium | | render pending |
|  | 613049571 | Smith Manor | south-east | spec pass (NOT rendered) | 3 floors 9.4 m, grey-green hip | low | | render pending |
|  | 1462831192 | Discovery House | south-east | spec pass (NOT rendered) | entrance on W facade, W wing split with glazed charcoal lobby, charcoal uppers, brick #8e3f30 | medium | | render pending |
|  | r8676516_1725 | The Varsity | north-campus-east | spec+render | brick + black base, curved glass SW lobby (8 glass rows), piers; 2 fix rounds. Route 1/N faces unphotographed; canopy/sign faint | medium | | .audit/r8676516_1725/sbs-lobby-r2.jpg |
|  | r19050997_1733 | Tempo | north-campus-east | spec+render | 7 over base, SE corner tower colour, window spacing 3.4; N stepped bays + lobby not modelled | medium | | .audit/r19050997_1733/sbs-se-corner-r2.jpg |
|  | r9674475_1728 | Alloy by Alta | north-campus-east | spec+render | brick (desaturated), podium; cream/grey bays not modelled; no street photo | medium | | .audit/r9674475_1728/sbs-pool-r2.jpg, sbs-pool-r3.jpg |
|  | 375608495 | Spellman House | north-campus-east | spec+render | canopy + sign were on the NW end (bad facing point) -> SW face / SE end; brick + windows retuned | medium | | .audit/375608495/sbs-entrance-r2.jpg, r3 |
|  | r20447084_1737 | University View | north-campus-east | critique fix pass + render | cream crowns, garage at SE, east tower extended S, entrance on S, wing heights, colours. Garage + arch/sign out of frame in shots: unverified | medium | | .audit/r20447084_1737/sbs-se-r2.jpg, sbs-ul5-r1.jpg |
|  | r20447086_1739 | University View II | north-campus-east | critique fix pass + render | cream crown, windows, colour; quoins + sign removed; S roll-up doors, E entrance | medium | | .audit/r20447086_1739/sbs-se-r2.jpg |
|  | 23585339, 23578622, 23546179, 23546215, 24306090, 23585331 | HJ Patterson, Jimenez, Chincoteague, Worcester, Morrill, Health Center | mckeldin-mall | H3 render check | line-ups match photos (Worcester/Health Center camera close); optional details only left | medium-high | | .audit/<id>/r1-*.jpg |
|  | 23544871 | Francis Scott Key Hall | mckeldin-mall | H3 render check | basement stone course added; portico placement checked | medium | | .audit/23544871/r1-front.jpg |
|  | 24942053 | Taliaferro Hall | mckeldin-mall | H3 render check | heights raised from line-up: wings 14.5, centre 22, porch 12.5, cornice bands | medium | | .audit/24942053/r1-front.jpg |
|  | 23546167 | Tydings Hall | mckeldin-mall | H3 render check | south height 19, floors 3.6, one band; N portico reads as pale pilasters (open) | medium | | .audit/23546167/r1-south.jpg, r2-south.jpg, r1-north.jpg |
|  | 23408799 | McKeldin Library leftovers | mckeldin-mall | H3 | Testudo pedestal stepped tan stone; pavilion stone greyer with grooves; Mall-edge wall 1.0 m + 0.45 m lower tier; stair strip kept clear (renders only, no walk test) | medium | | .audit/r3scratch/s7/ |
|  | 93686054 (+8) | Route 1 west-side retail (7406-7422 Baltimore Ave) | south-campus | T3d research (partial) | 3-storey bank bldg then 1-storey red/dark shop run; 7 street photos; 7416-7422 unphotographed | medium | | |
|  | 78456669 (+12) | Route 1 / College Ave retail strip | south-east | T3d research (partial) | 1-storey tan brick + black awnings, 2-storey white gable house at 4513 College Ave; OSM 10.5 m heights contradict photos; Baltimore Ave fronts unphotographed | low-medium | | |
|  | r8676516_1725 | The Varsity | north-campus-east | critic 2 | 5 must-fix: vertical VARSITY banner, piers, steps/canopy, 25 m W part; Route 1/N/W faces unverified | medium | | |
|  | r19050997_1733 | Tempo | north-campus-east | critic 2 | 6 must-fix: tower ~4 rows too tall (-> ~36 m), 7 x 3.3 floors, dark frames, S slit windows, lower N bays | medium | | |
|  | r9674475_1728 | Alloy | north-campus-east | critic 2 | 4 must-fix: podium deck ~8 m (not 4), cream/grey upper part, window sizes | medium | | |
|  | 375608495 | Spellman House | north-campus-east | critic 2 | 3 must-fix: narrow paired windows (0.9 / 3.2), brick #a8603f | medium | | |
|  | r20447084_1737 | University View | north-campus-east | critic 2 | 5 must-fix: entrance arch vs garage side probably mirrored (render needed: cams in dossier) | medium | | |
|  | r20447086_1739 | University View II | north-campus-east | critic 2 | 5 must-fix: windows read as black blobs; cream corner strips + stepped crown; UV photos still in its sources | medium | | |
|  | 1301797596 + 1184662014 | Aspen Heights College Park | south-hill-west | spec pass (NOT rendered) | 2-storey brick base + grey fibre-cement upper, charcoal top band, glass corner bay, canopy, sign; Bldg 2 own spec 24 m | medium | | render pending |
|  | r9621713_1726 | The Domain | west-campus | spec pass (NOT rendered) | pool courtyard opened (5 parts around the quad), brick/stucco/charcoal bands, retail ground floor, NE entrance + sign | medium | | render pending |
