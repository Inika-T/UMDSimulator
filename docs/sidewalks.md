# Sidewalks and roads: what changed and what to check

Every painted sidewalk is now a raised, light gray slab like the ones on McKeldin Mall, and the roads sit slightly below
the lawn behind a curb. This work is on the `sidewalks` branch. Nothing has been deployed.

To look at a spot listed here, open the browser console in the game and run `sim.teleport(x, z)`.

## What changed

- **Sidewalks** stand 14 cm above the lawn. They follow the slope of the ground, and turn into steps with side walls where
  the map has stairs and the ground drops at least 40 cm.
- **Roads and parking lots** sit 10 cm below the lawn, with curbs, rounded corners and smoother curves. Their routes are
  the same as before.
- **Crossings** have a ramp at each curb. Where a sidewalk crosses a driveway, it carries on across it at road level.
- **Brick** stays where the photos show brick, and meets the gray slabs at the same height.
- **Doors** get a walk leading to them where there was none and there was room for one.
- **People and cars** use the new layout: people's routes follow the new slabs, and cars follow the same roads, now lower.

## Big changes you might notice

- Some wide "sidewalks" in the map were really turn lanes and drives. They are asphalt now, including the turn lanes
  where Stadium Drive meets University Boulevard.
- Pairs of sidewalks that ran side by side, almost touching, are now one sidewalk.
- Sidewalks that the road covered now run along that road's curb.
- Paint Branch Trail is 3.2 m wide. It was much wider.
- Memorial Chapel has wide brick steps down to Regents Drive, as in the photos.
- Walks that ended at the old parking lot near (250, -85) are gone, and so are the zigzag paths in the trees near
  (-555, -669).

## Where the map and the photos disagree

The game's map is newer than the aerial photos, so I kept the map's version here:

- the new building at (350, -430)
- the Purple Line junction near (150, -185)
- no street at (310, -463)

## Please check these

I wasn't sure about these spots, mostly because trees or shadows hide the ground in the photos.

| Where | What to check |
|---|---|
| (-262, 225), (-347, 350), (-409, 250) | Width of the sidewalk |
| (-368, -895) | A piece of walk I removed |
| (-677, -897) | A walk hidden by trees |
| (-700, -548) | Layout of the courtyard |
| (-1095, -645) | The clubhouse drive |
| (-812, -175) | Brick beside the entrance |
| (700, -466) | Paving in front of the building |
| (-805, -321) | A dirt path, drawn as a sidewalk |
| (-905, -45) | The garden walks |
| (-580, -145) | The sidewalk on the north side of Campus Drive |

## Changing a sidewalk

Sidewalks are built ahead of time from the map plus a list of corrections, then saved to `data/walks.json.gz`.

1. Add a correction to `tools/walks/edits/00-own.json`. The most useful kinds are `add` (a line of points and a width),
   `cut` (remove a walk between two points), `clear` (remove everything inside an outline) and `area` (pave an outline).
2. Run `node tools/walks.mjs` to rebuild.
3. Run `node tools/walkstest.mjs` to check the result.

Run step 2 again after changing roads, buildings or the terrain, or the sidewalks won't match them.
