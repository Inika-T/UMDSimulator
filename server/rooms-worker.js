// The multiplayer Worker: one Room Durable Object per lobby code, holding its players' WebSockets (hibernatable, so an
// idle lobby costs nothing) and its state in Durable Object storage. The rules are server/room.js.
// It has no public URL (wrangler.rooms.toml: workers_dev = false). The Pages API reaches it through the ROOMS binding
// (server/api.js), which checks the session cookie and passes who you are in X-Umd-* headers.
import { DurableObject } from 'cloudflare:workers';
import { RoomCore } from './room.js';
import { writeResults } from './mpdb.js';

const ACT_SAVE = 30e3; // ms: how stale the last-activity time in a socket's attachment may get

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    let alarmAt;
    this.core = new RoomCore({
      now: () => Date.now(),
      rng: Math.random,
      send: (ws, s) => ws.send(s),
      close: (ws, code, reason) => { try { ws.close(code, reason); } catch { /* already closed */ } },
      persist: (room) => { ctx.storage.put('room', room); },
      alarm: (at) => {
        if (at === alarmAt) return;
        alarmAt = at;
        if (at == null) ctx.storage.deleteAlarm(); else ctx.storage.setAlarm(at);
      },
      wipe: () => { alarmAt = undefined; ctx.storage.deleteAll(); },
      results: (d) => writeResults(env.DB, d),
      log: (...a) => console.error(...a),
    });
    ctx.blockConcurrencyWhile(async () => {
      this.core.load(await ctx.storage.get('room'));
      // back from hibernation: the sockets are still open; reattach each to its player
      for (const ws of ctx.getWebSockets()) {
        const a = ws.deserializeAttachment() || {};
        this.core.restore(ws, a.n ?? null, a.ident || null, a.act ?? null);
      }
    });
  }

  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/init' && req.method === 'POST') {
      const { code, settings } = await req.json();
      const ok = this.core.init(code, settings);
      return Response.json({ ok }, { status: ok ? 200 : 409 });
    }
    if (url.pathname === '/info') return Response.json(this.core.info());
    if (url.pathname === '/ws') {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket upgrade', { status: 426 });
      if (!this.core.exists) return new Response('No such lobby', { status: 404 });
      const uid = req.headers.get('X-Umd-Uid');
      const ident = uid ? { uid, uname: req.headers.get('X-Umd-Name') || '' } : null;
      const [client, server] = Object.values(new WebSocketPair());
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment({ ident });
      this.core.open(server, ident);
      return new Response(null, { status: 101, webSocket: client });
    }
    return new Response('Not found', { status: 404 });
  }

  async webSocketMessage(ws, msg) {
    if (typeof msg !== 'string') return;
    const had = this.core.byConn.get(ws)?.n;
    this.core.message(ws, msg);
    const slot = this.core.byConn.get(ws), l = slot?.n != null ? this.core.live.get(slot.n) : null;
    // survives hibernation: who this socket is, and (to within ACT_SAVE) when they were last active, so a room woken by
    // its alarm still knows who has been idle
    if (l && (slot.n !== had || l.activeAt - l.savedAct >= ACT_SAVE)) {
      l.savedAct = l.activeAt;
      ws.serializeAttachment({ n: slot.n, ident: slot.ident || null, act: l.activeAt });
    }
    await this.flush();
  }
  async webSocketClose(ws, code) {
    this.core.close(ws);
    try { ws.close(code === 1005 || code === 1006 ? 1000 : code, 'bye'); } catch { /* already closed */ }
    await this.flush();
  }
  async webSocketError(ws) { this.core.close(ws); await this.flush(); }
  async alarm() { this.core.alarm(); await this.flush(); }
  async flush() { const p = this.core.pending.splice(0); if (p.length) await Promise.allSettled(p); }
}

// nothing is served directly: the Pages API is the way in
export default { fetch: () => new Response('Not found', { status: 404 }) };
