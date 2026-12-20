// Tiny static dev server with no-cache headers. Usage: node tools/serve.mjs [port] [root] [--review] [--reload]
// --reload: open tabs refresh themselves when a file under src/, data/ or vendor/, or a top-level page file, is saved.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const port = +(process.argv[2] || 5173);
const root = path.resolve(process.argv[3] || '.');
import { transform } from 'esbuild';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.jsx': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.gz': 'application/octet-stream', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

const live = process.argv.includes('--reload'), tabs = new Set();
if (live) {
  let timer;
  fs.watch(root, { recursive: true }, (_, name) => {
    const f = String(name || '').replaceAll('\\', '/');
    if (!/^(src|data|vendor)\/.+\.\w+$|^[^/]+\.(html|css|js)$/.test(f)) return;
    clearTimeout(timer); // one reload for a burst of saves
    timer = setTimeout(() => { for (const tab of tabs) tab.write('data: reload\n\n'); }, 500);
  });
}
const RELOAD = '<script>new EventSource("/__reload").onmessage = () => location.reload();</script>';

http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (live && p === '/__reload') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' });
    res.write('retry: 1000\n\n');
    tabs.add(res);
    return req.on('close', () => tabs.delete(res));
  }
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(root, p);
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('not found'); }
    const review = process.argv.includes('--review');
    if ((review || live) && p === '/index.html') {
      const add = (review ? '<script type="module" src="/tools/building-review.js"></script>' : '') + (live ? RELOAD : '');
      res.writeHead(200, { 'Content-Type': TYPES['.html'], 'Cache-Control': 'no-store' });
      res.end(fs.readFileSync(file, 'utf8').replace('</body>', add + '</body>'));
      return;
    }
    // React components are written in JSX, which a browser can't run: turn each .jsx into plain JS as it is asked for
    // (the production build bundles them with esbuild instead)
    if (file.endsWith('.jsx')) {
      return transform(fs.readFileSync(file, 'utf8'), { loader: 'jsx', jsx: 'automatic', sourcefile: p, sourcemap: 'inline' }).then(
        (out) => { res.writeHead(200, { 'Content-Type': TYPES['.jsx'], 'Cache-Control': 'no-store' }); res.end(out.code); },
        (e) => { res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(String(e.message)); });
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
}).listen(port, '127.0.0.1', () => console.log(`UMD Simulator dev server: http://localhost:${port}/`));
