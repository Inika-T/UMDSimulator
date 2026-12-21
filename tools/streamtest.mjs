// Production build check: node tools/build.mjs then node tools/streamtest.mjs.
// The static server deliberately disables the HTTP cache.
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const server = spawn(process.execPath, ['tools/serve.mjs', '5197', 'dist'], { stdio: ['ignore','pipe','inherit'] });
let browser;
try {
  await new Promise((resolve, reject) => {
    server.stdout.once('data', resolve);
    server.once('exit', () => reject(Error('Could not start test server')));
  });
  browser = await chromium.launch({ channel: 'chromium', args: ['--ignore-gpu-blocklist','--enable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  // Keep the cold visit's save to exercise starting a game that is already in progress.
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  const settled = async () => {
    await page.waitForFunction(() => !sim.bldg.stream.waiting, null, { timeout: 60000 });
    return page.evaluate(() => {
      const { stream, jobs, autoPreset } = sim.bldg;
      const active = stream.cells.filter(c => c.mesh?.visible);
      for (const c of active) {
        if (c.proxied || !c.mesh.geometry.attributes.position.count) throw Error('Invalid model swap ' + c.key);
      }
      return { ...stream.stats, threaded: jobs.threaded, autoPreset, visible: active.length, total: stream.cells.length };
    });
  };
  async function visit(label) {
    await page.goto('http://localhost:5197/', { waitUntil: 'commit' });
    await page.waitForFunction(() => performance.getEntriesByName('umd-menu').length > 0);
    if (label === 'Returning') await page.waitForFunction(() => !!window.sim, null, { timeout: 180000 });
    assert.equal(await page.textContent('[data-act=play]'), 'Start Game');
    await page.fill('#pname','Streaming');
    // Check the first frame after a real press. Opening the audio device in
    // pointerdown or click used to hold up the percentage on a cold start.
    await page.evaluate(() => {
      const button = document.querySelector('[data-act=play]');
      const controls = document.querySelector('#run-intro');
      const intro = controls.querySelector('button');
      window.percentages = [];
      // Sample once per frame so writing all the numbers in a loop won't pass.
      function sample() {
        const active = controls.hidden ? button : intro;
        const match = active.textContent.match(/(\d+)%$/);
        if (match && +match[1] !== window.percentages.at(-1)) window.percentages.push(+match[1]);
        if (controls.hidden || intro.disabled) requestAnimationFrame(sample);
      }
      const Context = window.AudioContext;
      let audioOpened = false, onPress;
      button.addEventListener('pointerdown', () => {
        onPress = button.textContent;
        requestAnimationFrame(sample);
      }, { once: true });
      if (Context) window.AudioContext = class extends Context {
        constructor(...args) { audioOpened = true; super(...args); }
      };
      window.firstPress = new Promise(resolve => {
        button.addEventListener('click', e => requestAnimationFrame(() => {
          if (Context) window.AudioContext = Context;
          resolve({ onPress, text: button.textContent, audioOpened, ms: Math.round(performance.now() - e.timeStamp) });
        }), { once: true });
      });
    });
    await page.click('[data-act=play]');
    const press = await page.evaluate(() => window.firstPress);
    console.log('First Start Game frame', press);
    assert.match(press.onPress, /[1-9]\d?%$/);
    assert.match(press.text, /^Loading… [1-9]\d?%$/);
    assert.equal(press.audioOpened, false);
    await page.waitForFunction(() => window.sim && !document.querySelector('#run-intro').hidden, null, { timeout: 180000 });
    const before = await page.evaluate(() => sim.game.S.runTime);
    if (label === 'Returning') assert.ok(await page.evaluate(() => sim.game.S.started));
    await page.waitForSelector('#run-intro button:enabled');
    assert.equal(await page.evaluate(() => sim.game.S.runTime), before);
    const values = await page.evaluate(() => window.percentages);
    assert.equal(values[0], Number(press.onPress.match(/(\d+)%$/)[1]));
    assert.deepEqual(values, Array.from({ length: 101 - values[0] }, (_, i) => values[0] + i));
    assert.equal(values.at(-1), 100);
    assert.equal(await page.textContent('#run-intro h2'), 'Controls');
    assert.equal(await page.textContent('#run-intro button'), 'Press Space to continue');
    const times = await page.evaluate(() => ({
      menu: Math.round(performance.getEntriesByName('umd-menu')[0].startTime), intro: Math.round(performance.now()),
    }));
    await page.keyboard.press('Space');
    assert.ok(await page.isHidden('#run-intro'));
    await page.keyboard.down('KeyW');
    await page.waitForFunction(t => sim.game.S.started && sim.game.S.runTime > t, before);
    await page.keyboard.up('KeyW');
    await page.evaluate(() => sim.game.save());
    times.walk = Math.round(await page.evaluate(() => performance.now()));
    const info = await settled();
    console.log(label, times, info);
    assert.ok(info.visible > 0 && info.visible < info.total / 3);
    return info;
  }
  const cold = await visit('Cold');
  assert.ok(cold.threaded && cold.loads && !cold.hits && !cold.fallbacks);
  const warm = await visit('Returning');
  assert.ok(warm.hits > 0 && !warm.fallbacks);
  await page.evaluate(() => {
    sim.setQuality('high');
    sim.teleport(-55, -127, 0);
    sim.camAt(-55, sim.ground(-55,-127)+1.7, -127, -34, 5, -127);
    sim.step();
  });
  await settled();
  const doors = await page.evaluate(() => {
    const { lm, player, interiors } = sim;
    const doors = lm.doors.find(d => d.key === 'esj').entrances.filter(e => e.x < -36);
    for (const e of doors) {
      const room = interiors.enter('esj', player, e);
      if (room.key !== (e.door.interiorFloor || 'esj')) throw Error('Wrong ESJ floor');
      interiors.leave(player);
      if (Math.hypot(player.st.pos.x-e.x, player.st.pos.z-e.z) > 0.01) throw Error('Wrong ESJ exit');
    }
    return doors.length;
  });
  assert.equal(doors, 9);
  await page.evaluate(() => {
    sim.camAt(null);
    sim.teleport(1100, -900, 0);
    sim.step();
    sim.teleport(-850, 650, 0);
    sim.step();
  });
  const jumped = await settled();
  console.log('After jumps', jumped);
  assert.ok(jumped.evicted > 0 && jumped.loads > warm.loads);
  assert.equal(await page.evaluate(() => sim.bench(1).quality), 'high');
  await page.addInitScript(() => { window.Worker = undefined; Object.defineProperty(window, 'caches', { value: undefined }); });
  await page.route('**/model-*.bin', route => route.fulfill({ status: 503, body: '' }));
  const blocked = await visit('No worker, storage or models');
  assert.ok(!blocked.threaded && blocked.fallbacks > 0);
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  server.kill();
}
