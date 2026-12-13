// Sitenin tek sayfası (canlı panel) ve içindeki strateji testinin istekleri.
//   GET  /{dil}                 → panel; test bölümünde varsayılan test (ilk coin, aylık düzenli alım)
//   GET  /{dil}?c=…&s=…         → adresteki ayarlarla test; kurallı olmayan adres kurallısına yönlenir
//   POST /{dil}                 → yüklenen CSV dosyasıyla test (dosya saklanmaz)
// Hiçbir şey kalıcı olarak yazılmaz: fiyat geçmişi ve üretilen sayfa yalnızca Cloudflare'in geçici
// önbelleğinde tutulur. Her istek sınırlı iş yapar: ayarlar sınırlanır, dosya boyutu sınırlıdır.

import { readConfig } from '../config.js';
import { parseSpec, specQuery } from './strategies.js';
import { runTest } from './run.js';
import { historyCoins, loadHistory, parseCsv, MAX_CSV_BYTES } from './data.js';
import { dashboardPage } from '../dashboard.js';
import { loadMarket, loadPool } from '../state.js';

// Panelde canlı fiyatlar da var: sayfa en çok 5 dakika saklanır (bot 15 dakikada bir ölçer).
const PAGE_SECONDS = 300;
// Çok parçalı gövdede dosyanın yanında form alanları ve ayraçlar da vardır.
const FORM_OVERHEAD = 16 * 1024;
// Adreste ayar yoksa gösterilen test: biriktirenler için en anlaşılır olanı, düzenli alım.
const FIRST = { s: 'dca' };

const CSP = "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

function html(body, lang, { status = 200, cache = 'no-store' } = {}) {
  return new Response(body, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'content-language': lang,
      'cache-control': cache,
      'content-security-policy': CSP,
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
    },
  });
}

// deps: { fetch, cache, waitUntil, now } — sınamalarda sahteleri verilir.
export async function dashboard(request, env, lang, deps = {}) {
  const url = new URL(request.url);
  const cfg = readConfig(env);
  const coins = historyCoins(cfg);
  const cache = deps.cache === undefined ? (globalThis.caches?.default ?? null) : deps.cache;
  const waitUntil = deps.waitUntil || null;
  const path = `/${lang}`;
  const live = async () => {
    if (!env.STATE) return { market: null, news: [] };
    const [market, news] = await Promise.all([loadMarket(env.STATE).catch(() => null), loadPool(env.STATE).catch(() => [])]);
    return { market, news };
  };
  const page = async (desk, query, options) => {
    const { market, news } = await live();
    return html(dashboardPage(cfg, { lang, market, news, query, noindex: request.method === 'POST', now: deps.now ?? Date.now(), desk: { coins, origin: url.origin, ...desk } }), lang, options);
  };

  if (request.method === 'POST') {
    const blank = parseSpec(() => null, coins.length ? coins : ['']);
    const length = Number(request.headers.get('content-length'));
    if (!Number.isFinite(length) || length <= 0) return page({ spec: blank, error: { kind: 'csvEmpty' } }, '', { status: 411 });
    if (length > MAX_CSV_BYTES + FORM_OVERHEAD) return page({ spec: blank, error: { kind: 'csvLarge' } }, '', { status: 413 });
    if (!String(request.headers.get('content-type') || '').toLowerCase().startsWith('multipart/form-data')) {
      return page({ spec: blank, error: { kind: 'csvEmpty' } }, '', { status: 415 });
    }
    let form;
    try { form = await request.formData(); } catch { return page({ spec: blank, error: { kind: 'csvEmpty' } }, '', { status: 400 }); }
    const field = (name) => { const v = form.get(name); return typeof v === 'string' ? v : null; };
    const spec = parseSpec(field, coins.length ? coins : ['']);
    const file = form.get('file');
    if (!file || typeof file === 'string' || !file.size) return page({ spec, error: { kind: 'csvEmpty' } }, '', { status: 400 });
    if (file.size > MAX_CSV_BYTES) return page({ spec, error: { kind: 'csvLarge' } }, '', { status: 413 });
    const parsed = parseCsv(await file.text());
    if (parsed.error) {
      const kind = parsed.error === 'columns' ? 'csvColumns' : parsed.error === 'rows' ? 'csvRows' : 'csvEmpty';
      return page({ spec, error: { kind, rows: parsed.rows } }, '', { status: 422 });
    }
    // Bekleme süreleri tablosu için: dosya haftalık (ya da daha seyrek) ise haftalık ufuklar kullanılır.
    spec.tf = parsed.hist.barDays >= 5 ? 'w' : 'd';
    const result = runTest(spec, parsed.hist);
    if (result.error) return page({ spec, hist: parsed.hist, error: { kind: 'short', have: result.have, need: result.need } }, '', { status: 422 });
    return page({ spec, hist: parsed.hist, result }, '');
  }

  const hasQuery = url.search.length > 1;
  const read = hasQuery ? (name) => url.searchParams.get(name) : (name) => FIRST[name] ?? null;
  const spec = parseSpec(read, coins.length ? coins : ['']);
  const canonical = specQuery(spec);
  // Adres kurallı değilse (fazladan alan, sınır dışı değer, sondaki bölü) kurallısına yönlendirilir:
  // aynı test hep aynı adreste durur, önbellek de buna göre çalışır.
  if ((hasQuery && url.search.slice(1) !== canonical) || url.pathname !== path) {
    return new Response(null, { status: 302, headers: { location: hasQuery ? `${path}?${canonical}` : path, 'cache-control': 'no-store' } });
  }
  const query = hasQuery ? canonical : '';
  if (!coins.length) return page({ spec, error: { kind: 'noCoins' } }, query);

  const key = new Request(`${url.origin}${path}${hasQuery ? `?${canonical}` : ''}`);
  if (cache) {
    try {
      const hit = await cache.match(key);
      if (hit) return hit;
    } catch { /* önbellek okunamadıysa sayfa yeniden üretilir */ }
  }
  const hist = await loadHistory(cfg, spec.c, spec.tf, { fetcher: deps.fetch || fetch, cache, cacheBase: url.origin, waitUntil });
  // Geçmiş fiyatlar gelmezse panelin geri kalanı yine açılır; yalnızca test bölümü bunu söyler (saklanmaz).
  if (!hist) return page({ spec, error: { kind: 'noData' } }, query);
  const result = runTest(spec, hist);
  if (result.error) return page({ spec, hist, error: { kind: 'short', have: result.have, need: result.need } }, query);
  const response = await page({ spec, hist, result }, query, { cache: `public, max-age=${PAGE_SECONDS}` });
  if (cache) {
    const put = cache.put(key, response.clone()).catch(() => {});
    if (waitUntil) waitUntil(put);
    else await put;
  }
  return response;
}
