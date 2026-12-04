// Shared bake configuration. Mirror of DESIGN.md "Bounds"; src/geo.js holds the same origin for the browser.
export const LAT0 = 38.98599;
export const LON0 = -76.94186;
export const CORE = { s: 38.9765, w: -76.9560, n: 38.9990, e: -76.9290 };
export const OUTER = { s: 38.9640, w: -76.9720, n: 39.0115, e: -76.9130 };

export const KX = 111320 * Math.cos((LAT0 * Math.PI) / 180);
export const KZ = 110574;
export const proj = (lat, lon) => [(lon - LON0) * KX, -(lat - LAT0) * KZ];
export const unproj = (x, z) => [LAT0 - z / KZ, LON0 + x / KX];

// Terrain grids (metres per cell).
export const CORE_STEP = 4;
export const OUTER_STEP = 16;
