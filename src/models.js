// The build writes one gzip stream per cell, containing the mesh's float32
// attributes in order. Keeping the original floats avoids seams at shared edges.
export const basic = { position: 3, normal: 3, color: 3 };
export const facade = { ...basic, aTrim: 3, aUV: 2, aE: 2, aP: 4, aF: 3, aB: 3 };

let storage;
export async function readModel({ url, bytes, key }) {
  // Cache only public, compressed geometry. One slot per cell, replaced on a
  // content change. Private browsing, quota errors and corrupt entries are OK.
  const cache = await (storage ??= Promise.resolve().then(() => caches.open('umd-models-v1')).catch(() => null));
  const slot = new URL(`./cell-${key}`, url).href;
  async function decode(response) {
    const buffer = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    if (buffer.byteLength !== bytes) throw Error('Incorrect model length');
    return buffer;
  }
  if (cache) {
    try {
      const hit = await cache.match(slot);
      if (hit?.headers.get('X-Model') === url) return { buffer: await decode(hit), cached: true };
    } catch { /* stale or inaccessible */ }
  }
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw Error(`Model download: ${response.status}`);
  const packed = await response.blob();
  const buffer = await decode(new Response(packed));
  if (cache) cache.put(slot, new Response(packed, { headers: { 'X-Model': url } })).catch(() => {});
  return { buffer, cached: false };
}
