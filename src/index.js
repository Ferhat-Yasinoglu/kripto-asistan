// Cloudflare Worker giriş noktası.
//   scheduled → saatte bir fiyat, günde bir hatırlatma ve haber kontrolü
//   POST /telegram → Telegram webhook'u (gizli başlıkla doğrulanır)
//   GET / → tanıtım sayfası (tarayıcının dilinde); /tr /de /en /fa → o dilde
//   GET /health → kurulum durumu (gizli değer içermez)
//   GET /setup → Telegram webhook'unu bu Worker'a bağlar (gizli değeri kendisi üretir, KV'de saklar)
//                ve botun profilini (açıklama, komut menüsü) dört dilde yazar

import { readConfig } from './config.js';
import { runScheduled, handleMessage } from './app.js';
import { safeEqual, setupWebhook } from './telegram.js';
import { loadWebhook, saveWebhook, loadFeedReport } from './state.js';
import { ownerChat } from './setup.js';
import { landingPage, preferredLang } from './site.js';
import { setupProfile } from './profile.js';
import { loadMarket } from './state.js';
import { LANGS } from './i18n.js';

// /setup ile üretilen gizli değer önceliklidir; yoksa elle girilmiş WEBHOOK_SECRET kullanılır.
async function webhookSecret(env) {
  const stored = env.STATE ? await loadWebhook(env.STATE) : null;
  return stored?.secret || env.WEBHOOK_SECRET || '';
}

// wrangler.toml'daki zamanlayıcılarla aynı olmalı.
export const MARKET_CRON = '2,17,32,47 * * * *';
export const NEWS_CRON = '9,24,39,54 * * * *';

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
});

export default {
  async scheduled(event, env, ctx) {
    // İki zamanlayıcı: fiyat/piyasa ve haberler ayrı çalışır (bkz. wrangler.toml).
    const kind = event?.cron === NEWS_CRON ? 'news' : event?.cron === MARKET_CRON ? 'market' : undefined;
    ctx.waitUntil(runScheduled(env, { kind }).catch((error) => console.log(`scheduled error: ${error?.name || 'unknown'}`)));
  },

  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Tanıtım sayfası: / tarayıcının diline göre, /tr /de /en /fa doğrudan o dilde.
    const pageLang = url.pathname === '/' ? '' : url.pathname.slice(1).replace(/\/$/, '');
    if (request.method === 'GET' && (url.pathname === '/' || LANGS.includes(pageLang))) {
      const cfg = readConfig(env);
      const lang = pageLang || preferredLang(request.headers.get('accept-language'), cfg.lang);
      const market = env.STATE ? await loadMarket(env.STATE).catch(() => null) : null;
      return new Response(landingPage(cfg, { lang, market }), {
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'content-language': lang,
          'vary': 'Accept-Language',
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
      const body = { ok: true, storage, telegram: cfg.hasTelegram, webhookSecret: Boolean(await webhookSecret(env)), owner: Boolean(owner), public: cfg.publicMode, ai: cfg.hasAi };
      // ?feeds=1: haber kaynaklarının son okunuş durumu. Zamanlayıcının kaydından okunur; bu istek dışarıya gitmez.
      if (url.searchParams.get('feeds') === '1' && storage) {
        const report = await loadFeedReport(env.STATE).catch(() => ({}));
        body.feeds = cfg.feeds.map((feed) => ({ feed, ok: report[feed]?.ok ?? null, count: report[feed]?.count ?? null, at: report[feed]?.at ?? null }));
      }
      return json(body);
    }

    if (request.method === 'GET' && url.pathname === '/setup') {
      const store = env.STATE ? { load: () => loadWebhook(env.STATE), save: (v) => saveWebhook(env.STATE, v) } : null;
      const { status, ...result } = await setupWebhook(env, url.origin, { store });
      // Webhook kurulduysa botun profili de (açıklama, kısa açıklama, komut menüsü) dört dilde yazılır.
      if (result.ok) result.profile = await setupProfile(env, readConfig(env), url.origin).catch(() => ({ ok: false, done: 0, total: 0 }));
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
