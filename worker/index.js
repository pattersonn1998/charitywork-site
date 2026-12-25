// charitywork-wow.com: static site (served from the repo root as Worker assets) plus /api/armory.
import { armory, armoryOptions } from './armory.js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/armory') {
      if (request.method === 'OPTIONS') return armoryOptions();
      if (request.method === 'GET') return armory(request, env, ctx);
      return new Response('Method not allowed', { status: 405 });
    }
    return env.ASSETS.fetch(request);
  },
};
