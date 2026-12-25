# Hosting: umdsimulator.pages.dev

The game is a static site (`dist/`, built by `npm run build`) on **Cloudflare Pages**. The `/api/*` routes are
**Pages Functions** (`functions/api/[[path]].js` → `server/api.js`) over a **D1** database (`migrations/`).
Players sign in with **Google**, pick a unique username, and each semester they pass posts to the global leaderboard.
Multiplayer lobbies are **Durable Objects** in a second Worker, `umdsim-rooms` (`wrangler.rooms.toml`), that the API
reaches through its `ROOMS` binding. How lobbies work: [MULTIPLAYER.md](MULTIPLAYER.md).

```
browser ──► umdsimulator.pages.dev ──► dist/ (the game)
                                  └──► /api/* ──► server/api.js ──► D1 "umdsim"
                                                   ├──► Google sign-in
                                                   └──► env.ROOMS ──► Worker "umdsim-rooms" ──► one Room DO per lobby code
                                                                                         (writes results to D1)
```

## API

| Route | What it does |
|---|---|
| `GET /api/me` | who's signed in (`user: null` if nobody) |
| `GET /api/auth/google` → `/api/auth/callback` | Google sign-in, sets the `sid` session cookie |
| `POST /api/auth/logout` | sign out |
| `POST /api/me/username` `{username}` | pick or change a username (3–20 of `A-Z a-z 0-9 _ -`, unique ignoring case, once a day) |
| `POST /api/me/look` `{look}` | save the character look |
| `POST /api/runs/start` `{slot}` | a one-use ticket when a semester starts (slot 0 = Freshman Fall … 7 = Senior Spring) |
| `POST /api/runs/finish` `{ticket, time}` | post a semester time; keeps each player's best |
| `GET /api/board?slot=N` | top 10 for a semester, plus your own place |
| `GET /api/users/:name` | a player's profile |
| `POST /api/rooms` `{semMin, sems}` | make a lobby; returns its 5-character `code` |
| `GET /api/rooms/:code` | does the lobby exist: phase, settings, players online |
| `GET /api/rooms/:code/ws` | the lobby's WebSocket (the API passes who you are to the room) |
| `GET /api/mpboard?by=best\|wins\|points` | the multiplayer board: top 10, plus your own place |

Message formats and the lobby rules: [MULTIPLAYER.md](MULTIPLAYER.md).

Light anti-cheat: a time needs a ticket from that semester's start, each ticket posts once, and times under
`MIN_TIME` (30 s) or posted under `MIN_REAL` (20 s) after the ticket are refused (`server/api.js`).

## One-time setup (account owner)

### 1. Cloudflare
```sh
npx wrangler login
npx wrangler d1 create umdsim          # copy the database_id it prints into wrangler.toml
npm run db:remote                      # creates the tables (every file in migrations/)
npx wrangler pages project create umdsimulator --production-branch main
npx wrangler deploy -c wrangler.rooms.toml   # the multiplayer Worker (creates its Durable Object class)
```
The rooms Worker shares the D1 `database_id` with `wrangler.toml`; copy it into `wrangler.rooms.toml` too.
An account that has only ever used Pages has no `workers.dev` subdomain yet, and Cloudflare refuses the first Worker
upload until it has one ("You need a workers.dev subdomain", code 10063), even though `umdsim-rooms` never uses it
(`workers_dev = false`). Open **Workers & Pages** in the dashboard once (pick any subdomain if it asks), then deploy.
Invite teammates: Cloudflare dashboard → Manage account → Members.

