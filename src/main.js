// UMD Simulator: boot, world build, title flyover, input, frame loop, quality, debug handles.
import * as THREE from 'three';
import { loadData, makeHeight, decodeRing } from './data.js';
import { applyGrades } from './grades.js';
import { U, applyTimeOfDay } from './gfx.js';
import { makeSky } from './sky.js';
import { buildTerrain } from './terrain.js';
import { buildingSteps, pip } from './buildings.js';
import { treeSteps } from './trees.js';
import { makeCollision, loadBuildingSolids } from './collision.js';
import { buildLandmarks, SKIP_IDS } from './landmarks.js';
import { buildProps } from './props.js';
import { buildMall, pavingMaterials } from './mall.js';
import { installWalks, makeSurface, buildWalks, RAMP_LEN, RAMP_SIDE } from './walks.js';
import { makeStream, travelForecast, initialQuality } from './stream.js';
import { meshJobs } from './mesh-jobs.js';
import { makeLoadProgress, makePace, spawnProgress, SPAWN_PERCENT } from './steps.js';
import { SPAWN, cutRamps } from './mall-plan.js';
import { makePlayer } from './player.js';
import { DEFAULT_LOOK, cleanLook, storedLook } from './looks.js';
import { makePortrait } from './portrait.js';
import { makeGame } from './game.js';
import { makeQuestMarkers } from './quest-markers.js';
import { placeDoors } from './doors.js';
import { buildInteriors } from './interiors.js';
import { makeNoseRub } from './noserub.js';
import { makeSplash } from './splash.js';
import { makeNPCs } from './npcs.js';
import { makeBumps } from './bumps.js';
import { makeTraffic } from './traffic.js';
import { makeWeather } from './weather.js';
import { makeSeasons } from './seasons.js';
import { makeSquirrels } from './squirrels.js';
import { buildPurpleLine } from './purpleline.js';
import { buildDowntown } from './downtown.js';
import { makeSteam } from './steam.js';
import { SEMESTER_SECONDS } from './game.js';
import { makeEvents } from './events.js';
import { makeUI } from './ui.js';
import { online } from './online.js';
import { readSpot, spotText } from './spot.js';
import { loadSpecs } from './bldg/index.js';
import { makeTour } from './tour.js';
import { buildHuey } from './huey.js';
import { makeShuttle } from './shuttle.js';
import { buildHenson } from './henson.js';
import { buildTurfFriends, buildCameos } from './friends.js';
import { makeNpcTags } from './npc-tags.js';
import { buildCircleGuide } from './circle-guide.js';
import { makeSound } from './sound.js';
import { makeSoundscape } from './soundscape.js';
import { makeSurfaceMap } from './audio/surface.js';
import { makeSession } from './mp/session.js';
import { makeBuildingLabels } from './labels.js';
import { normCode, CODE_RE } from './mp/rules.js';

const $ = (s) => document.querySelector(s);
const loadBar = $('#loadbar'), loadFill = $('#loadbar b'), loadMsg = $('#loadmsg');
// A timer can beat even the first frame on a busy machine. Wait for a
// paint opportunity in a visible tab, and keep loading if it goes hidden.
const frame = () => new Promise(resolve => {
  if (document.hidden) { setTimeout(resolve, 60); return; }
  const id = requestAnimationFrame(() => {
    document.removeEventListener('visibilitychange', hidden);
    setTimeout(resolve, 0);
  });
  function hidden() {
    cancelAnimationFrame(id);
    resolve();
  }
  document.addEventListener('visibilitychange', hidden, { once: true });
});
function fail(err) {
  console.error(err);
  if (!booted) { failed = true; $('#menu').hidden = true; $('#title').className = 'loading'; }
  const e = $('#loaderr'); e.style.display = 'block';
  e.textContent = (err && err.message) || String(err);
  loadMsg.textContent = 'Something went wrong while building the campus.';
}
let booted = false, menuUp = false, failed = false; // After the menu opens, boot().catch handles build failures.
window.addEventListener('error', (e) => { if (!booted && !menuUp) fail(e.error || e.message); });
window.addEventListener('unhandledrejection', (e) => { if (!booted && !menuUp) fail(e.reason); });
const slowTimer = setTimeout(() => { if (!booted) loadMsg.textContent += ' Still building: big campus, give it a few more seconds.'; }, 12000);

