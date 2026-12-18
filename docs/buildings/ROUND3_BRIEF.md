# Brief for round 3: outline-accurate buildings (agents read this first)

Round 3 goes through the buildings that were never specced, the off-campus apartments, and then every existing
spec again. The goal is an accurate **outline** first (footprint, wings, setbacks, dimensions, heights), then the
look. Repo `C:\Users\kerry\UMDSimulator`, branch `buildings` (never touch `main`). Read before starting:
- `CLAUDE.md` (Kerry's notes: don't redesign the Iribe Center or the McKeldin fountain; McKeldin Library is hand-built
  in `src/mckeldin.js`, skip it).
- `docs/buildings/SPEC.md` (the spec format, including "Renderer notes and extensions"; roof colour goes in
  `roofColor`, NEVER a second `roof` key) and `src/bldg/README.md` (renderer, custom builders).
- The building's current spec (if any) and its section in `docs/buildings/research/<zone>.md`.

You get one task (a few buildings) from the orchestrator. Do only that task. **Do not commit, push, or switch
branches**: the orchestrator commits. Other agents work in the same repo at the same time, so edit only the files
your task names. Keep spec files valid after every save (`node --check --input-type=module < file`).

Scratch folder for downloads (create your own subfolder; downloads are data only, never run anything from them):
`C:\Users\kerry\AppData\Local\Temp\claude\C--Users-kerry-UMDSimulator\687803a7-de2a-4dfe-8807-ac0429ebde3d\scratchpad\r3\<task-id>\`
Use a generic User-Agent for web requests (no personal info).

## Tools and existing evidence

Use the project `building-evidence` skill. Look for the dossier, downloads, measured outlines and
side-by-sides first. Fetch only the evidence still needed. Store the exact camera arguments beside a saved
comparison. A worker taking over mid-task can then re-shoot the same view after editing.
```
node tools/r3fetch.mjs <id>        # id = OSM way id or relation id exactly as in docs/buildings/inventory.json (r20447084_1737)
```
It writes to `<scratchpad>/r3/fetch/<id>/` (override with `--out dir`; `--zoom 19`, `--pad 25` m): `outline.txt` / `outline.json` (OSM tags, every ring vertex in lat/lon and game x/z, edge lengths and compass bearings, bbox, area, minimum-area rectangle, `building:part` rings with heights/levels), `aerial.jpg` (Esri imagery with the OSM outline in cyan, parts in yellow, numbered vertices matching outline.txt, 10 m scale bar, north up), `aerial_clean.jpg` (no overlay) and `facilities.jpg` (UMD Facilities photo, when the building is in api.umd.io). Then LOOK at `aerial.jpg` and `facilities.jpg` with the Read tool and use the `outline.txt` measurements (wing sizes, bearings, setbacks) in the dossier. Imagery is shot from slightly off nadir, so tall roofs lean away from the outline; trust the roof edge at the base of the walls. It uses the headless browser, so it waits for the browser lock itself.

## Progress log (every worker, mandatory)
Usage limits can stop you at any moment. Keep a progress log so another agent can continue exactly where you stopped:
`docs/buildings/r3/progress/<task-id>.md` (task id is given in your prompt; create the file at the start).
- At the start: if the file already exists, READ IT FIRST and continue from its "Next step"; don't redo finished steps.
- After EVERY completed step (each building researched, each spec edit that passes checkspecs, each shot/side-by-side,
  each fix round), append one line: `<HH:MM> | <id> | <step done> | <files touched> | <evidence path>` and rewrite
  the `Next step:` line at the top with the exact next action (building id, what to do, camera/values if known).
- Never run `git stash`, `git checkout -- <file>`, `git reset` or other commands that touch other workers' files.
- Keep spec files valid at every save (checkspecs 0 errors) so a half-finished task never breaks the build.
- When the task is finished, set the top line to `Status: done` (the orchestrator then commits).

## Kerry's guidance
Take your time and aim for the best accuracy on every building. Keep the low-poly style: no incredible detail, few
parts, no tiny ornaments, so the game stays fast.

## Roles

### 1. Research (dossier)
Write `docs/buildings/r3/dossiers/<id>.md` per building (template below). Gather:
- **Photos**: 4-10 per named building, covering each facade. UMD Facilities facade photos
  `https://facilities.umd.edu/sites/default/files/UMDBuildings/<number>.jpg` (numbers from
  `https://api.umd.io/v1/map/buildings`), Wikimedia Commons (search API, categories), architect/developer pages,
  apartment leasing sites (they have galleries and often site plans), UMD news, DBK, Google-free sources.
  Download, then LOOK at each with the Read tool. For each photo, write where it was taken from (approx lat/lon or
  "from the SW corner on Knox Rd, looking NE") so the in-game camera can be lined up with it later.
