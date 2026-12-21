import { meshGrid } from './grid.js';
import { readModel } from './models.js';

// A module worker in both the source server and the hashed production build.
export function meshJobs() {
  const pending = new Map();
  let worker, serial = 0;
  function stop() {
    worker?.terminate(); worker = null;
    for (const job of pending.values()) job.fallback();
    pending.clear();
  }
  try {
    worker = new Worker(new URL('./mesh-worker.js', import.meta.url), { type: 'module' });
    worker.onerror = stop;
    worker.onmessageerror = stop;
    worker.onmessage = ({ data: { id, result, error } }) => {
      const job = pending.get(id);
      pending.delete(id);
      if (error) job.reject(new Error(error)); else job.resolve(result);
    };
  } catch { stop(); }
  function run(data, local, transfer = []) {
    if (!worker) return Promise.resolve().then(local);
    return new Promise((resolve, reject) => {
      const id = ++serial;
      // Keep the small height samples until the reply so a blocked worker can fall back.
      pending.set(id, { resolve, reject, fallback: () => resolve(Promise.resolve().then(local)) });
      try { worker.postMessage({ id, ...data }, transfer); } catch { stop(); }
    });
  }
  return {
    grid: grid => run({ grid }, () => meshGrid(grid)),
    model: model => run({ model }, () => readModel(model)),
    // No local fallback: the caller reads the canvas in small pieces instead.
    surface: (bitmap, size) => run({ surface: { bitmap, size } }, () => { throw Error('No worker'); }, [bitmap]),
    get threaded() { return !!worker; },
  };
}
