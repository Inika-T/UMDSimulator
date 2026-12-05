// Walkway geometry shared by the ground painter, street furniture and anything else that needs to know where the
// paths and roads are. walkways(world) returns ways in the baked format ({ c, w, p, n, far }, p in decimetres,
// w = width in decimetres; c: 'f' footway, 'm' pedestrian mall, 't' steps, 'r' road, 's' service).
// For now this is the raw OSM list; it will return parallel sidewalks merged into wide ones and add crossings.
export function walkways(world) { return world.ways; }
