# Building specs: format

Every campus building can get a hand-researched spec. Specs are plain data, one file per zone in
`src/bldg/specs/<zone>.js`, keyed by OpenStreetMap way id (from `docs/buildings/inventory.json`). The renderer in
`src/bldg/` turns them into low-poly geometry in the game's style (flat colours, white trim, simple shapes, batched
into few draw calls) plus collision. Buildings without a spec keep the generic styles in `src/buildings.js`.

McKeldin Library (way 23408799) is already done in `src/mckeldin.js`. Do not spec it.

## File shape

```js
// src/bldg/specs/mckeldin-mall.js
export default {
  23502752: {                       // OSM way id
    name: 'Woods Hall',
    sources: ['https://...', 'https://...'],   // photos/pages actually used
    wall: '#a5523a', trim: '#efe6d6', roofColor: '#4e5560',  // sRGB hex (roofColor, NOT a second `roof` key: JS keeps only the last)
    base: '#7d3a2a',                // optional base course / plinth colour (0.9 m band at ground)
    height: 15.5,                   // eave / parapet height above ground, metres
    windows: { type: 'georgian', floors: 3, floorHeight: 4.0, width: 1.25, spacing: 3.8 },
    roof: { shape: 'gable', pitch: 35, ridge: 'long', overhang: 0.3 },
    features: [ ... ],              // see below
    notes: 'one line on anything uncertain',
  },
};
```

All fields are optional except `name` and `sources`. Missing fields fall back to the generic style.

### `windows.type`
`none`, `georgian` (punched, white frames, shutters optional via `shutters: true`), `ribbon` (horizontal bands),
`curtain` (full glass grid), `storefront` (glass ground floor, punched above), `house`, `garage` (open decks),
`slit` (tall narrow, e.g. stair towers), `arched` (round-headed, e.g. ground floor arcades).
Optional: `floors`, `floorHeight`, `width`, `spacing`, `groundFloor` (a different type for the ground floor),
`frame` (hex, defaults to trim).

### `roof`
`shape`: `flat` | `gable` | `hip` | `mansard` | `gambrel` | `shed` | `barrel` | `sawtooth` (+ `dome`, `cone`, see below).
`pitch` in degrees (gable/hip/shed), `ridge`: `long` | `short` (which footprint axis the ridge runs along),
`overhang` m, `parapet` m (flat roofs), `color` hex (else `roof`), `rooftopUnits`: count of mechanical boxes on a
flat roof, `slateBands: true` for a darker eave band.

### `features[]`
Each feature has a `type`. Edges are named by compass direction of the facade's outward side: `'N' | 'S' | 'E' | 'W'`
(+z is south, +x is east in game space; north is up on a map), or `'facing:<x>,<z>'` (game metres) for the edge
whose outside faces that point. `at` is a position along the edge from 0 (left end, looking at the facade) to 1;
default 0.5.

| type | fields | what it makes |
|---|---|---|
| `portico` | `edge`, `at`, `columns` (2 to 10), `width`, `depth`, `height`, `order` (`doric`/`ionic`/`corinthian`/`square`), `pediment` (bool), `steps` (count), `landing` (extra depth in metres at the middle tread) | columned porch with pediment and walkable steps |
| `entrance` | `edge`, `at`, `width`, `height`, `canopy` (bool), `steps`, `color` | plain door surround, optional canopy, walkable steps |
| `stairs` | `edge`, `at`, `width`, `rise` (m), `run` (m), `landing` | free-standing walkable exterior stair |
| `cupola` | `at` (`center` or `[x,z]` game metres), `size`, `height`, `color`, `spire` (bool), `clock` (bool) | Georgian cupola |
| `dormers` | `edges` (list), `spacing`, `width`, `head` (`gable` or `round`) | dormer windows on a pitched roof |
| `chimneys` | `count`, `color` | brick chimneys on the ridge |
| `colonnade` | `edge`, `columns`, `height`, `depth` | a row of columns along a facade (no pediment) |
| `arcade` | `edge`, `arches`, `height`, `depth` | ground floor arched loggia |
| `archway` | `edge` + `toEdge`, or `from:[x,z]` + `to:[x,z]`, `width`, `height` | a walk-through passage under the building (collision opened) |
| `tower` | `at`, `width`, `height`, `roof` (`flat`/`pyramid`/`spire`), `wall` | stair or clock tower rising above the roof |
| `glassBox` | `edge`, `at`, `width`, `depth`, `height` | glazed atrium/lobby volume against a facade |
| `canopy` | `edge`, `at`, `width`, `depth`, `height`, `color` | flat projecting canopy |
| `band` | `y`, `height`, `color` | horizontal stone/precast band all around |
| `quoins` | `color` | corner stones |
| `balconies` | `edges`, `floors`, `spacing` | small projecting balconies |
| `sign` | `edge`, `at`, `text`, `y`, `width` | building name lettering on the facade |
| `custom` | `name` | calls a hand-written builder `src/bldg/custom/<zone>.js` export `name` |

### Footprint and height fixes
- `height` overrides the OSM height. Use the real number of floors x floor height when OSM is wrong.
- `parts`: `[{ ring: [[lat, lon], ...], height, roof, windows, wall }]` replaces the one extruded block with
  stepped volumes (wings of different heights). Rings in lat/lon so they can come straight from geo data.
- `footprint: [[lat, lon], ...]` replaces a wrong OSM outline.
- `hide: true` removes a broken/duplicate OSM shape (for glitches such as overlapping building parts).

