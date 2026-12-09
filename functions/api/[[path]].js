// Cloudflare Pages Function for every /api/* request. The logic lives in server/api.js.
import { handle } from '../../server/api.js';
import { CLOSED } from '../../server/closed.js';

// While the game is paused (server/closed.js), every API call (lobbies, saves, sign-in) answers 503.
const paused = () => new Response("UMD Simulator is paused on purpose between demos. It isn't broken; it will be back for the next demo.",
  { status: 503, headers: { 'Retry-After': '86400', 'Cache-Control': 'no-store' } });

export const onRequest = (ctx) => (CLOSED ? paused() : handle(ctx.request, ctx.env));
