// Headless boot check: serve a folder, open the game in headless Chromium, fail on any console error,
// a stuck loading screen, or a WebGL error. Run before every deploy.
// Needs Playwright once:  npm i -D playwright && npx playwright install chromium
// Usage: node tools/check.mjs [folder=dist]
import { spawn } from 'node:child_process';

const folder = process.argv[2] || 'dist';
let chromium;
try { ({ chromium } = await import('playwright')); } catch {
  console.error('Playwright is not installed. Run: npm i -D playwright && npx playwright install chromium');
  process.exit(2);
}
const port = 5199;
const server = spawn(process.execPath, ['tools/serve.mjs', String(port), folder], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 600));
let failed = false;
try {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://localhost:${port}/`);
  await page.waitForFunction(() => window.sim && !document.querySelector('#menu').hidden, null, { timeout: 120000 });
  const result = await page.evaluate(() => { sim.play(); sim.step(20); const b = sim.bench(10); localStorage.clear(); return b; });
  console.log('boot ok', result);
  if (result.glError !== 0) { console.error('WebGL error', result.glError); failed = true; }
  if (errors.length) { console.error('console errors:\n' + errors.join('\n')); failed = true; }
  await browser.close();
} catch (e) { console.error('check failed:', e.message); failed = true; }
server.kill();
process.exit(failed ? 1 : 0);
