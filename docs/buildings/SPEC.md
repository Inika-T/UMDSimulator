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
    wall: '#a5523a', trim: '#efe6d6', roof: '#4e5560',  // sRGB hex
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
`shape`: `flat` | `gable` | `hip` | `mansard` | `gambrel` | `shed` | `barrel` | `sawtooth`.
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
| `portico` | `edge`, `at`, `columns` (2 to 10), `width`, `depth`, `height`, `order` (`doric`/`ionic`/`square`), `pediment` (bool), `steps` (count) | columned porch with pediment and walkable steps |
| `entrance` | `edge`, `at`, `width`, `height`, `canopy` (bool), `steps`, `color` | plain door surround, optional canopy, walkable steps |
| `stairs` | `edge`, `at`, `width`, `rise` (m), `run` (m), `landing` | free-standing walkable exterior stair |
| `cupola` | `at` (`center` or `[x,z]` game metres), `size`, `height`, `color`, `spire` (bool), `clock` (bool) | Georgian cupola |
| `dormers` | `edges` (list), `spacing`, `width` | dormer windows on a pitched roof |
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

## Research notes
For every zone also write `docs/buildings/research/<zone>.md`: per building, what it looks like (materials,
colours, floors, roof, entrances, notable features), the sources, and what is uncertain.
