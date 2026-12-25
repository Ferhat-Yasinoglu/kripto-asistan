// Cloudflare Worker giriş noktası.
//   scheduled → çeyrek saatte bir fiyat/piyasa turu ve haber turu (iki ayrı zamanlayıcı)
//   POST /telegram → Telegram webhook'u (gizli başlıkla doğrulanır)
//   GET / → tarayıcının dilindeki panele yönlenir; GET|POST /tr /de /en /fa → canlı panel (piyasa,
//            haberler, strateji testi, bot; betiksiz sayfa). Eski /{dil}/test → /{dil}#test
//   GET /health → kurulum durumu (gizli değer içermez)
//   GET /badge.svg → canlı durum rozeti (README'de; son fiyat ölçümünün zamanı)
//   GET /setup → Telegram webhook'unu bu Worker'a bağlar (gizli değeri kendisi üretir, KV'de saklar)
//                ve botun profilini (açıklama, komut menüsü) dört dilde yazar
// Bu dosya yalnızca varsayılan nesneyi dışa verir: Workers çalışma ortamı giriş dosyasındaki her
// dışa vermeyi bir işleyici sayar, düz bir sabit yerelde (wrangler dev) başlangıç hatası verir.

import { readConfig, MARKET_CRON, NEWS_CRON } from './config.js';
import { runScheduled, handleMessage } from './app.js';
import { safeEqual, setupWebhook } from './telegram.js';
import { loadWebhook, saveWebhook, loadFeedReport } from './state.js';
import { ownerChat } from './setup.js';
import { preferredLang } from './site.js';
import { setupProfile, setupPhoto } from './profile.js';
import { loadMarket } from './state.js';
import { dashboard } from './backtest/route.js';
import { badgeSvg } from './badge.js';
import { refreshBrief, siteAi } from './assistant.js';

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
    // İki zamanlayıcı: fiyat/piyasa ve haberler ayrı çalışır (bkz. wrangler.toml).
    const kind = event?.cron === NEWS_CRON ? 'news' : event?.cron === MARKET_CRON ? 'market' : undefined;
    ctx.waitUntil(runScheduled(env, { kind }).catch((error) => console.log(`scheduled error: ${error?.name || 'unknown'}`))
      // Haber turundan sonra sitedeki kısa piyasa yorumu (turda en çok bir dil).
      .then(() => (kind === 'news' ? refreshBrief(env, readConfig(env)) : null))
      .catch((error) => console.log(`brief error: ${error?.name || 'unknown'}`)));
  },

  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Sitenin tek sayfası: canlı panel (piyasa, haberler, strateji testi, bot). / ve dilsiz /test
    // tarayıcının diline yönlenir; eski /{dil}/test adresleri panelin test bölümüne taşındı.
    const route = url.pathname.match(/^\/(?:(tr|de|en|fa)(?:\/|$))?(test\/?)?$/);
    if (route && (request.method === 'GET' || request.method === 'POST')) {
      const [, lang, old] = route;
      if (!lang) {
        if (request.method !== 'GET') return json({ error: 'not_found' }, 404);
        const to = preferredLang(request.headers.get('accept-language'), readConfig(env).lang);
        return new Response(null, { status: 302, headers: { location: `/${to}${url.search}${old ? '#test' : ''}`, vary: 'Accept-Language', 'cache-control': 'no-store' } });
      }
      if (old && request.method === 'GET') {
        return new Response(null, { status: 301, headers: { location: `/${lang}${url.search}#test`, 'cache-control': 'public, max-age=86400' } });
      }
      return dashboard(request, env, lang, { waitUntil: (p) => ctx.waitUntil(p) });
    }

    // Soru kutusu: yalnızca POST. Adres elle açılırsa (ya da yenilenirse) panele dönülür.
    const askPath = url.pathname.match(/^\/(tr|de|en|fa)\/ask\/?$/);
    if (askPath && request.method === 'GET') return new Response(null, { status: 302, headers: { location: `/${askPath[1]}`, 'cache-control': 'no-store' } });
    if (askPath && request.method === 'POST') return dashboard(request, env, askPath[1], { ask: true, waitUntil: (p) => ctx.waitUntil(p) });

    // Arama motorları ayar bileşimlerini tek tek gezmesin (her biri ayrı bir hesap demektir).
    if (request.method === 'GET' && url.pathname === '/robots.txt') {
      return new Response('User-agent: *\nDisallow: /*?\n', { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=86400' } });
    }

    // README'deki canlı rozet. Önbellekte durmasın: GitHub'ın görsel vekili her açılışta yeniden ister.
    if (request.method === 'GET' && url.pathname === '/badge.svg') {
      const market = env.STATE ? await loadMarket(env.STATE).catch(() => null) : null;
      return new Response(badgeSvg(market, Date.now(), url.searchParams.get('lang') || 'en'), {
        headers: {
          'content-type': 'image/svg+xml; charset=utf-8',
          'cache-control': 'no-cache, no-store, max-age=0, must-revalidate',
          'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'",
          'x-content-type-options': 'nosniff',
        },
      });
    }

    if (request.method === 'GET' && url.pathname === '/health') {
      const cfg = readConfig(env);
      const storage = Boolean(env.STATE);
      const owner = storage ? await ownerChat(env).catch(() => null) : null;
      const body = { ok: true, storage, telegram: cfg.hasTelegram, webhookSecret: Boolean(await webhookSecret(env)), owner: Boolean(owner), public: cfg.publicMode, ai: cfg.hasAi, siteAi: siteAi(env, cfg) ? (cfg.pusulaKey ? 'pusula' : 'workers-ai') : false };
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
      if (result.ok) result.photo = await setupPhoto(env).catch(() => 'failed');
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
        ctx.waitUntil(handleMessage(env, message, { origin: url.origin }).catch((error) => console.log(`message error: ${error?.name || 'unknown'}`)));
      }
      return json({ ok: true });
    }

    return json({ error: 'not_found' }, 404);
  },
};
