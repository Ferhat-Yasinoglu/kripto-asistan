// Cloudflare Worker giriş noktası.
//   scheduled → saatte bir fiyat, günde bir hatırlatma ve haber kontrolü
//   POST /telegram → Telegram webhook'u (gizli başlıkla doğrulanır)
//   GET / → tanıtım sayfası
//   GET /health → kurulum durumu (gizli değer içermez)
//   GET /setup → Telegram webhook'unu bu Worker'a bağlar; gizli değeri kendisi üretir ve KV'de saklar

import { readConfig } from './config.js';
import { runScheduled, handleMessage } from './app.js';
import { safeEqual, setupWebhook } from './telegram.js';
import { loadWebhook, saveWebhook } from './state.js';
import { ownerChat } from './setup.js';
import { landingPage } from './site.js';

// /setup ile üretilen gizli değer önceliklidir; yoksa elle girilmiş WEBHOOK_SECRET kullanılır.
async function webhookSecret(env) {
  const stored = env.STATE ? await loadWebhook(env.STATE) : null;
  return stored?.secret || env.WEBHOOK_SECRET || '';
}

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

    if (request.method === 'GET' && url.pathname === '/') {
      return new Response(landingPage(readConfig(env)), {
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'public, max-age=300',
          'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
          'x-content-type-options': 'nosniff',
          'referrer-policy': 'no-referrer',
        },
      });
    }

    if (request.method === 'GET' && url.pathname === '/health') {
      const cfg = readConfig(env);
      const storage = Boolean(env.STATE);
      const owner = storage ? await ownerChat(env).catch(() => null) : null;
      return json({ ok: true, storage, telegram: cfg.hasTelegram, webhookSecret: Boolean(await webhookSecret(env)), owner: Boolean(owner), public: cfg.publicMode, ai: cfg.hasAi });
    }

    if (request.method === 'GET' && url.pathname === '/setup') {
      const store = env.STATE ? { load: () => loadWebhook(env.STATE), save: (v) => saveWebhook(env.STATE, v) } : null;
      const { status, ...result } = await setupWebhook(env, url.origin, { store });
      return json(result, status);
    }

    if (request.method === 'POST' && url.pathname === '/telegram') {
      // Gizli değer tanımlı değilse webhook tümüyle kapalıdır.
      const secret = await webhookSecret(env);
      if (!secret || !safeEqual(request.headers.get('x-telegram-bot-api-secret-token'), secret)) {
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
