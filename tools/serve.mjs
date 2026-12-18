// Tiny static dev server with no-cache headers. Usage: node tools/serve.mjs [port] [root] [--review]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const port = +(process.argv[2] || 5173);
const root = path.resolve(process.argv[3] || '.');
import { transform } from 'esbuild';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.jsx': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.gz': 'application/octet-stream', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(root, p);
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('not found'); }
    if (process.argv.includes('--review') && p === '/index.html') {
      res.writeHead(200, { 'Content-Type': TYPES['.html'], 'Cache-Control': 'no-store' });
      res.end(fs.readFileSync(file, 'utf8').replace('</body>', '<script type="module" src="/tools/building-review.js"></script></body>'));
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
