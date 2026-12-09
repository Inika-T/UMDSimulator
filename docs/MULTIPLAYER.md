# Multiplayer: system design

UMD Simulator lobbies: up to 8 students on the same campus, in the same semester, racing for the same quests. This
page describes how it works, for building on it and for presenting it. The code is the source of truth:
`server/room.js` (the rules), `server/rooms-worker.js` (the Durable Object), `server/api.js` (the way in),
`server/mpdb.js` (the leaderboard tables), `src/mp/` (the game's side).

## What a lobby is

Decisions from Kerry (6 Dec 2026):

- **One shared semester.** Everyone in a lobby is in the same semester, with the same quest board and one clock, so
  the time of day is the same for all (a midnight fountain dip works together). The lobby moves on together when the
  clock runs out or the board is cleared.
- **Three kinds of quest.**
  - **Race:** the first player to finish claims it; everyone else's progress is cancelled ("Alex beat you by 0.4 s").
    Kinds: tour, henson, waitlist, beach, thief, turtle, huey, turf, heist.
  - **Everyone:** all players can finish it; the first three get a bonus.
  - **Team:** the lobby shares progress (Rub all 7 Testudos counts every player's rubs).
- **Points** decide the winner (table below). A live scoreboard in the game, a results screen at the end, and a global
  multiplayer board in D1. The solo per-semester time boards are unchanged.
- **Identity.** Guests join with a typed name. Players signed in with Google use their username, and their results go
  on the global board. Guests appear on the lobby's own board only.
- **Interactions.** Text chat; bumps and knockdowns (players are solid, and a fast hit on a bike, scooter or board
  ragdolls the other player); giving an item to someone next to you. Bikes and e-scooters are shared: one rider each,
  and where they're left is where everyone sees them.
- **Lobby flow.** The host creates a lobby and gets a 5-character code. A waiting room shows the players and the host's
  settings; the host presses Start. Players can still drop in mid-game, and a reload puts you back with your points.

The game's side (`src/mp/session.js`, `src/mp/ui.js`):

- **Play** or **Continue** opens a menu: join with a code, start a new lobby (with its settings), or play solo (your
  local run, untouched by lobby games). Without the online server (the plain `npm run serve`), Play goes straight to solo.
- While you're in a lobby the address is `?join=CODE`: that's the invite link, and a reload puts you straight back in.
  Opening someone's link fills in the code and joins at once if the game knows your name.
- The waiting room shows the code (with a *Copy invite link* button), the players and the host's settings: semester
  length 3, 6 or 12 real minutes and 1, 2, 4 or 8 semesters (default 6 min × 2). You can walk around campus while you
  wait; Esc brings the lobby menu back (the host starts the game from there).
- Start: everyone lines up on McKeldin Mall, a 3-2-1 countdown, then the shared clock runs.
- In play: **Enter** to chat (a bubble over your head and a chat log), hold **Tab** for the scoreboard and the board's
  race status, **G** gives your snack (or the oldest thing in your bag) to the player next to you. The quest list marks
  each quest RACE, EVERYONE or TEAM, says who's ahead in a race, and strikes out races someone else won. Other players
  are on the minimap and the big map in their colour. Esc opens the lobby menu; the campus doesn't pause.
- At the end: the standings; the host can press *Play again* (same lobby, back to the waiting room).

## Architecture

```mermaid
flowchart LR
  subgraph B["Browser: the three.js game"]
    G["src/mp/net.js · remotes.js · session"]
  end
  subgraph P["Cloudflare Pages: umdsimulator"]
    S["static game (dist/)"]
    F["Pages Function /api/*<br/>server/api.js"]
  end
  subgraph W["Worker umdsim-rooms<br/>server/rooms-worker.js"]
    R1["Room DO · TERP4"]
    R2["Room DO · K7Q2M"]
  end
  D[("D1 umdsim<br/>users · sessions · scores<br/>mp_games · mp_results · mp_stats")]
  O["Google OAuth"]
  G -- "HTTPS" --> S
  G -- "REST /api/*" --> F
  G -- "WebSocket /api/rooms/:code/ws" --> F
  F -- "ROOMS binding<br/>idFromName(code)" --> R1
  F -- "ROOMS binding" --> R2
  F -- "SQL" --> D
  F <-- "sign-in" --> O
  R1 -- "results, once per game" --> D
```

```
 browser (game) ──HTTPS──► umdsimulator.pages.dev ──► dist/ (static game)
        │                          │
        │ REST + WebSocket         └──► /api/*  (Pages Function, server/api.js) ──► D1 "umdsim"
        └─────────────────────────────────►  │                                        ▲
                                             │ env.ROOMS.idFromName(code)             │ results, once per game
                                             ▼                                        │
                                Worker "umdsim-rooms" (no public URL)                 │
                                ├─ Room DO "TERP4"  ── players' WebSockets, state ────┘
                                ├─ Room DO "K7Q2M"
                                └─ ...one per lobby code
```

- **Pages** serves the game and runs `/api/*` as a Pages Function (`functions/api/[[path]].js` → `server/api.js`).
- **One Durable Object per lobby**, named by its code, in the separate Worker `umdsim-rooms` (Pages can bind to a
  Durable Object but can't define one). It has no public URL (`workers_dev = false`); the API is the only way in.
- **D1** holds accounts and sessions (as before) and the multiplayer results.

### Creating and joining

```mermaid
sequenceDiagram
  participant A as Host's game
  participant API as /api (Pages Function)
  participant DO as Room DO (code)
  participant B as Friend's game
  A->>API: POST /api/rooms {semMin, sems}
  API->>DO: idFromName(random code) → POST /init
  DO-->>API: 200 (or 409 if the code is live: try another)
  API-->>A: 201 {code}
  A->>API: GET /api/rooms/CODE/ws (Upgrade: websocket, sid cookie)
  API->>API: session cookie → user (D1); Origin check
  API->>DO: /ws + X-Umd-Uid, X-Umd-Name (only the API sets these)
  DO-->>A: 101 Switching Protocols
  A->>DO: hello {v, pid, name, look}
  DO-->>A: welcome {you, players, board, clock, bikes, chat…}
  B->>API: GET /api/rooms/CODE (does it exist? full?)
  B->>DO: (same upgrade) hello
  DO-->>A: join {p}
  DO-->>B: welcome
```

## API routes

All JSON. Errors are `{error, message}` with a matching status. Writes from another origin are refused (403).

| Route | Request | Response |
|---|---|---|
| `GET /api/me` | | `{user, google, dev, rooms}`; `rooms` is true when lobbies are available |
| `GET /api/auth/google` → `/api/auth/callback` | | Google sign-in; sets the `sid` cookie |
| `POST /api/auth/logout` | | `{ok}` |
| `POST /api/me/username` | `{username}` | `{user}` (3–20 of `A-Z a-z 0-9 _ -`, unique, once a day) |
| `POST /api/me/look` | `{look}` | `{ok}` |
| `POST /api/runs/start` | `{slot}` | `{ticket, slot}` (solo boards) |
| `POST /api/runs/finish` | `{ticket, time}` | `{slot, time, best, improved, rank}` |
| `GET /api/board?slot=N` | | `{slot, rows, me, total}` (solo, per semester) |
| `GET /api/users/:name` | | profile |
| **`POST /api/rooms`** | `{semMin?, sems?}` | `201 {code}`. Bad settings fall back to 6 min × 2. `401 signed_out` for guests, `429 too_many` / `open_lobbies` over the [limits](#limits), `503 no_rooms` without the binding |
| **`GET /api/rooms/:code`** | | `{exists, code, phase, sem, settings: {semMin, sems}, online, max, host}`; `404 no_room`. Codes are case-insensitive |
| **`GET /api/rooms/:code/ws`** | `Upgrade: websocket` | `101` and the socket. `426` without the upgrade, `403` from another origin, `404` if the lobby doesn't exist |
| **`GET /api/mpboard?by=best\|wins\|points`** | | `{by, rows: [{rank, username, games, wins, points, best, at, me}], me, total}`. Top 10 plus your own row |

Lobby codes are 5 characters from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (no I, O, 0 or 1).

## WebSocket protocol

JSON text frames. Version `MP_VERSION = 2` (`src/mp/rules.js`; 2 added punch, kiss and carry); a client on another
version is told to reload.

### Position frames

Each client streams its own state 15 times a second while it moves (3 a second when idle) as a compact array, and the
room relays it to everyone else with the sender's number inserted:

```
client → room:  ['s', t, x, y, z, facing, mode, speed, lean, push, heat, flags]            (12 values)
                ['s', t, x, y, z, facing, mode, speed, lean, push, heat, flags, qx, qy, qz, qw, cy, phase]  (ragdolling)
room → others:  ['s', n, t, x, y, z, ...]
```

- `t`: the sender's estimate of the server clock (ms). The room clamps it to [now − 2 s, now + 0.2 s].
- `mode`: index into `['walk', 'scooter', 'bike', 'skate', 'jetpack']`.
- `flags`: bits `GROUND 1, THRUST 2, BOOM 4, BUS 8, RAG 16, WATER 32, CARRIED 64`.
- The ragdoll tail is the body's quaternion, its height and the phase (0 flying, 1 lying, 2 getting up).
- A frame is about 80 bytes. The room drops any frame that isn't 12 or 18 finite numbers, is longer than 400
  characters, or puts you more than 6 km from the origin.

### Client → room

| Type | Fields | Who / when | Effect |
|---|---|---|---|
| `hello` | `v, pid, name, look` | first message | joins (or rejoins) the lobby; answered with `welcome` |
| `ping` | `c` (client clock) | any time | `pong {c, s}` |
| `settings` | `semMin, sems` | host, waiting room | `settings` to all |
| `start` | | host, waiting room | first semester begins after a 3.5 s countdown (not the host: an `err` `start` says who is; already playing: a fresh `welcome`) |
| `again` | | host, results | back to the waiting room; points reset; a fresh `welcome` to each |
| `leave` | | any | closes the socket (in the waiting room you're also taken off the list) |
| `quest` | `qid, sem` | play | claims a race quest or finishes an everyone quest |
| `prog` | `qid, sem, step` | play | your step on a multi-step race quest, shown to rivals |
| `team` | `qid, sem, add: [names]` | play | adds pieces to a team quest (statue names for Rub all 7) |
| `bonus` | `qid, sem` | play | a personal quest done (bonus `e-…`, curse `c-…`, the squirrel chase `f-chase`) |
| `curse` | `sem, kind: near\|mid` | play | the Circle of Failure penalty, once per kind per semester |
| `ride` | `id` (`bike:12`), `x, z, ry` | any | take a bike or e-scooter (its parked spot sent the first time) |
| `park` | `id, x, z, ry` | the rider | leave it there |
| `chat` | `text` | any | up to 140 characters, 5 lines per 10 s |
| `give` | `to, item, gid, label?` | within 6 m | offers an item to a player |
| `giftAck` | `gid, ok` | the receiver | accepted, or bag full |
| `hit` | `to, vx, vy, vz` | within 5 m | knocks the other player down |
| `offer` | `ti, kind` | any | a Testudo offering everyone sees |
| `tour` | `x, z` | any | you scattered the campus tour; everyone sees it fly |
| `act` | `a: punch\|kiss, to` | within 6 m; 400 / 800 ms apart | relayed to everyone else as `act` |
| `carry` | `to` | within 6 m; neither of you carrying or carried, on the bus or knocked down | `carry` to everyone (or `carry {ok: false, why}` to you) |
| `drop` | `how, vx?, vy?, vz?` | the carrier or the passenger | `drop` to everyone. `how`: `drop`, `throw` (carrier only, with a velocity), `jump`, `door`, `bus`, `rag` |

### Room → client

| Type | Fields | When |
|---|---|---|
| `welcome` | `v, you, code, host, phase, settings, sem, semStart, semLen, epoch, seed, board, players, veh, offerings, chat, states, results, now, carry` | after `hello`, after `again`, after a `sync`, and after a `start` that came too late |
| `pong` | `c, s` | answer to `ping` |
| `join` / `left` | `p, back, host` / `n, host, gone` | someone joined, came back, or left (`host` is the current host's number) |
| `settings` | `settings` | the host changed them |
| `sem` | `sem, semStart, semLen, board, now` | a semester begins (`semStart` is after the countdown or break) |
| `semEnd` | `sem, early, name, standings` | a semester ended (`early`: the board was cleared) |
| `results` | `results: {gameId, at, sems, standings}` | the game is over |
| `quest` | `qid, type, n, place?, at` | someone claimed a race quest, or finished an everyone quest |
| `claim` | `qid, ok: false, why, by?, late?` | to you only: your quest didn't count. `why`: `taken` (with `by` and `late` in ms), `stale`, `early`, `unknown`, `fast` |
| `prog` | `qid, n, step` | a rival's step on a race quest |
| `team` | `qid, have, need, n, done` | a team quest moved |
| `pts` | `n, pts, d, why, qid?, place?` | someone's points changed (`d`: by how much) |
| `veh` | `id, by, x?, z?, ry?` | a bike or e-scooter was taken (`by`) or parked (`by: null` and where) |
| `ride` | `id, ok: false, by` | to you only: someone else is on it |
| `chat` | `n, name, text, at` | a chat line |
| `gift` / `giveResult` | `gid, from, name, item, label?` / `gid, ok, to?, why?` | an offered item / the answer (`why`: `far`, `gone`, `full`, `left`, `bad`) |
| `hit` | `from, vx, vy, vz` | you were knocked down |
| `offer` / `tour` | `n, ti, kind` / `n, x, z` | another player's offering / tour crash |
| `act` | `a, from, to` | someone punched or kissed someone |
| `carry` / `drop` | `by, n` / `by, n, how, vx?, vy?, vz?` | `n` is now on `by`'s head / off it (`how: left` when either one left) |
| `err` | `code, message` | `version`, `bad`, `full`, `slow`, `start` |

Close codes: `4000` old version, `4001` the same player opened another tab, `4002` bad hello, `4003` lobby full,
`4005` idle for 15 minutes, `4006` too many messages. The client doesn't reconnect after any of these.
The client doesn't reconnect after these; after any other drop it retries with backoff (0.8 s doubling to 8 s).

## Player interactions

Just for fun: no points, nothing changes hands but a gift (`src/mp/acts.js`). Face another player within 3.5 m and the
keys show under their name: **X** punch (a stagger; three inside 5 s knock them down), **K** kiss (hearts and a blush
everyone sees), **Z** pick up (instant), **G** give. A passenger sits on the carrier's head, drawn from the carrier's
head on every screen, so it holds on while they walk, ride or fly the jetpack. The carrier has **Z** drop and **X**
throw (a ragdoll); the passenger has **Space** to jump off. The passenger comes off at a door, on the bus, when the
carrier is knocked down, or when either of them leaves; nobody bumps into their own passenger.

## Who decides what

- **Movement is the player's own.** Your game moves you locally, with no round trip, so controls feel exactly like solo
  play. The room only relays and sanity-checks positions.
- **Anything two players can want at once is the room's.** A race claim, a parked bike, a gift. A Durable Object
  handles one message at a time, so two claims sent in the same instant are ordered by arrival; the first wins and the
  second gets `claim {why: 'taken', late: 400}`. No locks, no transactions.
- **The clock is the room's.** Each game estimates the server clock NTP-style: a burst of pings when it connects, then
  one every 2.5 s; of the last 10, the round trip with the lowest latency gives the offset, eased in so nothing jumps.
  The semester runs from `semStart` for `semLen`; every game computes the same time of day from it.
- **Other players are drawn 110 ms in the past** (`src/mp/remotes.js`), between two real states, so what you see is
  where they actually were, smoothly, at 15 updates a second. If a packet is late, the last motion is carried on for
  up to 250 ms, then held. A jump over 25 m between two states is a teleport and snaps.
- **Shared world without traffic.** The Shuttle-UM, the campus tour and game-day goals run off the lobby's world clock
  (`epoch`) and seed, so every game shows the same bus, tour and goals without sending them. The bus replays its
  route in fixed 1/30 s steps up to the shared time (one lap is 480 s; a full replay costs about 2 ms), the tour's place
  on its loop is speed × time, and each second of a game has one goal roll from a hash of (seed, field, second). A
  tour crash is the one thing sent: everyone sees the group scatter.
  Students, cars and squirrels stay local: they don't affect anyone else.

## Quest rules

Each semester the room deals the board (`dealBoard` in `src/mp/rules.js`): 3 quests in Fall, 4 in Spring, from that
year's pool, no repeats within a game, at least one race and at most two (so there's always something everyone can
still finish). Starred quests (`star: true` in `src/quests.js`, the most fun ones) are dealt first, then the other new
quests, and fillers only when nothing else is left (`dealOrder`, shared with the solo deal). In the last semester of a game of 4 or more, the UMD trivia final is on the board.

- **Race.** Alice and Sam both start "Find La Plata Beach". Sam reaches the archway first: the room awards Sam 300
  points and tells everyone. Alice's game closes the quest ("Sam got there first") and cleans up its pieces. If Alice
  finished 0.4 s after Sam, before Sam's news arrived, the room answers her claim with `late: 400`: "Sam beat you by 0.4 s".
  Rivals see each other's step on multi-step races (`prog`).
- **Everyone.** Each player finishes their own copy. Finishing order adds a bonus: 1st +100, 2nd +50, 3rd +25 (half for
  the easy filler quests).
- **Team.** Every player's contribution counts once. For Rub all 7 Testudos, each new statue anyone rubs adds to the
  lobby's set (+20 to whoever added it), and at 7 everyone online gets 150.
- **Personal quests** stay personal: bonus quests (8 AM Survival, Pool Day, the Finals Shrine…), Circle of Failure
  curse quests, the squirrel chase. They're worth points but never block the lobby.
- **The semester ends** when the clock runs out, or early when every board quest is resolved (race claimed, team done,
  everyone-quest finished by every player online), which gives everyone online +100.
- **Guards:** nothing counts until 2 s after a semester starts (`MIN_CLAIM`); one player's board claims must be at least
  0.8 s apart (`QUEST_GAP`); claims for another semester are `stale`.

### Points

| Event | Points |
|---|---|
| Win a race quest | 300 |
| Finish an everyone quest | 100 (+100 / +50 / +25 for 1st / 2nd / 3rd) |
| Finish an easy (filler) everyone quest | 50 (+50 / +25 / +10) |
| Team quest completes | 150 to every player online |
| Add a new piece to a team quest | 20 |
| Personal bonus quest, or the squirrel chase | 75 |
| Clear a Circle of Failure curse quest | 50 |
| Step in its middle | −150 |
| The lobby clears the board before the clock runs out | 100 to every player online |

Standings: most points; on a tie, whoever reached their score first; then who joined first.

## Persistence

- **Room state** (players and points, board, claims, bikes, offerings, the last 30 chat lines) lives in the Durable
  Object's storage under one key and is written on every change. Position frames are memory only.
- **Hibernatable WebSockets.** An idle lobby is evicted from memory without dropping anyone. Each socket carries an
  attachment (`{n, ident, act}`), so when the object wakes it re-attaches sockets to players. `act` is when the player
  was last active (for the idle kick), refreshed at most every 30 s, so it costs no storage writes.
- **Alarms** fire at the end of the semester (the clock also advances on any message), for idle warnings and kicks, and
  when an empty room's lifetime runs out (see [Limits](#limits)): the room deletes itself and the code can be used again.
- **Results** go to D1 once per game, from the Durable Object, for signed-in players only
  (`migrations/0002_multiplayer.sql`, `server/mpdb.js`):
  - `mp_games`: one row per game, keyed `CODE-startTime`.
  - `mp_results`: each signed-in player's points, place and quests in that game.
  - `mp_stats`: running totals per player (games, wins, total points, best game).

  All in one D1 batch (a transaction) that starts with the `mp_games` insert, so a second write of the same game fails
  on its key and changes nothing. A win counts only in a game with 2 or more players.

## Security and fair play

- **Identity.** The API reads the `sid` session cookie and passes `X-Umd-Uid` / `X-Umd-Name` to the room. It builds a
  new request with only those headers, so a client can't send its own. Signed-in players get the id `u:<account>`.
  Guests send a random id (`g:` and 8–40 letters or digits) kept in their browser; it only lets them back into their
  own seat.
- **Origin check** on the WebSocket upgrade: another site can't open a socket with your cookie.
- **Validation and limits:** messages up to 2 KB, position frames up to 400 characters; names cleaned to 20
  characters; chat 140 characters, 5 lines per 10 s; gifts within 6 m and hits within 5 m (by the last reported
  positions); a hitter waits 0.8 s and a victim is safe for 2.5 s; tour crashes 3 s apart; up to 12 personal quests per
  player per semester, each once; the Circle penalty once per kind per semester.
- **Known limit:** movement and quest completion are reported by the player's own game. A modified client could teleport
  or claim a quest it didn't do; the guards above slow that down but don't stop it. Stopping it would take the room
  re-running each player's movement and quest checks, which is more than a lobby game for friends needs.

## Limits

So that one person or script can't use up the free plan's daily allowance (which would stop multiplayer and the API for
everyone until 00:00 UTC). All in code, no Cloudflare WAF rules (those need a custom domain).

| Limit | Where | Constants |
|---|---|---|
| **Idle kick.** A player who does nothing for 15 minutes is disconnected (close code `4005`), with a "Still there?" warning a minute before (`{t: 'idle', at}`; `at: 0` takes it down). Activity: moving more than 5 cm, a change of mode or flags, any handled message except `ping` and `sync`. Riding the shuttle doesn't count. Each player on their own; if a kick leaves a mid-game lobby with nobody in it, the game ends and its results are saved. A hidden tab sends no frames, so it's kicked too | `server/room.js` | `IDLE_KICK` 15 min, `IDLE_WARN` 60 s |
| **Empty-lobby lifetimes** (`lifeFor`). A lobby nobody ever joined: 5 min. Empty in the waiting room or results: 10 min. Empty mid-game: 30 min, so dropped players can come back (the semester clock keeps running). A game that ends while empty gets its 10 minutes from the end | `server/room.js` | `LIFE_UNUSED`, `LIFE_LOBBY`, `LIFE_PLAY` |
| **Flood limit.** Every message on a socket, state frames included, before the hello too: a token bucket of 80, refilled at 40 a second. Over it, the socket is closed (`4006`). A normal game sends about 15 frames a second plus a few more. The chat limit (5 lines in 10 s) is separate | `server/room.js` | `FLOOD_BURST`, `FLOOD_RATE` |
| **Sign in to create.** Only accounts create lobbies (`401 signed_out`); guests still join with a code. A signed-in account without a username can host | `server/api.js`, `src/mp/ui.js` | |
| **Per account:** 5 lobbies in 10 minutes (`429 too_many`), and 2 open at once (`429 open_lobbies`, naming them). Kept in D1 `room_creates` (`migrations/0003_room_limits.sql`): account, code and time, deleted after a day | `server/api.js` | `CREATE_BURST`, `CREATE_WINDOW`, `OPEN_LOBBIES` |

To try the idle kick locally, lower `IDLE_KICK` to about a minute (and put it back before committing).

## Scale and cost

- Each lobby is its own Durable Object, so lobbies don't share anything and scale out on their own. One object handles
  a lobby of 8 easily: at 15 frames a second each, that's 120 frames in and 840 out per second.
- Bandwidth per player: about 80 bytes × 15 Hz up (1.2 KB/s) and 7 × that down (8.4 KB/s) in a full lobby.
- **Workers free plan** (Cloudflare's published limits at the time of writing; check before relying on them):
  Durable Objects get 100,000 requests a day, and incoming WebSocket messages count 20 to a request.
  - A full lobby of 8 moving players: 120 frames/s ÷ 20 = 6 requests/s, 21,600 an hour, so about 4.5 hours of play
    a day.
  - A demo lobby of 4: about 9 hours a day. Players standing still send 3 frames a second, not 15.
  - Duration: an active object is billed at 128 MB, so an hour of play is 0.125 GB × 3,600 s = 450 GB-s, against
    13,000 GB-s a day free (about 28 lobby-hours).
- **Workers Paid** ($5 a month) includes 1 million requests and 400,000 GB-s a month, then pay as you go: plenty of
  headroom for a hackathon.
- Every `/api` call and every socket upgrade also counts as a Workers request (100,000 a day free).

## Running it locally

```sh
npm install
cp .dev.vars.example .dev.vars                    # DEV_LOGIN=1: sign in as anyone, no Google needed
npm run db:local                                  # both migrations into the local D1 (.wrangler/)
npm run rooms                                     # terminal 1: the lobby Worker on :8787
npm run dev                                       # terminal 2: build + Pages on http://localhost:8788
```

Pages finds the local `umdsim-rooms` session on its own (its startup log shows `env.ROOMS … [connected]`). Open two
browser windows on http://localhost:8788 (a private window counts as another player), or connect bot clients: Node 22+
has a built-in `WebSocket`, so a bot is `new WebSocket('ws://127.0.0.1:8788/api/rooms/CODE/ws')` and a `hello`.

## Testing

| Command | What it covers |
|---|---|
| `node tools/roomtest.mjs` | The room's rules with a fake clock and fake sockets: joining, rejoin, host hand-off, full lobbies, the clock, the deal, race / everyone / team quests, points, bikes, chat limits, gifts, hits, punch / kiss / carry, results written once, idle warnings and kicks, lobby lifetimes, the flood limit, garbage input |
| `node tools/sessiontest.mjs` | Real game sessions (`src/mp/session.js` and `src/game.js`) against the real room in Node, over fake sockets with a fake clock and DOM: Start and the quest board on every player, a refused or lost Start, a board that drifts, unknown quests, and punch / kiss / carry between two players |
| `node tools/apitest.mjs` | The API on a real SQLite database: lobby creation and codes, sign-in to create, per-account limits, the socket hand-off and its identity headers, cross-site refusal, the multiplayer board and its idempotent writes |
| `node tools/clocktest.mjs` | The shared world: two shuttles, tours and game-day goal schedules at very different frame rates end up identical |
| `npm test` | All of the above plus the game's own checks |
| `npm run test:mp` | `tools/mptest.mjs`: the real game in a browser plus scripted bot players over real WebSockets, through the local Pages API and Durable Object. Lobby flow, clock sync, position accuracy (with injected jitter and packet loss), bikes, race and everyone quests, gifts, knockdowns, chat, drop and rejoin, reload, leave, and the frame cost of 7 other players. Needs both dev servers and Playwright (`PLAYWRIGHT_DIR` or `npm i -D playwright`) |

### Measured

`tools/mptest.mjs` on a Windows laptop with Intel integrated graphics, local servers (6 Dec 2026):

| What | Result |
|---|---|
| Clock sync (two players' view of the room's clock) | within 20–30 ms (only shifts the 110 ms display delay) |
| Where another player is drawn vs where they really were, walking 4 m/s | 0.2 cm median, 0.4 cm worst |
| Same, on a bike at 15 m/s in a curve | 0.6 cm median, 1.1 cm worst |
| Same, with 0–80 ms jitter and 10% of updates lost | 0.6–0.7 cm median, 3.3–3.6 cm at the 95th percentile, 10–15 cm worst |
| A second real game, joined mid-semester through the invite link | same board and clock; the shuttle within 0.6 m (it moves between the two reads) and the tour within 7 cm |
| Solo play, `main` vs this branch (3 runs each, same machine) | time to the title screen 3.4–3.8 s on both; frame time and memory the same within noise |
| Frame cost of 7 other players riding around you | +0.1 to +0.6 ms a frame (about 18.5 ms on this laptop), 24 more draw calls |
| Extra download for multiplayer | about 40 KB of script (1,350 → 1,390 KB); no new assets |

Over the internet, on the Cloudflare preview (https://multiplayer.umdsimulator.pages.dev), from the same laptop:

| What | Result |
|---|---|
| Round trip to the lobby's Durable Object | 19.5 ms median, 24 ms at the 90th percentile |
| One player's position reaching another (player → room → player) | 18.5 ms median, 20.5 ms at the 90th percentile, 31 ms worst |
| Joining a lobby (socket open to welcome) | 110–150 ms |
| Making a new lobby (its Durable Object starts) | about 0.6 s |
| Two players claiming the same race at the same instant | exactly one winner; the other is told "taken, by 5 ms" |
| `npm run test:mp -- --base https://multiplayer.umdsimulator.pages.dev` | all 22 checks pass, with the same drawn-position accuracy as locally (0.4 cm walking, 1 cm on a bike) |
