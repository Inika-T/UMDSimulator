# UMD Simulator

An unofficial, walkable 3D University of Maryland, College Park, in the browser. The campus is 1:1, built from OpenStreetMap buildings and real elevation data, set on a warm mid-fall morning.

Walk or ride the campus, rub Testudo's nose, find all seven Testudo statues, jump in the McKeldin fountain, and catch a football and a soccer game. Each semester you get 3 to 4 quests that change with your year. Graduate on time, in 8 semesters. Stay away from the middle of the Circle of Failure.

Play alone, or make a lobby and play with up to 7 friends on the same campus, racing for the same quests.

## Run it

Requires Node 18+ and a desktop browser with WebGL 2.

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
| `npm run check` | Headless boot check of `dist/` (needs `npm i -D playwright && npx playwright install chromium`) |
| `npm test` | Game, multiplayer room and API checks (no browser; Node 22+ for its built-in SQLite) |
| `npm run dev` | Build, then the site and its `/api` on http://localhost:8788 (Cloudflare Pages locally; setup in [docs/HOSTING.md](docs/HOSTING.md)) |

For multiplayer locally, run the lobby Worker next to `npm run dev`: `npm run rooms`.

## Controls

| Key | Action |
| --- | --- |
| WASD | Move |
| Mouse | Look (click the game to capture the mouse, Esc to release) |
| Shift | Sprint / boost |
| Space | Jump / jetpack thrust |
| Hold R | Huss while moving on foot, keep pushing a skateboard, pedal a bike, or throttle an e-scooter. With the jetpack, hold R to repeat the forward boom. Release to stop boosting. A tap gives one push, pedal stroke, or boom. |
| S | Skateboard, e-scooter or bike: brake |
| E | Interact: rub Testudo's nose, enter buildings, pick things up, ride the nearest bike or e-scooter (or get off). With nothing nearby, ride your skateboard |
| O | Leave an offering at Testudo (your snack first, else your oldest item) |
| F | Eat your snack (or food from your bag): stamina back |
| T | Refresh Testudo while you're on a waitlist (Waitlist Warrior: mash it) |
| Q | Quest list |
| M | Campus map |
| J | Jetpack on / off (it comes off by itself when you land) |
| I | Show the current ride's controls again |
| Enter | In a lobby: chat |
| Tab (hold) | In a lobby: the scoreboard |
| G | In a lobby: give your snack (or the oldest thing in your bag) to the nearest player |
| L | In a lobby: the waiting room and its settings (frees the mouse); once the game is on, the lobby menu |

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
- Quests are dealt by year (freshman to senior): visiting landmarks, riding distances, finding statues, flying over McKeldin, the fountain, game days.
- **Circle of Failure** (south of South Campus Dining): come within 14 m and you get an extra quest and obstacles. Step on the middle and you need one more semester to graduate, plus a curse quest. Make 3 offerings in a semester and Testudo shields you from that once.
- **One day per semester:** the clock runs from 8 AM to 2 AM over the semester's 12 minutes. With *Hold morning* on, quests that need a time of day can't be done.
- **Luck and rolls:** some quests roll the dice (🎲). Each luck point adds 3% (max 10 luck, +30%). The first 3 nose rubs each semester give +1 luck each (rubs are shared by all seven statues). After 10 rubs, Testudo is overstimulated. Only 1 luck carries into the next semester. Each of Testudo's blessings (max 2, one per offering) adds 5%, and a failed roll spends one for a reroll. Rolls cap at 95%.
- **Stamina:** sprinting (Shift) and R use it up; walking or standing refills it, a snack (F) gives 35 back, and swimming in the Eppley outdoor pool refills it fast (20 a second). Run it to 0 and you're winded: no sprint or R until it recovers.
- **Bag:** you carry up to 4 items. Pick them up near quest spots (E), at the McKeldin free shelf, Footnotes Café (which also gives you a coffee boost) and the Diamondback rack. An offering at Testudo (O) uses up your oldest item.
- **Leaderboard:** one board per semester (Freshman Fall to Senior Spring). Every time you pass finals, that semester's time is saved in this browser under your name, and, if you're signed in with Google, on the global board online. Multiplayer games have their own global board (best game, wins, total points).

## Project layout

```
index.html        page + HUD markup
src/              game (three.js, plain ES modules); src/mp/ is its multiplayer side
server/           the API (api.js), the lobby rules (room.js) and the lobby Worker (rooms-worker.js)
functions/        Cloudflare Pages Function that routes /api/* to server/api.js
migrations/       D1 tables
data/             baked map: world.json.gz, terrain.bin.gz, manifest.json
tools/            bake, dev server, build, check, tests
vendor/           three.js r170 (MIT)
DESIGN.md         look, palette, bounds, rules
```

## Credits

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the Open Database License (ODbL). The files in `data/` are a derived database and are also under the ODbL.
- Elevation: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) on AWS (Mapzen), from USGS 3DEP.
- [three.js](https://threejs.org/) (MIT).

This is a fan project. It is not affiliated with, endorsed by or sponsored by the University of Maryland. Building names and locations are taken from OpenStreetMap.

Code: MIT, see [LICENSE](LICENSE).
