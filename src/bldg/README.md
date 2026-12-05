# src/bldg: building specs renderer

Specs (`specs/<zone>.js`, format in `docs/buildings/SPEC.md`) are loaded by `index.js` (`loadSpecs()`, one literal
dynamic import per zone file, each in its own try/catch: a broken zone file only logs a console error) and rendered by
`render.js`, called from `buildBuildings()` in `src/buildings.js`. Buildings without a spec keep the generic look.

How a spec becomes geometry:
- **Mass**: each block (the footprint, or each of `parts`) is extruded into the same 250 m chunk batch as the generic
  buildings (one draw call per chunk), with the facade shader (window types incl. slit / arched / shutters /
  groundFloor, frame colour, base course colour). `minHeight` blocks start above the ground (walk underneath).
- **Roofs**: gable / hip / gambrel / shed / barrel / sawtooth are height fields over the footprint's oriented
  bounding box (ridge along the long or short axis); walls rise to meet them (gable ends). They need a roughly
  rectangular footprint (area >= 80 % of its box); otherwise hip/gable/gambrel fall back to a hipped inset roof and
  shed/barrel/sawtooth to flat. For true ridges on L/U shapes, split the building into rectangular `parts`.
  Mansard works on any outline. `dome` / `cone` for round drums. Flat roofs get a parapet, optional rooftop units and
  an optional projecting slab (`overhang`).
  Pitched roofs are walkable (a collision surface follows the roof).
- **Features** go into one merged `Kit` mesh per chunk. Steps, porticos, stairs, entrances with steps are walkable
  (`col.addSurface`); columns are collision circles. `archway` splits the mass along the passage: the span above it
  is a block starting at the arch height (collision open below), with an arch face and lintel on both facades.
- **Signs** are drawn into a shared canvas atlas (one draw call for all).
- New in this renderer (see SPEC.md "Renderer notes"): `pediment`, `terrace`, roof `deck`, tower `mansard`/`dome`.
- **extra**: `pool` (sunk basin, swimmable; `inWater` + splash), `volleyball`, `building`, `custom`.

## Custom builders

`custom/<zone>.js` default-exports an object of functions (named exports work too). A feature
`{ type: 'custom', name: 'vColumns', ...anything }` or an extra `{ kind: 'custom', name, ring?, center? }` calls
`fn(ctx)` once. `ctx`:

| field | what |
|---|---|
| `THREE`, `Kit`, `mat`, `lin`, `PAL` | three.js, the Kit class, `mat(x,y,z,ry,rx,rz)` matrix helper, sRGB hex -> linear colour, palette |
| `kit` | the chunk's merged Kit: `kit.box(w,h,d,hex,x,y,z,ry)`, `kit.cyl(rt,rb,h,seg,hex,x,y,z,ry,rx,rz)`, `kit.cone`, `kit.sphere`, `kit.geo(geometry,hex,x,y,z,ry)`, `kit.add(geometry,hex,matrix)` (+ ry = Math.atan2(nx, nz) faces local +z along an edge normal) |
| `scene`, `col`, `height` | scene (add your own meshes only if you need a special material), collision, terrain height `height(x,z)` |
| `addSolid({ring,base,top,bottomY,name})`, `addSurface({bb:[x0,z0,x1,z1],at:(x,z)=>y\|null})`, `addCircle(x,z,r,top,bottom)` | collision: walls/blocks, walkable heights (steps, ramps, decks), posts/columns |
| `block(ringXZ, { base, height, minHeight, wall, trim, windows, roof })` | add an extruded facade block (same shader + batch + collision as specs) |
| `sign(text, edge, { at, y, width, color, font })` | lettering on a facade |
| `b`, `spec`, `feature`, `zone`, `name` | the OSM building (null for extras), its spec, the feature/extra object that called you |
| `ring`, `ringLatLon` | footprint in game metres `[[x,z]...]` (x east, z south) and in lat/lon |
| `base`, `eave`, `top` | ground y of the building, wall-top y, highest roof y |
| `roofAt(x,z)` | roof height at a point (eave if outside) |
| `edge(dir, part?)` | resolve 'N'/'S'/'E'/'W'/'NE'.../'facing:x,z' -> `{ ax,az, cx,cz, L, nx,nz (outward), rx,rz (rightward looking at the facade), mx,mz, at(t) -> [x,z] (t 0 = left end) }` |
| `toXZ(lat,lon)`, `toLatLon(x,z)` | coordinate conversion |
| `wall`, `trim`, `roofColor` | the spec's resolved hex colours |

Keep custom geometry low-poly (boxes, 6-12 sided cylinders) and put it in `ctx.kit`.

## Tools

- `node tools/checkspecs.mjs [zone ...]`: validates every spec file against SPEC.md (types, ids in inventory.json,
  hex colours, edges, duplicates across zones, custom builder names) and prints a per-zone summary. Exit 1 on errors.
- `node tools/shoot.mjs <osmId|lat,lon|xz:x,z> [...] [--out dir] [--views 3] [--size 800x450] [--test] [--bench]`:
  headless screenshots (oblique views + an aerial) against the dev server (http://localhost:5173/). Default out dir is
  the session scratchpad `shots/`. `--test` loads `specs/_test.js` (`?bldgtest`), `--cam x,y,z,tx,ty,tz` adds a free shot
  (`--camrel`: y values above the ground there), `--eval 'js'` prints a value computed with `sim` (e.g. walk the
  player through an archway), `--bench` prints draw calls / triangles at fixed Mall views. Run one at a time.
- In the browser: `?bldgtest` loads the sample specs in `specs/_test.js`, `?nobldg` disables all specs; `sim.bldg`
  has the loaded specs. The console logs `[bldg]` validation problems and per-feature build times.