### 2. Google sign-in
In [Google Cloud Console](https://console.cloud.google.com/):
1. Create a project, e.g. "UMD Simulator".
2. **Google Auth Platform → Branding**: app name "UMD Simulator" and a support email.
3. **Audience**: External, then **Publish app**. While it's in "Testing", only listed test users can sign in.
   The app asks only for `openid email`, so Google doesn't need to review it.
4. **Clients → Create client → Web application**. Authorized redirect URIs:
   - `https://umdsimulator.pages.dev/api/auth/callback`
   - `http://localhost:8788/api/auth/callback` (local testing with real Google)
5. Put the **Client ID** in `wrangler.toml` under `[vars] GOOGLE_CLIENT_ID`, then store the secret:
   ```sh
   npx wrangler pages secret put GOOGLE_CLIENT_SECRET --project-name umdsimulator
   ```

Sign-in only works on the URLs listed in step 4. Branch preview links (`<branch>.umdsimulator.pages.dev`) still
run the game, but Google sign-in won't work on them unless their callback URLs are added too.

### 3. Deploy
The rooms Worker goes first: the Pages project binds to it by name (`script_name = "umdsim-rooms"` in
`wrangler.toml`), so it has to exist before a Pages deploy that uses it.
```sh
npm run db:remote                            # new files in migrations/ (they only add tables)
npx wrangler deploy -c wrangler.rooms.toml   # umdsim-rooms: the lobbies
npm run deploy                               # builds dist/ and uploads it, with functions/, to umdsimulator.pages.dev
```

GitHub Actions (`.github/workflows/deploy.yml`) does the same on every push: `main` goes to production
(umdsimulator.pages.dev), `multiplayer` to a preview (multiplayer.umdsimulator.pages.dev). Tests run first. It needs
two repo secrets: `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`. The token needs these account permissions:

| Permission | For |
|---|---|
| Cloudflare Pages: Edit | the Pages deploy |
| D1: Edit | the migrations |
| Workers Scripts: Edit | the `umdsim-rooms` Worker and its Durable Objects |

Google sign-in works only on umdsimulator.pages.dev (and localhost), so on a preview players join as guests.

## Local development
```sh
cp .dev.vars.example .dev.vars   # DEV_LOGIN=1: sign in as anyone, no Google needed
npm run db:local                 # tables in a local D1 under .wrangler/
npm run dev                      # http://localhost:8788 (rebuild with npm run dev after code changes)
npm test                         # game, room and API checks (no browser)
```
For multiplayer, run the lobby Worker in a second terminal before `npm run dev`:
```sh
npx wrangler dev -c wrangler.rooms.toml   # http://127.0.0.1:8787 (no pages of its own)
```
The Pages dev server finds it by itself; its startup log shows `env.ROOMS (Room, defined in umdsim-rooms) … [connected]`.
Without it, the game plays solo as before. Two browser windows (one private) are two players.
`npm run serve` (the plain static server) still works. With no API there, the game falls back to guest names
and this computer's leaderboard.

## Private analytics

Open `/analytics` on Pages (`/analytics.html` locally). The page is a shell. The server checks access on
every `GET /api/analytics?days=1|7|30` and disables caching. Set the GitHub Actions secret
`ANALYTICS_GOOGLE_EMAIL` to the owner?s Google email and deploy main. The dashboard requires a
Google session for that email. An unset email disables access. To let more people in, set the secret
`ANALYTICS_EXTRA_EMAILS` to a comma-separated list of Google emails and deploy main again.

Migration 0006 starts a persistent page load counter. Each game document posts once to
/api/open, including reloads and background tabs. The historical estimate takes the larger
of recorded plays and retained visible visits per browser. Tab returns can inflate it and
older menu-only opens are unknown. The dashboard shows the two portions separately.

Migration 0007 adds player feedback. The pause menu accepts reports with an optional
gameplay JPEG. The Player feedback section on `/analytics` lists reports in date order.
The same dashboard owner check applies to both the report list and the screenshot links.

Migration 0008 adds the spot to each report: where the player stood, what they rode, the room they were in, the
campus time, and the camera's direction, tilt and field of view (`src/spot.js`). The dashboard shows it with a link,
`/?spot=...`, that opens the game on the same spot with the same view. Nothing done there is saved or scored.

Migration 0005 adds the activity log. The browser posts to `/api/activity` when the page becomes visible,
when active play starts or stops, every 30 seconds while visible, and on hide or exit. Each continuous
foreground interval is a visit. A returning player played during multiple visits. Menu-only visitors never
entered gameplay in the selected window. Time counts foreground gameplay, including time standing still.
The server uses arrival times and estimates missing departures at the last heartbeat after 90 seconds.
If a browser reports a single account in the window, guest activity on that browser is grouped with it.
Visitor counts are estimates. Multiple browsers, shared devices and automated traffic can skew them.

The dashboard shows rolling periods and the latest 100 visits or play intervals. Expired rows are cleared
in batches on new visits. No historical visits or durations are synthesized from the lifetime /api/players
counter. The old counter included lobby joins. New clients count the first gameplay per page load.
Watch Pages request and D1 usage as traffic grows. Each continuously visible tab sends about 120
heartbeats an hour, and the dashboard reads the selected period every 30 seconds while visible.

## Admin: remove a score or a player
```sh
npx wrangler d1 execute umdsim --remote --command "SELECT u.username, s.slot, s.best FROM scores s JOIN users u ON u.id = s.user_id ORDER BY s.slot, s.best LIMIT 50"
npx wrangler d1 execute umdsim --remote --command "DELETE FROM scores WHERE user_id = (SELECT id FROM users WHERE username = 'someone')"
npx wrangler d1 execute umdsim --remote --command "DELETE FROM users WHERE username = 'someone'"   # with their scores and sessions
```

## Multiplayer rooms
Each lobby is a Durable Object (`Room`, `server/rooms-worker.js`) in the Worker `umdsim-rooms`, named by its code. It
holds the players' WebSockets and the lobby's state, and deletes itself 6 hours after the last player leaves. It has
no public URL (`workers_dev = false`): the API checks the `sid` session and hands each socket to the right room with
who the player is. Finished games write to the `mp_games`, `mp_results` and `mp_stats` tables
(`migrations/0002_multiplayer.sql`), for signed-in players only. Design, message formats and costs:
[MULTIPLAYER.md](MULTIPLAYER.md).

See the multiplayer board, or remove a player's multiplayer results:
```sh
npx wrangler d1 execute umdsim --remote --command "SELECT u.username, s.games, s.wins, s.points, s.best FROM mp_stats s JOIN users u ON u.id = s.user_id ORDER BY s.best DESC LIMIT 20"
npx wrangler d1 execute umdsim --remote --command "DELETE FROM mp_stats WHERE user_id = (SELECT id FROM users WHERE username = 'someone')"
```
Live lobbies show up in the Cloudflare dashboard under Workers & Pages → umdsim-rooms → Durable Objects.
