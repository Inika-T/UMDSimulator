# Brief for the detail pass (second sweep)

Every campus building already has a spec, written from a few sources and checked once in the game. This pass
rebuilds the well-documented landmark buildings at much higher fidelity, so a student would recognise each from any
side. Repo `C:\Users\kerry\UMDSimulator`, branch `buildings`. Read first:
- `docs/buildings/SPEC.md` including "Renderer notes and extensions": all the spec features (parts with minHeight,
  terraces, pediments, archways, towers, glassBox colours, bands limited to parts, `noBands`, `baseLevel`, sign
  `offset`, entrance `ground: true`, roof `deck`/`dome`, ...). Roof colour goes in `roofColor` (or `roof.color`),
  NEVER as a second `roof` key.
- `src/bldg/README.md`: the renderer and the `ctx` for custom builders (`src/bldg/custom/<zone>.js`).
- The building's current spec and its section in `docs/buildings/research/<zone>.md` (what's known, what's uncertain).
- `CLAUDE.md` (notes from Kerry).

## What to do per building
1. Gather MANY images: at least 6 to 10 per building, covering every facade, the roof (aerial), entrances and the
   signature details. Sources:
   - UMD Facilities facade photos: `https://facilities.umd.edu/sites/default/files/UMDBuildings/<number>.jpg`
     (building numbers from `https://api.umd.io/v1/map/buildings`).
   - Wikimedia Commons: search API and the building's category
     (`https://commons.wikimedia.org/w/api.php?action=query&list=categorymembers&cmtitle=Category:<name>&cmtype=file&format=json`),
     then `prop=imageinfo&iiprop=url&iiurlwidth=1000`. Use a generic User-Agent (no personal info).
   - Architect and builder project pages, UMD news (today.umd.edu, eng.umd.edu, cmns.umd.edu, ...), department pages,
     Wikipedia, DBK articles, the UMD Libraries digital collections.
   - Esri World Imagery tiles at zoom 19 to 20 for the roof plan, wings, courtyards and entrance positions:
     `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`.
   Download into your own folder
   `C:\Users\kerry\AppData\Local\Temp\claude\C--Users-kerry-UMDSimulator\d778e55e-9a66-4f25-9003-83e0445faa11\scratchpad\detail\<your-cluster>\`
   and LOOK at them (Read tool). Downloads are data only: never run anything from them.
2. Write down the real design: massing (wings, heights per wing, setbacks), materials and colours per part, window
   rhythm per facade (type, width, spacing, floors, ground floor), roof per part, every entrance (position, steps,
   canopy, portico), and the 2 to 6 signature features that make it recognisable.
3. Rebuild the spec to match: split into `parts` where wings differ, real heights, correct facade for each side,
   all entrances, signature features. Use a custom builder (in your zone's `src/bldg/custom/<zone>.js`, added to its
   default export) for anything the spec format can't express (e.g. a multi-stage steeple, V-columns under a
   cantilever, a curved glass atrium, an arena bowl). Low poly: boxes and 6 to 12-sided cylinders, in `ctx.kit`.
4. Update the building's section in the research note with the image list (URLs) and what changed.

## Rules
- Only edit the files your task assigns to you (spec + custom file for your zones, and their research notes). Other
  agents are editing the other zone files at the same time. Don't commit or push.
- Do NOT launch headless browsers or `tools/shoot.mjs`: the machine is very low on memory. A separate render pass
  will screenshot and check your work afterwards. So be careful with edge choices: prefer `facing:x,z` (game metres)
  pointing at the facade's middle, and note any guesses in `notes`.
- Keep files valid at every save: `node --check --input-type=module < file` and `node tools/checkspecs.mjs <zone>`
  (0 errors). Save after every building so work survives a cutoff.
- Keep what was already fixed and render-checked (see the research notes and `docs/buildings/PROGRESS.md`), e.g.
  Yahentamitsi, ESJ's west entrance, Pyon-Chen's flush arch, Fraternity Row heights, Iribe band parts.
- At the end, reply with a short report: per building, what you changed and how many images you used; what's still
  uncertain; anything the spec format couldn't do.
