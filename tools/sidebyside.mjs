// Side-by-side image of a real photo and an in-game shot at equal height, labelled "real" / "in game" with a caption.
// Usage: node tools/sidebyside.mjs <real.jpg> <game.jpg> <out.jpg> "<caption>"
// One lightweight headless page (2D canvas, no WebGL). Finds Playwright and Chromium the way tools/shoot.mjs does.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';

const SCRATCH = 'C:/Users/kerry/AppData/Local/Temp/claude/C--Users-kerry-UMDSimulator/d778e55e-9a66-4f25-9003-83e0445faa11/scratchpad';
const [real, game, out, caption = ''] = process.argv.slice(2);
if (!real || !game || !out) { console.log('usage: node tools/sidebyside.mjs <real.jpg> <game.jpg> <out.jpg> "<caption>"'); process.exit(1); }
const uri = (f) => 'data:image/' + (/\.png$/i.test(f) ? 'png' : 'jpeg') + ';base64,' + fs.readFileSync(f).toString('base64');

let chromium;
try { ({ chromium } = await import('playwright')); } catch {
  const req = createRequire(path.join(process.env.PLAYWRIGHT_DIR || SCRATCH, 'node_modules', 'x.js'));
  ({ chromium } = req('playwright'));
}
const pwDir = path.join(os.homedir(), 'AppData/Local/ms-playwright');
let exe = process.env.CHROME;
if (!exe && fs.existsSync(pwDir)) for (const d of fs.readdirSync(pwDir).filter((d) => d.startsWith('chromium-')).sort().reverse()) {
  for (const sub of ['chrome-win64', 'chrome-win']) { const p = path.join(pwDir, d, sub, 'chrome.exe'); if (!exe && fs.existsSync(p)) exe = p; }
}
const browser = await chromium.launch({ executablePath: exe });
const page = await browser.newPage();
const data = await page.evaluate(async ([a, b, cap]) => {
  const load = (u) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('bad image')); i.src = u; });
  const [A, B] = await Promise.all([load(a), load(b)]);
  const H = Math.min(900, Math.max(A.naturalHeight, B.naturalHeight)), wa = Math.round(A.naturalWidth * H / A.naturalHeight), wb = Math.round(B.naturalWidth * H / B.naturalHeight);
  const GAP = 8, BAR = 44, c = document.createElement('canvas'); c.width = wa + GAP + wb; c.height = H + BAR;
  const g = c.getContext('2d');
  g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(A, 0, BAR, wa, H); g.drawImage(B, wa + GAP, BAR, wb, H);
  g.font = 'bold 20px sans-serif'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
  g.fillText('real', 10, BAR / 2); g.fillText('in game', wa + GAP + 10, BAR / 2);
  g.font = '16px sans-serif'; g.fillStyle = '#ccc'; g.textAlign = 'right'; g.fillText(cap, c.width - 10, BAR / 2);
  return c.toDataURL('image/jpeg', 0.9);
}, [uri(real), uri(game), caption]);
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'));
console.log('saved', out);
await browser.close();
