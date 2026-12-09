// Static build: bundle + minify src/ with esbuild, content-hash the files, copy the data pack, write cache headers.
// Output: dist/ (upload it to any static host). Usage: npm run build
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { build } from 'esbuild';

const DIST = path.resolve('dist');
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });
fs.mkdirSync(path.join(DIST, 'data'), { recursive: true });

const hash = (buf) => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 10);

// 1. JS bundle (three resolved from the vendored copy, react from node_modules)
const res = await build({
  entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false,
  alias: { three: path.resolve('vendor/three.module.js') }, legalComments: 'eof', logLevel: 'warning',
  jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, // the React components in src/react/ (react comes from node_modules)
});
const js = Buffer.from(res.outputFiles[0].contents);
const jsName = `assets/main-${hash(js)}.js`;
fs.writeFileSync(path.join(DIST, jsName), js);

// 2. CSS
const css = Buffer.from((await build({ entryPoints: ['src/style.css'], bundle: true, minify: true, write: false, logLevel: 'warning' })).outputFiles[0].contents);
const cssName = `assets/style-${hash(css)}.css`;
fs.writeFileSync(path.join(DIST, cssName), css);

// 3. data pack (hashed names so it can be cached forever; the manifest maps them)
const manifest = JSON.parse(fs.readFileSync('data/manifest.json', 'utf8'));
const outManifest = { files: {} };
for (const f of Object.keys(manifest.files)) {
  const buf = fs.readFileSync(path.join('data', f));
  fs.writeFileSync(path.join(DIST, 'data', f), buf);
  outManifest.files[f] = buf.length;
}
fs.writeFileSync(path.join(DIST, 'data', 'manifest.json'), JSON.stringify(outManifest));

// 4. index.html: drop the import map, point at the hashed files
let html = fs.readFileSync('index.html', 'utf8');
html = html.replace(/<script type="importmap">[\s\S]*?<\/script>\s*/, '');
html = html.replace('<link rel="stylesheet" href="src/style.css">', `<link rel="stylesheet" href="${cssName}">`);
html = html.replace('<script type="module" src="src/main.js"></script>', `<script type="module" src="${jsName}"></script>`);
fs.writeFileSync(path.join(DIST, 'index.html'), html);

// 5. licences and headers (Netlify / Cloudflare Pages format; ignored elsewhere)
for (const f of ['LICENSE', 'NOTICE.md', 'privacy.html']) if (fs.existsSync(f)) fs.copyFileSync(f, path.join(DIST, f));
fs.writeFileSync(path.join(DIST, '_headers'), [
  '/assets/*', '  Cache-Control: public, max-age=31536000, immutable', '',
  '/data/*', '  Cache-Control: public, max-age=3600', '',
  '/index.html', '  Cache-Control: no-cache', '',
].join('\n'));

// 6. guard: nothing local-only may reach dist/
const bad = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/labs|tools[\\/]|cache|\.env|node_modules/i.test(path.relative(DIST, p))) bad.push(p); } })(DIST);
if (/from ["']\.\.\/tools|labs\//.test(js.toString())) bad.push('bundle references tools/ or labs/');
if (bad.length) { console.error('Build refused, local-only files leaked:', bad); process.exit(1); }

const size = (p) => fs.statSync(path.join(DIST, p)).size;
const total = [jsName, cssName, 'index.html', ...Object.keys(manifest.files).map((f) => 'data/' + f)].reduce((a, p) => a + size(p), 0);
console.log(`dist/ ready: ${jsName} ${(size(jsName) / 1024).toFixed(0)} KB, data ${(Object.values(outManifest.files).reduce((a, b) => a + b, 0) / 1e6).toFixed(2)} MB, total ${(total / 1e6).toFixed(2)} MB`);

// 7. TEMPORARY CLOSURE: ship only a "closed" page (no game bundle, no data pack) so nobody can play or use up Cloudflare
// quota. Revert the commit that added this block (and the 503 in functions/api/[[path]].js) to reopen.
fs.rmSync(path.join(DIST, 'assets'), { recursive: true, force: true });
fs.rmSync(path.join(DIST, 'data'), { recursive: true, force: true });
fs.writeFileSync(path.join(DIST, 'index.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>UMD Simulator</title><meta name="robots" content="noindex">
<style>html,body{margin:0;height:100%;background:#1a1512;color:#fbf7ef;font-family:"Segoe UI",system-ui,sans-serif}
body{display:flex;align-items:center;justify-content:center;text-align:center;padding:0 6vw}h1{font-size:clamp(32px,6vw,64px);text-transform:uppercase;margin:0 0 12px}p{opacity:.7;font-size:18px;margin:0}</style>
</head><body><div><h1>UMD Simulator</h1><p>The game is closed for now. Check back later.</p></div></body></html>
`);
fs.writeFileSync(path.join(DIST, '_headers'), '/index.html\n  Cache-Control: no-cache\n');
console.log('CLOSED: dist/ holds only the closed page.');
