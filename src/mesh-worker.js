import { meshGrid } from './grid.js';
import { readModel } from './models.js';
import { classifyImage } from './audio/surface.js';

self.onmessage = async ({ data: { id, grid, model, surface } }) => {
  try {
    if (surface) {
      const result = classifyImage(surface.bitmap, surface.size);
      self.postMessage({ id, result }, [result.buffer]);
    } else if (grid) {
      const result = meshGrid(grid);
      self.postMessage({ id, result }, [result.position.buffer, result.normal.buffer, ...result.tiles.map(t => t.indices.buffer)]);
    } else {
      const result = await readModel(model);
      self.postMessage({ id, result }, [result.buffer]);
    }
  } catch (error) {
    self.postMessage({ id, error: String(error) });
  }
};
