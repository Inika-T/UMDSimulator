// Cloudflare Pages Function for every /api/* request. The logic lives in server/api.js.
import { handle } from '../../server/api.js';

// TEMPORARY CLOSURE: every API call (lobbies, saves, sign-in) answers 503. Revert the closing commit to reopen.
export const onRequest = () => new Response('The game is closed for now.', { status: 503, headers: { 'Retry-After': '86400', 'Cache-Control': 'no-store' } });
