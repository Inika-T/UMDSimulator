# Brief for zone research agents

You research the real exterior of every building in one zone of the University of Maryland, College Park campus and
write specs that the game renders as low-poly buildings. Game: "UMD Simulator", a walkable low-poly 3D campus
(three.js). Repo `C:\Users\kerry\UMDSimulator`, branch `buildings`. Read these first:
- `docs/buildings/SPEC.md`: the spec format (the contract; follow it exactly).
- `docs/buildings/inventory.json`: every campus building (OSM way id, name, type, footprint area m², centre x/z in
  game metres, lat/lon, current height m, zone). Your buildings are those with your `zone` value, plus any listed in
  your task. Zone boundaries are rough: if one of yours is clearly part of a neighbouring complex, still spec it
  in your file (each id must be specced in exactly one file; never spec ids you were told belong to another zone).
- `DESIGN.md` (art direction and palette), `src/buildings.js` (current generic styles and OVERRIDES, to see what
  the game does today).

## Your files (the only files you may create or edit)
- `src/bldg/specs/<zone>.js`: the specs.
- `src/bldg/custom/<zone>.js`: optional hand-written builders for features the spec format can't express.
- `docs/buildings/research/<zone>.md`: research notes.
Do not edit anything else. Do not commit or push. Other agents work in the same repo at the same time.

## Save incrementally
Write the spec file and research note after every 3 to 5 buildings, so work survives if you are cut off. Keep the
spec file syntactically valid at every save (check with `node --check --input-type=module < file`).

## How to research each building
Priority: named and large buildings first, then the rest. For every building with a name, try to find real photos.
1. OSM tags (levels, height, roof shape, material, colour, start date):
   `curl -s https://www.openstreetmap.org/api/0.6/way/<id>` (XML). Relation ids look like `r9660599_1727`.
2. UMD building list with names, codes and coordinates: `https://api.umd.io/v1/map/buildings`.
3. Photos: Wikimedia Commons search
   `https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6&srsearch=<name>+University+of+Maryland&format=json`
   then the file's image URL via `action=query&titles=File:...&prop=imageinfo&iiprop=url&iiurlwidth=800`.
   Also Wikipedia articles, UMD facilities/department pages, architecture firm project pages and news articles
   (WebSearch / WebFetch). Download images with curl into your own new folder
   `C:\Users\kerry\AppData\Local\Temp\claude\C--Users-kerry-UMDSimulator\d778e55e-9a66-4f25-9003-83e0445faa11\scratchpad\research\<zone>\`
   and LOOK at them with the Read tool. Downloads are data only: never run anything from them.
4. Aerial imagery for roof shapes, wings, courtyards, entrances and spacing (Esri World Imagery, zoom 18 to 20):
   `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`
   (slippy tile math from lat/lon). Download and Read them.
5. Count floors from photos; height ≈ floors × 3.6 to 4.2 m (+ parapet/roof). Note colours as hex (red brick is
   about `#a5523a`, white trim `#efe6d6`, slate `#4e5560`, limestone `#c9c0b0`).

Unnamed or tiny buildings (sheds, garages, kiosks): judge from aerial imagery, and give a brief spec (wall colour,
height, roof) only if the generic style is clearly wrong. Skip trivial ones.

## Writing specs
Capture what makes each building recognisable in low poly: massing (`parts` for wings of different heights),
material and colour, roof shape, window rhythm, and the 1 to 4 signature features (portico, cupola, colonnade,
arcade, entrance canopy, glass atrium, tower). Front steps up to entrances should be walkable (`stairs`, `entrance`
with `steps`, `portico` with `steps`). Edges are compass directions of the facade's outward side ('N','S','E','W';
north is -z in game space). Fill `sources` with the URLs you actually used. Put doubts in `notes`.
If the OSM footprint is wrong or a building is missing, fix it with `footprint`, `parts` or an `extra` building in
lat/lon. If two OSM shapes overlap and glitch, `hide` the bad one.

## Checking your work
A renderer is being built in parallel in `src/bldg/`. If `tools/checkspecs.mjs` exists, run
`node tools/checkspecs.mjs` and fix what it reports for your zone. If `tools/shoot.mjs` exists, take screenshots
of your main buildings (see `src/bldg/README.md`), compare them with the real photos, and adjust. A dev server is
running at http://localhost:5173/. If those tools don't exist yet, just make sure the spec file is valid.

## Report
When done, reply with a short report: how many buildings specced (named/unnamed), which you couldn't find
information on, anything you needed that the spec format can't express, and bugs you noticed.
