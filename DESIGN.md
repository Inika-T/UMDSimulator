# UMD Simulator: design

Unofficial fan project. Not affiliated with or endorsed by the University of Maryland.

## Answers (from the creator)

1. **Campus:** University of Maryland, College Park. Name: **UMD Simulator**.
2. **Landmarks, most important first:** Stamp Student Union, The Y (Yahentamitsi Dining Hall), McKeldin Library and
   McKeldin Mall, Iribe Center, Clark Hall (A. James Clark Hall), Van Munching Hall, South Campus Dining Hall,
   251 North, the Clarice (with the Michelle Smith Performing Arts Library), SECU Stadium, Xfinity Center, the bars
   (Cornerstone, Terrapin's Turf, Looney's), and the frats and Fraternity Row.
3. **Look and feel**, verbatim:
   > "base it off of stanford simulator make it 3d and very clean look at the purdue simulator too"
   >
   > "generic warm maryland weather mid fall, in the morning, warmer colors, a normal day on the UMD campus nothing
   > too crazy going on when it starts"
4. **What the player does:** walk around, interact with buildings, ride e-scooters, a bike, a jetpack and a
   skateboard (more later), place offerings to Testudo and rub its nose, and aim to graduate on time by completing
   quests. "go by semester, if you complete like 3-4 quests per semester that change based on what year you're in."
5. **Only at UMD:** all 7 Testudo statues; jumping in the McKeldin fountain; going to a football and a soccer game;
   the **Circle of Failure** next to South Campus Dining Hall: "if u step on the middle you dont graduate on time so
   make sure that if the user goes near there it adds more quests and obstacles so they graduate later".
6. **Phones:** no. Desktop (keyboard and mouse) only.
7. **Host:** not decided. Code lives at https://github.com/ayushj15234/UMDSimulator. Any static host works.
8. **Leaderboard:** time how long each run takes to graduate so there can be a leaderboard.

## Reading of the art direction

Clean, low-poly, flat colour, one designed sun, soft haze. The techniques follow the campus-simulator skill (which
was distilled from Stanford Simulator); the look, UI and name are UMD's own: Georgian red brick and white trim under
a warm mid-October morning, trees turning, Maryland-flag accents in the UI.

- **Time:** starts at about 9:00 on a mid-October weekday. The clock runs (one game day is about 12 real minutes).
- **Light:** low warm sun from the south-east, golden but not orange; shade is cool blue-grey that keeps the hue.
- **Mood:** calm, ordinary day. Students walking, scooters parked, nothing dramatic.

| Material | Hex | Used for |
|---|---|---|
| Brick | `#a5523a` (base course `#7d3a2a`) | most buildings |
| Trim | `#efe6d6` | cornices, window frames, columns, cupolas |
| Slate roof | `#4e5560` | pitched roofs |
| Glass | `#3d4a52` | windows, modern facades |
| Concrete / limestone | `#c9c0b0` | modern buildings, plinths |
| Brick paving | `#a8735e` | campus walks |
| Concrete path | `#cfc6b6` | sidewalks |
| Asphalt | `#5a5e62` | roads, parking |
| Lawn (fall) | `#7f9a4c`, dry `#a39a5a` | grass |
| Foliage | `#5f8a3a` `#d9a62e` `#d4702a` `#b8402e` `#8f4a2a` | trees, mixed by species and chance |
| Water | `#4e7f8a` | fountains, ponds |
| Sky | top `#6f9fd0`, mid `#a9c8e2`, horizon `#f1dcc0` | morning sky and fog |
| Accents | red `#e21833`, gold `#ffd200`, black `#111111`, white | UI, banners, player clothes |

## Bounds

- Origin: McKeldin Mall fountain, `LAT0 = 38.98599`, `LON0 = -76.94186`. +x east, +z south, ground at the origin
  is y = 0.
- Core (walkable, detailed): south 38.9765, west -76.9560, north 38.9990, east -76.9290 (about 2.5 km by 2.3 km).
- Outer (terrain and far buildings): south 38.9640, west -76.9720, north 39.0115, east -76.9130.

## Game rules

- 4 years, 2 semesters each. Each semester deals 3-4 quests from a pool for that year.
- A semester lasts 14 game weeks (about 14 real minutes). Finish its quests to advance; otherwise the semester
  repeats and graduation slips.
- Graduating "on time" means graduating after 8 semesters.
- **Circle of Failure** (by South Campus Dining Hall): coming near adds an extra quest and construction obstacles;
  stepping in the middle adds a whole extra semester.
- **Testudo** (7 statues): rub the nose for luck (raises the odds of 🎲 rolls; 3 lucky rubs per semester), leave offerings (each uses one item from your bag and adds a blessing: +5% on rolls and a reroll)
  (they stay where you left them). Finding all 7 is a quest.
- **Run timer:** real play time from the first step to graduation (paused while the menu is open). Saved to a
  local leaderboard; a shared online leaderboard can plug into the same submit hook later.

## Credits and licences

- Map data (c) OpenStreetMap contributors, ODbL. The baked `data/` files are a derivative database, also ODbL.
- Elevation: Mapzen / AWS Terrain Tiles (USGS 3DEP in the US).
- three.js (MIT).
