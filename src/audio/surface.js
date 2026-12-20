// What the ground is made of at a spot, for footsteps and wheel noise. The terrain is painted from the map data into
// one big canvas (src/terrain.js); surfaces are told apart here by their painted colour, the same way the ground
// shader does: lawn is green, asphalt dark grey, paving pale and low in colour, brick terracotta, sand warm and light,
// water blue-green. The canvas is sampled once into a small grid of codes, so asking is a lookup.

export const SURFACE = ['grass', 'pave', 'asphalt', 'sand', 'water', 'gravel', 'brick'];
const CODE = Object.fromEntries(SURFACE.map((s, i) => [s, i]));

function classify(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), lum = 0.3 * r + 0.59 * g + 0.11 * b;
  if (b > g + 4 && b > r + 30) return CODE.water; // the blue-green of ponds and pools
  if (g > r + 3 && g > b + 14) return CODE.grass; // lawn, pitches and the green courts
  if (r > g + 38 && g > b - 8 && max - min > 60) return CODE.brick; // terracotta paving (and the track)
  if (max - min < 26 && lum < 132) return CODE.asphalt; // road, parking, service roads
  if (r - b > 50 && lum > 168) return CODE.sand;
  if (r - b > 36 && lum < 168 && lum > 120) return CODE.gravel; // construction zones
  return CODE.pave;
}

// canvas: the painted ground, box: the world rectangle it covers ({ x0, z0, x1, z1 } metres)
export function makeSurfaceMap(canvas, box, size = 2048) {
  let grid; // read off the canvas at the first question (or by ready(), in a quiet moment before it)
  const ready = () => {
    if (grid !== undefined) return;
    try {
      const small = document.createElement('canvas'); small.width = small.height = size;
      const c = small.getContext('2d', { willReadFrequently: true });
      c.imageSmoothingEnabled = false; // nearest: keep the painted colours exact
      c.drawImage(canvas, 0, 0, size, size);
      const px = c.getImageData(0, 0, size, size).data;
      grid = new Uint8Array(size * size);
      for (let i = 0; i < grid.length; i++) grid[i] = classify(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]);
    } catch { grid = null; }
  };
  const w = box.x1 - box.x0, h = box.z1 - box.z0;
  return {
    // 'grass' | 'pave' | 'asphalt' | 'sand' | 'water' | 'gravel' | 'brick' (null off the painted map)
    at(x, z) {
      ready(); if (!grid) return 'pave';
      const u = (x - box.x0) / w, v = (z - box.z0) / h;
      if (u < 0 || u >= 1 || v < 0 || v >= 1) return 'grass';
      return SURFACE[grid[Math.floor(v * size) * size + Math.floor(u * size)]];
    },
    classify, ready,
  };
}

// an indoor floor, from the room's floor colour (def.floor): warm and dark is wood, anything else is tile
export function floorOf(color) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color || '');
  if (!m) return 'tile';
  const r = parseInt(m[1], 16), g = parseInt(m[2], 16), b = parseInt(m[3], 16), lum = 0.3 * r + 0.59 * g + 0.11 * b;
  return r - b > 40 && lum < 175 ? 'wood' : 'tile';
}

// the sound table's name for a painted surface
export const STEP_OF = { grass: 'grass', pave: 'pave', asphalt: 'asphalt', sand: 'sand', water: 'water', gravel: 'gravel', brick: 'pave' };