### New things that are not in OSM
Put them in the same file under the key `extra`:
```js
extra: [
  { name: 'Eppley outdoor pool', kind: 'pool', ring: [[lat, lon], ...], depth: 1.6, deck: '#d8d2c6' },
  { name: 'La Plata Beach volleyball', kind: 'volleyball', center: [lat, lon], rotation: 30 },
  { name: 'Shed', kind: 'building', ring: [[lat, lon], ...], spec: { ... } },
]
```
`kind`: `pool` (swimmable water like the fountain), `volleyball` (sand court with net), `building`, `custom`.

## Renderer notes and extensions (all optional, nothing above changed meaning)
Check specs with `node tools/checkspecs.mjs [zone]`, look at them with `node tools/shoot.mjs <id> [...]` (see
`src/bldg/README.md`).
- **Roof colour vs roof shape**: the example above has two `roof` keys; a JS object keeps only the last one. When you
  set a shape, put the colour in `roof.color` (`roof: '#hex'` alone still works as a colour).
- **Ids**: multipolygon buildings use the inventory's string ids as keys, e.g. `'r9660599_1727': { ... }`.
- **Edges**: also `NE`, `NW`, `SE`, `SW`. `'facing:x,z'` picks the edge *nearest* the point among those whose outside
  faces it. With `parts`, edges resolve on the outline (OSM or `footprint`); heights such as a portico's eave come
  from the part behind that edge. Add `part: <index>` to a feature to resolve its edge on that part's ring instead.
- **roof**: shapes also `dome`, `cone` (round drums; follow the footprint). `rise` (m) overrides the computed roof
  height (mansard, barrel, sawtooth, dome, cone). `deck` (m): hip/gable/gambrel with a flat deck that far in from the
  ridge. `overhang` on a `flat` roof makes a projecting roof slab. `high`: edge of the high side of a `shed` (default `N`). `period` (m): sawtooth tooth width (default 7).
  Pitched shapes need a roughly rectangular footprint (>= 80 % of its bounding box): otherwise gable/hip/gambrel
  become a hipped inset roof and shed/barrel/sawtooth become flat. For real ridges on L/U shapes use rectangular `parts`.
- **windows**: `floors` without `floorHeight` spreads the floors over the height. For `curtain`, `frame` colours the mullions. Alternatively, `glass` tints the panels and leaves the mullions in the wall color.
- **minHeight** (m, on the spec or a part): the block starts that high above the ground (cantilever, bridge);
  you can walk underneath. Parts also take `trim` and `base`.
- **baseLevel** (spec): `'lowest'` starts the facade (window grid and `height`) at the lowest ground under the footprint
  (a hall whose lower storey opens onto a lower street; uphill the terrain covers it); a number adds metres to the OSM base.
- **sign**: `offset` (m) moves the lettering out from the wall (onto an attic or portal standing proud of it).
- **band**: wraps every block by default; `parts: [i, ...]` limits it to those parts, and a part with `noBands: true`
  never gets bands (e.g. a brick drum next to a banded glass tower).
- **stairs** with `from`/`to` (game metres): `from` is the bottom, `to` the top. The top snaps to what is there (the
  ground, a terrace or steps, or a low roof) unless `rise` is given (then top = ground at `from` + rise), and gets a
  landing of `landing` m (default 1.2) beyond `to`.
- **archway**: `arched: false` for a flat lintel; with `edge` + `toEdge` the passage runs straight in from `edge` (`at`)
  to `toEdge` (or to `toEdge` at `toAt`). `height` = clear height of the opening (default 4.5), `width` default 4.
- **entrance**: `ground: true` puts the door at the local ground in front of it instead of the building's base level
  (a lower-level door on a sloped site; no podium). Set `floorY` to the walkable surface's world elevation for a door on a raised landing.
- **tower**: place with `at` (`center` / `[x,z]`) or `edge` + `at` (straddles that wall). `roof` also `mansard` / `dome`;
  `windows` like the building's (default slit). **glassBox**: `color` = glass tint. **cupola**: `color` is the body.
  **sign**: `font` (`serif`/`sans`), `color` (lettering), `panel` (hex background). **colonnade/arcade**: also `at`,
  `width`, `color`; colonnade `order`.
- New features: `pediment` (`edge`, `at`, `width`, `height`, `depth`, `color`): a gable pediment on the facade at the
  eave, no columns. `terrace`: walkable raised plinth, either along a facade (`edge`, `at`, `width`, `depth`,
  `height`, `steps`) or a lat/lon `ring` with `height` (+ optional steps on the ring's `edge` / `at` / `width`).
- **extra**: `volleyball.rotation` = degrees clockwise from north of the court's long axis (0 = long axis
  north-south); `sand` hex. `pool`: `deckWidth` (default 2.5), `coping` hex; the basin is sunk into the ground and
  you can swim in it. `custom`: optional `ring` / `center`, builder `fn` (default `name`).
- Hand-built cupolas in `landmarks.js` (South Campus Dining Hall, Van Munching, Stamp) are dropped once that building
  has a spec: add a `cupola` feature. OSM `building:part` ways that duplicate their host building are skipped
  automatically unless specced.

## Research notes
For every zone also write `docs/buildings/research/<zone>.md`: per building, what it looks like (materials,
colours, floors, roof, entrances, notable features), the sources, and what is uncertain.
