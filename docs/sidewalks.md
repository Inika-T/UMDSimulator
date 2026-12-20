# Sidewalks and roads: what changed and what to check

Every painted sidewalk is now a raised, light gray slab like the ones on McKeldin Mall, and the roads sit slightly below
the lawn behind a curb. This work is on the `sidewalks` branch. Nothing has been deployed.

To look at a spot listed here, open the browser console in the game and run `sim.teleport(x, z)`.

## What changed

- **Sidewalks** stand 14 cm above the lawn. They follow the slope of the ground, and turn into steps with side walls where
  the map has stairs and the ground drops at least 40 cm.
- **Roads and parking lots** sit 10 cm below the lawn, with curbs, rounded corners and smoother curves. Their routes are
  based on the map, with the exceptions below. Parking lots have wheel stops.
- **Crossings** have a ramp at each curb. The slab keeps its width as it slopes down. Asphalt continues across
  driveways and unmarked crossings. Only zebra crossings have stripes. Steps stop at the road, and walks are cut
  back at parking lots.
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
- The dead-end drive between the Teamhouse and Stadium Drive is now a wide walk, with a connection to the door.
- At [ESJ](buildings/r3/dossiers/476961971.md), face east from `(-52, -125)`. The main entrance moved 12 m
  right so its last pier meets the terrace railing. The doors under the gable and by the café work too.
  The upper doors lead to the first floor; the doors under the terrace lead to the ground floor.
- Filled the two grass squares by the east Mall ramp at (144, 55) and (144, 59). A faint one-pixel seam can still
  show beside the ramp at some angles.
- Students' shoes now follow their shins when walking and sitting. Check both a bench and a chair.
- Walks that ended at the old parking lot near (250, -85) are gone, and so are the zigzag paths in the trees near
  (-555, -669).

## Where the map and the photos disagree

The game's map is newer than the aerial photos, so I kept the map's version here:

- the new building at (350, -430)
- the Purple Line junction near (150, -185)
- no street at (310, -463)
- the Samuel Riggs building near (-612, -368)

I left out proposed walks and lots that would run through newer buildings, and kept the newer Purple Line layout
where the photos show older pavement. The last rebuild added 125 short walks to doors. It still flagged 24 doors
where it couldn't find a clear route to a sidewalk. Some of those may already open onto paved areas.

DeepSeek's free quota ran out during the photo audit. The remaining reviews used Sonnet.

## Opening the game

- The title menu opens over a still of the Mall while the game builds the campus. Settings and customization
  work during loading. Pressing Play early queues the start and shows progress. The live flyover fades in
  once the nearby ground is ready. Regenerate the picture with `node tools/title.mjs` after large Mall changes.
- The HTML starts the three map downloads immediately. The production build gives each file a name based on its
  contents, so returning players can reuse unchanged downloads. The first visit still downloads the whole map.
- The game builds terrain, buildings, trees and props in steps so the browser gets time to respond to input.
  It prepares shaders and ground textures during construction and draws the spawn area before handing over control.
- Distant roads and paths are painted on the ground. Within 450 m, the game builds the raised slabs and road
  surfaces in 256 m squares, nearest first. Curbs, slab edges and wheel stops appear within 220 m. The normal
  budget is 4 ms per frame. Teleporting can cost more because the ground at your feet needs to be ready immediately.
- Rooms and stadium crowds wait until needed. The fair and Flyer Gauntlet draw students in groups that share
  clothing and body shapes. The first footstep checks 4,096 nearby ground samples instead of 4,194,304.

### Local checks

Three fresh Chromium launches per build, 1280 × 800, Intel integrated graphics, files served locally.
The menu time measures when the buttons are enabled. Campus ready means the first 3D frame has run and the
game can accept Play. The test then entered a name, dismissed the intro, walked for six seconds and checked
that the run had started. These are medians; the machine's load varied considerably between tests.

| Measure | Before | After |
|---|---:|---:|
| Menu enabled | 26.85 s | 0.85 s |
| Campus ready | 27.09 s | 14.14 s |
| Geometry objects reported by the renderer after walking | 1,814 | 895 |

Campus ready ranged from 9.65 to 26.76 s in the new build. Walking still had occasional slow frames
(183–317 ms for the longest frame in each run). In eight fixed views with pedestrians and traffic off,
draw calls fell 20–29% and triangles fell 8–21%. On the Mall that was 417 to 308 calls and 1.47 to
1.25 million triangles. The static test server returned 404s for the optional online API.

To report a remaining problem, use **Pause → Submit feedback**. The private dashboard can reopen the location,
camera angle, ride, room and time of day. Visiting a report leaves your saved run and leaderboard alone.
Apply `0008_feedback_spot.sql` before deploying the feedback change.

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
   Use `zebra` to mark a crossing seen in a photo and `flat` to keep an area bare asphalt.
2. Run `node tools/walks.mjs` to rebuild.
3. Run `node tools/walkstest.mjs` to check the result.

Run step 2 again after changing roads, buildings or the terrain, or the sidewalks won't match them.
