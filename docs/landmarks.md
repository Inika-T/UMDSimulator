# Landmarks and map features: sources and open questions

One section per feature: what it is based on, and what still needs checking against the real campus.

## Ground resolution and surfaces

**What changed.** The core ground texture is 0.6 m a pixel, so path and road edges blurred up close. The camera now
also gets a sharp 320 m square at about 0.16 m a pixel. It is kept as 8 x 8 tiles of 40 m in one wrap-around
texture, and the nearest missing tile is repainted, one per frame, as the camera moves. On top of the painted colours,
each surface gets world-space detail that fades out with distance: grass, asphalt grain, concrete speckle and
100 x 200 mm herringbone pavers on brick-surfaced walks. Paths and roads are the same OpenStreetMap ways as before.
Only how sharply they are drawn changed.

**Height mesh unchanged.** The elevation source is Terrain Tiles zoom 15, which in College Park is upsampled 1/3
arc-second (about 10 m) USGS 3DEP data. The 4 m mesh is already finer than that data, so a denser mesh would add
triangles without adding real relief. Real 1 m lidar would need a new elevation source in `tools/bake.mjs`.

**Sources**
- OpenStreetMap ways and areas already baked in `data/world.json.gz` (geometry, `surface=*` for brick vs. other).
- Esri World Imagery aerial tiles of McKeldin Mall (zoom 18 to 20), checked by eye. The mall walks are pale
  concrete, and red brick appears only in the plaza circles, which matches the existing colours.
- USGS 3DEP via AWS Terrain Tiles (elevation resolution, above).

**Needs verification**
- Mulch beds: OpenStreetMap has no flowerbed or mulch areas on campus, so none are drawn. They need a source such
  as the campus landscape plan or new OSM mapping before they can be placed.
- Paver pattern: walks tagged as brick or paving stones get a herringbone pattern. The real laying pattern of each
  walk has not been checked.
- Sidewalk slab joints are not drawn, because the ground has no path direction to align them to.
- Road centre-line style (dashed yellow) predates this change and has not been checked against each road.
