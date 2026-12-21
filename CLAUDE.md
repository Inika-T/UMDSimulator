# Notes from Kerry

**Do not merge `sidewalks` into `main`.** Kerry reported excessive lag with the loading and spawn changes
after `f19330f`. Keep this work on `sidewalks` unless Kerry explicitly lifts the hold.

For the Round 3 building loop on `buildings`, read the resume note and dispatch rules in
[`docs/buildings/ROUND3.md`](docs/buildings/ROUND3.md) before assigning work, including after a usage reset.

To any AI agent (or person) merging a branch into `main`: these are notes from Kerry. Follow them when resolving
conflicts.

## Prioritize Kerry's fountain and jetpack design

When your branch conflicts with `main`, keep `main`'s version of these and adapt your code to it.

### McKeldin Mall fountain (`src/landmarks.js`, `src/game.js`)
- The fountain is the real five-tier ODK cascade: five level granite basins stepping down the Mall's slope with
  tiled weirs, waterfall sheets and granite piers, a hedge planter at the uphill end, and darker tiled-basin water.
  Keep this design. Do not replace it with a single sloped pool.
- `lm.fountain` keeps `cx, cz, lx, lz, len, wid, jets` and adds `tiers` and `tierAt(u)`. The splash check in
  `game.js` uses the basin you're over: `f.tierAt(u)` and `t.waterY`. If your code calls `lm.fountain.waterAt(x, z)`,
  switch it to `tierAt` (or add a small `waterAt` wrapper around `tierAt`), but keep the tiered fountain.
- Benches, lamps and students are kept out of the fountain and its planter (`src/props.js`, `src/main.js`).
- The animation in `main.js` is a gentle shimmer of the falls (`j.scale.y = 1 + 0.06 * Math.sin(...)`), not the old
  jet bobbing.

### Jetpack (`src/player.js`, `src/ui.js`)
- Unlimited fuel: thrust and the R boom use no fuel, and the fuel bar is hidden.
- The R boom launches you at 52 m/s (twice the old 26), with the same decay and 0.5 s cooldown.
- J toggles the jetpack, landing switches back to walking, and C does nothing.
- UI tip text must not mention fuel refilling ("Unlimited fuel. Land and you are back on foot, or press J to take it
  off."). If your branch edits the tips (for example adding "E next to a parked one hops on"), combine your wording
  with this, don't revert it.

## Git history was rewritten (2026-12-08)

Inika rewrote the history on GitHub to edit some old commit messages. The code in every commit is unchanged, but every
commit hash is new, on `main` and on every branch. A clone made before then still has the old history and will look
diverged from `origin`.

If you're an AI agent helping a teammate sync, follow these steps and don't improvise:

1. **Never `git pull`, merge or push from an old-history copy.** That brings the old commits back onto GitHub.
2. To check whether a copy is on the old history, run `git fetch origin`. If `git merge-base --is-ancestor main
   origin/main` fails, or `git status` says `main` has diverged, it's the old history.
3. Save local work first:
   - Uncommitted changes: `git stash`.
   - Commits not on GitHub: for each branch, `git cherry -v origin/main <branch>` lists them with `+`. It compares
     patches, so the rewritten commits don't show up. If any `+` lines show, keep them on a backup branch
     (`git branch backup-<branch> <branch>`) and tell the teammate.
4. Reset: `git checkout main && git reset --hard origin/main`. For each other local branch that also exists on
   `origin`, run `git branch -f <branch> origin/<branch>`. Branches that are only local and already merged can be
   deleted.
5. Put saved work back: `git cherry-pick` the `+` commits from the backup branch onto the new branch, then
   `git stash pop`.
6. Tell the teammate what was reset, what was saved, and where it is. Delete backup branches only once they say so.

Re-cloning the repo also works if there is no local work to keep.

## Iribe Center
Kerry is happy with the Iribe Center as it is. Don't redesign it.

## Also on main from Kerry
Building redesign (`src/bldg/`, `docs/buildings/`), regraded Heritage stair (`src/grades.js`), merged sidewalks and
zebra crossings (`src/paths.js`, `src/terrain.js`), path-aligned benches and racks (`src/props.js`), E to ride and
dismount. Keep these when merging.
