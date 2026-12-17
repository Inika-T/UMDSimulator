// A small, independent module so arrivals count even while the game bundle is downloading.
// Each visible visit contains consecutive menu, solo and multiplayer intervals.
const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');

function browserId() {
  const fresh = randomId();
  try {
    const old = localStorage.getItem('umdsim.pid');
    if (/^[0-9a-f]{32}$/.test(old)) return old;
    // Older builds also used this key for reconnecting to a room.
    if (/^g:[a-z0-9]{8,40}$/.test(old) && !localStorage.getItem('umdsim.roomPid')) localStorage.setItem('umdsim.roomPid', old);
    localStorage.setItem('umdsim.pid', fresh);
  } catch { /* In-memory only when storage is unavailable. */ }
  return fresh;
}

const pid = browserId();
let visit, span, lastSent, played = false, mode = 'menu';
function send(path, payload) {
  fetch('/api/' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload), keepalive: true, credentials: 'same-origin',
  }).then(res => {
    if (res.status === 409 && payload.current && span?.id === payload.current.id) {
      span = visit = null;
      update(!document.hidden);
    }
  }).catch(() => {}); // Offline play still works.
}

function update(visible, heartbeat = false) {
  const now = Date.now();
  // A sleeping computer may skip both visibilitychange and several heartbeats.
  if (span && now - lastSent > 90000) span = visit = null;
  if (!visible && !span) return;
  if (visible && span?.kind === mode && !heartbeat) return;
  const previous = span;
  if (!visit) visit = randomId();
  if (!visible) span = null;
  else if (span?.kind !== mode) span = { id: randomId(), kind: mode };
  const current = heartbeat && span ? { ...span, beat: true } : span;
  send('activity', { pid, visit, current, closing: previous !== span ? previous : null });
  lastSent = now;
  if (!visible) visit = null;
  if (visible && mode !== 'menu' && !played) {
    played = true;
    send('play', { pid }); // Keep the original lifetime player counter, once per page load.
  }
}

// One per document, even in a background tab. Visibility changes reuse the document.
send('open', {});

document.addEventListener('umd:mode', e => {
  mode = e.detail;
  update(!document.hidden);
});
document.addEventListener('visibilitychange', () => update(!document.hidden));
window.addEventListener('pagehide', () => update(false));
window.addEventListener('pageshow', () => update(!document.hidden));
setInterval(() => { if (span && !document.hidden) update(true, true); }, 30000);
update(!document.hidden);