// ------------------------------------------------------------------ settings
const SETTINGS_KEY = 'umdsim.settings';
const settings = Object.assign({ quality: 'auto', timeMode: 'cycle', sens: 1, invert: false, fov: 55, crowd: 'normal', season: 'auto' }, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'));
const saveSettings = () => localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
const look = { ...DEFAULT_LOOK };
try { Object.assign(look, storedLook(JSON.parse(localStorage.getItem('umdsim.look')))); } catch { /* local storage unavailable */ }

const MODE_KEYS = { Digit1: 'walk', Digit2: 'skate', Digit3: 'scooter', Digit4: 'bike', Digit5: 'jetpack' };

const PRESETS = {
  low: { dpr: 1, shadow: 512, trees: 160, buildings: 750, scale: 0.8 },
  medium: { dpr: 1.5, shadow: 1024, trees: 220, buildings: 950, scale: 1 },
  high: { dpr: 2, shadow: 2048, trees: 280, buildings: 1200, scale: 1 },
};

async function boot() {
  const canvas = $('#view');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(settings.fov, innerWidth / innerHeight, 0.3, 9000);

  // ------------------------------------------------------------------ title screen
  // Warm up both renderers behind the still picture. Then the menu is usable
  // while the rest of the campus is built in short steps.
  const { turn, run: inSteps, pauseUntil } = makePace();
  const title = $('#title'), menu = $('#menu');
  let mode = 'title', ready = false, hurry = false; // hurry: Play was pressed before the campus was ready
  const later = new Set(), whenReady = (f) => { if (ready) f(); else later.add(f); };
  const wear = () => player.ch.applyLook(look);
  const ui = makeUI();
  const sound = makeSound(() => settings.sound !== false, () => settings.music !== false); ui.sound = sound.play; ui.soundAt = sound.playAt; // generated effects and music; the title screen has the switches
  sound.setVolume(settings.sfxVol ?? 1, settings.musicVol ?? 1);
  const progress = makeLoadProgress(), playButton = menu.querySelector('[data-act=play]');
  let percent = 0, showPercent = false, paintingPress = false, firstPercentFrame = false;
  function playLabel() {
    if (ready && game.S.finished) playButton.textContent = 'Graduation results';
    else if (!showPercent) playButton.textContent = 'Start Game';
    else playButton.textContent = `${hurry ? 'Loading…' : 'Start Game ·'} ${percent}%`;
  }
  function displayLoad(value) {
    if (value === percent) return;
    percent = value;
    loadFill.style.transform = `translateX(${value - 100}%)`;
    loadBar.setAttribute('aria-valuenow', value);
    if (showPercent) playLabel();
  }
  function showProgress() {
    // The next title frame might already be due. Keep the number from
    // pointerdown on screen for that frame before advancing the counter.
    if (!showPercent) firstPercentFrame = true;
    showPercent = true;
    playLabel();
  }
  function goIn() {
    hurry = showPercent = false;
    playLabel();
    if (mode === 'title' && !ui.modalOpen()) openPlay();
  }
  displayLoad(progress.advance(0));
  playLabel();
  let portrait;
  const student = () => portrait ??= makePortrait($('#student-title .student-portrait'),look);
  // Your account on the title screen: signed in with Google (a username on the global leaderboard), or signed out
  // with a guest name kept in this browser for its own leaderboard. With no server (the plain dev server) it's the guest
  // name only, as before.
  const nameIn = $('#pname'), nameBox = $('#namebox'), hint = $('#namehint'), acct = $('#account');
  // Show the number on press, before release. Only a completed click starts
  // the game. Don't let opening the audio device block the first paint.
  function unlockSound(e) {
    if ((e.target === playButton && (e.button === 0 || e.key === 'Enter' || e.key === ' ')) ||
        (e.target === nameIn && e.key === 'Enter')) {
      showProgress();
      return;
    }
    sound.unlock();
  }
  addEventListener('pointerdown', unlockSound, true);
  addEventListener('keydown', unlockSound, true);
  addEventListener('click', (e) => {
    const button = e.target.closest?.('button, [role=button], .key-btn');
    if (button && button !== playButton) sound.play('click');
  }, true);
  const loadName = () => { if (document.activeElement !== nameIn) try { nameIn.value = localStorage.getItem('umdsim.name') || ''; } catch { /* private mode */ } };
  const saveName = () => { try { localStorage.setItem('umdsim.name', nameIn.value.trim().slice(0, 24)); } catch { /* private mode */ } };
  const tell = (text) => { hint.textContent = text; hint.hidden = !text; };
  let anonOk = false; // a second press with no name plays anonymously
  let askedName = false; // the "pick a username" box pops up once by itself
  loadName();
  function clearNamePrompt() { nameBox.classList.remove('need'); acct.classList.remove('need'); tell(''); }
  nameIn.addEventListener('input', () => { saveName(); clearNamePrompt(); });
  function showAccount() {
    const me = online.me;
    acct.hidden = !online.available;
    $('#acct-on').hidden = !me?.username; $('#acct-pick').hidden = !me || !!me.username; $('#acct-off').hidden = !online.available || !!me;
    $('#acct-name').textContent = me?.username || '';
    nameBox.hidden = !!me;
    $('#namewhat').textContent = online.available ? '(guest: this computer only)' : '(for the leaderboard)';
    if (me) { acct.classList.remove('need'); nameBox.classList.remove('need'); if (/^Sign in|^Pick a name/.test(hint.textContent)) tell(''); }
  }
  function maybeAskName() {
    if (askedName || mode !== 'title' || menu.hidden || ui.modalOpen() || !online.me || online.me.username) return;
    askedName = true; ui.pickUsername(() => {});
  }
  let savedAppearance = false;
  online.onChange(showAccount);
  online.init().then(() => {
    // back from Google's sign-in page
    const auth = new URLSearchParams(location.search).get('auth');
    if (auth) { history.replaceState(null, '', location.pathname); if (auth === 'failed') tell("Sign-in didn't work. Try again, or play as a guest."); }
    // your look follows your account (for your profile now, and other players later)
    if (online.me?.look && !savedAppearance) {
      Object.assign(look, DEFAULT_LOOK, cleanLook(online.me.look));
      whenReady(wear);
      if (mode !== 'customize') portrait?.dress(look);
      try { localStorage.setItem('umdsim.look', JSON.stringify(look)); } catch { /* private mode */ }
    }
    else if (online.me) online.saveLook({ ...look });
    maybeAskName();
    if (joinCode && online.rooms) whenReady(() => {
      if (mode !== 'title') return;
      openPlay(joinCode);
      if (online.me?.username || nameIn.value.trim()) joinLobby(joinCode).then((r) => r.message && session.ui.joinFailed(r.message));
    });
  });
  nameIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) pressStart(); } });
  function toTitle() {
    mode = 'title'; document.exitPointerLock?.();
    mapOpen = false; $('#bigmap').hidden = true;
    $('#hud').hidden = true; title.classList.remove('out', 'loading', 'building'); menu.hidden = false;
    $('#toasts').hidden = !game.S.finished;
    loadName(); showAccount(); maybeAskName();
    playLabel();
  }
  function pressStart() {
    if (hurry || paintingPress) return;
    hurry = !online.ready || online.rooms || (ready && game.S.finished) || named();
    if (hurry && anonOk) clearNamePrompt();
    showProgress();
    paintingPress = true;
    const painted = frame();
    pauseUntil(painted);
    painted.then(() => {
      paintingPress = false;
      if (hurry) whenReady(goIn);
      sound.unlock(); sound.play('click');
    });
  }
  // A lobby with friends, or your solo run. Without the online server, straight to solo.
  const joinCode = normCode(new URLSearchParams(location.search).get('join'));
  function openPlay(code = '') {
    if (!online.rooms) { startPlay(); return; }
    session.ui.playMenu({
      available: true, solo: game.S.finished ? 'Graduation results' : 'Start Game', signedIn: !!online.me?.username, canHost: !!online.me,
      name: nameIn.value, code, onSolo: startPlay, onCreate: createLobby, onJoin: joinLobby,
      onName: (v) => { nameIn.value = v.slice(0, 24); saveName(); }, onSignIn: () => online.signIn(),
    });
  }
  async function createLobby(set) {
    const r = await online.createRoom(set);
    if (!r.ok) return { ok: false, message: r.message };
    session.join(r.data.code);
    return { ok: false, message: `Lobby ${r.data.code} made. Joining…` };
  }
  async function joinLobby(code) {
    if (!CODE_RE.test(code)) return { ok: false, message: 'Lobby codes are 5 letters and numbers.' };
    const r = await online.roomInfo(code);
    if (!r.ok) return { ok: false, message: r.status === 404 ? `No lobby with the code ${code}.` : r.message };
    if (r.data.online >= r.data.max) return { ok: false, message: 'That lobby is full.' };
    session.join(code);
    return { ok: false, message: 'Joining…' };
  }
  // the room said welcome: into the world (kind: 'new', or 'back' after a reload with a run saved for this lobby)
  function enterLobby(kind) {
    if (ui.modalOpen()) ui.closeModal();
    if (kind === 'back' && game.S.pos) {
      const [x, z, facing, roomKey] = game.S.pos;
      const room = interiors.enter(roomKey, player);
      player.teleport(x, z, facing);
      if (room) player.st.pos.y = room.y0;
    } else spawnAt(session.st.you);
    if (game.riding || player.st.mode !== 'walk') { player.setMode('walk'); }
    mode = 'play'; title.classList.add('out'); $('#hud').hidden = false; $('#toasts').hidden = false; ui.setMode(player.st.mode);
    if (session.st.phase === 'play') canvas.requestPointerLock?.()?.catch?.(() => {}); // the waiting room keeps the mouse free for its settings
    ui.startHud(game, player, game.hour);
    ui.toast(`Lobby ${session.st.code}`, 'L for the lobby and its settings, Enter to chat, Tab for the scoreboard. Face another player: X punch, K kiss, Z pick up, G give.');
  }
  // false the first time, when you have no name yet: it asks for one, or for a second press
  function named() {
    if (online.me || nameIn.value.trim() || anonOk) return true;
    anonOk = true;
    if (online.available) { acct.classList.add('need'); tell('Sign in to put your times on the global leaderboard, or press Start Game again to play as a guest.'); }
    else { nameBox.classList.add('need'); tell('Pick a name, or press Start Game again to stay Anonymous Terp.'); nameIn.focus(); }
    return false;
  }
  function startPlay() {
    if (game.S.finished) { game.showGraduation(); return; }
    saveName();
    if (!named()) return;
    tell('');
    nameIn.blur(); // typing focus would swallow the game's keys
    mode = 'play'; title.classList.add('out'); $('#hud').hidden = false; $('#toasts').hidden = false; ui.setMode(player.st.mode);
    openRunIntro();
  }
  menu.addEventListener('click', (e) => {
    const a = e.target.closest('button')?.dataset.act; if (!a) return;
    if (a === 'play') pressStart();
    if (a === 'customize') {
      mode = 'customize'; title.classList.add('out');
      ui.customize(look, student(), draft => {
        savedAppearance = true;
        Object.assign(look,draft);
        whenReady(wear);
        try { localStorage.setItem('umdsim.look', JSON.stringify(look)); } catch { /* private mode */ }
        online.saveLook({ ...look });
      }, () => {
        portrait.attach(null); portrait.dress(look);
        mode = 'title'; title.classList.remove('out'); playLabel();
        menu.querySelector('[data-act=customize]').focus({preventScroll:true});
      });
    }
    if (a === 'leaderboard') ui.leaderboard(null, loadName); // the board has its own name box: keep the two in step
    if (a === 'signin') online.signIn();
    if (a === 'signout') online.signOut();
    if (a === 'profile' && online.username) ui.profile(online.username, () => {});
    if (a === 'pickname') ui.pickUsername(() => {});
    if (a === 'settings') ui.settings(settings, onSettings, () => {});
    if (a === 'controls') ui.controls(() => {});
    if (a === 'sound') { settings.sound = settings.sound === false; saveSettings(); soundLabel(); sound.unlock(); sound.play('good'); }
    if (a === 'music') { settings.music = settings.music === false; saveSettings(); soundLabel(); sound.unlock(); }
  });
  const soundLabel = () => {
    menu.querySelector('[data-act=sound]').textContent = `Sound: ${settings.sound === false ? 'off' : 'on'}`;
    menu.querySelector('[data-act=music]').textContent = `Music: ${settings.music === false ? 'off' : 'on'}`;
  };
  soundLabel();
  function revealMenu() {
    if (menuUp || failed) return;
    title.classList.replace('loading', 'building'); menu.hidden = false; menuUp = true;
    performance.mark('umd-menu');
    maybeAskName(); // sign-in may have finished during warm-up
    pauseUntil(frame());
  }
  let turned = 0, lastProgress = performance.now(), finishing = false;
  const menuBy = lastProgress + 1500;
  function updateTitle(now) {
    if (ready || failed) return;
    if (firstPercentFrame) firstPercentFrame = false;
    else displayLoad(progress.advance(now - lastProgress, finishing));
    lastProgress = now;
    // Slow map downloads shouldn't keep the controls hidden.
    if (!menuUp && now >= menuBy) revealMenu();
    if (menuUp && !paintingPress && (now - turned >= 1000 / 20 || mode === 'customize')) {
      student().update(Math.min(0.1, (now - turned) / 1000));
      turned = now;
    }
    requestAnimationFrame(updateTitle);
  }
  await frame();
  const jobs = meshJobs();
  student().update(0); // create the portrait and compile its shaders before Play is clickable
  await frame();
  const gl2 = canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' });
  if (!gl2) throw new Error('This browser does not support WebGL 2, which UMD Simulator needs. Try a recent Chrome, Edge, Firefox or Safari.');
  const autoPreset = initialQuality(gl2, navigator);
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl2, antialias: true });
  renderer.setClearColor(0x1a1512);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  // Requesting an extension or reading a limit waits for every queued GPU command, such as shader
  // compiles. Make the queries three.js would otherwise make mid-load while the GPU is still idle.
  renderer.extensions.has('KHR_parallel_shader_compile');
  renderer.capabilities.getMaxAnisotropy();
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail(new Error('The graphics context was lost. Reload the page to continue (your progress is saved).')); });
  requestAnimationFrame(updateTitle);

  // sun with a shadow box that follows the player
  const sun = new THREE.DirectionalLight(0xffffff, 1);
  sun.castShadow = true;
  const sc = sun.shadow.camera; sc.left = -95; sc.right = 95; sc.top = 95; sc.bottom = -95; sc.near = 1; sc.far = 900;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.5;
  scene.add(sun, sun.target);

  const part = async (end, msg) => {
    progress.begin(end);
    if (msg) loadMsg.textContent = msg;
    await turn();
  };

  loadMsg.textContent = 'Downloading map data…';
  const downloaded = progress.begin(16);
  const { world, terrain, walks } = await loadData('data/', downloaded, turn);
  const height = makeHeight(terrain);
  const specs = await loadSpecs(); await turn();
  applyGrades(height, terrain, world, specs, true); await turn();
  // from here on every path and road is the baked one; `ground` is the terrain with them in
  installWalks(world, walks); cutRamps(walks.ramps, RAMP_LEN, RAMP_SIDE); await turn();
  const surface = world.surface = makeSurface(walks, height, terrain.core), { ground } = surface;

  await part(24, 'Painting the ground…');
  const stream = makeStream(); // the detailed ground, built around the camera
  const T = await inSteps(buildTerrain(world, terrain, height, scene, surface, stream, pavingMaterials(), jobs));
  scene.add(makeSky());
  // Start the ground textures (and shaders already in the scene) while the CPU builds the buildings.
  // compile traverses the whole scene, so avoid repeating it at every step.
  renderer.compile(scene, camera);
  for (const map of T.maps) { renderer.initTexture(map); await turn(); }

  revealMenu();
  await part(40, 'Raising buildings…');
  const skip = new Set(SKIP_IDS);
  const col = makeCollision(height, ground);
  const tB = performance.now();
  if (/[?&](nobldg|bldgtest)\b/.test(location.search)) delete world.models;
  const B = await inSteps(buildingSteps(world, scene, skip, { specs, col, height, lawnMaterial: T.lawnMaterial, jobs }));
  await inSteps(T.finish());
  const visit = readSpot(new URLSearchParams(location.search).get('spot'));
  const start = visit ? [visit.x, visit.z] : SPAWN.solo;
  B.updateVisibility(...start, PRESETS[settings.quality === 'auto' ? autoPreset : settings.quality].buildings);
  console.info(`[bldg] buildings built in ${(performance.now() - tB).toFixed(0)} ms`);
  loadBuildingSolids(col, B.collide);
  const buildingsById = new Map(world.buildings.map((b) => [b.id, b]));

  await part(45, 'Planting trees for October…');
  const trees = await inSteps(treeSteps(world, height, scene, col, surface));

  await part(59, 'Placing Testudos…');
  const lm = await inSteps(buildLandmarks({ world, height: ground, col, scene, buildingsById, specs })); await turn();
  placeDoors({ lm, doors: B.detail?.doors, col }); // the E spots move onto real doors
  const interiors = buildInteriors({ scene, col, lm }); // rooms behind some of those doors
  await turn();
  const mall = buildMall({ height, col, scene }); // the Mall's raised walks and furniture
  buildWalks({ S: surface, scene, mats: pavingMaterials(), stream }); // and everywhere else's
  // The flyover and spawn share this stretch of the Mall. Include its road,
  // slab and lawn shaders in the warm-up, even if Play was pressed early.
  stream.update(...start, 0, 10);
  renderer.compile(scene, camera);
  await part(68);
  const props = await inSteps(buildProps({ world, height: ground, col, scene }));

  await part(75, 'Waking up students…');
  const player = makePlayer(scene, col, height);
  player.ch.applyLook(look);
  const events = makeEvents({ lm, scene });
  const game = makeGame({ world, lm, col, scene, height: ground, ui, player, props, visiting: !!visit });
  await turn();
  const questMarkers = makeQuestMarkers();
  const rub = makeNoseRub({ scene, lm, player, col });
  game.onRub = rub.start;
  const splash = makeSplash({ scene });
  ui.splashFx = splash.burst;
  await turn();
  const npcs = makeNPCs({ world, height, col, scene }); await turn();
  { // a student knocked flying thumps where they were (bumps.js and the jetpack both go through npcs.knock)
    const knock = npcs.knock;
    npcs.knock = (n, vx, vy, vz) => { ui.soundAt?.('bump', n.x, n.z, { power: Math.min(1, Math.hypot(vx, vz) / 10), ref: 9, range: 60 }); return knock(n, vx, vy, vz); };
  }
  const traffic = makeTraffic({ world, height: ground, scene });
  const applyCrowd = () => { npcs.setDensity(settings.crowd); traffic.setDensity(settings.crowd); };
  applyCrowd();
  await part(82);
  const weather = makeWeather({ scene, trees, height: ground });
  const purpleLine = buildPurpleLine({ scene, height, ground, col });
  await turn();
  const downtown = buildDowntown({ world, scene, height: ground }); await turn();
  // students keep out of the fenced work zones and the McKeldin fountain (its five basins and the hedge planter uphill)
  const F = lm.fountain;
  const inFountain = (x, z) => {
    if (!F) return false;
    const u = (x - F.cx) * F.lx + (z - F.cz) * F.lz, v = -(x - F.cx) * F.lz + (z - F.cz) * F.lx; // u runs downhill
    return Math.abs(v) < F.wid / 2 + 1.1 && u > -F.len / 2 - 13.5 && u < F.len / 2 + 1.1;
  };
  npcs.block((x, z) => purpleLine.closedAt(x, z) || inFountain(x, z));
  const steam = makeSteam({ scene, height: ground });
  const seasons = makeSeasons({ world, trees, npcs, weather, ui, steam });
  seasons.update(settings.season, game, SEMESTER_SECONDS);
  const squirrels = makeSquirrels({ scene, trees, height: ground, col, game, ui });
  game.onOffer = squirrels.raid;
  await turn();
  const tourGroup = makeTour({ world, scene, height:npcs.floorAt, crowd:npcs });
  const huey = buildHuey({ scene, col, height: ground, world });
  const stopAt = (key, name) => { const l = world.landmarks[key]; return l ? { key, name, x: l.x / 10, z: l.z / 10 } : null; };
  const shuttle = makeShuttle({ world, scene, height: ground, stops: [stopAt('stamp', 'Stamp Student Union'), stopAt('iribe', 'Iribe Center')].filter(Boolean), count: 3 }); // a short loop: a bus about every minute
  const soundscape = makeSoundscape({ sound, surface: makeSurfaceMap(T.coreCanvas, T.coreBox, 2048, jobs), player, game, interiors, weather, shuttle, traffic, npcs, lm, events, camera }); // what you hear, frame by frame
  ui.musicDuck = () => soundscape.music.duck(); // fanfares lower the music for a moment
  ui.buses = () => shuttle?.buses.map((b) => b.st) || []; ui.busStops = () => shuttle?.stops || []; // for the maps
  ui.doneQuests = () => game.S.quests.filter((q) => q.done).map((q) => q.id); // finished ones leave a green star
  await turn();
  const henson = buildHenson({ world, scene, col, height: ground });
  const busPeople = [];
  const npcTags = makeNpcTags();
  const circleGuide = buildCircleGuide({ scene, col, height, lm, tags: npcTags }); // the glowing student who walks the Circle dare
  await turn();
  const turfFriends = buildTurfFriends({ scene, col, height, lm, tags: npcTags });
  const cameos = buildCameos({ scene, col, height, lm, world, props, diamond: B.detail?.notes?.diamond, tags: npcTags }); // Samarth, Thomas, Alan, Lily, Colin and a friend at Centreville: they wave when you walk up
  game.attach({ squirrels, tour: tourGroup, huey, events, shuttle, henson, turfFriends, downtown, courts: B.detail?.courts || [], pools: B.detail?.pools || [], arches: B.detail?.arches || [], specs, rooms: interiors });
  events.onScore = game.onScore;
  await turn();
  await ui.initMap(world, T.coreCanvas, T.coreBox, lm, props);

  // ------------------------------------------------------------------ place names (for banners)
  const IMPORTANT = new Set(Object.values(world.landmarks).map((l) => l.n).filter(Boolean));
  for (const t of lm.testudos) IMPORTANT.add('Testudo · ' + t.name);
  const namedPlaces = world.places.map((p) => ({ n: p.n, r: decodeRing(p.p) }));
  const labels = makeBuildingLabels(world); // every named building, by a sphere around it (src/labels.js)
  function placeAt(x, y, z) {
    for (const t of lm.testudos) if (Math.hypot(x - t.x, z - t.z) < 6) return { n: 'Testudo · ' + t.name, k: 'Statue' };
    if (lm.circle && Math.hypot(x - lm.circle.x, z - lm.circle.z) < 7) return { n: 'The Circle of Failure', k: 'Do not step in the middle' };
    for (const it of lm.interact) if (Math.hypot(x - it.x, z - it.z) < it.r + 4) return { n: it.name, k: it.bar ? 'Route 1' : it.greek ? 'Fraternity Row' : 'Campus' };
    if (!interiors.current) { const b = labels.at(x, y, z); if (b) return { n: b.n, k: 'Building' }; } // (rooms float above their building)
    let best = null;
    for (const p of namedPlaces) if (pip(x, z, p.r)) { if (!best || p.r.length < best.r.length) best = p; }
    return best ? { n: best.n, k: 'Campus' } : null;
  }

  // ------------------------------------------------------------------ quality
  let quality = settings.quality === 'auto' ? autoPreset : settings.quality, renderScale = 1;
  function applyQuality() {
    const p = PRESETS[quality];
    const maxPx = quality === 'high' ? 3.7e6 : quality === 'medium' ? 2.3e6 : 1.0e6;
    let dpr = Math.min(devicePixelRatio, p.dpr) * renderScale * p.scale;
    const px = innerWidth * innerHeight * dpr * dpr; if (px > maxPx) dpr *= Math.sqrt(maxPx / px);
    if (canvas.width !== Math.floor(innerWidth * dpr) || canvas.height !== Math.floor(innerHeight * dpr) || renderer.getPixelRatio() !== dpr) {
      renderer.setDrawingBufferSize(innerWidth, innerHeight, dpr);
    }
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    if (sun.shadow.mapSize.x !== p.shadow) { sun.shadow.mapSize.set(p.shadow, p.shadow); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    renderer.shadowMap.needsUpdate = true;
    trees.NEAR.r = p.trees;
    player.cam.fov = settings.fov;
  }
  addEventListener('resize', applyQuality);
  applyQuality();

  // ------------------------------------------------------------------ state + input
  const keys = {};
  const input = { f: false, b: false, l: false, r: false, run: false, jump: false, push: false, throttle: false };
  let hour = 9.0, mapOpen = false;
  // the clock is the game's: one day per semester (8 AM to 2 AM), unless the settings hold it at morning
  const startAt = ([x, z]) => { player.teleport(x, z, SPAWN.yaw); player.cam.yaw = SPAWN.yaw; player.cam.pitch = 0.18; };
  const spawn = () => startAt(SPAWN.solo);
  spawn();
  // lobby players line up across the Mall in rows of four (n: their number in the lobby)
  const spawnAt = (n) => startAt(SPAWN.friends[(n - 1) % SPAWN.friends.length]);
  // multiplayer: your lobby, once you're in one (src/mp/session.js). Made below, once the title screen exists.
  let session = null;
  // every session starts on McKeldin Mall, the middle of campus (quest progress is kept)

  const runIntro = $('#run-intro'), introButton = runIntro.querySelector('button');
  let preparingSpawn = null;
  const running = () => mode === 'play' && runIntro.hidden && !ui.modalOpen();
  function openRunIntro() {
    for (const code in keys) keys[code] = false;
    preparingSpawn = spawnProgress(performance.now());
    introButton.disabled = true;
    introButton.textContent = `Loading… ${SPAWN_PERCENT}%`;
    runIntro.hidden = false;
    document.exitPointerLock?.();
  }
  function updateRunIntro() {
    const value = preparingSpawn(performance.now(), stream.waiting || B.stream.waiting);
    if (value !== null) {
      const label = `Loading… ${value}%`;
      if (introButton.textContent !== label) introButton.textContent = label;
      return;
    }
    preparingSpawn = null;
    introButton.textContent = 'Press Space to continue';
    introButton.disabled = false;
    introButton.focus({ preventScroll: true });
  }
  function dismissRunIntro() {
    if (preparingSpawn || runIntro.hidden) return;
    runIntro.hidden = true;
    canvas.requestPointerLock?.()?.catch?.(() => {});
    ui.startHud(game, player, game.hour);
    if (!game.S.started && interiors.has('centreville')) ui.toast('You live in Centreville Hall', 'Your dorm is on North Campus. Walk in the front door (E) for your room and the laundry room.');
  }
  introButton.addEventListener('click', dismissRunIntro);
  // screenshot mode: hides every overlay (CSS in style.css), leaving the 3D view
  const togglePhoto = () => { const on = document.body.classList.toggle('photo'); document.getElementById('photobtn').textContent = on ? '📷 Show HUD' : '📷 Hide HUD'; };
  document.getElementById('photobtn').addEventListener('click', (e) => { togglePhoto(); e.currentTarget.blur(); });
  document.getElementById('pausebtn').addEventListener('click', openPause);
  addEventListener('keydown', (e) => {
    if (!runIntro.hidden) {
      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) dismissRunIntro();
      }
      return;
    }
    if (e.code === 'Space' && e.repeat && !keys.Space) return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    keys[e.code] = true;
    if (mode !== 'play') return;
    if (e.code === 'KeyH' && !e.repeat && !ui.modalOpen()) { togglePhoto(); return; }
    if (e.code === 'Escape') {
      if (!e.repeat && !ui.modalOpen() && document.pointerLockElement !== canvas) openPause();
      return;
    }
    if (e.code === 'Tab' && session?.active) { e.preventDefault(); session.ui.showScore(true); return; }
    if (ui.modalOpen()) return;
    if (session?.active && (e.code === 'Enter' || e.code === 'NumpadEnter') && !e.repeat) { e.preventDefault(); for (const k in keys) keys[k] = false; session.ui.openChat(); return; }
    if (e.code === 'KeyG' && !e.repeat && session?.active) { session.give(); return; }
    if (e.code === 'KeyL' && !e.repeat && session?.active) { openLobbyPanel(); return; }
    if (e.code === 'KeyM') { toggleMap(); return; }
    if (e.code === 'KeyB' && !e.repeat && lost) { returnToCampus(); return; }
    // in a lobby: X punch, K kiss, Z pick up (drop / throw while carrying); Space jumps off a head (src/mp/acts.js)
    if (e.code === 'KeyX' && !e.repeat && !session?.carried && game.punchFriend()) { e.preventDefault(); return; } // James and Leeann
    if (session?.key(e.code)) { e.preventDefault(); return; }
    if (session?.carried && e.code !== 'KeyQ' && e.code !== 'KeyI') return; // on someone's head: Space is the way down
    const want = MODE_KEYS[e.code];
    if (player.st.rag && (e.code === 'KeyE' || e.code === 'KeyJ' || want)) return; // knocked down: no hopping on anything
    if (game.onBus) { if (e.code === 'KeyE') game.leaveBus(); return; } // on the Shuttle-UM: E gets off at a stop
    if (e.code === 'KeyI' && !e.repeat) ui.showRideTip(player.st.mode);
    if (e.code === 'KeyE' && !e.repeat) game.interact(false);
    // 1 walk, 2 your skateboard (anywhere), 3 e-scooter or 4 bike (a parked one next to you), 5 jetpack. The key of
    // the mode you're in puts you back on foot.
    if (want && !e.repeat) {
      if (want === player.st.mode || want === 'walk') toWalk();
      else if (want === 'skate') { if (player.st.onGround) { toWalk(); setMode('skate'); } }
      else if (want === 'jetpack') { toWalk(); setMode('jetpack'); player.liftoff(); }
      else { toWalk(); game.rideNearest(want); }
    }
    if (e.code === 'KeyJ' && !e.repeat && player.st.mode !== 'jetpack') { toWalk(); setMode('jetpack'); player.liftoff(); } // jetpack on (with a hop); held, J thrusts like Space
    if (e.code === 'KeyR' && !e.repeat) input.push = true;
    if (e.code === 'KeyF' && !e.repeat) game.eat();
    if (e.code === 'KeyO') game.interact(true);
    if (e.code === 'KeyT' && !e.repeat) game.refresh(); // Waitlist Warrior: refresh Testudo (mash it)
    if (e.code === 'KeyQ' && !e.repeat) {
      const list = $('#questlist');
      list.hidden = !list.hidden;
    }
    if (e.code === 'Space') e.preventDefault();
  });
  addEventListener('keyup', (e) => { keys[e.code] = false; if (e.code === 'Tab') session?.ui.showScore(false); });
  addEventListener('blur', () => { for (const key in keys) keys[key] = false; input.push = false; session?.ui.showScore(false); });
  // wind streaks on the screen edges once you are near the bike's top speed (17 m/s); eases in and out
  const windEl = $('#wind');
  let wind = 0;
  function windFx(dt) {
    const want = settings.hussEffects && player.st.mode === 'bike' && !player.st.rag ? Math.max(0, Math.min(1, (player.cam.speed - 13.5) / 3)) : 0;
    wind += (want - wind) * Math.min(1, dt * 4);
    windEl.style.opacity = wind < 0.01 ? '0' : (wind * 0.85).toFixed(2);
  }
  // Lost: past the edge of the map (no ground out there). A button appears, and B or a click puts you back at the start.
  let lost = false;
  const lostBtn = $('#lost');
  const offMap = (x, z) => { const b = T.outerBox; return x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1; };
  function lostTick() {
    const p = player.st.pos, now = mode === 'play' && !interiors.current && !game.onBus && !session?.carried && offMap(p.x, p.z);
    if (now !== lost) { lost = now; lostBtn.hidden = !now; }
  }
  function returnToCampus() {
    if (!lost) return;
    toWalk();
    if (session?.active) spawnAt(session.st.you); else spawn();
    lostTick();
    ui.toast('Back on campus', 'You are at the start again, by McKeldin Mall.', 'good');
  }
  lostBtn.addEventListener('click', () => { returnToCampus(); canvas.requestPointerLock?.()?.catch?.(() => {}); });
  function toWalk() { if (game.riding) game.park(); if (player.st.mode !== 'walk') setMode('walk'); }
  // the bottom prompt with the carry keys added (carrying: Z drop, X throw beside the ride's own E; carried: Space)
  function withCarry(base) {
    const h = session?.hint(); if (!h) return base; if (!base) return h;
    return { keys: [...h.keys, ...(base.keys || [[base.key || 'E', base.label], ...(base.alt ? [['O', base.alt]] : [])])], stay: true };
  }
  function setMode(m) { if (game.riding && game.riding.kind !== m) game.park(); player.setMode(m); ui.setMode(m); }
  function toggleMap() {
    mapOpen = !mapOpen; $('#bigmap').hidden = !mapOpen; sound.play('map');
    if (mapOpen && document.pointerLockElement !== canvas) canvas.requestPointerLock?.()?.catch?.(() => {});
  }

  // mouse look: pointer lock, with drag-to-look as a fallback
  let dragging = false;
  canvas.addEventListener('mousedown', (e) => {
    if (mode !== 'play' || ui.modalOpen()) return;
    if (document.pointerLockElement !== canvas) { canvas.requestPointerLock?.()?.catch?.(() => {}); dragging = true; }
  });
  addEventListener('mouseup', () => { dragging = false; });
  addEventListener('mousemove', (e) => {
    if (mode !== 'play' || ui.modalOpen()) return;
    if (document.pointerLockElement !== canvas && !dragging) return;
    const s = 0.0024 * settings.sens;
    player.cam.yaw -= e.movementX * s;
    player.cam.pitch = Math.max(-0.45, Math.min(1.25, player.cam.pitch + e.movementY * s * (settings.invert ? -1 : 1)));
  });
  addEventListener('wheel', (e) => { if (mode === 'play') player.cam.fov = Math.max(40, Math.min(80, player.cam.fov + Math.sign(e.deltaY) * 2)); }, { passive: true });
  function openPause() {
    if (mode !== 'play' || !runIntro.hidden || ui.modalOpen() || game.S.finished) return;
    if (mapOpen) { mapOpen = false; $('#bigmap').hidden = true; }
    if (document.body.classList.contains('photo')) togglePhoto();
    for (const key in keys) keys[key] = false;
    pauseMenu();
    if (document.pointerLockElement === canvas) document.exitPointerLock();
  }
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement !== canvas) openPause();
  });

  function pauseMenu() {
    if (session?.active) { lobbyMenu(); return; }
    const b = ui.openModal(`<h2>Paused</h2><p>${game.semName(game.S.sem)} · run time is paused.</p>
      <div class="actions" style="flex-direction:column;align-items:stretch">
        <button class="primary" data-a="resume">Resume</button><button data-a="map">Campus map</button><button data-a="settings">Settings</button>
        <button data-a="controls">Controls</button><button data-a="feedback">Submit feedback</button><button data-a="leaderboard">Leaderboard</button><button data-a="restart">Restart run</button><button data-a="title">Quit to title</button></div>`, () => {});
    b.addEventListener('click', (e) => {
      const a = e.target.dataset.a; if (!a) return;
      if (a === 'resume') { ui.closeModal(); canvas.requestPointerLock?.(); }
      if (a === 'map') { ui.closeModal(); toggleMap(); }
      if (a === 'settings') ui.settings(settings, onSettings, pauseMenu);
      if (a === 'controls') ui.controls(pauseMenu);
      if (a === 'feedback') feedbackMenu(pauseMenu);
      if (a === 'leaderboard') ui.leaderboard(null, pauseMenu);
      if (a === 'restart') { ui.closeModal(); game.reset(); spawn(); setMode('walk'); openRunIntro(); }
      if (a === 'title') { ui.closeModal(); toTitle(); }
    });
  }
  // L, or the bar's Lobby button: the waiting room (with its settings) before the start, the lobby menu after.
  // Either one frees the mouse so its buttons can be clicked.
  function openLobbyPanel() {
    if (session.st.phase === 'lobby') session.ui.lobby(); else lobbyMenu();
    document.exitPointerLock?.();
  }
  // Esc in a lobby: the campus keeps going while this is open
  function lobbyMenu() {
    const st = session.st, host = session.isHost;
    const b = ui.openModal(`<h2>Lobby ${st.code}</h2><p>${st.phase === 'lobby' ? (host ? 'You are the host: start the game when everyone is in.' : 'Waiting for the host to start.') : 'The campus keeps going while this is open.'}</p>
      <div class="actions" style="flex-direction:column;align-items:stretch">
        <button class="primary" data-a="resume">Resume</button>
        ${st.phase === 'lobby' ? `<button data-a="lobby">${host ? 'Lobby & settings · start the game' : 'Waiting room'}</button>` : ''}${st.phase === 'results' ? '<button data-a="results">Final standings</button>' : ''}
        <button data-a="invite">Copy invite link</button><button data-a="map">Campus map</button><button data-a="settings">Settings</button>
        <button data-a="controls">Controls</button><button data-a="feedback">Submit feedback</button><button data-a="leaderboard">Leaderboard</button><button data-a="leave">Leave lobby</button></div>`, () => {});
    b.addEventListener('click', (e) => {
      const a = e.target.dataset.a; if (!a) return;
      if (a === 'resume') { ui.closeModal(); canvas.requestPointerLock?.(); }
      if (a === 'lobby') session.ui.lobby();
      if (a === 'results') session.ui.results(st.results);
      if (a === 'invite') session.ui.copyInvite(e.target);
      if (a === 'map') { ui.closeModal(); toggleMap(); }
      if (a === 'settings') ui.settings(settings, onSettings, lobbyMenu);
      if (a === 'controls') ui.controls(lobbyMenu);
      if (a === 'feedback') feedbackMenu(lobbyMenu);
      if (a === 'leaderboard') ui.leaderboard(null, lobbyMenu, 0, 'mp');
      if (a === 'leave') { ui.closeModal(); session.leave(); }
    });
  }
  // where you are and where you look, for a feedback report
  const spotNow = () => { const { pos, facing, mode: ride } = player.st, { yaw, pitch, fov } = player.cam; return spotText({ x: pos.x, y: pos.y, z: pos.z, facing, yaw, pitch, fov, hour, ride, room: interiors.current?.key }); };
  // and back to one: the same place and view, held still until a key moves you
  let held = false;
  function visitSpot(s) {
    if (s.room && interiors.has(s.room)) interiors.enter(s.room, player);
    setMode(s.ride); player.teleport(s.x, s.z, s.facing); player.st.pos.y = s.y;
    Object.assign(player.cam, { yaw: s.yaw, pitch: s.pitch, fov: s.fov }); game.debug.hour(s.hour);
    held = true; mode = 'play'; title.classList.add('out'); $('#hud').hidden = false; $('#toasts').hidden = false;
    ui.toast('Spot from a feedback report', 'You are standing where it was sent from, with the same view. Move to look around. Nothing here is saved.');
  }
  function feedbackMenu(back) {
    const spot = spotNow();
    const panel = ui.openModal(`<h2>Submit feedback</h2>
      <form class="feedback-form">
        <label>Category<select name="category" required>
          <option value="">Choose a category</option><option value="bug">Bug</option>
          <option value="building-redesign">Building redesign request</option>
          <option value="building-interior">Building interior request</option>
        </select></label>
        <label>Details<textarea name="message" rows="4" maxlength="4000" required
          placeholder="Include the building name or location if it helps."></textarea></label>
        <div class="actions"><button type="button" data-capture>Capture game view</button>
          <button type="button" data-remove hidden>Remove picture</button></div>
        <img alt="Screenshot attached to this report" hidden>
        <div class="actions"><button type="submit" class="primary">Send feedback</button>
          <button type="button" data-back>Back</button></div>
        <small>Your position in the game and the direction you are looking are sent with it.</small>
        <div role="status"></div>
      </form>`, back);
    const form = panel.querySelector('form');
    const preview = form.querySelector('img');
    const remove = form.querySelector('[data-remove]');
    const status = form.querySelector('[role="status"]');
    let screenshot = null;
    form.querySelector('[data-back]').onclick = back;
    form.querySelector('[data-capture]').onclick = () => {
      try {
        renderer.render(scene, camera);
        const picture = document.createElement('canvas');
        const scale = Math.min(1, 1100 / Math.max(canvas.width, canvas.height));
        picture.width = Math.max(1, Math.round(canvas.width * scale));
        picture.height = Math.max(1, Math.round(canvas.height * scale));
        picture.getContext('2d').drawImage(canvas, 0, 0, picture.width, picture.height);
        const url = picture.toDataURL('image/jpeg', 0.68);
        if (!url.startsWith('data:image/jpeg;base64,') || url.length > 300000) throw Error();
        screenshot = url.split(',')[1];
        preview.src = url;
        preview.hidden = remove.hidden = false;
        status.textContent = 'Picture attached.';
      } catch {
        status.textContent = 'Could not capture the picture. You can still send feedback.';
      }
    };
    remove.onclick = () => {
      screenshot = null;
      preview.removeAttribute('src');
      preview.hidden = remove.hidden = true;
      status.textContent = 'Picture removed.';
    };
    form.onsubmit = async event => {
      event.preventDefault();
      const { category, message } = Object.fromEntries(new FormData(form));
      if (!message.trim()) { status.textContent = 'Enter some details first.'; return; }
      const controls = [...form.elements];
      controls.forEach(control => { control.disabled = true; });
      status.textContent = 'Sending…';
      try {
        const response = await fetch('/api/feedback', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category, message, screenshot, spot }),
        });
        if (!response.ok) {
          const error = await response.json().catch(() => ({}));
          throw Error(error.message || 'Could not send feedback. Please try again.');
        }
        if (panel.isConnected) {
          const sent = ui.openModal('<h2>Feedback sent</h2><div class="actions"><button class="primary">Back to menu</button></div>', back);
          sent.querySelector('button').onclick = back;
        }
      } catch (error) {
        status.textContent = error.message;
        controls.forEach(control => { control.disabled = false; });
      }
    };
  }
  function onSettings() { sound.setVolume(settings.sfxVol ?? 1, settings.musicVol ?? 1); saveSettings(); if (!ready) { later.add(onSettings); return; } applyCrowd(); quality = settings.quality === 'auto' ? autoPreset : settings.quality; renderScale = 1; applyQuality(); }
  ui.onNewRun = () => { game.reset(); spawn(); setMode('walk'); toTitle(); };
  ui.onGraduate = toTitle;

  const tour = ['mckeldin', 'stamp', 'secu', 'iribe', 'y', 'xfinity', 'clarice', 'south'].map((k) => world.landmarks[k]).filter(Boolean)
    .map((l) => ({ x: l.x / 10, z: l.z / 10 }));
  tour.unshift({ x: 0, z: 0 });
  let tourT = 0, still = $('#still'), stillAt = 0; // the picture over the campus while it's being built

  session = makeSession({
    scene, game, player, props, ui, tour: tourGroup, shuttle, events, input,
    getLook: () => ({ ...look }), getName: () => (online.username || nameIn.value.trim()).slice(0, 20),
    onEnter: enterLobby, onLeave: () => { setMode('walk'); toTitle(); }, spawn: spawnAt,
    inRoom: () => !!interiors.current, sound,
  });
  ui.map.others = () => session.dots();
  session.ui.openMenu = openLobbyPanel;

  // ------------------------------------------------------------------ frame loop
  const clock = new THREE.Clock();
  const bannerAt = new Map(); // place name -> when its banner last showed
  let hudT = 0, placeT = 0, lastPlace = null, autoT = 0, autoTimes = [], autoWait = 3, simTime = 0;
  let nextShadow = 0;
  let nextMap = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) game.save();
    else { clock.getDelta(); autoT = 0; autoTimes = []; }
  });
  const camYawFor = () => player.cam.yaw;
  let lastPush = 0, lastBoom = 0, wasRag = false, stride = 0, saying = null; const hussAt = new THREE.Vector3(), carStops = [], busStops3 = [], busEye = new THREE.Vector3(); let busYaw = null;
  const say = (text) => { saying = text; }; // popped off the player after the camera moves this frame
  const bumps = makeBumps({ player, npcs, traffic, game, col, height: ground, say, others: { near: (x, z, r, out) => (session.active ? session.near(x, z, r, out) : (out.length = 0, out)), hit: (n, vx, vy, vz) => session.hit(n, vx, vy, vz) } });
  let camOverride = null;

  let activityMode = 'menu';
  const forecast = travelForecast();
  function step(dt) {
    if (mode === 'title' || mode === 'customize') student().update(dt);
    if (mode === 'customize') return;
    simTime += dt;
    U.uTime.value = simTime;
    const run = running();
    const playing = run && !game.S.finished && (!session.active ||
      (session.st.phase === 'play' && session.st.status === 'online' && game.S.started));
    const nextMode = playing ? (session.active ? 'multi' : 'solo') : 'menu';
    if (activityMode !== nextMode) {
      activityMode = nextMode;
      document.dispatchEvent(new CustomEvent('umd:mode', { detail: nextMode }));
    }
    game.clockHeld = settings.timeMode === 'hold' && !session.active; // a lobby shares one clock
    hour = game.clockHeld ? 9.0 : game.hour;
    applyTimeOfDay(hour);

    if (mode === 'play') {
      input.f = !!(keys.KeyW || keys.ArrowUp); input.b = !!(keys.KeyS || keys.ArrowDown);
      input.l = !!(keys.KeyA || keys.ArrowLeft); input.r = !!(keys.KeyD || keys.ArrowRight);
      input.run = !!(keys.KeyR || keys.ShiftLeft || keys.ShiftRight); // R is the one go-faster key (Shift still sprints)
      input.jump = !!(keys.Space || (keys.KeyJ && player.st.mode === 'jetpack')); input.throttle = !!keys.KeyR;
      if (run && session.carried) { // on someone's head: you go where they go
        session.ride();
        game.update(dt, true);
      } else if (run && game.onBus && shuttle) { // riding the Shuttle-UM: you go where the bus goes
        player.teleport(shuttle.st.x, shuttle.st.z, shuttle.st.yaw);
        game.update(dt, true);
      } else if (run && held) {
        held = !(input.f || input.b || input.l || input.r || input.jump || input.push);
      } else if (run) {
        const { propHit } = player.update(dt, input, camYawFor());
        if (player.st.mode === 'skate') keys.Space = false; // one trick per press
        const busHit = shuttle?.pushOut(player.st.pos); // no walking through a bus
        if (busHit?.front && busHit.v > 6) game.busHit(busHit); // you got in front of one too late for it to stop
        bumps.update(propHit);
        rub.update(dt, input);
        splash.update(dt);
        game.update(dt, true);
        B.detail?.tick(player, ui); // spec'd pools: swim + splash
        player.st.swim = !!B.detail?.pools.some((pl) => pl.inside); // in a pool (Pool Day counts the metres)
        game.S.pos = [player.st.pos.x, player.st.pos.z, player.st.facing];
        if (interiors.current) game.S.pos.push(interiors.current.key);
      }
      input.push = false; // one push per R press
      forecast(interiors.current ? null : player.st.pos, dt, stream);
      player.updateCamera(camera, dt);
      windFx(dt);
      if (game.onBus && shuttle?.seat(busEye)) { // riding: you look around from inside the cabin, and turn with the bus
        const by = shuttle.st.yaw;
        if (busYaw == null) { player.cam.yaw = by; player.cam.pitch = 0.06; } else player.cam.yaw += Math.atan2(Math.sin(by - busYaw), Math.cos(by - busYaw));
        busYaw = by;
        const cp = Math.cos(player.cam.pitch);
        camera.position.copy(busEye);
        camera.lookAt(busEye.x + Math.sin(player.cam.yaw) * cp, busEye.y - Math.sin(player.cam.pitch), busEye.z + Math.cos(player.cam.yaw) * cp);
      } else busYaw = null;
      if (player.st.pushN !== lastPush) { lastPush = player.st.pushN; if (settings.hussEffects) say('Huss'); } // movement sounds are separate
      if (saying) { hussAt.set(player.st.pos.x, player.st.pos.y + 1.2, player.st.pos.z).project(camera); ui.huss((hussAt.x + 1) / 2 * innerWidth, (1 - hussAt.y) / 2 * innerHeight, saying); saying = null; }
    } else if (mode === 'title') {
      // flyover: circle each landmark in turn
      if (!still) tourT += dt; // it starts where the still picture was taken
      const seg = 11, i = Math.floor(tourT / seg) % tour.length, f = (tourT % seg) / seg;
      const t = tour[i], a = f * 1.3 + i * 2.1, R = 120, y = height(t.x, t.z);
      camera.position.set(t.x + Math.cos(a) * R, y + 55 - f * 12, t.z + Math.sin(a) * R);
      camera.lookAt(t.x, y + 12, t.z);
      camera.fov = 50; camera.updateProjectionMatrix();
      const n = (i + 1) % tour.length;
      if (f > 0.3) stream.ahead(tour[n].x + Math.cos(n * 2.1) * R, tour[n].z + Math.sin(n * 2.1) * R, 55);
      else stream.ahead();
    }
    if (camOverride) { const c = camOverride; stream.ahead(); camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); camera.fov = c[6]; camera.updateProjectionMatrix(); } // sim.camAt (screenshots)

    // game days: crowds whenever a game quest is active
    const S = game.S;
    // a semester with a football quest is game day all day: finishing the quest doesn't empty the stadium
    events.setOn('secu', S.quests.some((q) => q.kind === 'game' && q.at === 'secu'));
    const turtle = game.turtleOpen; // Fear the Turtle: a game is on at Ludwig and the Terps score often
    events.setOn('ludwig', turtle || S.quests.some((q) => q.kind === 'game' && q.at === 'ludwig' && !q.done));
    events.setRate('ludwig', turtle ? 1 / 22 : 0.02, turtle ? 0.75 : 0.62);
    huey?.setTailgate(events.events.secu?.on);
    huey?.update(dt);
    tourGroup?.update(run || mode === 'title' ? dt : 0, mode === 'play' ? player.st.pos : null);
    if (shuttle) { // the buses brake for students and for you in their lane
      shuttle.focus(player.st.pos.x, player.st.pos.z);
      shuttle.update(run || mode === 'title' ? dt : 0, (x, z) => { busPeople.length = 0; return npcs.near(x, z, 30, busPeople); }, mode === 'play' && !game.onBus ? player.st.pos : null, traffic.cars);
    }
    events.update(dt,camera.position);
    if (lm.fountain) lm.fountain.jets.children.forEach((j, k) => { j.scale.y = 1 + 0.06 * Math.sin(simTime * 5 + k * 1.7); }); // falls shimmer over the weirs

    const focus = mode === 'play' ? player.st.pos : camera.position;
    trees.update(focus.x, focus.z);
    props.update(focus.x, focus.z);
    const liveDt = run || mode === 'title' ? dt : 0; // crowds and cars hold still while paused
    npcs.update(liveDt, focus.x, focus.z, shuttle?.buses, camera);
    npcs.near(focus.x, focus.z, 45, carStops); // cars stop for students near you...
    for (let i = 0; i < shuttle.buses.length; i++) { // ...and give way to the Shuttle-UM: its nose, middle and tail
      const s = shuttle.buses[i].st, fx = Math.sin(s.yaw), fz = Math.cos(s.yaw);
      for (let k = 0; k < 3; k++) { const o = busStops3[i * 3 + k] ||= { x: 0, z: 0 }; o.x = s.x + fx * (k - 1) * 4.6; o.z = s.z + fz * (k - 1) * 4.6; carStops.push(o); }
    }
    traffic.setObstacles(carStops);
    traffic.update(liveDt, focus.x, focus.z, camera);
    seasons.update(settings.season, game, SEMESTER_SECONDS);
    weather.update(focus.x, focus.z);
    weather.setIndoors(!!interiors.current);
    squirrels.update(liveDt, focus.x, focus.z, mode === 'play' ? player.st.speed : 0, { off: 0, low: 0.5, normal: 1, high: 1 }[settings.crowd] ?? 1, !!interiors.current || !!lm.mck?.inside(player.st.pos)); // Crowds setting (the pool tops out at normal)
    // shadow box follows the focus, snapped to texels to avoid shimmer
    const texel = (sc.right - sc.left) / sun.shadow.mapSize.x;
    const fx = Math.round(focus.x / texel) * texel, fz = Math.round(focus.z / texel) * texel;
    const fy = height(focus.x, focus.z);
    // Reuse the depth map between shadow updates. Refresh immediately when the camera jumps across campus.
    if (simTime >= nextShadow || Math.hypot(fx - sun.target.position.x, fz - sun.target.position.z) > 8) {
      renderer.shadowMap.needsUpdate = true;
      nextShadow = simTime + (quality === 'low' ? 1 / 15 : 1 / 30);
    }
    sun.target.position.set(fx, fy, fz);
    sun.position.set(fx + U.uSunDir.value.x * 400, fy + U.uSunDir.value.y * 400, fz + U.uSunDir.value.z * 400);
    sun.target.updateMatrixWorld();
    U.uCamPos.value.copy(camera.position);

    questMarkers.group.visible = mode === 'play';
    if (mode === 'play') questMarkers.frame(camera);
    if (mode === 'play') {
      hudT += dt;
      if (hudT > 0.2) {
        hudT = 0;
        ui.hud(game, player, hour);
        const action = session.carried ? null : game.onBus ? game.busPrompt : game.hint(player.st.pos.x, player.st.pos.z);
        ui.prompt(run ? withCarry(action) : null, session.carried || game.onBus);
      }
      if (ui.mode !== player.st.mode) ui.setMode(player.st.mode); // e.g. the jetpack dropping you back to walking on landing
      if (simTime >= nextMap) {
        nextMap = simTime + 1 / 20;
        const targets = game.questTargets();
        questMarkers.update(targets, player.st.pos, game.flyerCall);
        if (mapOpen) ui.drawBigMap(player.st.pos.x, player.st.pos.z, targets, player.cam.yaw);
        else ui.drawMinimap(player.st.pos.x, player.st.pos.z, player.cam.yaw, player.st.facing, targets);
      }
      placeT += dt;
      if (placeT > 0.25) {
        placeT = 0;
        const pl = placeAt(player.st.pos.x, player.st.pos.y, player.st.pos.z);
        const n = pl ? pl.n : null;
        // a building's name shows again only after a while (walking back and forth between two doesn't keep flashing)
        if (n !== lastPlace) {
          lastPlace = n;
          const again = pl?.k !== 'Building' || simTime - (bannerAt.get(n) ?? -1e9) > 20;
          if (pl && again && (pl.k === 'Building' || IMPORTANT.has(n) || /Testudo|Circle|Mall|Fraternity|Field|Stadium/.test(n))) { ui.banner(pl.k, n); bannerAt.set(n, simTime); }
        }
      }
    }
    session.update(dt, camera, run);
    lostTick();
    turfFriends?.update(dt, player.st.pos.x, player.st.pos.z);
    if (mode === 'play') cameos.update(dt, player.st.pos.x, player.st.pos.z);
    circleGuide?.update(dt, player.st.pos, mode === 'play' && game.dareOpen && player.st.mode === 'walk');
    npcTags.update(camera, mode === 'play' && !interiors.current);
    soundscape.update(dt, { mode, run, hour, thrust: !!input.jump });
    B.updateVisibility(camera.position.x, camera.position.z, PRESETS[quality].buildings, stream.target, preparingSpawn ? 6 : undefined);
    const flying = mode === 'play' && player.st.mode === 'jetpack' && !player.st.onGround;
    const fastFlight = flying && (player.st.vel.y > 1 || Math.hypot(player.st.dashX, player.st.dashZ) > 18);
    T.updateDetail(camera.position, renderer, !fastFlight);
    stream.update(camera.position.x, camera.position.z, camera.position.y - height(camera.position.x, camera.position.z), preparingSpawn ? 8 : undefined);
    renderer.render(scene, camera);
  }

  let fastWindows = 0, climbed = false;
  function loop() {
    requestAnimationFrame(loop);
    const elapsed = clock.getDelta(), dt = Math.min(elapsed, 0.05);
    if (paintingPress && mode === 'title') return;
    // Resizing clears the WebGL drawing buffer. Adjust quality before drawing this frame.
    // Judge the typical frame, not the average. Loading hitches just after Play and the odd garbage
    // collection would otherwise lower the resolution, and every resize stalls for about 0.2 s.
    if (settings.quality !== 'auto' || mode !== 'play') { autoWait = 3; autoT = 0; autoTimes = []; }
    else if (autoWait > 0) autoWait -= elapsed;
    else {
      autoTimes.push(elapsed); autoT += elapsed;
      if (autoT > 2) {
        autoTimes.sort((a, b) => a - b);
        const fps = 1 / autoTimes[autoTimes.length >> 1];
        fastWindows = fps > 58 ? fastWindows + 1 : 0;
        let changed = true;
        if (fps < 45 && quality !== 'low') { quality = quality === 'high' ? 'medium' : 'low'; climbed = true; }
        else if (fps < 45 && renderScale > 0.6) { renderScale = Math.max(0.6, renderScale - 0.1); climbed = true; }
        else if (fastWindows >= 2 && renderScale < 1) renderScale = Math.min(1, renderScale + 0.05);
        // The GPU guess can be cautious: after six smooth seconds, try one tier up, once.
        else if (fastWindows >= 3 && !climbed && quality !== 'high') { quality = quality === 'low' ? 'medium' : 'high'; climbed = true; }
        else changed = false;
        if (changed) { fastWindows = 0; applyQuality(); }
        autoT = 0; autoTimes = [];
      }
    }
    step(dt);
    if (preparingSpawn) updateRunIntro();
    // The still picture fades into the live view once the ground there has its detail, or after four seconds.
    // Game time runs slow when frames do (dt is capped), so count real time.
    if (still && mode === 'title') stillAt ||= performance.now();
    if (still && (mode === 'play' || (mode === 'title' && ((!stream.waiting && !B.stream.waiting) || performance.now() - stillAt > 4000)))) { const s = still; still = null; s.classList.add('gone'); setTimeout(() => s.remove(), 900); }
  }

  // A program's first draw checks its link log and reads its uniform locations from the GPU, and each read
  // waits for every buffer and texture upload queued before it. Do this as soon as the programs have
  // linked, while nothing else is queued.
  async function warmPrograms() {
    await renderer.compileAsync(scene, camera);
    for (const program of renderer.info.programs) program.getUniforms();
  }

  // Prepare the campus around spawn while the loading screen is still up. A one-pixel pass
  // uploads visible buffers and textures without shading an entire aerial view.
  await part(91, 'Preparing campus graphics…');
  const radius = 280;
  const overview = new THREE.OrthographicCamera(-radius, radius, radius, -radius, 1, 550);
  overview.position.set(start[0], 350, start[1]);
  overview.up.set(0, 0, -1);
  overview.lookAt(overview.position.x, 0, overview.position.z);
  const jetVisible = player.V.jetpack.visible;
  try {
    player.V.jetpack.visible = true;
    B.updateVisibility(overview.position.x, overview.position.z, PRESETS[quality].buildings);
    trees.update(overview.position.x, overview.position.z);
    props.update(overview.position.x, overview.position.z);
    T.updateDetail(player.st.pos, renderer);
    ui.drawMinimap(player.st.pos.x, player.st.pos.z, player.cam.yaw, player.st.facing, game.questTargets());
    // Compile once the spawn's buildings, trees and props are in, so no program links in the middle of a draw.
    await warmPrograms(); await part(93);
    renderer.setScissor(0, 0, 1, 1);
    renderer.setScissorTest(true);
    renderer.render(scene, overview);
  } finally {
    renderer.setScissorTest(false);
    player.V.jetpack.visible = jetVisible;
  }
  // Let uploads and the first full-size draw finish behind the loading screen. Poll the fence
  // without blocking the browser's UI thread or carrying that work into the first input frame.
  player.updateCamera(camera, 1 / 60);
  renderer.render(scene, camera);
  const readyFence = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (readyFence) {
    gl2.flush();
    try {
      while (gl2.clientWaitSync(readyFence, 0, 0) === gl2.TIMEOUT_EXPIRED) await frame();
    } finally {
      gl2.deleteSync(readyFence);
    }
  }

  progress.begin(SPAWN_PERCENT);
  loadMsg.textContent = 'First frame…';
  await warmPrograms(); await turn();
  if (!visit && !hurry) { const was = mode; mode = 'title'; step(1 / 60); mode = was; } // (you may be picking clothes)
  // Let the visible number catch up before handing off to the controls at
  // 95%. A hidden tab must never depend on requestAnimationFrame to finish.
  finishing = true;
  while (showPercent && percent < SPAWN_PERCENT && !document.hidden && !failed && mode === 'title') await frame();
  // ------------------------------------------------------------------ debug handles (for testing; harmless in play)
  window.sim = {
    stream, sound, soundscape, THREE, scene, camera, renderer, world, surface, ground, session, online, bldg: { specs, detail: B.detail, stream: B.stream, jobs, autoPreset }, height, col, lm, props, game, player, interiors, tour: tourGroup, huey, shuttle, henson, trees, events, ui, npcs, traffic, bumps, seasons, weather, mall, squirrels, purpleLine, steam,
    circleGuide, turfFriends, downtown,
    teleport: (x, z, yaw) => { player.teleport(x, z, yaw); },
    goto: (key) => {
      const landmark = world.landmarks[key], l = landmark || lm.testudos.find(t => t.name.toLowerCase().includes(key));
      if (l) {
        const x = (landmark ? l.x / 10 : l.x) + 12, z = (landmark ? l.z / 10 : l.z) + 12;
        const entry = col.solidAt(x, z) && lm.interact.find(p => p.key === key && !col.solidAt(p.x, p.z));
        player.teleport(entry ? entry.x : x, entry ? entry.z : z);
      }
      return l;
    },
    hour: (h) => game.debug.hour(h), // sets the semester clock (8 AM start .. 2 AM end)
    look: (yaw, pitch) => { player.cam.yaw = yaw; if (pitch !== undefined) player.cam.pitch = pitch; },
    play: () => startPlay(),
    step: (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) step(dt); },
    snap: (w, h) => { if (w) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); } step(1 / 60); const url = canvas.toDataURL('image/jpeg', 0.85); if (w) applyQuality(); return url; },
    bench: (n = 120) => {
      const gl = renderer.getContext(), px = new Uint8Array(4);
      renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const t0 = performance.now();
      for (let i = 0; i < n; i++) renderer.render(scene, camera);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const ms = (performance.now() - t0) / n;
      return { ms: +ms.toFixed(2), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, glError: gl.getError(), quality, dpr: renderer.getPixelRatio() };
    },
    camAt: (x, y, z, tx, ty, tz, fov = 50) => { camOverride = x == null ? null : [x, y, z, tx, ty, tz, fov]; },
    // Screenshot tools can wait for a newly selected viewpoint without advancing game time.
    settle: async () => {
      const { x, y, z } = camera.position;
      stream.ahead();
      stream.update(x, z, y - height(x,z), Infinity);
      do {
        B.updateVisibility(x, z, PRESETS[quality].buildings, null, Infinity);
        if (B.stream.waiting) await frame();
      } while (B.stream.waiting);
    },
    setQuality: (q) => { settings.quality = q; quality = q === 'auto' ? autoPreset : q; renderScale = 1; applyQuality(); },
    stats: () => ({ buildings: world.buildings.length, buildingTris: B.tris, trees: trees.count, lamps: props.lamps, scooters: props.scooters.length }),
  };

  displayLoad(SPAWN_PERCENT);
  loadMsg.textContent = 'Ready.';
  booted = ready = true; clearTimeout(slowTimer);
  $('#load').hidden = true;
  if (mode === 'title') toTitle(); else title.classList.remove('building');
  if (visit) { later.delete(goIn); hurry = false; visitSpot(visit); }
  for (const f of later) f();
  later.clear();
  loop();
}

boot().catch(fail);
