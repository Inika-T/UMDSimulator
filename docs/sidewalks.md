# Sidewalks and roads: what changed and what to check

> [!WARNING]
> **Do not merge `sidewalks` into `main`.** Kerry reported excessive lag with the title screen, loading
> counter and spawn changes (`d6ee217`, `4126450`, `c546db2`). The cause is still unknown.
> The December 20 merge below covers the earlier work through `f19330f` on `main`.

Every painted sidewalk is now a raised, light gray slab like the ones on McKeldin Mall, and the roads sit slightly below
the lawn behind a curb. This work was done on the `sidewalks` branch and merged into `main` on December 20, 2026. The
merge itself was not deployed. The next push to `main`, or a manual run of the Deploy workflow, puts it on the live site.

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

- The game sets up graphics for the campus and student portrait behind a still of the Mall. The menu opens
  when the ground textures are ready, or after 1.5 seconds if the map is slow and graphics are set up.
  Settings and customization work during loading. Start Game shows the percentage on press, before
  opening the audio device, even if the game asks for a name. It keeps your saved run.
- The estimate starts at 3%. The counter advances one point at a time, at most once per animation frame
  and at least 25 ms between changes, even when several jobs finish at once. In solo play the last 5%
  runs behind the black controls screen, including
  when you return to a saved run. The game waits for nearby ground and buildings and six frames in a
  row at 50 ms or less. After four seconds it finishes counting even on a slow device. The clock stays
  paused until you press Space or click the prompt.
- If you stay on the title screen, the live flyover fades in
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

`node tools/streamtest.mjs` samples the on-screen percentage each animation frame from the press to
100% and checks that new and saved runs stay paused at the controls. A 250 ms timer used to let audio
setup start before the browser drew the counter on busy machines. With the first frame deliberately
delayed by 400 ms, the guest prompt and percentage now get a frame before audio starts.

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

## Loading only what's near you

The second pass is in commits `be06028`, `c0fa8f5` and `8bcd08c`.

- **Buildings stream in by distance.** The production build saves every building's shape ahead of time in
  905 compressed files, one per 160 m square. The whole map is 9.27 MB. The game downloads the squares near
  you in a background thread (a Web Worker) and keeps them in the browser's storage for the next visit. If a
  download fails, or on the source server, the game builds that square itself, a little each frame.
- **Collisions don't stream.** Walls, roofs, doors and stairs work everywhere from the start. Only the
  drawing is streamed. McKeldin's front is still built with its interior.
- **Detail drops with distance.** Everything is drawn within 220 m. Past that, parts smaller than 1 m are
  left out (they'd be under 5 pixels). Ordinary buildings past 400 m become plain boxes with painted
  windows, all in one draw call. Steeples and cupolas keep their detail as far out as before.
- **Loading looks ahead.** The game loads up to 4 seconds or 180 m ahead of where you're moving. That
  includes the bus and the jetpack. Teleports don't count.
- **Terrain** is built in the background thread while the buildings go up.
- **Auto quality** starts from the graphics card and memory. Intel UHD gets Low, other integrated graphics
  get Medium, and everything else gets High. Devices with 2 GB of memory or less get Low. Once loading has
  settled, it checks the typical frame rather than the average. Below 45 fps it drops a level, down to Low.
  If Low is still under 45 fps, it lowers the resolution in steps of 10%, to 60% at the least.
  The resolution comes back 5% at a time once the game runs smoothly. If it never had to drop, it tries one
  level higher after six smooth seconds, once.
- **Stalls removed.** Several steps were waiting for the graphics card to finish everything queued before
  them: copying ground tiles (1.3 s in the first six seconds of walking), reading a texture limit (about
  1 s) and checking each shader on its first draw. The first footstep no longer reads the ground map back
  on the page (0.2 to 0.6 s). Signs don't try several font sizes anymore, since each new size cost a font
  lookup. Sound waits for your first click.

### Measurements

Same laptop and setup as above. Each run alternated between the build before this pass (`84ec124`) and
the new one (`c0fa8f5`), four times each, so the machine's load hit both builds alike. Another program was
using the graphics card heavily during these tests, so the frame times are noisy.

| Measure | Before | After |
|---|---:|---:|
| Campus ready (median) | 11.8 s | 8.3 s |
| Campus ready (range) | 10.4 to 14.3 s | 8.1 to 9.2 s |
| Painting the ground | 1.3 to 1.9 s | 0.4 to 0.7 s |
| Raising buildings | 1.6 to 2.7 s | 0.9 to 1.2 s |
| Longest task while loading | 1.1 to 3.1 s | 0.5 to 0.6 s |
| Memory (JavaScript heap) | 836 to 858 MB | 517 to 539 MB |
| Slowest 5% of frames, first six seconds of walking | 150 to 667 ms | 50 to 150 ms |
| Single worst frame, first six seconds of walking | 350 to 733 ms | 367 to 883 ms |

The menu opened in 0.5 to 1.1 s in these tests, before the graphics warm-up moved ahead of the menu.
The first visit downloads 3.37 MB of map data, plus 51 building
files (2.43 MB) around the spawn point. More files load as you travel. A returning visit reads those
files from the browser's storage, but most of the startup time is building the campus on the processor,
so returning visits are only a little faster. In eight fixed views, the new build draws 43 to 55% fewer
triangles in four and 4 to 18% fewer in the others, with about the same number of draw calls.

`node tools/streamtest.mjs` checks a first visit, a returning visit, fast travel and freeing distant
squares. It also checks the fallback when the worker, storage and model files are all blocked.

### Still to do

- **Startup is still above the goal.** Campus ready is about 8 s on this laptop, and the goal was 3 to
  5 s. What's left is spread out: landmarks about 1 s, benches, racks and other props 0.7 s, trees 0.6 s,
  quests and students 0.5 s, and preparing graphics about 1 s. The next step would be to build Route 1,
  the Purple Line, the shuttle and other systems far from spawn after the game opens, or to save prop and
  tree positions in the build.
- **A slow computer gets a few hitches.** Each time auto quality changes the level or the resolution, the
  resize takes 0.4 to 0.6 s on this laptop under load. Going from High to Low at 60% resolution takes six
  of them.
- **The worst single frame didn't improve.** Walking is smoother overall, but one long frame of 0.4 to
  0.9 s still shows up in the first six seconds.
- **Distant buildings lose their roof shapes.** Past 400 m, pitched roofs become flat-topped boxes. This is
  hard to see from the title flyover, but check the skyline from a high jetpack flight.
- **Some signs could use a look.** The Cambridge Hall sign sits behind its columns, and the School of
  Public Health sign is dark text on a dark red wall. Two other facade signs don't show from straight in
  front of them. All of these predate this work.
- Browser tests count as a click, so their timings include starting the sound. Real visits don't start
  it until you click.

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
