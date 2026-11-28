// Cloudflare Worker giriş noktası.
//   scheduled → saatte bir fiyat, günde bir hatırlatma ve haber kontrolü
//   POST /telegram → Telegram webhook'u (gizli başlıkla doğrulanır)
//   GET /health → kurulum durumu (gizli değer içermez)
//   GET /setup → Telegram webhook'unu bu Worker'a bağlar (gizli değerler ortamdan okunur)

import { readConfig } from './config.js';
import { runScheduled, handleMessage } from './app.js';
import { safeEqual, setupWebhook } from './telegram.js';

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
      return json({ ok: true, telegram: cfg.hasTelegram, chat: Boolean(cfg.chatId), webhookSecret: Boolean(env.WEBHOOK_SECRET), ai: cfg.hasAi, storage: Boolean(env.STATE) });
    }

    if (request.method === 'GET' && url.pathname === '/setup') {
      const { status, ...result } = await setupWebhook(env, url.origin);
      return json(result, status);
    }

    if (request.method === 'POST' && url.pathname === '/telegram') {
      // Gizli değer tanımlı değilse webhook tümüyle kapalıdır.
      if (!env.WEBHOOK_SECRET || !safeEqual(request.headers.get('x-telegram-bot-api-secret-token'), env.WEBHOOK_SECRET)) {
        return json({ error: 'forbidden' }, 403);
      }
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
