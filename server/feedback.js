import { readSpot, spotText } from '../src/spot.js';

const MAX_BODY = 325000;
const MAX_JPEG = 230000;
const categories = new Set(['bug', 'building-redesign', 'building-interior']);

async function readPayload(req) {
  if (Number(req.headers.get('Content-Length')) > MAX_BODY || !req.body) return null;
  const reader = req.body.getReader();
  const decoder = new TextDecoder();
  let total = 0, text = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } catch {
    return null;
  }
}

export async function storeFeedback(req, db, user, sha) {
  const payload = await readPayload(req);
  const message = typeof payload?.message === 'string' ? payload.message.trim() : '';
  if (!message || message.length > 4000 || !categories.has(payload.category)) return 400;
  let image = null;
  if (payload.screenshot != null) {
    const data = payload.screenshot;
    if (typeof data !== 'string' || data.length > Math.ceil(MAX_JPEG / 3) * 4) return 400;
    try {
      image = Uint8Array.from(atob(data), ch => ch.charCodeAt(0));
    } catch {
      return 400;
    }
    if (image.length < 5 || image.length > MAX_JPEG || image[0] !== 255 || image[1] !== 216 ||
        image[2] !== 255 || image.at(-2) !== 255 || image.at(-1) !== 217) return 400;
  }
  const spot = payload.spot == null ? null : readSpot(payload.spot);
  if (payload.spot != null && !spot) return 400;
  const at = Date.now(), hour = 3600000;
  const ip = req.headers.get('CF-Connecting-IP') || 'local';
  const rateKey = await sha(`feedback:${Math.floor(at / hour)}:${user?.id || ip}`);
  const result = await db.prepare(`INSERT INTO feedback (created_at, category, message, screenshot, spot, rate_key)
    SELECT ?, ?, ?, ?, ?, ? WHERE (SELECT count(*) FROM feedback WHERE rate_key = ?) < 10`)
    .bind(at, payload.category, message, image?.buffer ?? null, spot && spotText(spot), rateKey, rateKey).run();
  return result.meta.changes ? 201 : 429;
}

export async function listFeedback(db, before) {
  const { results } = await db.prepare(`SELECT id, created_at, category, message, spot, screenshot IS NOT NULL AS has_image
    FROM feedback WHERE id < ? ORDER BY id DESC LIMIT 26`).bind(before).all();
  const items = results.slice(0, 25);
  return { items, next: results.length > 25 ? items.at(-1).id : null };
}

export async function feedbackScreenshot(db, id) {
  const row = await db.prepare('SELECT screenshot FROM feedback WHERE id = ?').bind(id).first();
  return row?.screenshot ? new Response(new Uint8Array(row.screenshot), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  }) : null;
}
