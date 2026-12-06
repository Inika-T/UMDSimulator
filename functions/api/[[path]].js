// Cloudflare Pages Function for every /api/* request. The logic lives in server/api.js.
import { handle } from '../../server/api.js';

export const onRequest = (ctx) => handle(ctx.request, ctx.env);
