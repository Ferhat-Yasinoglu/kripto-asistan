// Cloudflare Worker giriş noktası.
//   scheduled → saatte bir fiyat, günde bir hatırlatma ve haber kontrolü
//   POST /telegram → Telegram webhook'u (gizli başlıkla doğrulanır)
//   GET /health → kurulum durumu (gizli değer içermez); ilk açılışta webhook'u Telegram'a kaydeder

import { readConfig } from './config.js';
import { runScheduled, handleMessage } from './app.js';
import { safeEqual } from './telegram.js';
import { webhookSecret, ensureWebhook, ownerChat } from './setup.js';

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
});

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runScheduled(env).catch((error) => console.log(`scheduled error: ${error?.name || 'unknown'}`)));
  },

  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (request.method === 'GET' && url.pathname === '/health') {
      const cfg = readConfig(env);
      const storage = Boolean(env.STATE);
      const webhook = storage ? await ensureWebhook(env, url.origin).catch(() => false) : false;
      const owner = storage ? await ownerChat(env).catch(() => null) : null;
      return json({ ok: true, storage, telegram: cfg.hasTelegram, webhook, owner: Boolean(owner), ai: cfg.hasAi });
    }

    if (request.method === 'POST' && url.pathname === '/telegram') {
      const given = request.headers.get('x-telegram-bot-api-secret-token');
      if (!env.STATE || !given || !safeEqual(given, await webhookSecret(env))) return json({ error: 'forbidden' }, 403);
      if (Number(request.headers.get('content-length') || 0) > 64 * 1024) return json({ error: 'too_large' }, 413);
      let update;
      try { update = await request.json(); } catch { return json({ error: 'bad_request' }, 400); }
      const message = update?.message;
      if (message && typeof message.text === 'string') {
        ctx.waitUntil(handleMessage(env, message).catch((error) => console.log(`message error: ${error?.name || 'unknown'}`)));
      }
      return json({ ok: true });
    }

    return json({ error: 'not_found' }, 404);
  },
};
