# UMD Simulator

**Play it now: [umdsimulator.pages.dev](https://umdsimulator.pages.dev)**

An unofficial, walkable 3D University of Maryland, College Park, in the browser. The campus is 1:1, built from OpenStreetMap buildings and real elevation data. It is made for new students: the quests walk you round the places you will actually use.

Walk or ride the campus, rub Testudo's nose, find all seven Testudo statues, jump in the McKeldin fountain, and catch a football and a soccer game. Each semester you get 3 to 4 quests that change with your year. Graduate on time, in 8 semesters. Stay away from the middle of the Circle of Failure.

Play alone, or make a lobby and play with up to 7 friends on the same campus, racing for the same quests.

## Run it

Requires Node 18+ and a desktop browser with WebGL 2, a keyboard and a mouse. Phones and tablets are not supported.

```sh
npm install
npm run serve      # http://localhost:5173/
```

The baked map data is checked in under `data/`, so you don't need to bake before playing.

| Script | What it does |
| --- | --- |
| `npm run serve` | Dev server (no build step; ES modules + import map) |
| `npm run bake` | Re-download OSM + terrain and rebuild `data/` (cached in `tools/cache/`) |
| `npm run build` | Bundle + minify into `dist/` with hashed file names, ready for any static host |
| `npm run check` | Headless boot check of `dist/` (uses Playwright; run `npx playwright install chromium` once) |
| `npm test` | Game, multiplayer room and API checks (no browser; Node 22+ for its built-in SQLite) |
| `npm run dev` | Build, then the site and its `/api` on http://localhost:8788 (Cloudflare Pages locally; setup in [docs/HOSTING.md](docs/HOSTING.md)) |

For multiplayer locally, run the lobby Worker next to `npm run dev`: `npm run rooms`.

## Controls

| Key | Action |
| --- | --- |
| WASD | Move. S brakes on a skateboard, e-scooter or bike |
| Mouse | Look (click the game to capture the mouse, Esc to release) |
| Hold R | Go faster: sprint on foot, push a skateboard, pedal a bike, throttle an e-scooter, boom forward with the jetpack |
| Space | Jump / jetpack thrust |
| E | Use the nearby action, such as entering a building or fighting a squirrel. In open space, ride or pick up your skateboard. On a bike or e-scooter, get off. |
| 1 2 3 4 5 | Walk, skateboard, e-scooter, bike, jetpack. 3 and 4 need a parked one next to you; the key of the mode you're in puts you back on foot |
| O | Leave an offering at Testudo (your snack first, else your oldest item) |
| F | Eat your snack (or food from your bag) before a squirrel gets it |
| T | Refresh Testudo while you're on a waitlist (Waitlist Warrior: mash it) |
| Q | Quest list |
| M | Campus map |
| B | Return to campus (only when you have gone past the edge of the map; the button on screen does the same) |
| J | Jetpack on / off (it comes off by itself when you land) |
| I | Show the current ride's controls again |
| Enter | In a lobby: chat |
| Tab (hold) | In a lobby: the scoreboard |
| G | In a lobby: give your snack (or the oldest thing in your bag) to the nearest player |
| L | In a lobby: the waiting room and its settings (frees the mouse); once the game is on, the lobby menu |

Shift also sprints.

## What is on campus

- **Seasons.** The look follows the semester: fall semesters run August to December (green, then fall colour, then snow), spring semesters January to May (snow, then cherry blossoms). The clock shows the month.
- **Students.** Up to about 150 near you on the real footpaths: walking, sitting, on their phones, talking. They stay off the roads when they stop, wait for a moving bus and hurry out of its lane. Their clothes change with the season.
- **Traffic.** About 26 cars on 11 named campus roads. They keep right and stop for you and for students.
- **Shuttle-UM.** Three buses run a loop between Stamp and the Iribe Center, about a minute apart. Board with E while one waits at a stop, and get off at the next stop. They are on the map. There is a campus legend about getting hit by one.
- **Bikes and e-scooters.** Parked at the bike racks all over campus. They are on the map.
- **Squirrels.** They forage, stare, steal your snack, raid your offerings at Testudo and sometimes block your way. They leave you alone indoors.
- **Crashes.** Hit a student, a car, a pole, a tree or a bench at speed and you ragdoll. It only costs time.
- **Purple Line.** Tracks along Campus Drive with wires, two stations and three fenced work zones.
- **Doors and interiors.** Quest buildings have real doors, and you can walk into most of them: Stamp, The Y (its main door is at the top of the big stair from Stadium Drive), South Campus Dining, 251 North, Iribe, ESJ, Clark Hall, Van Munching, The Clarice, Hornbake, Mitchell, Eppley (pool, fitness centre, court and bouldering wall), Xfinity Center, Terrapin's Turf, Centreville Hall (your dorm) and the first floor of McKeldin. The rooms are laid out from each building's real floor plan or photos.
- **Downtown College Park.** Route 1 between Lehigh Road and Hartwick Road has today's shops and restaurants (from OpenStreetMap), each with its own sign, awning and glass front: the College Park Shopping Center, Raising Cane's, Marathon Deli, QU Japan, Blaze Pizza, R.J. Bentley's and more. Terrapin's Turf opens onto Knox Road.
- **Friends.** James and Leeann at Terrapin's Turf, Samarth at the soccer field, Thomas by the baseball field, Alan outside Iribe, Lily out front of Eppley, Colin out front of Stamp. They wave when you walk up.
- **Sound and music.** Everything is generated in the browser (no audio files): footsteps for each surface, wheels, a jetpack engine, wind at speed, birds and crickets, a fountain, the bus, doors, squirrels, quest and lobby sounds, and calm background music that follows the time of day. Sound and music each switch on or off on the title screen, with volume sliders in Settings. See `docs/sound.md`.

## Settings

| Setting | What it does |
| --- | --- |
| Quality | Auto lowers resolution when frames are slow, or pick a preset |
| Crowds | Off, Few, Normal or Busy. Changes students, cars and squirrels |
| Season | Semester (follows the calendar) or a fixed Fall, Winter, Spring or Summer look. The clock keeps the real month either way |
| Time of day | Runs (8 AM to 2 AM over the semester) or Hold morning. Quests that need a time of day can't be done while it is held |
| Mouse | Sensitivity, invert, field of view |

## Quests

Each semester deals 3 to 4 quests from your year's pool, and bonus quests can show up on top. No quest comes back in a later year, and the bonus quests take turns: each one can come up in at most two of the eight semesters.

| Year | Examples |
| --- | --- |
| Freshman | Crash a campus tour, the Circle dare, a football game, First Look Fair on the Mall, Laundry Hostage, find La Plata Beach, catch the Shuttle-UM, Waitlist Warrior, the cookie heist at The Y, the Diamondback crossword |
| Sophomore | Catch a squirrel thief, the Homecoming game, a soccer game, Maryland Dairy ice cream run, the Flyer Gauntlet, late-night 251 North, Fraternity Row |
| Junior | Pickup volleyball at La Plata Beach, the library crawl, work out at Eppley, career fair at Xfinity, group project at ESJ, case competition at Van Munching, rehearsal at The Clarice |
| Senior | Rub all 7 Testudos, the helicopter rumor, fight the biggest squirrel, the fountain at midnight, fly the jetpack over McKeldin, Fishbowl Friday with James and Leeann, 21 at Cornerstone, last call on Route 1, the UMD trivia final |
| Bonus | 8 AM Survival, Finals Shrine, Snow Day Rumor, 1 AM Fire Alarm, Pool Day at Eppley, late-night Chipotle run, Senior Year Panic |
| Circle of Failure | See your advisor at Iribe, retake the exam, replace your lost ID at Mitchell |

The full list, with every rule and number, is in [docs/game-overview.md](docs/game-overview.md).

## Multiplayer

Press **Play** (or **Continue**), then **Create a lobby** to get a 5-character code, or **Join** with a friend's code
(a link with `?join=CODE` does the same). Up to 8 players share one semester, one clock and one quest board, and
see each other move, ride and crash in real time. Bikes and e-scooters are shared: whoever gets there first rides it,
and it stays where they leave it.

- **Race quests:** the first to finish gets 300 points; the quest closes for everyone else.
- **Everyone quests:** all can finish; the first three get a bonus.
- **Team quests:** the lobby works on it together (every player's Testudo rubs count).
- The host picks the semester length and how many semesters, and presses Start. Friends can join late; a reload puts
  you back with your points.
- Join as a guest with a name, or sign in with Google to put your results on the global multiplayer board.

How it works (architecture, API, protocol, costs): [docs/MULTIPLAYER.md](docs/MULTIPLAYER.md).

## Game rules

- A semester lasts 12 minutes of play. Finish all its quests in time to pass it; run out of time and you repeat it, which pushes graduation back a semester. Graduating on time means 8 semesters.
- Quests are dealt by year (freshman to senior). See the table above.
- **Circle of Failure** (south of South Campus Dining): come within 14 m and you get an extra quest and obstacles. Step on the middle and you need one more semester to graduate, plus a curse quest. Make 3 offerings in a semester and Testudo shields you from that once.
- **One day per semester:** the clock runs from 8 AM to 2 AM over the semester's 12 minutes. With *Hold morning* on, quests that need a time of day can't be done.
- **Luck and rolls:** some quests roll the dice (🎲). Each luck point adds 3% (max 10 luck, +30%). The first 3 nose rubs each semester give +1 luck each (rubs are shared by all seven statues). After 10 rubs, Testudo is overstimulated. Only 1 luck carries into the next semester. Each of Testudo's blessings (max 2, one per offering) adds 5%, and a failed roll spends one for a reroll. Rolls cap at 95%.
- **Bag:** you carry up to 4 items. Pick them up near quest spots (E), at the McKeldin free shelf, Footnotes Café (which also gives you a coffee boost) and the Diamondback rack. An offering at Testudo (O) uses up your oldest item.
- **Leaderboard:** one board per semester (Freshman Fall to Senior Spring). Every time you pass finals, that semester's time is saved in this browser under your name, and, if you're signed in with Google, on the global board online. Multiplayer games have their own global board (best game, wins, total points).

## Project layout

```
index.html        page + HUD markup
src/              game (three.js, plain ES modules); src/mp/ is its multiplayer side
src/react/        the React parts of the interface (JSX): see "React" below
server/           the API (api.js), the lobby rules (room.js) and the lobby Worker (rooms-worker.js)
functions/        Cloudflare Pages Function that routes /api/* to server/api.js
migrations/       D1 tables
data/             baked map: world.json.gz, terrain.bin.gz, manifest.json
tools/            bake, dev server, build, check, tests
vendor/           three.js r170 (MIT); vendor/react/ is React 18 built for the dev server (tools/vendor-react.mjs)
DESIGN.md         look, palette, bounds, rules
```

### React

The 3D campus is three.js. The popups and the quest list are React 18 components in `src/react/`:

| File | What it is |
| --- | --- |
| `Controls.jsx`, `Settings.jsx`, `Customize.jsx`, `Quiz.jsx` | The Controls, Settings, "Your student" and trivia-final popups |
| `QuestList.jsx` | The quest list in the HUD, with a `QuestItem` per quest |
| `parts.jsx` | Shared controls: `Segmented`, `Slider`, `Swatches`, `Row` (props in, events out) |
| `hooks.js` | Custom hooks: `useStore` (`useSyncExternalStore`), `useField` (`useState`), `useKey` (`useEffect`) |
| `store.js` | A small observable store: the game loop writes the quest list to it, `QuestList` reads it |
| `mount.jsx` | The only place the rest of the game touches React (`createRoot`) |

The dev server turns `.jsx` into JavaScript as each file is requested, and `npm run build` bundles React from
`node_modules` with esbuild, so there is still no separate dev build step.

## Credits

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the Open Database License (ODbL). The files in `data/` are a derived database and are also under the ODbL.
- Elevation: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) on AWS (Mapzen), from USGS 3DEP.
- [three.js](https://threejs.org/) (MIT).

This is a fan project. It is not affiliated with, endorsed by or sponsored by the University of Maryland. Building names and locations are taken from OpenStreetMap.

Code: MIT, see [LICENSE](LICENSE).
