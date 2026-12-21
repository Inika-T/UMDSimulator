// Takes the still picture the title screen shows while the campus is built (src/title.webp): the first view of the title
// flyover. Run it again when the Mall changes a lot. Usage: node tools/title.mjs [url of a running game]
import fs from 'node:fs';
import { chromium } from 'playwright';

const url = process.argv[2] || 'http://localhost:5173/', W = 2200, H = 946; // wide: narrower windows crop the sides
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } }), errors = [];
page.on('pageerror', (e) => errors.push(String(e.stack || e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
try {
  await page.goto(url);
  await page.waitForFunction(() => (window.sim && !document.querySelector('#menu').hidden) || document.querySelector('#loaderr').style.display === 'block', null, { timeout: 240000, polling: 200 });
  const picture = await page.evaluate(async ([w, h]) => {
    const s = window.sim; if (!s) throw Error(document.querySelector('#loaderr').textContent);
    const y = s.height(0, 0), at = [120, y + 55, 0]; // the same as the flyover's start (src/main.js)
    s.setQuality('high'); s.camAt(...at, 0, y + 12, 0, 50); s.step(2);
    await s.settle?.();
    s.stream.update(at[0], at[2], at[1] - s.height(at[0], at[2]), 1e9); s.step(30);
    s.renderer.setPixelRatio(1); s.renderer.setSize(w, h, false); s.camera.aspect = w / h; s.camera.updateProjectionMatrix(); s.step(1);
    return document.querySelector('#view').toDataURL('image/webp', 0.62).split(',')[1];
  }, [W, H]);
  fs.writeFileSync('src/title.webp', Buffer.from(picture, 'base64'));
  console.log(`src/title.webp: ${W} x ${H}, ${Math.round(fs.statSync('src/title.webp').size / 1024)} KB`);
  const real = errors.filter((e) => !/404|Failed to load resource/.test(e)); if (real.length) console.log('errors while it ran:', real.slice(0, 5));
} finally { await browser.close(); }
