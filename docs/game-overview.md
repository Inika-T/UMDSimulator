| 12 | Seasons | Fixed: a forced season keeps the semester's real month on the clock. || 11 | Pool Day | Fixed: the map star comes from the bathhouse archway in the building spec. || 10 | Volleyball | Always the west court, assuming the net runs east–west (true in the spec). The score is saved now: after a reload, walk back to the court and the game picks up. || 8 | Huey | Fixed: the rumor and the found message say "a black Huey". || 7 | Meter | Fixed: ice cream has its own bar above the bonus-quest bar. || 2 | E prompt | Fixed: a door now beats a pickup lying next to it. |# UMD Simulator: full game overview

A detailed map of the whole game as it stands, for deciding what to change next. Snapshot of 6 Dec 2026, `main` at
`efe6340` ("Merge beach-quests into main").

## 0. Branches

Every branch is now merged into `main`. Nothing is waiting to land.

| Branch | Last commit | State |
| --- | --- | --- |
| `main` | `efe6340` | The playable game. Everything below describes `main`. |
| `beach-quests` | `b9ebb97` | Merged (6 Dec): Find La Plata Beach, beach volleyball, Pool Day at Eppley. Safe to delete. |
| `quests-more` | `f56092a` | Merged (`8a416eb`): Inika's quest system plus Batches 1–5 of new quests. Safe to delete. |
| `quests-update-inika` (GitHub only) | `38d196e` | Merged through `quests-more`. Safe to delete. |
| `buildings` | `c605014` local, `e039333` on GitHub | Merged: Kerry's building redesign, sidewalks, crossings, benches and racks. Safe to delete. |
| `feature/landmarks-and-animations` | `d8defd6` | Merged long ago. Safe to delete. |
| `mckeldin-library` (GitHub only) | `a952681` | Merged long ago. Safe to delete. |

`CLAUDE.md` holds Kerry's notes for anyone merging into `main`: keep the five-tier fountain, the unlimited-fuel
jetpack, the Iribe Center as it is, the building redesign, the regraded Heritage stair, merged sidewalks and zebra
crossings, path-aligned benches and racks, and E to ride and dismount.

Sections 13 and 14 hold the playtest results and the list of what is broken or needs deciding.

---

## 1. What the game is

A walkable, 1:1, stylised University of Maryland, College Park, in three.js, in a desktop browser (no phone or touch
support). You play one student from freshman fall to graduation. Each semester deals 3 quests (fall) or 4 (spring)
from your year's pool, plus bonus quests that pop up when their moment comes. Finish the regular quests before the
semester clock runs out. Graduating on time means 8 semesters. The Circle of Failure, by South Campus Dining, can push
graduation back. The run timer feeds a leaderboard.