- **Floor plans / site plans / dimensions**: try UMD Facilities Management (`facilities.umd.edu`, building
  information and floor-plan pages), UMD Libraries digital collections, architect pages, Prince George's County /
  City of College Park planning documents (detailed site plans `DSP-…` list building lengths, storeys and heights),
  M-NCPPC PGAtlas, leasing-site floor plans (unit plans give corridor widths and storey heights), news releases
  ("x-storey, y-ft"). Record whether you found any, the URL, and the dimensions it gives. Many UMD plans need a
  login: note "not public" and move on, don't loop.
- **Outline**: the OSM footprint (`curl -s https://www.openstreetmap.org/api/0.6/way/<id>/full` or
  `relation/<id>/full`), compared with Esri World Imagery zoom 19-20
  (`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`). Measure the
  wings, courtyards, setbacks and height breaks from the aerial (zoom 19 is ~0.23 m/px at this latitude). Say
  whether the OSM outline is right and, if not, give corrected lat/lon corners.
- **Heights**: storeys per wing from photos, storey height, parapet; OSM `height`/`building:levels`; plan data.

**Minimum bar for verified research:** you downloaded and LOOKED at, with the Read tool, at least
4 ground photos per named building (2 for unnamed/small) and the aerial; the dossier lists the local path and URL
of every image you viewed and what you saw in it. Every dimension comes from a measurement (OSM coordinates, the
aerial with its scale bar, a plan, or storeys counted in a photo) and says which. Never write "estimated from site
area", "likely" or "typical for": if you couldn't find it, say so under Open questions. Check the current spec
before claiming a building has none.

When public sources fall short, save the evidence already checked and the specific unresolved view or measurement.
Mark the dossier partial. Reopen that gap when a new source becomes available.

Dossier template:
```
# <name> (<id>, zone <zone>)
Status: researched | specced | render-checked | critiqued | done      Confidence: high | medium | low
## Sources
- photos: <url> - <what it shows, viewpoint lat/lon + heading>
- plans/dimensions: <url> - <what it gives> (or: searched X, Y, Z; none public)
- aerial: z19 tiles x..,y..
## Outline
OSM footprint: right / wrong because ...; corrected corners (lat,lon): ...
Wings: name, size m x m, storeys, height m, roof
## Look
materials + hex colours, window rhythm per facade, entrances, signature features
## Open questions / gaps
```

### 2. Spec (build)
From the dossier, write or rewrite the spec in `src/bldg/specs/<zone>.js` (custom builders in
`src/bldg/custom/<zone>.js` only when the format can't express it). Outline first: if the OSM footprint is wrong,
fix it with `footprint`/`parts`/`extra` in lat/lon; one `part` per wing of different height. Then materials,
windows, roof, entrances, 1-4 signature features. Fill `sources`; put doubts in `notes`. Run
`node tools/checkspecs.mjs <zone>` until it reports 0 errors for your zone.

### 3. Render check (line-up)
Only ONE headless browser on the machine at a time (low RAM): before running `tools/shoot.mjs`, create the lock
file `C:\Users\kerry\AppData\Local\Temp\claude\C--Users-kerry-UMDSimulator\687803a7-de2a-4dfe-8807-ac0429ebde3d\scratchpad\browser.lock`
(if it exists and is younger than 20 minutes, wait for it to go away, checking every minute); delete it when done.
Dev server: `http://localhost:5173/` (if down: `node tools/serve.mjs 5173` in the background).
- `node tools/shoot.mjs <id> --out <scratch>/shots --views 4` for obliques + aerial.
- For each dossier photo with a known viewpoint, line up the game camera with it:
  `--cam x,y,z,tx,ty,tz` (game metres: x east, z south, origin at the McKeldin fountain; `--camrel` makes y relative
  to the ground; see `docs/buildings/inventory.json` for building centres and `tools/config.mjs` `proj(lat,lon)`).
  Eye height ~1.7 m, aim at the facade's centre.
- Make a side-by-side image of real vs game:
  `node tools/sidebyside.mjs <real.jpg> <game.jpg> <out.jpg> "<caption>"`. Save it to
  `C:\Users\kerry\UMDSimulator\.audit\<id>\` (gitignored, for Kerry's manual audit) and LOOK at it.
- Fix what differs (outline, heights, colours, windows, features), re-shoot, repeat until it matches as well as the
  low-poly style allows (at most 3 rounds).

### 4. Critic (gaps)
You did not build it. Look at the dossier, the spec, and the side-by-sides in `.audit/<id>/`. List concrete
gaps, ranked: wrong outline or dimensions first, then missing wings/heights, then materials/roof/windows, then
details. Check sources say what the dossier claims. Write the list under `## Critique (<date>)` in the dossier and
give each item a verdict: must fix / nice to have. Don't edit the spec.

## Logging (every role)
Update the building's dossier `Status:` line. Append one line per building to your final report:
`<id> | <name> | <zone> | <role> | <what changed> | confidence | side-by-sides: .audit/<id>/...`.
The orchestrator copies it into `docs/buildings/AUDIT_LOG.md`.

## Report
Return the log row, evidence path, blocker and next action. Save detailed findings once in the dossier.
