// Bake-time downloads, cached in tools/cache/. The game never calls these services.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const UA = 'umd-simulator-bake/0.1';
const MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];
export const CACHE = path.resolve('tools/cache');
fs.mkdirSync(CACHE, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function overpass(name, query) {
  const file = path.join(CACHE, name + '.json');
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  for (let attempt = 0; attempt < 4; attempt++) {
    for (const url of MIRRORS) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' },
          body: 'data=' + encodeURIComponent(query),
        });
        const text = await res.text();
        if (!res.ok || text[0] !== '{') { console.warn(`  ${url}: ${res.status}`); continue; }
        const json = JSON.parse(text);
        if (json.remark && /error/i.test(json.remark)) { console.warn(`  ${url}: ${json.remark}`); continue; }
        fs.writeFileSync(file, text);
        console.log(`  ${name}: ${json.elements.length} elements from ${url}`);
        return json;
      } catch (e) {
        console.warn(`  ${url}: ${e.message}`);
      }
    }
    await sleep(5000 * (attempt + 1));
  }
  throw new Error('All Overpass mirrors failed for ' + name);
}

// Terrarium elevation tiles (Mapzen / AWS Open Data). Returns {w,h,data: Float32Array} of metres.
export async function terrariumTile(z, x, y) {
  const file = path.join(CACHE, `terrarium_${z}_${x}_${y}.png`);
  let buf;
  if (fs.existsSync(file)) buf = fs.readFileSync(file);
  else {
    const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(file, buf);
  }
  const png = decodePNG(buf);
  const out = new Float32Array(png.w * png.h);
  for (let i = 0; i < out.length; i++) {
    const r = png.px[i * png.ch], g = png.px[i * png.ch + 1], b = png.px[i * png.ch + 2];
    out[i] = r * 256 + g + b / 256 - 32768;
  }
  return { w: png.w, h: png.h, data: out };
}

// Minimal PNG decoder: 8-bit greyscale/RGB/RGBA, non-interlaced.
function decodePNG(buf) {
  let p = 8, w = 0, h = 0, ct = 0;
  const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p);
    const type = buf.toString('ascii', p + 4, p + 8);
    const body = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') {
      w = body.readUInt32BE(0); h = body.readUInt32BE(4);
      if (body[8] !== 8 || body[12] !== 0) throw new Error('unsupported PNG');
      ct = body[9];
    } else if (type === 'IDAT') idat.push(body);
    else if (type === 'IEND') break;
    p += 12 + len;
  }
  const ch = { 0: 1, 2: 3, 6: 4 }[ct];
  if (!ch) throw new Error('unsupported PNG colour type ' + ct);
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * ch;
  const px = new Uint8Array(w * h * ch);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    const src = y * (stride + 1) + 1;
    const dst = y * stride;
    for (let i = 0; i < stride; i++) {
      const a = i >= ch ? px[dst + i - ch] : 0;
      const b = y > 0 ? px[dst - stride + i] : 0;
      const c = i >= ch && y > 0 ? px[dst - stride + i - ch] : 0;
      let v = raw[src + i];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) {
        const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      px[dst + i] = v & 255;
    }
  }
  return { w, h, ch, px };
}
