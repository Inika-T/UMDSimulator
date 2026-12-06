# Notes from Kerry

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

## Iribe Center
Kerry is happy with the Iribe Center as it is. Don't redesign it.

## Also on main from Kerry
Building redesign (`src/bldg/`, `docs/buildings/`), regraded Heritage stair (`src/grades.js`), merged sidewalks and
zebra crossings (`src/paths.js`, `src/terrain.js`), path-aligned benches and racks (`src/props.js`), E to ride and
dismount. Keep these when merging.

## Transport keys 1 – 5 (always)
From Inika: the number keys are the transport options and must ALWAYS stay: 1 walk, 2 skateboard, 3 e-scooter, 4 bike
(next to a parked one), 5 jetpack; the key of the mode you're in puts you back on foot. They work alongside E (ride /
dismount) and J (jetpack), never instead of them. The modes bar shows 1 – 5, and the ride tips, controls screen,
README and `docs/game-overview.md` list them. Do not remove them when merging or refactoring (`src/main.js`, `src/ui.js`).
