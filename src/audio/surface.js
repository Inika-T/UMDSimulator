// What the ground is made of at a spot, for footsteps and wheel noise. The terrain is painted from the map data into
// one big canvas (src/terrain.js); surfaces are told apart here by their painted colour, the same way the ground
// shader does: lawn is green, asphalt dark grey, paving pale and low in colour, brick terracotta, sand warm and light,
// water blue-green. Sample one small square around the player at a time.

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
  // A first footstep used to classify all 4 million samples on campus.
  // Cache a 64 by 64 tile instead, keeping the original nearest-pixel sampling.
  const tile = 64, cols = Math.ceil(size / tile), grids = new Map();
  let c;
  function read(i, j) {
    const key = j * cols + i;
    if (grids.has(key)) return grids.get(key);
    let grid = null;
    try {
      if (!c) {
        const small = document.createElement('canvas'); small.width = small.height = tile;
        c = small.getContext('2d', { willReadFrequently: true });
        c.imageSmoothingEnabled = false;
      }
      c.drawImage(canvas, -i * tile, -j * tile, size, size);
      const px = c.getImageData(0, 0, tile, tile).data;
      grid = new Uint8Array(tile * tile);
      for (let k = 0; k < grid.length; k++) grid[k] = classify(px[k * 4], px[k * 4 + 1], px[k * 4 + 2]);
    } catch { /* fall back to paving when the canvas can't be read */ }
    grids.set(key, grid);
    return grid;
  }
  const w = box.x1 - box.x0, h = box.z1 - box.z0;
  return {
    at(x, z) {
      const u = (x - box.x0) / w, v = (z - box.z0) / h;
      if (u < 0 || u >= 1 || v < 0 || v >= 1) return 'grass';
      const a = Math.floor(u * size), b = Math.floor(v * size);
      const grid = read(Math.floor(a / tile), Math.floor(b / tile));
      return grid ? SURFACE[grid[(b % tile) * tile + a % tile]] : 'pave';
    },
    classify,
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