Original brief: a clean 3D look like the Stanford and Purdue simulators; a normal day on the UMD campus; walk and ride
around; interact with buildings; Testudo offerings and nose rubs; all 7 Testudo statues; jump in the McKeldin
fountain; football and soccer games; the bars (Cornerstone, Turf, Looney's); the frats and Fraternity Row; the Circle
of Failure adding quests and obstacles.

## 2. Running, testing, debugging

| Command | What it does | State |
| --- | --- | --- |
| `npm install` | three.js and esbuild (dev only) | |
| `npm run serve` | Dev server on http://localhost:5173. Plain ES modules and an import map, no build step. | Works |
| `node tools/test.mjs` | Unit checks for pure logic (ground tiles, sundial, nose rub, students, traffic, seasons, squirrels, Purple Line, work zones, raids, steam, quests, building specs) | Passes. Not wired to `npm test`. |
| `npm run bake` | Re-download OpenStreetMap and elevation, rebuild `data/` (cached in `tools/cache/`) | Works |
| `npm run build` | Bundle into `dist/` with hashed names, ready for any static host | Works: 1.33 MB JS, 3.32 MB total |
| `npm run check` | Headless boot check of `dist/` | Needs Playwright. Never run. |
| `node tools/checkspecs.mjs` | Validate every building spec | 0 errors |

**Debug handles** (browser console, `window.sim`):
- Movement: `sim.teleport(x, z, yaw)`, `sim.goto('stamp')` (any landmark key or Testudo name).
- Time: `sim.hour(21)`, `sim.step(frames)` (run frames instantly), `sim.play()`.
- Performance: `sim.bench(frames)` (ms per frame, draw calls, triangles, WebGL error), `sim.setQuality('high')`.
- Game: `sim.game.S` (the whole save), `sim.game.debug`:
  - `quest(id)` deals any pool, curse or trivia quest into this semester; `step(id)` completes one step;
    `complete()` finishes the semester; `event(k)` starts a bonus quest now (`am8`, `shrine`, `snow`, `panic`,
    `fire`, `pool`).
  - `hour(h)`, `luck(n)`, `bless(n)`, `rubs(n)`, `slots(n)`, `give(item)`, `forceRoll(true|false)`, `cool()`.
  - `circle()`, `dorms()`, `pickups()`, `court()`, `volley()`, `arch()`, `bathhouse()`.
- World: `sim.seasons.apply('winter', 'Jan')`, `sim.npcs.people`, `sim.traffic`, `sim.squirrels`, `sim.lm`
  (landmarks), `sim.props.bikes` / `.scooters`, `sim.bldg` (specs and their pools and courts), `sim.tour`,
  `sim.huey`, `sim.shuttle`, `sim.henson`.

**Coordinates:** metres, origin at the McKeldin Mall fountain, +x east, +z south (north is −z). McKeldin is at the
west end of the Mall. Stamp is at about (−241, −234), La Plata Beach's courts at (−255, −734), the Eppley outdoor
pools at about (−440, −815).

**Saves** (`localStorage`): `umdsim.run` (the run), `umdsim.settings`, `umdsim.look` (character), `umdsim.name`,
`umdsim.semboard` (the per-semester leaderboard). A change to the quest pools' shape bumps `QUEST_VERSION` (now 5) and re-deals a saved run's
current semester.

## 3. Data pipeline (`tools/`)

- `config.mjs`: origin (38.98599, −76.94186), core bounds (about 2.3 × 2.5 km, detailed) and outer bounds (horizon).
- `fetch.mjs`: Overpass queries with mirror fallback and caching, Terrarium elevation tiles, a small PNG decoder.
- `queries.mjs`: buildings, paths, roads, trees, benches, lamps, bins, racks, lawns, parking, water.
- `bake.mjs`: writes `data/world.json.gz` (buildings, ways, areas, trees, points, landmarks, Testudos, stadiums, in
  decimetre integers) and `data/terrain.bin.gz` (4 m core grid, 16 m outer grid).
- Landmarks are pinned by OSM id (Stamp, the Y, McKeldin, Iribe, Clark, Van Munching, South Dining, Xfinity,
  Cornerstone, Turf, the Clarice) or placed as points (Looney's, 251 North, SECU Stadium, the fountain, the Circle of
  Failure, Ludwig Field, Fraternity Row, the Mitchell Building).
- Building tools: `inventory.mjs`, `checkspecs.mjs`, `shoot.mjs` (screenshots), `pathcheck.mjs` (sidewalks and
  crossings), `propcheck.mjs` (benches and racks).

## 4. Code map (`src/`)

Boot order (`main.js`): data → terrain → building specs → buildings and spec extras (pools, courts, custom pieces) →
trees → landmarks → props → player → game → nose rub, students, traffic, weather, Purple Line, steam, seasons,
squirrels, tour, Huey, Shuttle-UM, Henson, Turf friends → map → collisions with people and cars → loop.

| File | Lines | Job |
| --- | --- | --- |
| `main.js` | 465 | Boot, renderer, quality presets and auto quality, sun and shadows, input, title screen, pause menu, main loop, `window.sim` |
| `game.js` | 1511 | Quests and semesters, bonus quests, luck and rolls, bag and pickups, Testudo, offerings, fountain, game days, the Circle, every quest's own logic, save, graduation |
| `quests.js` | 268 | Quest data only: the four year pools, bonus quests, curse quests, crossword clues, trivia, and every tuning number with a comment |
| `bldg/render.js` | 1021 | Spec renderer: walls, windows, roofs, features (porticos, stairs, archways, cupolas…), pools, volleyball courts, signs |
| `bldg/specs/*.js`, `bldg/custom/*.js` | | 420 researched building specs in 12 zones, and one-off shapes (pool deck, grandstand, piers) |
| `bldg/schema.js`, `bldg/index.js` | 233 | Spec checking and loading |
| `buildings.js` | 434 | All ~560 OSM buildings: spec'd ones through `bldg/`, the rest in generic styles |
| `player.js` | 548 | Character and looks, 5 movement modes, momentum riding, huss, wheel fire, jetpack, ragdoll, camera |
| `landmarks.js` | 515 | Testudos, the five-tier fountain, McKeldin portico, monument signs, bars, Greek letters, the Circle, SECU and Ludwig stands, interaction spots |
| `mckeldin.js` | 569 | McKeldin facade and the walkable first floor with its spots (free shelf, Footnotes, Diamondback rack…) |
| `npcs.js` | 375 | Students on the real footpaths |
| `ui.js` | 356 | HUD, quest list, toasts, prompt, meter, minimap and big map, menus, settings, customize, leaderboard, graduation |
| `terrain.js` | 319 | Painted ground, a sharp tile window around the camera, grass and pavers, zebra crossings |
| `squirrels.js` | 294 | Foraging, staring, snack and item thieves, offering raids, fight blockers |
| `props.js` | 285 | Lamps, benches, bins, racks (path-aligned), rideable bikes and e-scooters |
| `paths.js` | 249 | Merged sidewalks and crossings |
| `purpleline.js` | 238 | Purple Line tracks, wires, stations, work zones |
| `gfx.js` | 236 | Palette, shared uniforms, time-of-day table, the lit shader |
| `trees.js` | 225 | Instanced trees in three tiers, season colours, cherry blossoms |
| `traffic.js` | 188 | Cars on 11 named campus roads |
| `collision.js` | 170 | Walls, circles, walkable surfaces, hollows, pits (pools) |
| `shuttle.js` | 135 | The Shuttle-UM bus loop |
| `noserub.js` | 132 | The nose-rub animation and sparks |
| `items.js` | 128 | Bag items, their models, flower beds, pickups |
| `events.js` | 113 | Crowds, players, ball and scoreboard on game days |
| `weather.js` | 112 | Leaves, petals or snow |
| `seasons.js` | 100 | Season and month from the semester calendar |
| `huey.js` | 99 | The UH-1H Huey helicopter |
| `sundial.js` | 96 | The Class of 1965 sundial |
| `bumps.js` | 95 | Knockdowns and crashes between you, students and cars |
| `data.js`, `tour.js`, `kit.js`, `steam.js`, `sky.js`, `friends.js`, `henson.js`, `grades.js`, `leaderboard.js` | | Data loading, the campus tour, the geometry kit, steam, sky, avatars, the Henson memorial, the regraded Heritage stair, the leaderboard |

Other docs: `README.md` (setup, controls, rules), `DESIGN.md` (art direction), `docs/landmarks.md` (landmark
sources), `docs/buildings/` (`SPEC.md`, `PROGRESS.md`, research briefs and notes, `inventory.json`).

## 5. Controls

| Key | Action |
| --- | --- |
| WASD | Move. S brakes on a skateboard, e-scooter or bike. |
| Mouse | Look. Click to capture, Esc to release and pause. Wheel zooms. |
| Space | Jump, or jetpack thrust |
| R | The one go-faster key. On foot it sprints and husses, and it pushes the skateboard, pedals the bike and throttles the e-scooter. On the jetpack, the boom (a 52 m/s blast forward, 0.5 s cooldown). Hold to repeat. |
| 1 2 3 4 5 | Walk, skateboard, e-scooter, bike, jetpack. 3 and 4 need a parked one next to you. The key of the mode you're in puts you back on foot. |
| E | Use the nearby action shown in the controls bar, such as entering a building or fighting a squirrel. In open space, ride or pick up your skateboard. On a bike or e-scooter, get off. |
| O | Leave an offering at a Testudo (your snack first, else your oldest item) |
| F | Eat your snack or food from your bag (squirrels lose interest) |
| T | Refresh Testudo while on a waitlist (Waitlist Warrior) |
| 1-5 | Walk, skateboard, nearby e-scooter, nearby bike, jetpack. Press the current mode again to dismount. |
| J | Jetpack on or off (landing puts you back on foot). Unlimited fuel. |
| I | Replay the controls card that appears when you get on a ride. |
| Q | Show or hide the quest list. It opens at the start of every semester. |
| M | Campus map (does not pause; also the M tag on the minimap). It frees the mouse so you can click Return to McKeldin: from anywhere (a building, the bus, someone's head) back to where the run started, once every 30 s. M or Esc closes it. |

Top speeds: walk 3, sprint 5.4, huss run 7, e-scooter 13, skateboard 15, bike 17 m/s. In water you're held to
1.6 m/s.

## 6. Core rules

### 6.1 Clock and semesters
- A semester is 12 real minutes, shown as 14 weeks and one day: the clock runs 8 AM → 2 AM. With Settings → Time of
  day → Hold morning, quests that need a time of day (midnight fountain, fire alarm) can't be done.
- The run clock starts at your first step and pauses in menus.
- All regular quests done: finals passed, next semester. Bonus quests are optional and end with the semester.
- Clock runs out: you repeat the semester, and graduation slips one semester.
- 8 semesters (`S.required`) is on time. The Circle can add more.

### 6.2 Dealing quests
- Fall deals 3 (2 new + 1 easy filler), spring 4 (3 new + 1 filler), from your year's pool, never a quest you've
  already had. Football is fall only.
- Freshman fall always opens with the intro offering quest. The last semester always includes the trivia final until
  you pass it.
- Extra semesters reuse the pool once it runs dry.

### 6.3 Luck, blessings and dice rolls
- Some quests roll (🎲). The toast shows the odds and the result.
- **Luck:** +3% per point, max 10 (+30%). The first 3 nose rubs each semester give +1 luck each, shared by all 7
  statues; rubs 4–10 do nothing; after 10, Testudo is "overstimulated". Only 1 luck carries into the next semester.
  Quests also give or take luck (8 AM Survival ±1, Finals Shrine +2, Turf fishbowl +1, library crawl −1).
- **Blessings:** one per offering, max 2, +5% each. A failed roll spends one on a reroll.
- Rolls cap at 95%.

### 6.4 Testudo and offerings
- **Nose rub (E):** a 1.7 s animation with sparks; luck as above. Walking within 6 m of a statue also counts it as
  found.
- **Offering (O):** uses your snack, or else your oldest bag item. Takes 10 s to settle; squirrels may raid it. Gives
  a blessing.
- **Shield:** 3 offerings in one semester and Testudo shields you from the middle of the Circle once that semester (it
  costs a blessing if you have one).

### 6.5 The Circle of Failure (south of South Campus Dining)
- Feet on the black seal in the middle (0.85 m), once a semester, and nowhere else: +1 required semester, a curse quest and 3 obstacles, unless shielded.
- A warning vignette grows from 12 m (just a warning: being near it does nothing).
- **Curse quests:** see your advisor at the Iribe Center; retake the exam at Iribe (70% + luck, and on a fail a 50% "beg your
  professor" roll); you lost your ID, get a new one at the Mitchell Building.

### 6.6 The bag, items and snacks
- 4 slots. Items: flower (black-eyed Susan), candle, apple, study notes, coffee, pen, Old Bay fries, The Diamondback, a
  can of Old Bay, snack, textbook, sock.
- Picked up (E) near quest spots, at six flower beds on the Mall, the McKeldin free shelf (now with textbooks), the
  Diamondback rack, and Footnotes Café (coffee plus a walking boost).
- Food places (the Y, South, 251 North, Stamp, Cornerstone, Turf, Looney's) send you off with a snack for 150 s. Eat it
  with F, offer it, or a squirrel steals it.

### 6.7 Crashes
Students are solid and stop in front of you on foot. Hit one on wheels above a jog and you both ragdoll.
Hitting a car, light pole, tree trunk, or bench at more than 4.5 m/s into its surface throws you into a ragdoll. On
foot the bar for poles, trees and benches is 10 m/s, above any run (huss 7, ×1.3 on caffeine), so a sprint just stops you.
A jetpack boom or hard landing knocks people over. Crashes cost only time (and an ice cream).

### 6.8 Seasons (Settings → Season → Semester by default)
- Fall semester: Aug (summer look) → Sep–Nov (fall colours, leaves) → Dec (winter).
- Spring semester: Jan–Feb (winter, snow) → Mar–May (spring; cherries bloom Mar–Apr at Reckord Armory, Iribe,
  Denton).
- The season changes lawns, sun path, sky, crowd size, clothes and steam. Seasonal bonus quests follow the semester
  calendar (Snow Day in winter, Pool Day in Aug–Sep and May).

### 6.9 Graduation and leaderboard
- The leaderboard is per semester: one board each for Freshman Fall through Senior Spring, fastest first. Passing
  finals saves that semester's time automatically under the name set in the Leaderboard screen, and the "Finals
  passed" toast says where it placed. Failed semesters and extra semesters past Senior Spring aren't ranked.
- On graduation the results screen shows your total time (minus 60 s for Senior Year Panic), semesters, on-time
  status and each semester's time.
- Setting `LEADERBOARD_URL` POSTs `{name, semester, time, date}` per passed semester. There's no server and no shared
  board yet.

## 7. Every quest

Kinds in brackets. 🎲 means a dice roll. "Filler" means an easy quest; at most one per semester.

### 7.1 Freshman

| Quest | How it works |
| --- | --- |
| **Leave your first offering for Testudo** (intro, always first) | Pick something up from a flower bed or the free shelf and offer it at the McKeldin Testudo. The squirrel snatches it, completing the offering quest. For the optional chase, follow the yellow marker within 18 m of the statue and huss (R) to recover the offering. You can leave the squirrel there and finish the semester. |
| Solve the Diamondback crossword (easy) | Get the paper (McKeldin rack or a copy outside), read the clue, go to the building it names, press E. 6 easy clues. |
| Win a fight with a squirrel 🎲 | While walking, a squirrel blocks your path every 40–70 s. E to fight: 60% + luck. |
| Crash a campus tour on an e-scooter | The tour loops the Mall. Hit it on a scooter. 3 hits in a semester and e-scooters are impounded until next semester. |
| Circle dare | A full lap around the Circle of Failure, on foot, off the brick circle (outside 5.5 m) and within 80 m of the middle. Step on the bricks and the dare fails. |
| Find the Muppets creator | Find the Jim Henson and Kermit memorial by Stamp and sit with them (E). No map star: finding it is the quest. |
| Catch the Shuttle-UM | Board at a stop (Stamp, Xfinity Center or Iribe) with E while it waits; ride and get off at the named stop. |
| Football game at SECU Stadium (fall only) | Game day: scan in at the student gate (E), stay in the student section for 30 s of the game. Run onto the field and security tackles you (2.8 s) and walks you back. |
| **Waitlist Warrior: get into CMSC131** | You start at #47. Mash T to refresh: each refresh moves you −3 to +6 places, with a 2% (+0.3% per luck) chance someone drops and you're in. #0 also gets you in. Or have your advisor sign you in: advising is at the Iribe Center (walk up to its door). |
| **Take a cookie and an apple to go from The Y** | Inside The Y. A swipe checker at the desk by the door sweeps their gaze ±1.25 rad every 7 s, seeing 0.5 rad either side out to 10 m (a red cone on the floor). Grab the cookie and the fruit from the to-go station (E) unseen, then walk back out the door. Caught: a 20 s lecture and everything goes back. Win: the cookie is your snack and the apple goes in your bag. |
| **Find La Plata Beach** | Upperclassmen keep talking about "the beach". Start in the Heritage courtyard behind Pyon-Chen Hall, then walk through the Pyon-Chen archway and out onto La Plata Beach, on foot. Coming from the beach side or going round doesn't count; wheels reset it. The beach has no water. |
| **First Look Fair** (fall only; always dealt in your first semester) | Club tables line McKeldin Mall (the Flyer Gauntlet's tables, but nobody chases you). E at 3 different tables to sign up. |
| **Find Eppley Recreation Center and get a workout in** | Walk up to Eppley's front doors on North Campus. |
| Fillers | Rub the McKeldin Testudo's nose; grab a meal at The Y (go in, E at the serving line); find your way to Stamp; ride an e-scooter 400 m. |

### 7.2 Sophomore

| Quest | How it works |
| --- | --- |
| Catch a squirrel thief | Carry something near trees; a squirrel (4.4 m/s) grabs an item and runs. Catch it to get the item back. |
| FEAR THE TURTLE at Ludwig Field | Soccer on at Ludwig. Press E within 3.5 s after a Terps goal. Not before. |
| Be in the McKeldin fountain at midnight | In a basin of the five-tier fountain at 12:00 AM (the first 10 game minutes after midnight). Needs the running clock. |
| Diamondback crossword (easy) | As freshman. |
| Maryland Dairy ice cream run | Buy one at Stamp (E), then deliver it to a friend at a building over 250 m away before it melts (distance ÷ 4.5 + 25 s). Wipe out and it's gone. |
| Homecoming game at SECU Stadium (fall only) | As the freshman game. |
| **Waitlist Warrior: get into STAT400** | Start at #63. |
| **Flyer Gauntlet** | Club tablers line McKeldin Mall in staggered rows (every 36 m). From the library end, cross the Mall on foot to the far end. A tabler who sees you within 9 m steps out at 3.2 m/s (up to 6 m from the table); within 1.2 m you've got a flyer. 3 flyers and you start over. Leaving the Mall or getting on wheels restarts it. The start only counts on foot. |
| **Pickup volleyball at La Plata Beach** | E at the south end of the west court to join (two opponents in tank tops, a teammate on their phone). The other side hits the ball to a spot on your half, shown by a yellow ring. Be within 1.7 m when it lands to dig it back. They return 50% of the time, and 15% of returns are spikes. First to 5. Lose and E for a rematch; leave the court or get on wheels and you forfeit. |
| Fillers | Late-night food at 251 North; eat at South Campus Dining; rush week (walk down Fraternity Row); bike 800 m. |

### 7.3 Junior

| Quest | How it works |
| --- | --- |
| FEAR THE TURTLE, again | As sophomore. |
| Hard Diamondback crossword | 6 hard clues. |
| Midnight dip in the McKeldin fountain | As sophomore. |
| Double Circle dare | Two laps. |
| Library crawl | McKeldin, Hornbake and the Michelle Smith library (at the Clarice) before midnight. Miss it and the libraries close: the quest ends, but it costs 1 luck. |
| Rivalry game at SECU Stadium (fall only) | As the freshman game. |
| **Laundry Hostage** | Someone dumped your laundry out of the dryer in Centreville Hall, your dorm. Go in and into the laundry room on the left, pick up the hoodie, jeans, T-shirt and towel off the floor, then go back outside for the sock (5–10 m from the front door). Get within 6 m of the sock and a squirrel runs off with it: catch it. A dropped sock can be picked up again. |
| **La Plata Beach volleyball, against the club team** | As sophomore, but harder: they return 62% of the time, 30% of returns are spikes, and balls fly faster. |
| Fillers | Career fair at Xfinity Center; group project meeting at ESJ (in the study room off the lobby); case competition at Van Munching; rehearsal at the Clarice; skate 500 m. |

### 7.4 Senior

| Quest | How it works |
| --- | --- |
| Rub all 7 Testudos | McKeldin, Alumni Center, Maryland Stadium, Xfinity Center, Football Team House, Stamp, Van Munching. |
| The helicopter rumor 🎲 | Find the Huey from the clue ("in the trees by the Manufacturing Building on Regents Drive"), then climb in and try to start it (50% + luck). |
| Crash one last campus tour | As freshman. |
| Fight the biggest squirrel on campus 🎲 | 40% + luck. |
| Fly the jetpack over McKeldin Library | J for the jetpack; get 4 m above the roof. |
| Fishbowl Friday at Terrapin's Turf 🎲 | Share a fishbowl with James and Leeann by the door (E). 55% to finish first (+1 luck); the quest counts either way. |
| **Final exam: UMD trivia** (last semester, always) | At the McKeldin doors: 5 questions drawn from 14, 4 right to pass. |
| Fillers | Celebrate 21 at Cornerstone; last call on Route 1 (Looney's). |

### 7.5 Bonus quests (event quests)
Optional, shown with a dashed gold box. The semester ends without them; an open one just goes away. Each is rolled at
most once a semester.

| Quest | When | How it works |
| --- | --- | --- |
| **8 AM Survival** | Start of the day (before 8:30 AM), 50%, not in your first semester | Your alarm didn't go off. Get to class at Iribe, Clark, Van Munching or the Clarice, 200–650 m away, in pajamas, in distance ÷ 2.8 + 20 s. Coffee or a snack on the way costs 10 s. +1 luck if you make it, −1 if not. |
| **Finals Shrine** | Weeks 13–14 | Leave the McKeldin Testudo a snack, food, a textbook or a candle (O). +2 luck, and it counts as an offering. |
| **Snow Day Rumor** | Spring semester, while it's winter (Jan–Feb), 60%, after the first 6% of the semester | Everyone swears class is canceled. Check your email at the 3 nearest of 8 kiosks (outside Stamp, Iribe, Clark, Van Munching, the Clarice, the Y, South, Mitchell). The email never comes. Rumors every 25–40 s. Dropped when spring arrives. |
| **Senior Year Panic** | Your last semester | Job fair at Van Munching, cap and gown at the bookstore inside Stamp, degree audit at the Iribe Center. Takes 60 s off your graduation time. Dropped if the Circle adds a semester. |
| **1 AM Fire Alarm** | Between 12:30 and 1 AM, within 30 m of a dorm, 60% | Get to the assembly area (26 m out from the dorm, 12 m across) in 25 s and stay 30 s. Back within 5 m of the dorm or 12 m past the area and you fail. |
| **Pool Day at Eppley** | Aug–Sep of a fall semester (first 20%) or May of a spring one (last 20%), 70% | The outdoor pool is open. In through the bathhouse archway behind Eppley; swim 50 m in the pools (about 35 s). Dropped when the pool closes. |

### 7.6 Quests kept in code but not in any pool
Find 3 / 5 statues, check out a book at McKeldin, the all-nighter, any offering, jump in the fountain (became
"midnight in the fountain"), Iribe, Turf (became trivia night). The code paths for these kinds still exist.

## 8. Settings and character
Quality (Auto, Low, Medium, High), Crowds (Off, Few, Normal, Busy), Season (Semester, Fall, Winter, Spring, Summer),
Time of day (Runs, Hold morning), Mouse speed, Invert look, Field of view. Customize: skin, hair, hair style, top,
bottoms. A name for the leaderboard.

## 9. The world

### 9.1 Buildings
- Footprints and heights from OpenStreetMap. 420 of 587 campus buildings have a researched spec (12 zones): real wall,
  trim and roof colours, height, window type (georgian, ribbon, curtain, storefront, house, garage, slit, arched), roof
  shape (flat, gable, hip, mansard, gambrel, shed, barrel, sawtooth, dome…) and features (portico, pediment,
  entrance, walkable stairs, terrace, cupola, dormers, chimneys, colonnade, arcade, walk-through archway, glass box,
  signs).
- The other 167 (mostly South Hill west and south-east) use 7 generic styles.
- **McKeldin** is modelled in full: stone entrance pavilion, portico, pediment, terrace, and a walkable first floor
  (service desk, carrels, Footnotes café, printers, lounges, microfilm, Media Viewing, Idea Forum, the free shelf, the
  Diamondback rack).
- Highlights: Iribe (Kerry's design, keep as is), Johnson-Whittle, Pyon-Chen and Yahentamitsi with walkable stairs;
  the **Pyon-Chen archway** through to La Plata Beach; ESJ with its terrace and 21-step flight; the Clarice; the
  Shipley Field grandstand; the regraded Heritage stair.
- Collision follows the new shapes: stairs, terraces and archways are walkable.

### 9.2 Landmarks and places
- **Testudos (7):** bronze with patina and a worn brass nose.
- **McKeldin fountain:** the five-tier ODK cascade down the Mall's slope (granite basins, tiled weirs, waterfall
  sheets, a hedge planter uphill). You can jump into any basin; the falls shimmer.
- **Sundial** (Class of 1965) with correct hour lines.
- **SECU Stadium** bowl and student gate, **Ludwig Field** bleachers and scoreboard, with crowds and players on game
  days.
- **La Plata Beach:** the lawn north of Pyon-Chen with two sand volleyball courts.
- **Eppley Outdoor Aquatic Center:** bathhouse with a walk-through archway, the L-shaped lap pool and diving well
  (2.2 m), a round leisure pool, the fenced deck with a canopy, umbrellas and loungers, and its own sand volleyball
  court. You can swim in both pools.
- **Doors and interiors** (`src/doors.js`, `src/interiors.js`, `src/rooms.js`): every building you can press E at
  has its E spot on the doorstep of a real door drawn by its building spec (Stamp, the Y, Iribe, Clark, Van Munching,
  South Dining, the Clarice, Xfinity, 251 North, Mitchell, Hornbake, ESJ, Centreville Hall). Buildings without an
  interior count a quest as soon as you walk within 3.2 m of the door (E still works). Four buildings can be walked
  into with E at the door, one floor each, and left by the exit door inside:
  - **Stamp:** lobby and information desk, the food court, the Maryland Dairy (ice cream delivery starts here), the
    University Book Center (cap and gown) and a student org office.
  - **The Y:** swipe desk, five serving stations (grab a meal), long tables, booths, and the Dining Hall Heist.
  - **ESJ:** the lobby with the learning stairs and a glass study room (group project meeting).
  - **Centreville Hall** (your dorm): lobby and front desk, your room, and the shared laundry room (Laundry Hostage).
  Rooms are built 400 m above their own building and only drawn while you are in them, so the minimap still shows
  you inside the building. Walls and furniture push the player out; nothing is added to the campus collision grid.
- **Circle of Failure** roundel south of South Dining.
- **UH-1H Huey** by the Manufacturing Building on Regents Drive (tailgaters on football days).
- **Jim Henson and Kermit** memorial by Stamp. **James and Leeann** on the Turf patio.
- **Purple Line:** tracks in Campus Drive, wires, two stations, three fenced work zones.
- **Steam** from manholes and vents, strongest in winter.
- **Street level:** one merged wide sidewalk where OSM had pairs (53 pairs), 726 zebra crossings with stop lines,
  benches and racks aligned to paths, bikes and scooters lined up at rack ends.

### 9.3 Life on campus
- **Students:** up to ~150 near you on real footpaths (busiest at Stamp and the Mall): walking, sitting, on phones,
  talking. Clothes change by season.
- **Traffic:** up to ~26 cars on 11 named roads, right-hand lanes, stopping for you and students.
- **Shuttle-UM:** three buses loop Stamp ↔ Iribe (1.9 km, 11 m/s, 10 s at stops), one about every 68 s, all on the
  maps. Board with E, get off at a stop. They wait 1.5 s behind students, then roll on; they always stop for you. Get
  in front of one too late for it to stop and you are flung; once a semester that pays FREE TUITION (+3 luck).
- **Cameos:** Samarth at Ludwig Field, Thomas by Shipley Field, Alan outside Iribe, Lily out front of Eppley, Colin out front of Stamp: they turn to you and wave.
- **Sound and music.** The browser generates landing and wheel sounds that vary by surface, along with jetpack, ambience and quest sounds (`src/sound.js`, `src/audio/`, `src/soundscape.js`). The jazz soundtrack follows the time of day. Switches are on the title screen and volume sliders are in Settings. See `docs/sound.md`.
- **Campus tour:** a guide walking backwards and a group looping the Mall.
- **Squirrels:** up to 24 near you. Forage, stare, steal snacks and items, raid offerings, pick fights.
- **Quest people:** club tablers (Flyer Gauntlet), the swipe checker (Heist), volleyball players, the ice-cream
  friend, the Mall flower beds, snow-day kiosks, the fire-alarm assembly ring, scattered laundry.
- **Weather:** leaves, petals or snow. No rain.

### 9.4 Performance
About 7–8.5 ms a frame on High (1.5× pixel ratio): ~90–120 draw calls, ~2.2M triangles. 7.0 ms at La Plata Beach
during a volleyball game. Auto quality lowers resolution when frames are slow. Quest props (tablers, heist, volleyball)
are built only while their quest is open and you're near.

## 10. HUD
Top left: year and semester, week of 14, the graduation outlook, run time, luck and Testudos rubbed (x/7), rubs this
semester (x/10), the bag. The Quests panel sits below the semester card, open at the start of every semester. Q hides
or shows its steps, hints and bonus quests in dashed gold. Each start shows “Press R to huss.” Location banners and notifications have separate
space beside the quest panel. The E prompt and activity progress meter appear near the bottom centre.
Bottom: movement modes. Bottom right: minimap with quest stars, the clock and month. M: the big map.

## 11. History (most recent first)
- 8 Dec: quest pass. No quest comes back in a later year: the midnight fountain dip is senior only, one soccer game
  (sophomore), no junior football, one crossword, tour, dare and waitlist (freshman), one squirrel fight (senior),
  volleyball is the junior pickup game. Laundry Hostage is freshman, the Eppley workout junior. Some fillers are
  regular quests now. Bonus quests take turns (`BONUS_PLAN` in `src/quests.js`): each in at most two semesters, never
  two running. New bonus: late-night Chipotle run (10 PM to midnight, sophomore and senior Fall). **The quest tables
  in section 7 above still show the old pools.**
- Removed stamina costs and restored the numbered transport shortcuts.
- 6 Dec: list pass (on `interiors`): the jetpack boom no longer goes through walls; small bug fixes (door before
  pickup, 1 AM Fire Alarm, separate ice-cream bar, volleyball score saved, Pool Day star, Huey text, month under a
  forced season, squirrels follow Crowds); three Shuttle-UM buses on a short loop with the free tuition bonus;
  a ride-controls strip; cameos; sound. (An e-scooter battery was added and then taken out again.)
- 6 Dec: quest review for orientation (on `interiors`): advising moved to the Iribe Center, the heist reworded as
  taking food to go, the failed retake now goes to office hours, two squirrel quests dropped and squirrels notice
  you less (16 on screen, 8 m, one raider per offering), and two freshman quests added: First Look Fair and the
  Eppley workout. Saves are dealt new quests (quest version 6). Stamina removed: sprinting and R are free, and
  Pool Day and the winter fire alarm no longer touch it. Controls cut down: 1–5 pick how you get around again (E and J
  still work), R is the one go-faster key, and F (eat) was taken out, then kept when this was merged into `main`.
- 6 Dec: `interiors` branch: the Biology-Psychology Building, doors on every quest building, interiors for ESJ,
  Stamp, the Y and Centreville Hall, the Clark Hall quest moved to ESJ, Van Munching's ground floor and the Xfinity
  sign fixed.
- 6 Dec: `beach-quests` merged: Find La Plata Beach, beach volleyball (sophomore and junior), Pool Day and swimming
  for stamina.
- 6 Dec: `quests-more` merged into `main` with Kerry's building work; Flyer Gauntlet start fix.
- Batches 1–5 (on `quests-more`): stamina and snacks, quests back from `main` (football, jetpack, rides, fillers),
  Waitlist Warrior, 8 AM Survival and the bonus-quest system, Finals Shrine, Snow Day Rumor, Senior Year Panic, Flyer
  Gauntlet, Dining Hall Heist, 3 AM Fire Alarm (now 1 AM), Laundry Hostage.
- Inika's quest system: one day per semester, luck and rolls, the bag, multi-step quests, the Huey, the Shuttle-UM, the
  tour, Henson, the trivia final.
- Kerry on `main`: building redesign, the five-tier fountain, unlimited-fuel jetpack with the 52 m/s boom, E to ride and
  dismount, the Heritage stair, sidewalks, crossings, benches and racks.
- Earlier: McKeldin interior; landmarks and animations (sundial, nose rub, students, traffic, seasons, squirrels,
  Purple Line, steam, raids); riding rework; crashes and ragdolls.

## 12. Tuning numbers in one place
All quest numbers live in `src/quests.js` with a comment above each:
`WAITLIST`, `AM8`, `SHRINE`, `SNOW`, `PANIC`, `GAUNTLET`, `HEIST`, `FIRE`, `LAUNDRY`, `BEACH`, `VOLLEY`, `POOL`,
`RETAKE`. Luck and the clock are in `game.js` (`LUCK`, `CLOCK`, `SHIELD_OFFERINGS`, `FIGHT_EVERY`).

## 13. Playtest results
In the in-app browser on High, driven by `window.sim` and real key presses. No long free play with mouse-look.

- **Works:** boots clean with no console errors; tests and build pass; every quest in section 7 completed at least once,
  including the fail paths (8 AM late, gauntlet reset, heist caught, fire alarm went back inside / wandered off / late,
  volleyball loss and forfeit, Pool Day closing); the fountain splash in each tier; the fuel bar hidden; no interaction
  spot inside a solid.
- **Beach quests (6 Dec):** the archway completes only from the courtyard side on foot. Volleyball: a bot with a 0.45 s
  reaction wins the sophomore game 5–1; against the club team a bot that reacts within 0.8 s rarely misses, at 1.0 s it
  misses most balls. Pool Day: in through the bathhouse, 50 m in about 35 s, offered on
  7 of 10 rolls.
- **Not tested lately:** hitting a car; a full 8-semester run to graduation since the merges; the leaderboard POST.

## 14. What is broken, unclear, or needs deciding

### 14.1 Known bugs and rough edges

| # | Where | Problem |
| --- | --- | --- |
| 1 | Shuttle-UM | The Stamp stop sits at the road point nearest the building's centroid. Xfinity has no stop any more. |
| 2 | E prompt | A pickup near a door can catch the first E press instead of the building. |
| 3 | Saves | Loading a saved campus tour quest refreshes its e-scooter hint to show E. |
| 4 | Fire alarm | Fixed: it is the 1 AM Fire Alarm now and only rings between 12:30 and 1 AM. |
| 5 | Heist | Fixed on `interiors`: the heist is inside The Y now. |
| 6 | Laundry | Fixed on `interiors`: the clothes are in Centreville's laundry room; only the sock is outside. |
| 7 | Meter | Ice cream and the bonus quests share one meter; two at once overwrite each other. |
| 8 | Huey | The rumor says "a yellow Huey" but the model is black. |
| 9 | Shuttle-UM | Fixed: it no longer crawls behind people. You still get off only at a stop (by design). |
| 10 | Volleyball | Always the west court, assuming the net runs east–west (true in the spec). A reload mid-game restarts the game. |
| 11 | Pool Day | The map star is worked out from the bathhouse's east wall rather than the archway spec. |
| 12 | Seasons | A forced season shows its stand-in month whatever the semester ("Freshman Fall" with "Jan"). |
| 13 | Crossword | The Iribe clue says "curvy glass building"; check it still fits Kerry's Iribe. |
| 14 | The Y | Fixed on `interiors`: E at the Y's south door walks you into the dining room. |
| 15 | Podiums | Teleporting (debug) onto a raised portico lands you under it; walking up the steps is fine. Stamp, Xfinity. |
| 16 | Interiors | The player is lit by the sun, so at night they look dark in a bright room (same in McKeldin). |

### 14.2 Design questions
- **Shuttle wait:** the loop takes about 8 minutes, so missing the bus can cost most of a semester. Shorter loop, a
  second bus, or the bus on the map?
- **Volleyball difficulty:** tuned with a bot. Check with real mouse-look play whether the club team is fair.
- **Crash consequences:** crashes cost only time. Should they cost more?
- **The first thief chase:** it can get far ahead while the intro toasts play. A shorter head start?

### 14.3 Missing or to-do
- **Branches:** delete the merged branches (section 0).
- **Interiors:** McKeldin's first floor, Stamp, the Y, ESJ and Centreville Hall, one floor each. Every other building has a door only.
- **Missing buildings to confirm:** Gossett Basketball Performance Center, Astronomy Lecture Hall, Paint Branch Building, Arboretum Outreach Center, Stanley Bobb Baseball building, Indoor Practice Facility.
- **Buildings:** 167 without a spec; the per-zone render check in `docs/buildings/PROGRESS.md` is unfinished.
- **Leaderboard:** no server and no shared board.
- **Hosting:** not decided. `dist/` is ready for any static host.
- **Tooling:** add `"test": "node tools/test.mjs"` to `package.json`; run `npm run check` once.
- **Accuracy:** confirm the Circle of Failure location, the Looney's building, the Purple Line work zones.
- **Polish:** say on the page that phones aren't supported; the README's quest summary is short.
