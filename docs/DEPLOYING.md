# Deploying UMD Simulator

The live game is **https://umdsimulator.pages.dev**.

## The normal way: merge into `main`

**Anything merged into `main` goes live by itself** in about 2–3 minutes.

1. Work on your own branch, push it, and open a pull request.
2. Merge the pull request into `main`.
3. On GitHub, open the **Actions** tab. A **Deploy** run starts:
   - ✅ green: it's live. Reload umdsimulator.pages.dev.
   - ❌ red: nothing changed on the site. Click the run to see which step failed (usually **Tests**). Fix it and
     push again.

So **don't merge into `main` unless you want it on the live site.** That matters most during the demo.

To redeploy without a code change (say, after a hiccup): **Actions → Deploy → Run workflow**.

## Testing before you merge

On your laptop, in the project folder:

```sh
npm install                      # first time only
cp .dev.vars.example .dev.vars   # first time only
npm run db:local                 # first time, and after anyone adds a migration
npm run dev                      # open http://localhost:8788
```

"Sign in" there asks for a test name instead of using Google. After you change code, stop `npm run dev` with Ctrl+C and
start it again.

Also run `npm test` before you push. A failing test blocks the deploy.

## Deploying from your laptop (only if you need to)

This puts **whatever is on your laptop right now** on the live site, even if it isn't committed, so prefer merging.

1. Get invited to the Cloudflare account (ask Inika) and accept the email.
2. Once: `npx wrangler login`, then click **Allow** in the browser.
3. `npm run deploy`

## Changing the database

Never edit `migrations/0001_init.sql`. Add a new file such as `migrations/0002_add_friends.sql` with the SQL change.
The deploy applies new migration files to the live database before the site goes up.

## Never commit

- `.dev.vars`
- the Google client secret, or any Cloudflare token

`.dev.vars` is already git-ignored. The Google Client ID and database ID in `wrangler.toml` are fine to commit.

## Something's wrong on the live site

- **The game loads but sign-in fails:** use `umdsimulator.pages.dev`, not a `xxxx.umdsimulator.pages.dev` link.
  Google only allows the main address.
- **A bad deploy:** in the Cloudflare dashboard, open **Workers & Pages → umdsimulator → Deployments**, find the last
  good one, then **⋯ → Rollback to this deployment**. The rollback is instant.
- **A cheated or broken score:** see "Admin" in [HOSTING.md](HOSTING.md).
