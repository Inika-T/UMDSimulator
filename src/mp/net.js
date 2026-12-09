// The game's line to its lobby: one WebSocket to /api/rooms/:code/ws (server/api.js hands it to the room's Durable
// Object, server/room.js). Keeps an estimate of the server clock, and reconnects after a drop: the room keeps your
// place, so a reconnect (or a page reload) puts you back with the same number and points.
import { MP_VERSION } from './rules.js';

const PING_EVERY = 2500, FAST_PINGS = 6; // a burst of pings when you connect, then one every 2.5 s
const KEEP = 10; // clock samples kept; the one with the shortest round trip wins
// version, replaced by another tab, bad hello, full, idle too long, too many messages: don't retry
const STOP = new Set([4000, 4001, 4002, 4003, 4005, 4006]);
export const GONE = 4004; // (ours, not the server's) the lobby doesn't exist any more

export function makeNet({ onMessage, onStatus }) {
  let ws = null, code = null, hello = null, want = false, tries = 0, retryT = 0, pingT = 0, pings = 0;
  let offset = 0, synced = false;
  const samples = []; // { rtt, offset }
  const stats = { rtt: 0, jitter: 0, sent: 0, recv: 0, bytesIn: 0, bytesOut: 0, closes: [] }; // closes: [code, why] (diagnostics)
  const local = () => performance.timeOrigin + performance.now();
  const status = (s, info) => onStatus?.(s, info);

  function url() { return (location.protocol === 'https:' ? 'wss:' : 'ws:') + '//' + location.host + '/api/rooms/' + code + '/ws'; }
  function open() {
    clearTimeout(retryT);
    status(tries ? 'reconnecting' : 'connecting', { tries });
    let s;
    try { s = new WebSocket(url()); } catch { retry(); return; }
    ws = s;
    s.onopen = () => { if (ws !== s) return; s.send(JSON.stringify({ t: 'hello', v: MP_VERSION, ...hello })); pings = 0; ping(); };
    s.onmessage = (e) => {
      if (ws !== s || typeof e.data !== 'string') return;
      stats.recv++; stats.bytesIn += e.data.length;
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'pong') return pong(m);
      if (m.t === 'welcome') { tries = 0; if (!synced) offset = m.now - local(); status('online'); }
      onMessage(m);
    };
    s.onclose = (e) => {
      stats.closes.push([e.code, ws === s ? 'current' : 'stale']); if (stats.closes.length > 20) stats.closes.shift();
      if (ws !== s) return;
      ws = null; clearTimeout(pingT);
      if (!want) { status('closed'); return; }
      if (STOP.has(e.code)) { want = false; status('refused', { code: e.code, reason: e.reason }); return; }
      retry();
    };
    s.onerror = () => { /* onclose follows */ };
  }
  async function retry() {
    tries++;
    status('reconnecting', { tries });
    // a lobby that expired (or never existed) refuses the upgrade with a plain 404 the socket can't see: ask the API
    try { if ((await fetch('/api/rooms/' + code, { cache: 'no-store' })).status === 404) { want = false; status('refused', { code: GONE }); return; } } catch { /* offline: keep trying */ }
    if (!want) return;
    retryT = setTimeout(open, Math.min(8000, 400 * 2 ** Math.min(tries, 5)));
  }
  // NTP-style: offset = server time - the local time halfway through the round trip
  function ping() {
    clearTimeout(pingT);
    if (!ws || ws.readyState !== 1) return;
    ws.send(JSON.stringify({ t: 'ping', c: local() }));
    pingT = setTimeout(ping, ++pings < FAST_PINGS ? 250 : PING_EVERY);
  }
  function pong(m) {
    const now = local(), rtt = now - m.c;
    if (!(rtt >= 0) || rtt > 10000) return;
    samples.push({ rtt, offset: m.s - (m.c + rtt / 2) });
    if (samples.length > KEEP) samples.shift();
    const best = samples.reduce((a, b) => (b.rtt < a.rtt ? b : a));
    // move the clock gently once synced, so remote players don't jump when a better sample arrives
    offset = synced ? offset + (best.offset - offset) * 0.3 : best.offset;
    synced = true;
    stats.jitter += (Math.abs(rtt - stats.rtt) - stats.jitter) * 0.2;
    stats.rtt = stats.rtt ? stats.rtt + (rtt - stats.rtt) * 0.3 : rtt;
  }

  return {
    stats,
    get online() { return !!ws && ws.readyState === 1; },
    get code() { return code; },
    now: () => local() + offset, // the server's clock (ms since 1970)
    connect(c, h) { code = c; hello = h; want = true; tries = 0; samples.length = 0; synced = false; open(); },
    close() {
      want = false; clearTimeout(retryT); clearTimeout(pingT);
      const s = ws; ws = null;
      if (s) { try { if (s.readyState === 1) s.send(JSON.stringify({ t: 'leave' })); s.close(1000, 'bye'); } catch { /* gone */ } }
      status('closed');
    },
    // tests: drop the line as a flaky network would (we reconnect on our own)
    drop() { try { ws?.close(3999, 'test drop'); } catch { /* gone */ } },
    send(m) { if (!ws || ws.readyState !== 1) return false; const s = JSON.stringify(m); ws.send(s); stats.sent++; stats.bytesOut += s.length; return true; },
    // state frames: dropped rather than queued when the connection is backed up (the next one replaces it anyway)
    sendState(arr) {
      if (!ws || ws.readyState !== 1 || ws.bufferedAmount > 32768) return false;
      const s = JSON.stringify(arr); ws.send(s); stats.sent++; stats.bytesOut += s.length; return true;
    },
  };
}
