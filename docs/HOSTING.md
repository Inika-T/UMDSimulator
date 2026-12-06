# Hosting: umdsimulator.pages.dev

The game is a static site (`dist/`, built by `npm run build`) on **Cloudflare Pages**. The `/api/*` routes are
**Pages Functions** (`functions/api/[[path]].js` → `server/api.js`) over a **D1** database (`migrations/`).
Players sign in with **Google**, pick a unique username, and each semester they pass posts to the global leaderboard.

```
browser ──► umdsimulator.pages.dev ──► dist/ (the game)
                                  └──► /api/* ──► server/api.js ──► D1 "umdsim"
                                                   └──► Google sign-in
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

Light anti-cheat: a time needs a ticket from that semester's start, each ticket posts once, and times under
`MIN_TIME` (30 s) or posted under `MIN_REAL` (20 s) after the ticket are refused (`server/api.js`).

## One-time setup (account owner)

### 1. Cloudflare
```sh
npx wrangler login
npx wrangler d1 create umdsim          # copy the database_id it prints into wrangler.toml
npm run db:remote                      # creates the tables
npx wrangler pages project create umdsimulator --production-branch main
```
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
```sh
npm run deploy        # builds dist/ and uploads it, along with functions/, to umdsimulator.pages.dev
```
Automatic deploys on every push to `main` are an option too, but Cloudflare's GitHub app has to be installed by the
repo's owner (ayushj15234). Until then, `npm run deploy` from any teammate's machine works.

## Local development
```sh
cp .dev.vars.example .dev.vars   # DEV_LOGIN=1: sign in as anyone, no Google needed
npm run db:local                 # tables in a local D1 under .wrangler/
npm run dev                      # http://localhost:8788 (rebuild with npm run dev after code changes)
npm test                         # game checks + API checks (no browser)
```
`npm run serve` (the plain static server) still works. With no API there, the game falls back to guest names
and this computer's leaderboard.

## Admin: remove a score or a player
```sh
npx wrangler d1 execute umdsim --remote --command "SELECT u.username, s.slot, s.best FROM scores s JOIN users u ON u.id = s.user_id ORDER BY s.slot, s.best LIMIT 50"
npx wrangler d1 execute umdsim --remote --command "DELETE FROM scores WHERE user_id = (SELECT id FROM users WHERE username = 'someone')"
npx wrangler d1 execute umdsim --remote --command "DELETE FROM users WHERE username = 'someone'"   # with their scores and sessions
```

## Later: multiplayer rooms
Rooms will be Durable Objects (one per room, holding the players' WebSockets) in a small separate Worker that the
Pages Functions bind to. Players are identified by the same `sid` session and username, and `users.look` is their avatar.
