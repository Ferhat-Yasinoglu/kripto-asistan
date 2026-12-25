// Sitenin tek sayfası (canlı panel) ve içindeki strateji testinin istekleri.
//   GET  /{dil}                 → panel; test bölümünde varsayılan test (ilk coin, aylık düzenli alım)
//   GET  /{dil}?c=…&s=…         → adresteki ayarlarla test; kurallı olmayan adres kurallısına yönlenir
//   GET  /{dil}?sc=…&sa=…&sy=… → birikim hesaplayıcı (coin, aylık tutar, yıl); testin ayarlarıyla birlikte de olabilir
//   POST /{dil}/ask            → soru kutusu: yapay zekâ yanıtı ve gerekiyorsa birikim hesabı (soru saklanmaz)
//   POST /{dil}                 → yüklenen CSV dosyasıyla test (dosya saklanmaz)
// Hiçbir şey kalıcı olarak yazılmaz: fiyat geçmişi ve üretilen sayfa yalnızca Cloudflare'in geçici
// önbelleğinde tutulur. Her istek sınırlı iş yapar: ayarlar sınırlanır, dosya boyutu sınırlıdır.

import { readConfig } from '../config.js';
import { parseSpec, specQuery } from './strategies.js';
import { runTest } from './run.js';
import { historyCoins, loadHistory, parseCsv, MAX_CSV_BYTES } from './data.js';
import { dashboardPage } from '../dashboard.js';
import { loadMarket, loadPool, loadBrief } from '../state.js';
import { ask, siteAi, MAX_QUESTION } from '../assistant.js';
import { parseSavings, savingsQuery, SAVE_KEYS } from '../savings.js';

// Panelde canlı fiyatlar da var: sayfa sunucuda en çok 5 dakika saklanır (bot 15 dakikada bir ölçer).
// Tarayıcıya hep «no-store» gider: saklanabilir yanıtta Cloudflare'ın alan adı ayarı (Browser Cache TTL)
// süreyi 4 saate çıkarıyor ve ziyaretçi eski fiyatı görüyordu.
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
    if (!env.STATE) return { market: null, news: [], brief: null };
    const [market, news, briefs] = await Promise.all([loadMarket(env.STATE).catch(() => null), loadPool(env.STATE).catch(() => []), loadBrief(env.STATE).catch(() => ({}))]);
    return { market, news, brief: briefs[lang] ?? null };
  };
  const page = async (desk, query, options, savings = null, reply = null) => {
    const { market, news, brief } = reply?.live ?? await live();
    return html(dashboardPage(cfg, { lang, market, news, brief, reply, ai: siteAi(env, cfg), query, savings, noindex: request.method === 'POST', now: deps.now ?? Date.now(), desk: { coins, origin: url.origin, ...desk } }), lang, options);
  };

  const load = (coin, tf) => loadHistory(cfg, coin, tf, { fetcher: deps.fetch || fetch, cache, cacheBase: url.origin, waitUntil });

  if (request.method === 'POST' && deps.ask) {
    const site = request.headers.get('sec-fetch-site');
    const type = String(request.headers.get('content-type') || '').toLowerCase();
    const length = Number(request.headers.get('content-length'));
    let question = '';
    let bad = 0;
    // Başka bir siteden gönderilen form ziyaretçinin adına soru harcamasın.
    if (site && site !== 'same-origin') bad = 403;
    else if (!type.startsWith('application/x-www-form-urlencoded')) bad = 415;
    else if (!(length > 0 && length <= 8192)) bad = length > 8192 ? 413 : 411;
    else question = new URLSearchParams(await request.text()).get('q') ?? '';
    const now = await live();
    const out = bad ? { error: bad === 413 ? 'long' : 'empty' }
      : await ask(env, cfg, lang, question, { ip: request.headers.get('cf-connecting-ip') || '', now: deps.now ?? Date.now(), fetcher: deps.fetch || fetch, coins, ...now });
    const status = bad || { empty: 400, long: 413, off: 503, busy: 429, limit: 429, failed: 502 }[out.error] || 200;
    const spec = parseSpec((name) => FIRST[name] ?? null, coins.length ? coins : ['']);
    const saveSpec = out.calc ?? parseSavings(() => null, coins);
    const reply = { ...out, question: question.trim().slice(0, MAX_QUESTION), live: now };
    if (!coins.length) return page({ spec, error: { kind: 'noCoins' } }, '', { status }, null, reply);
    const [hist, saveHist] = await Promise.all([load(spec.c, spec.tf), load(saveSpec.coin, 'w')]);
    const result = hist ? runTest(spec, hist) : null;
    const desk = result && !result.error ? { spec, hist, result } : { spec, error: { kind: 'noData' } };
    return page(desk, '', { status }, { spec: saveSpec, coins, hist: saveHist }, reply);
  }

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
  const keys = [...url.searchParams.keys()];
  const hasSave = keys.some((k) => SAVE_KEYS.includes(k));
  // Yalnızca hesaplayıcının alanları varsa test varsayılanıyla açılır.
  const hasTest = keys.some((k) => !SAVE_KEYS.includes(k));
  const read = hasTest ? (name) => url.searchParams.get(name) : (name) => FIRST[name] ?? null;
  const spec = parseSpec(read, coins.length ? coins : ['']);
  const saveSpec = parseSavings((name) => url.searchParams.get(name), coins);
  const canonical = [hasTest || !hasSave ? specQuery(spec) : '', hasSave && coins.length ? savingsQuery(saveSpec) : ''].filter(Boolean).join('&');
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
      if (hit) return html(hit.body, lang);
    } catch { /* önbellek okunamadıysa sayfa yeniden üretilir */ }
  }
  const shared = spec.tf === 'w' && spec.c === saveSpec.coin; // aynı fiyat geçmişi iki kez istenmez
  const first = load(spec.c, spec.tf);
  const [hist, saveHist] = await Promise.all([first, shared ? first : load(saveSpec.coin, 'w')]);
  const savings = { spec: saveSpec, coins, hist: saveHist };
  // Geçmiş fiyatlar gelmezse panelin geri kalanı yine açılır; yalnızca test bölümü bunu söyler (saklanmaz).
  if (!hist) return page({ spec, error: { kind: 'noData' } }, query, {}, savings);
  const result = runTest(spec, hist);
  if (result.error) return page({ spec, hist, error: { kind: 'short', have: result.have, need: result.need } }, query, {}, savings);
  const response = await page({ spec, hist, result }, query, {}, savings);
  if (cache && saveHist) {
    const put = cache.put(key, html(response.clone().body, lang, { cache: `public, max-age=${PAGE_SECONDS}` })).catch(() => {});
    if (waitUntil) waitUntil(put);
    else await put;
  }
  return response;
}
