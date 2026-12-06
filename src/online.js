// The game's side of the online API (server/api.js): who you are, semester tickets, the global boards and profiles.
// Everything fails soft: with no server (the plain dev server, or the API down) the game plays as before, with the
// leaderboard kept in this browser.

const TIMEOUT = 8000;
const listeners = new Set();
const state = { ready: false, available: false, google: false, dev: false, me: null };

async function api(method, path, data) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), TIMEOUT);
  try {
    const res = await fetch('/api' + path, {
      method, credentials: 'same-origin', signal: ctl.signal,
      headers: data === undefined ? {} : { 'Content-Type': 'application/json' },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
    const isJson = (res.headers.get('Content-Type') || '').includes('application/json');
    const body = isJson ? await res.json().catch(() => null) : null;
    if (!isJson) return { ok: false, status: res.status, error: 'offline', message: 'The online leaderboard is not available.' };
    if (res.status === 401 && state.me) { state.me = null; emit(); } // the session ended elsewhere
    return res.ok ? { ok: true, status: res.status, data: body } : { ok: false, status: res.status, error: body?.error || 'error', message: body?.message || 'Something went wrong.' };
  } catch {
    return { ok: false, status: 0, error: 'offline', message: 'Could not reach the server.' };
  } finally { clearTimeout(t); }
}
function emit() { for (const f of listeners) { try { f(state); } catch (e) { console.error(e); } } }

export const online = {
  get ready() { return state.ready; },
  get available() { return state.available; },
  get google() { return state.google; },
  get dev() { return state.dev; },
  get me() { return state.me; },
  get userId() { return state.me?.id || null; },
  get username() { return state.me?.username || null; },
  onChange(f) { listeners.add(f); return () => listeners.delete(f); },

  async init() {
    const r = await api('GET', '/me');
    state.ready = true;
    state.available = r.ok;
    if (r.ok) Object.assign(state, { me: r.data.user, google: !!r.data.google, dev: !!r.data.dev });
    emit();
    return state;
  },
  signIn() { location.href = state.google ? '/api/auth/google' : '/api/auth/dev?as=' + encodeURIComponent((prompt('Dev login as:') || '').trim() || 'tester'); },
  async signOut() { await api('POST', '/auth/logout'); state.me = null; emit(); },
  async setUsername(username) {
    const r = await api('POST', '/me/username', { username });
    if (r.ok) { state.me = r.data.user; emit(); }
    return r;
  },
  async saveLook(look) { if (state.me) return api('POST', '/me/look', { look }); return null; },

  // a ticket when a semester starts; spent when its time is posted. null when signed out / offline / no username.
  async startSemester(slot) {
    if (!state.me?.username) return null;
    const r = await api('POST', '/runs/start', { slot });
    return r.ok ? { id: r.data.ticket, sem: slot, user: state.me.id } : null;
  },
  finishSemester(ticket, time) { return api('POST', '/runs/finish', { ticket: ticket.id, time: Math.round(time) }); },
  board(slot) { return api('GET', '/board?slot=' + slot); },
  profile(name) { return api('GET', '/users/' + encodeURIComponent(name)); },
};
