// Loads the baked data pack and exposes the one ground-height function used by everything (CPU and mesh).
export const LAT0 = 38.98599, LON0 = -76.94186;
const KX = 111320 * Math.cos((LAT0 * Math.PI) / 180), KZ = 110574;
export const proj = (lat, lon) => [(lon - LON0) * KX, -(lat - LAT0) * KZ];
export const unproj = (x, z) => [LAT0 - z / KZ, LON0 + x / KX];

async function fetchGz(url, onSize, onBytes) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not download ${url} (${res.status})`);
  onSize(+res.headers.get('Content-Length') || 1.2e6);
  const reader = res.body.getReader();
  const chunks = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    onBytes(value.byteLength);
  }
  const blob = new Blob(chunks);
  const ds = blob.stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(ds).arrayBuffer();
}

// index.html starts these downloads before the script has arrived (a build renames them: the page has the names)
export async function loadData(base, onProgress, pause = () => {}) {
  let got = 0; const sizes = [];
  const get = (name) => fetchGz(document.querySelector(`link[data-pack="${name}"]`)?.href || base + name, (n) => sizes.push(n),
    (n) => { got += n; onProgress(Math.min(1, got / (sizes.reduce((a, b) => a + b, 0) + (3 - sizes.length) * 1.2e6))); });
  const json = (buf) => JSON.parse(new TextDecoder().decode(buf));
  const [worldBuf, terrBuf, walksBuf] = await Promise.all(['world.json.gz', 'terrain.bin.gz', 'walks.json.gz'].map(get));
  const world = json(worldBuf); await pause();
  const terrain = parseTerrain(terrBuf); await pause();
  return { world, terrain, walks: json(walksBuf) };
}

export function parseTerrain(buf) {
  const dv = new DataView(buf);
  const magic = String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3));
  if (magic !== 'UMDT') throw new Error('Bad terrain file');
  const hl = dv.getUint32(4, true);
  const hdr = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)));
  const base = 8 + hl;
  const grids = {};
  for (const a of hdr.arrays) {
    const i16 = new Int16Array(buf, base + a.offset, a.count);
    const f = new Float32Array(a.count);
    for (let i = 0; i < f.length; i++) f[i] = i16[i] / 100;
    grids[a.name] = { ...hdr[a.name], h: f };
  }
  return grids;
}

// Ground height. Triangle interpolation matching the terrain mesh split (diagonal from (i,j+1) to (i+1,j)),
// so the player and props sit exactly on the rendered surface.
export function makeHeight(grids) {
  const { core, outer } = grids;
  const cx1 = core.x0 + (core.nx - 1) * core.step, cz1 = core.z0 + (core.nz - 1) * core.step;
  function sample(g, x, z) {
    let fx = (x - g.x0) / g.step, fz = (z - g.z0) / g.step;
    fx = Math.max(0, Math.min(g.nx - 1.0001, fx)); fz = Math.max(0, Math.min(g.nz - 1.0001, fz));
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    const a = g.h[j * g.nx + i], b = g.h[j * g.nx + i + 1], c = g.h[(j + 1) * g.nx + i], d = g.h[(j + 1) * g.nx + i + 1];
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }
  const raw = (x, z) => {
    if (x > core.x0 && x < cx1 && z > core.z0 && z < cz1) {
      // blend into the outer grid over the last 60 m so the seam never steps
      const e = Math.min(x - core.x0, cx1 - x, z - core.z0, cz1 - z);
      const hc = sample(core, x, z);
      if (e > 60) return hc;
      return hc + (sample(outer, x, z) - hc) * (1 - e / 60);
    }
    return sample(outer, x, z);
  };
  // local regrades (src/grades.js) reshape the ground inside their box
  const height = (x, z) => {
    let h = raw(x, z);
    for (const g of height.grades) if (x > g.bb[0] && x < g.bb[2] && z > g.bb[1] && z < g.bb[3]) h = g.at(x, z, h);
    return h;
  };
  height.grades = [];
  height.overrides = []; // flattened pads: {x,z,r,h} (stadium field etc.), applied by terrain.js before meshing
  return height;
}

export function decodeRing(p) {
  const r = [];
  for (let k = 0; k < p.length; k += 2) r.push([p[k] / 10, p[k + 1] / 10]);
  return r;
}
