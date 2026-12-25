import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { runScheduled, handleMessage } from '../src/app.js';
import { ENV, MARKET, FEED, fakeNet, fakeKV } from './helpers.mjs';

const NOW = Date.parse('2026-11-30T09:30:00Z'); // Pazartesi, Berlin 10:30
const msg = (text, chat = 42) => ({ chat: { id: chat }, text });

test('zamanlanmış: ilk çalıştırma eski haberleri göndermez; sabah özeti fiyatlarla gelir', async () => {
  const env = ENV();
  const net = fakeNet({ feed: FEED([{ title: 'Exchange hacked', link: 'https://n.example/1', at: NOW - 3600000 }]) });
  const out = await runScheduled(env, { fetch: net.fetcher, now: NOW });
  assert.equal(net.sent.length, 1);
  assert.deepEqual(out.sent, [net.sent[0].text]);
  assert.match(net.sent[0].text, /Günlük özet<\/b> · 2026-11-30/);
  assert.match(net.sent[0].text, /<b>BTC<\/b> €80\.000/);
  assert.ok(!net.sent[0].text.includes('Exchange hacked'), 'ilk çalıştırma birikmiş haberleri yalnızca işaretler');
  assert.deepEqual(env.STATE.dump('seen'), ['https://n.example/1']);
  assert.equal(env.STATE.dump('meta').lastDaily, '2026-11-30');
  await runScheduled(env, { fetch: net.fetcher, now: NOW + 900000 });
  assert.equal(net.sent.length, 1, 'özet günde bir kez');
});

test('zamanlanmış: sert düşüşte bir kez uyarır', async () => {
  const env = ENV();
  const net = fakeNet({ market: MARKET({ price_change_percentage_24h_in_currency: -9.4 }) });
  await runScheduled(env, { fetch: net.fetcher, now: NOW });
  assert.equal(net.sent.length, 1);
  assert.equal(net.sent[0].chat_id, '42');
  assert.match(net.sent[0].text, /Son 24 saatte −%9,4/);
  assert.doesNotMatch(net.sent[0].text, /şimdi al|sat/i);
  await runScheduled(env, { fetch: net.fetcher, now: NOW + 3600000 });
  assert.equal(net.sent.length, 1, 'bir saat sonra yinelemez');
});

test('zamanlanmış: acil haber çeyrek saat içinde gider, sıradan haber özeti bekler', async () => {
  const noon = Date.parse('2026-11-30T12:00:00Z');
  const env = ENV({ STATE: fakeKV({ seen: ['eski'], meta: { lastDaily: '2026-11-30', lastBriefAt: noon - 3600000 } }) });
  const net = fakeNet({ feed: FEED([
    { title: 'Exchange <b>hacked</b> & "drained"', link: 'https://n.example/1', at: noon - 600000 },
    { title: 'Spot ETF inflows rise', link: 'https://n.example/2', at: noon - 600000 },
    { title: 'Old exploit recap', link: 'https://n.example/3', at: noon - 8 * 3600000 },
  ]) });
  await runScheduled(env, { fetch: net.fetcher, now: noon, kind: 'news' });
  assert.equal(net.sent.length, 1);
  assert.match(net.sent[0].text, /^🚨 <b>Az önce<\/b>/);
  assert.match(net.sent[0].text, />Exchange hacked &amp; "drained"<\/a>/, 'etiketler atılır, başlık HTML olarak kaçışlanır');
  assert.ok(!net.sent[0].text.includes('ETF'), 'önemli ama acil olmayan haber özeti bekler');
  assert.ok(!net.sent[0].text.includes('Old exploit'), 'altı saatten eski haber acil sayılmaz');
  assert.deepEqual(env.STATE.dump('pool').map((p) => [p.title, p.level]), [['Exchange hacked & "drained"', 2], ['Old exploit recap', 2], ['Spot ETF inflows rise', 1]]);
  assert.ok(!net.calls.some((u) => u.includes('coingecko')), 'haber turu fiyat sormaz');
  await runScheduled(env, { fetch: net.fetcher, now: noon + 900000, kind: 'news' });
  assert.equal(net.sent.length, 1, 'aynı haber yinelenmez');

  // Ertesi sabah özet: önemliler önde, sıradanlar arkada.
  const morning = Date.parse('2026-12-01T08:00:00Z');
  await runScheduled(env, { fetch: net.fetcher, now: morning, kind: 'news' });
  const brief = net.sent[1].text;
  assert.match(brief, /Günlük özet<\/b> · 2026-12-01/);
  assert.ok(brief.indexOf('Exchange hacked') < brief.indexOf('Spot ETF'), 'acil olan önce');
});

test('zamanlanmış: acil haber günlük sınırı ve özet saatinden önce özet yok', async () => {
  const noon = Date.parse('2026-11-30T12:00:00Z');
  const many = FEED(Array.from({ length: 5 }, (_, i) => ({ title: `Protocol ${i} exploit`, link: `https://n.example/${i}`, at: noon - 60000 * (i + 1) })));
  const env = ENV({ MAX_BREAKING_PER_DAY: '4', STATE: fakeKV({ seen: ['eski'], meta: { lastDaily: '2026-11-30', breaking: { date: '2026-11-30', count: 2 } } }) });
  const net = fakeNet({ feed: many });
  await runScheduled(env, { fetch: net.fetcher, now: noon, kind: 'news' });
  assert.equal((net.sent[0].text.match(/exploit/g) || []).length, 2, 'günde en çok dört: ikisi zaten gitmişti');
  assert.deepEqual(env.STATE.dump('meta').breaking, { date: '2026-11-30', count: 4 });

  const early = ENV({ STATE: fakeKV({ seen: ['eski'] }) });
  const netEarly = fakeNet({ feed: FEED([{ title: 'Sıradan haber', link: 'https://n.example/9', at: NOW - 3600000 }]) });
  await runScheduled(early, { fetch: netEarly.fetcher, now: Date.parse('2026-11-30T05:00:00Z') });
  assert.equal(netEarly.sent.length, 0, 'sabah 6\'da özet gitmez');
  assert.equal(early.STATE.dump('meta')?.lastDaily, undefined);
});

test('zamanlanmış: saatlik düşüş, piyasa geneli ve sabit coin sapması tek mesajda', async () => {
  const env = ENV({ STATE: fakeKV({ meta: { lastDaily: '2026-11-30' } }) });
  const net = fakeNet({
    market: MARKET({ price_change_percentage_1h_in_currency: -4.8 }),
    global: { market_cap_change_percentage_24h_usd: -7.2, market_cap_percentage: { btc: 54.1 } },
    mood: 18,
    stable: { tether: { usd: 0.968 }, 'usd-coin': { usd: 1.0 } },
  });
  await runScheduled(env, { fetch: net.fetcher, now: NOW, kind: 'market' });
  assert.equal(net.sent.length, 1, 'kişi başına tek mesaj');
  const text = net.sent[0].text;
  assert.match(text, /Piyasanın toplam değeri son 24 saatte −%7,2<\/b> azaldı/);
  assert.match(text, /<b>USDT<\/b> 1 dolardan saptı: şu an 0\.968 \$/);
  assert.match(text, /<b>BTC<\/b> €80\.000\n📉 <b>Son 1 saatte −%4,8<\/b> düştü/);
  assert.deepEqual(env.STATE.dump('market').overview, { capChange24h: -7.2, btcDominance: 54.1, mood: 18, stable: { tether: 0.968, 'usd-coin': 1 } });
  assert.ok(!net.calls.some((u) => u.includes('n.example') || u.includes('news.example')), 'piyasa turu haber okumaz');
  await runScheduled(env, { fetch: net.fetcher, now: NOW + 900000, kind: 'market' });
  assert.equal(net.sent.length, 1, 'çeyrek saat sonra yinelemez');
});

test('zamanlanmış: özet kapalıysa yalnızca hatırlatma gider; özet piyasa durumunu içerir', async () => {
  const snapshot = { coins: { bitcoin: { price: 80000, change24h: 1, change7d: 2 } }, overview: { capChange24h: 1.2, btcDominance: 54.1, mood: 62, stable: {} }, at: NOW };
  const env = PUB({ STATE: fakeKV({ users: ['7', '8'], seen: ['eski'], market: snapshot, 'settings:7': { brief: false, savingsPlanDay: 30 }, 'settings:8': { lang: 'en' } }) });
  const net = fakeNet({ feed: FEED([{ title: 'Spot ETF inflows rise', link: 'https://n.example/2', at: NOW - 3600000 }]) });
  await runScheduled(env, { fetch: net.fetcher, now: NOW, kind: 'news' });
  const byChat = Object.fromEntries(net.sent.map((m) => [m.chat_id, m.text]));
  assert.equal(net.sent.length, 2);
  assert.match(byChat['7'], /^🗓 Bugün düzenli alım günün/);
  assert.ok(!byChat['7'].includes('Günlük özet'));
  assert.match(byChat['8'], /Daily brief<\/b> · 2026-11-30/);
  assert.match(byChat['8'], /Market: total value 24h \+1\.2% · BTC share 54\.1% · sentiment 62\/100 \(greed\)/);
  assert.match(byChat['8'], /Top headlines<\/b>\n• <a href="https:\/\/n\.example\/2">Spot ETF inflows rise/);
});

test('zamanlanmış: plan ve bekleme süresi hatırlatmaları', async () => {
  const env = ENV({ SAVINGS_PLAN_DAY: '25', STATE: fakeKV({ purchases: [{ date: '2025-11-24', amount: 50, price: 80000, qty: 0.000625 }] }) });
  const net = fakeNet();
  await runScheduled(env, { fetch: net.fetcher, now: Date.parse('2026-11-25T09:30:00Z') });
  assert.equal(net.sent.length, 1);
  assert.match(net.sent[0].text, /düzenli alım günün/);
  assert.match(net.sent[0].text, /2025-11-24 tarihli alımın .* bugün doldu/);
  assert.match(net.sent[0].text, /kuralı değişebilir/);
});

test('zamanlanmış: Telegram ayarı yoksa hiçbir istek atmaz; fiyat hatasında çökmez', async () => {
  const net = fakeNet();
  const out = await runScheduled(ENV({ TELEGRAM_CHAT_ID: '' }), { fetch: net.fetcher, now: NOW });
  assert.equal(out.skipped, 'telegram');
  assert.equal(net.calls.length, 0);
  const down = fakeNet({ failPrice: true });
  await runScheduled(ENV(), { fetch: down.fetcher, now: NOW });
  assert.equal(down.sent.length, 0);
});

test('komut: yabancı sohbete yanıt yok; ilk /start yazan özel sohbet sahip olur', async () => {
  const net = fakeNet();
  assert.equal(await handleMessage(ENV(), msg('/durum', 999), { fetch: net.fetcher, now: NOW }), null);
  assert.equal(net.calls.length, 0);

  const fresh = ENV({ TELEGRAM_CHAT_ID: '' });
  const deps = { fetch: net.fetcher, now: NOW };
  assert.equal(await handleMessage(fresh, msg('/durum', 7), deps), null, 'sahip yokken yalnızca /start işlenir');
  assert.equal(await handleMessage(fresh, { chat: { id: -100, type: 'group' }, text: '/start' }, deps), null, 'grup sahip olamaz');
  assert.match(await handleMessage(fresh, msg('/start', 7), deps), /Kurulum tamam/);
  assert.equal(fresh.STATE.dump('setup').chatId, '7');
  assert.equal(await handleMessage(fresh, msg('/start', 8), deps), null, 'ikinci kişi sahipliği alamaz');
  assert.match(await handleMessage(fresh, msg('/yardim', 7), deps), /Kripto Asistan/);
  const out = await runScheduled(fresh, { fetch: fakeNet({ market: MARKET({ price_change_percentage_24h_in_currency: -9 }) }).fetcher, now: NOW });
  assert.equal(out.sent.length, 1, 'zamanlanmış iş KV\'deki sahibe gönderir');
});

test('komut: alım kaydı, liste, durum, silme', async () => {
  const env = ENV();
  const net = fakeNet({ history: 50000 });
  const deps = { fetch: net.fetcher, now: NOW };

  assert.match(await handleMessage(env, msg('/alim'), deps), /Kullanım/);
  assert.match(await handleMessage(env, msg('/alim 50 2026-13-01'), deps), /Kullanım/);
  assert.match(await handleMessage(env, msg('/alim 50 2027-01-01'), deps), /Gelecek tarihli/);

  const today = await handleMessage(env, msg('/alim 50'), deps);
  assert.match(today, /2026-11-30/);
  assert.match(today, /0,000625 BTC/);
  assert.match(today, /2027-12-01 tarihinde doluyor/);

  await handleMessage(env, msg('/alim 100 2026-10-01'), deps);
  assert.ok(net.calls.some((u) => u.includes('/history?date=01-10-2026')));
  await handleMessage(env, msg('/alim 30 2026-09-01 60000'), deps);
  assert.deepEqual(env.STATE.dump('purchases').map((p) => [p.date, p.amount, p.price]), [['2026-09-01', 30, 60000], ['2026-10-01', 100, 50000], ['2026-11-30', 50, 80000]]);

  const list = await handleMessage(env, msg('/alimlar'), deps);
  assert.match(list, /^1\. 2026-09-01/);
  assert.match(list, /3\. 2026-11-30/);

  const status = await handleMessage(env, msg('/durum'), deps);
  assert.match(status, /3 alım/);
  assert.match(status, /yatırım ya da vergi tavsiyesi değildir/);

  assert.match(await handleMessage(env, msg('/sil 9'), deps), /Kullanım/);
  assert.match(await handleMessage(env, msg('/sil 1'), deps), /Silindi/);
  assert.equal(env.STATE.dump('purchases').length, 2);
});

test('komut: geçmiş fiyat bulunamazsa elle girmeyi ister; yapay zekâ anahtarı yoksa açıklar', async () => {
  const env = ENV();
  const net = fakeNet();
  assert.match(await handleMessage(env, msg('/alim 50 2026-10-01'), { fetch: net.fetcher, now: NOW }), /Fiyatı elle yaz/);
  assert.equal(env.STATE.dump('purchases'), null);
  assert.match(await handleMessage(env, msg('Haltefrist ne demek?'), { fetch: net.fetcher, now: NOW }), /ANTHROPIC_API_KEY/);
  assert.match(await handleMessage(env, msg('/sor'), { fetch: net.fetcher, now: NOW }), /Kullanım/);
  assert.match(await handleMessage(env, msg('/xyz'), { fetch: net.fetcher, now: NOW }), /tanımıyorum/);
});

test('komut: /plan düzenli alım gününü kaydeder ve hatırlatma buna göre gelir', async () => {
  const env = ENV();
  const net = fakeNet();
  const deps = { fetch: net.fetcher, now: NOW };
  assert.match(await handleMessage(env, msg('/plan'), deps), /hatırlatması kapalı/);
  assert.match(await handleMessage(env, msg('/plan 31'), deps), /Kullanım/);
  assert.match(await handleMessage(env, msg('/plan abc'), deps), /Kullanım/);
  assert.match(await handleMessage(env, msg('/plan 2'), deps), /her ayın 2\. günü/);
  assert.match(await handleMessage(env, msg('/plan'), deps), /her ayın 2\. günü/);
  assert.deepEqual(env.STATE.dump('settings'), { savingsPlanDay: 2 });

  const before = net.sent.length;
  await runScheduled(env, { fetch: net.fetcher, now: NOW }); // 30 Kasım: iki gün sonra ayın 2'si
  assert.match(net.sent[before].text, /iki gün sonra/);

  // Kapatmak, wrangler.toml'daki varsayılanı da geçersiz kılar.
  const preset = ENV({ SAVINGS_PLAN_DAY: '5' });
  assert.match(await handleMessage(preset, msg('/plan'), deps), /her ayın 5\. günü/);
  assert.match(await handleMessage(preset, msg('/plan kapat'), deps), /kapalı/);
  assert.match(await handleMessage(preset, msg('/plan'), deps), /kapalı/);
});

test('komut: İngilizce arayüz', async () => {
  const net = fakeNet();
  const text = await handleMessage(ENV({ LANGUAGE: 'en' }), msg('/help'), { fetch: net.fetcher, now: NOW });
  assert.match(text, /never gives buy\/sell signals/);
});

test('worker: webhook gizli değeri ve bilinmeyen yol', async () => {
  const ctx = { waitUntil: () => {} };
  const post = (env, headers, body = '{}') => worker.fetch(new Request('https://w.example/telegram', { method: 'POST', headers, body }), env, ctx);
  const env = ENV();
  assert.equal((await post(env, {})).status, 403);
  assert.equal((await post(env, { 'x-telegram-bot-api-secret-token': 'yanlis' })).status, 403);
  assert.equal((await post(env, { 'x-telegram-bot-api-secret-token': 'secret-secret-secret' })).status, 200);
  assert.equal((await post(env, { 'x-telegram-bot-api-secret-token': 'secret-secret-secret' }, 'bozuk')).status, 400);

  // Gizli değer hiç tanımlı değilse webhook tümüyle kapalıdır.
  const none = ENV({ WEBHOOK_SECRET: '' });
  assert.equal((await post(none, { 'x-telegram-bot-api-secret-token': '' })).status, 403);
  assert.equal((await post(none, { 'x-telegram-bot-api-secret-token': 'tahmin' })).status, 403);
  assert.equal((await worker.fetch(new Request('https://w.example/yok'), env, ctx)).status, 404);
});

test('worker: /health kurulum durumunu gösterir, gizli değer sızdırmaz', async () => {
  const ctx = { waitUntil: () => {} };
  const get = async (env) => (await worker.fetch(new Request('https://w.example/health'), env, ctx)).text();
  const body = await get(ENV());
  assert.deepEqual(JSON.parse(body), { ok: true, storage: true, telegram: true, webhookSecret: true, owner: true, public: false, ai: false, siteAi: false });
  assert.ok(!body.includes('test-token') && !body.includes('secret-secret'));
  const fresh = JSON.parse(await get(ENV({ TELEGRAM_BOT_TOKEN: '', TELEGRAM_CHAT_ID: '', WEBHOOK_SECRET: '' })));
  assert.deepEqual(fresh, { ok: true, storage: true, telegram: false, webhookSecret: false, owner: false, public: false, ai: false, siteAi: false });
  const claimed = JSON.parse(await get(ENV({ TELEGRAM_CHAT_ID: '', STATE: fakeKV({ setup: { chatId: '7' } }) })));
  assert.equal(claimed.owner, true);
});

test('setup: gizli değeri Worker üretir, KV\'de saklar, yanıta sızdırmaz', async () => {
  const { setupWebhook } = await import('../src/telegram.js');
  const calls = [];
  const ok = async (url, init) => { calls.push({ url: String(url), body: JSON.parse(init.body) }); return Response.json({ ok: true }); };
  let saved = null;
  const store = { load: async () => saved, save: async (v) => { saved = v; } };
  const done = await setupWebhook(ENV(), 'https://w.example', { fetcher: ok, now: 1_000_000, store });
  assert.deepEqual(done, { ok: true, status: 200, webhook: 'https://w.example/telegram' });
  assert.equal(calls[0].body.url, 'https://w.example/telegram');
  assert.match(calls[0].body.secret_token, /^[A-Za-z0-9_-]{40,}$/);
  assert.equal(saved.secret, calls[0].body.secret_token);
  assert.notEqual(saved.secret, 'secret-secret-secret');
  assert.ok(!JSON.stringify(done).includes(saved.secret) && !JSON.stringify(done).includes('test-token'));

  assert.equal((await setupWebhook(ENV(), 'https://w.example', { fetcher: ok, now: 1_030_000, store })).error, 'too_soon');
  const first = saved.secret;
  assert.equal((await setupWebhook(ENV(), 'https://w.example', { fetcher: ok, now: 1_100_000, store })).ok, true);
  assert.notEqual(saved.secret, first, 'her kurulum gizli değeri yeniler');

  const fresh = { load: async () => null, save: async () => { throw new Error('kaydedilmemeli'); } };
  assert.deepEqual((await setupWebhook(ENV({ TELEGRAM_BOT_TOKEN: '' }), 'https://w.example', { fetcher: ok, store: fresh })).missing, ['TELEGRAM_BOT_TOKEN']);
  assert.equal((await setupWebhook(ENV(), 'https://w.example', { fetcher: ok })).error, 'missing_storage');
  assert.equal((await setupWebhook(ENV(), 'http://w.example', { fetcher: ok, store: fresh })).error, 'https_required');
  const rejected = await setupWebhook(ENV(), 'https://w.example', { fetcher: async () => Response.json({ ok: false, description: 'Unauthorized' }), store: fresh });
  assert.equal(rejected.error, 'telegram_rejected');
  assert.equal(calls.length, 2, 'eksik ya da hatalı durumda Telegram çağrılmaz');
});

test('worker: /setup sonrası yalnızca üretilen gizli değer geçerlidir', async () => {
  const ctx = { waitUntil: () => {} };
  const env = ENV({ STATE: fakeKV({ webhook: { secret: 'uretilen-gizli-deger-0123456789', at: 1 } }) });
  const post = (token) => worker.fetch(new Request('https://w.example/telegram', { method: 'POST', headers: { 'x-telegram-bot-api-secret-token': token }, body: '{}' }), env, ctx);
  assert.equal((await post('secret-secret-secret')).status, 403, 'eski elle girilmiş değer artık geçmez');
  assert.equal((await post('uretilen-gizli-deger-0123456789')).status, 200);
  const health = await (await worker.fetch(new Request('https://w.example/health'), ENV({ WEBHOOK_SECRET: '', STATE: env.STATE }), ctx)).text();
  assert.equal(JSON.parse(health).webhookSecret, true);
  assert.ok(!health.includes('uretilen-gizli'));
});

const PUB = (over = {}) => ENV({ PUBLIC_MODE: 'true', BOT_USERNAME: 'ornek_bot', TELEGRAM_CHAT_ID: '', ...over });
const priv = (text, chat) => ({ chat: { id: chat, type: 'private' }, text });

test('ortak kip: herkes kaydolur, kayıtlar birbirinden ayrıdır', async () => {
  const env = PUB();
  const net = fakeNet();
  const hello = await handleMessage(env, priv('/start', 7), { fetch: net.fetcher, now: NOW });
  assert.match(hello, /Hoş geldin/);
  assert.match(hello, /\/unut/);
  await handleMessage(env, priv('/alim 50', 7), { fetch: net.fetcher, now: NOW });
  await handleMessage(env, priv('/alim 200', 8), { fetch: net.fetcher, now: NOW });
  assert.deepEqual(env.STATE.dump('users'), ['7', '8'], 'ilk komut da kaydeder');
  assert.equal(env.STATE.dump('purchases:7')[0].amount, 50);
  assert.equal(env.STATE.dump('purchases:8')[0].amount, 200);
  assert.equal(env.STATE.dump('purchases'), null, 'ortak kipte paylaşılan kayıt yok');
  assert.equal(env.STATE.dump('setup'), null, 'ortak kipte kimse botu sahiplenmez');
  const mine = await handleMessage(env, priv('/alimlar', 7), { fetch: net.fetcher, now: NOW });
  assert.match(mine, /50/);
  assert.doesNotMatch(mine, /200/);
  assert.ok(net.sent.every((m) => ['7', '8'].includes(String(m.chat_id))));
});

test('ortak kip: grup sohbeti, kullanıcı sınırı, /sor ve /unut', async () => {
  const net = fakeNet();
  const env = PUB({ MAX_USERS: '1', ANTHROPIC_API_KEY: 'k' });
  assert.equal(await handleMessage(env, { chat: { id: -100, type: 'group' }, text: '/start' }, { fetch: net.fetcher, now: NOW }), null);
  await handleMessage(env, priv('/start', 7), { fetch: net.fetcher, now: NOW });
  assert.match(await handleMessage(env, priv('/start', 8), { fetch: net.fetcher, now: NOW }), /sınırı doldu/);
  assert.deepEqual(env.STATE.dump('users'), ['7']);
  assert.match(await handleMessage(env, priv('/sor ne alayım?', 7), { fetch: net.fetcher, now: NOW }), /kapalı/);
  assert.ok(!net.calls.some((u) => u.includes('anthropic')), 'ortak kipte yapay zekâ çağrılmaz');

  await handleMessage(env, priv('/alim 50', 7), { fetch: net.fetcher, now: NOW });
  await handleMessage(env, priv('/plan 15', 7), { fetch: net.fetcher, now: NOW });
  assert.deepEqual(env.STATE.dump('settings:7'), { savingsPlanDay: 15 });
  assert.equal(env.STATE.dump('settings'), null, 'plan günü kişiye özeldir');
  assert.match(await handleMessage(env, priv('/unut', 7), { fetch: net.fetcher, now: NOW }), /silindi/);
  assert.deepEqual(env.STATE.dump('users'), []);
  assert.equal(env.STATE.dump('purchases:7'), null);
  assert.equal(env.STATE.dump('settings:7'), null);
  assert.match(await handleMessage(env, priv('/unut', 9), { fetch: net.fetcher, now: NOW }), /silindi/);
  assert.deepEqual(env.STATE.dump('users'), [], '/unut kimseyi kaydetmez');
});

test('ortak kip: uyarı herkese, plan hatırlatması yalnızca sahibine gider', async () => {
  const env = PUB({ STATE: fakeKV({ users: ['7', '8'], seen: ['eski'], 'settings:7': { savingsPlanDay: 30 } }) });
  const net = fakeNet({ market: MARKET({ price_change_percentage_24h_in_currency: -9.4 }) });
  await runScheduled(env, { fetch: net.fetcher, now: NOW });
  const alerts = net.sent.filter((m) => /Son 24 saatte/.test(m.text));
  assert.deepEqual(alerts.map((m) => String(m.chat_id)).sort(), ['7', '8']);
  const plan = net.sent.filter((m) => /düzenli alım günün/.test(m.text));
  assert.deepEqual(plan.map((m) => String(m.chat_id)), ['7']);

  const idle = fakeNet();
  assert.deepEqual(await runScheduled(PUB(), { fetch: idle.fetcher, now: NOW }), { skipped: 'no_users' });
  assert.equal(idle.calls.length, 0);
});

test('tek kullanıcılı kip: /unut tanınmaz, başkasına yanıt verilmez', async () => {
  const env = ENV();
  const net = fakeNet();
  assert.match(await handleMessage(env, msg('/unut'), { fetch: net.fetcher, now: NOW }), /tanımıyorum/);
  assert.equal(await handleMessage(env, msg('/start', 99), { fetch: net.fetcher, now: NOW }), null);
});

// Panel, test bölümü için Kraken'den geçmiş fiyat ister; sınamalarda ağa çıkılmaz (Kraken «yanıt vermez»).
async function offline(fn) {
  const real = globalThis.fetch;
  globalThis.fetch = async () => new Response('', { status: 502 });
  try { return await fn(); } finally { globalThis.fetch = real; }
}

test('site: panel betiksizdir, düğme kipe göre değişir', () => offline(async () => {
  const ctx = { waitUntil: () => {} };
  const root = await worker.fetch(new Request('https://w.example/'), PUB(), ctx);
  assert.equal(root.status, 302);
  assert.equal(root.headers.get('location'), '/tr');
  const shared = await worker.fetch(new Request('https://w.example/tr'), PUB({ OPERATOR_CONTACT: '<b>Ada</b>' }), ctx);
  assert.equal(shared.status, 200);
  assert.match(shared.headers.get('content-type'), /text\/html/);
  assert.match(shared.headers.get('content-security-policy'), /default-src 'none'/);
  const html = await shared.text();
  assert.match(html, /href="https:\/\/t\.me\/ornek_bot"/);
  assert.ok(!/<script/i.test(html));
  assert.ok(html.includes('&lt;b&gt;Ada&lt;/b&gt;') && !html.includes('<b>Ada</b>'));
  assert.ok(!html.includes('test-token'));
  assert.match(html, /id="test"/, 'strateji testi panelin içinde');
  assert.match(html, /role="alert"/, 'geçmiş fiyat gelmezse test bölümü bunu söyler, sayfa yine açılır');

  const single = await (await worker.fetch(new Request('https://w.example/tr'), ENV(), ctx)).text();
  assert.match(single, /github\.com\/Ferhat-Yasinoglu\/kripto-asistan/);
  assert.ok(!single.includes('t.me/'));
  const bad = await (await worker.fetch(new Request('https://w.example/tr'), PUB({ BOT_USERNAME: 'x"onload=1' }), ctx)).text();
  assert.ok(!bad.includes('onload=1'), 'geçersiz bot adı sayfaya yazılmaz');
}));

test('dil: ortak kipte Telegram dili algılanır, /dil değiştirir, uyarılar kişinin dilinde gider', async () => {
  const env = PUB();
  const net = fakeNet();
  const deps = { fetch: net.fetcher, now: NOW };
  const from = (text, chat, code) => ({ chat: { id: chat, type: 'private' }, from: { language_code: code }, text });

  assert.match(await handleMessage(env, from('/start', 7, 'de-AT'), deps), /Willkommen[\s\S]*\/kauf 50/);
  assert.equal(env.STATE.dump('settings:7').lang, 'de');
  assert.match(await handleMessage(env, from('/start', 8, 'fr'), deps), /Hoş geldin/, 'desteklenmeyen dilde kurulumun dili');
  assert.equal(env.STATE.dump('settings:8'), null);
  assert.match(await handleMessage(env, from('/hilfe', 7, 'en'), deps), /Kauf- oder Verkaufsempfehlungen/, 'seçilen dil Telegram dilinden önce gelir');

  assert.match(await handleMessage(env, from('/dil', 8, 'fr'), deps), /Kullanım/);
  assert.match(await handleMessage(env, from('/dil xx', 8, 'fr'), deps), /Kullanım/);
  assert.match(await handleMessage(env, from('/dil fa', 8, 'fr'), deps), /زبان: فارسی/);
  assert.equal(env.STATE.dump('settings:8').lang, 'fa');
  assert.match(await handleMessage(env, from('/plan 3', 8, 'fr'), deps), /روز 3 هر ماه/);
  assert.deepEqual(env.STATE.dump('settings:8'), { lang: 'fa', savingsPlanDay: 3 }, 'dil ve plan günü birbirini silmez');
  assert.match(await handleMessage(env, from('/plan aus', 7, 'de'), deps), /Spartag ist aus/);

  const drop = fakeNet({ market: MARKET({ price_change_percentage_24h_in_currency: -9.4 }) });
  await runScheduled(env, { fetch: drop.fetcher, now: NOW });
  const byChat = Object.fromEntries(drop.sent.map((m) => [m.chat_id, m.text]));
  assert.match(byChat['7'], /Letzte 24 Stunden: −9,4 %<\/b> gefallen/);
  assert.match(byChat['8'], /۲۴ ساعت گذشته: 9\.4٪ کاهش/);
  assert.equal(env.STATE.dump('market').coins.bitcoin.price, 80000, 'son ölçüm tanıtım sayfası için saklanır');
});

test('dil: tek kullanıcılı kipte kurulumun dili geçerlidir, /dil ile değişir', async () => {
  const env = ENV({ LANGUAGE: 'de' });
  const net = fakeNet();
  const deps = { fetch: net.fetcher, now: NOW };
  const from = (text, code) => ({ chat: { id: 42 }, from: { language_code: code }, text });
  assert.match(await handleMessage(env, from('/hilfe', 'tr'), deps), /beobachtet Kurs/, 'Telegram dili kurulumun dilini ezmez');
  assert.match(await handleMessage(env, from('/sprache en', 'tr'), deps), /Language: English/);
  assert.match(await handleMessage(env, from('/status', 'tr'), deps), /<b>BTC<\/b> €80,000 · 24h \+1\.0%/);
});

test('site: dört dil, sağdan sola Farsça, piyasa tablosu yalnızca ölçüm varsa', () => offline(async () => {
  const ctx = { waitUntil: () => {} };
  const get = async (path, env, headers = {}) => worker.fetch(new Request(`https://w.example${path}`, { headers }), env, ctx);
  const empty = await (await get('/tr', PUB())).text();
  assert.match(empty, /<html lang="tr" dir="ltr">/);
  assert.ok(!empty.includes('class="mkt"'), 'ölçüm yokken tablo yok');
  assert.match(empty, /İlk fiyat ölçümü bekleniyor/);
  for (const l of ['tr', 'de', 'en', 'fa']) assert.ok(empty.includes(`href="/${l}"`), l);

  const news = [
    { id: 'a', title: 'Exchange <hacked>', link: 'https://n.example/a', source: 'Ornek', at: Date.now() - 3600000, level: 2 },
    { id: 'b', title: 'Kötü bağlantı', link: 'javascript:alert(1)', source: 'X', at: Date.now(), level: 0 },
  ];
  const env = PUB({ STATE: fakeKV({ pool: news, market: { coins: { bitcoin: { price: 78412, change24h: -2.4, change7d: 3.1, name: 'Bitcoin', rank: 1, spark: [1, 2, 3, 2, 4, 5, 4, 6] }, ethereum: { price: 2710.5, change24h: 1.2, change7d: -4 }, dogecoin: { price: 1 } }, at: NOW } }) });
  const fa = await get('/fa', env);
  assert.equal(fa.headers.get('content-language'), 'fa');
  const faHtml = await fa.text();
  assert.match(faHtml, /<html lang="fa" dir="rtl">/);
  assert.match(faHtml, /امروز در رمزارز چه خبر است/);
  assert.ok(faHtml.includes('class="mkt"'));
  assert.ok(!/<script/i.test(faHtml));

  const de = await get('/', env, { 'accept-language': 'fr-FR,de;q=0.8,en;q=0.5' });
  assert.equal(de.status, 302);
  assert.equal(de.headers.get('vary'), 'Accept-Language');
  assert.equal(de.headers.get('location'), '/de');
  const deHtml = await (await get('/de', env)).text();
  assert.match(deHtml, /Was macht Krypto heute/);
  assert.match(deHtml, /78\.412\s€/);
  assert.match(deHtml, /−2,4 %/);
  assert.match(deHtml, /class="spark sp-up"/);
  assert.match(deHtml, />ETH</);
  assert.ok(!deHtml.includes('>SOL<small') && !deHtml.includes('DOGE'), 'yalnızca izlenen ve ölçülen coinler');
  assert.match(deHtml, /Exchange &lt;hacked&gt;/);
  assert.match(deHtml, /class="tag u">Eilmeldung/);
  assert.ok(!deHtml.includes('javascript:'), 'yalnızca http(s) haber bağlantıları');
  const legacy = await (await get('/tr', PUB({ STATE: fakeKV({ market: { price: 70000, change24h: 1, change7d: 2, at: NOW } }) }))).text();
  assert.match(legacy, /<small>BTC<\/small>/, 'eski tek coinlik ölçüm de okunur');
  assert.equal((await get('/', env, { 'accept-language': 'ja' })).headers.get('location'), '/tr', 'eşleşme yoksa kurulumun dili');
  assert.equal((await get('/xx', env)).status, 404);
}));

test('coinler: birden çok coin izlenir; alım, özet ve uyarı coin başına tutulur', async () => {
  const two = [...MARKET({ price_change_percentage_24h_in_currency: -9.4 }), { id: 'ethereum', current_price: 2500, price_change_percentage_24h_in_currency: 8.1, price_change_percentage_7d_in_currency: 3 }];
  const env = ENV();
  const net = fakeNet({ market: two, history: 2000 });
  const deps = { fetch: net.fetcher, now: NOW };
  assert.ok(net.calls.length === 0);

  assert.match(await handleMessage(env, msg('/alim 50'), deps), /0,000625 BTC/);
  assert.match(await handleMessage(env, msg('/alim 50 eth'), deps), /0,020000 ETH/);
  assert.match(await handleMessage(env, msg('/alim ETH 100 2026-10-01'), deps), /0,050000 ETH/, 'coin adı her yerde olabilir, geçmiş fiyat o coinden');
  assert.ok(net.calls.some((u) => u.includes('/coins/ethereum/history')));
  assert.match(await handleMessage(env, msg('/alim 50 doge'), deps), /izlemiyorum.*btc, eth, sol, xrp, bnb/);
  assert.match(await handleMessage(env, msg('/alim 50 eth sol'), deps), /Kullanım/);
  assert.deepEqual(env.STATE.dump('purchases').map((p) => p.coin), ['ethereum', 'bitcoin', 'ethereum']);

  const status = await handleMessage(env, msg('/durum'), deps);
  assert.match(status, /<b>BTC<\/b> €80\.000 · 24 sa −%9,4/);
  assert.match(status, /<b>ETH<\/b> €2\.500 · 24 sa \+%8,1/);
  assert.ok(!status.includes('SOL'), 'fiyatı alınamayan coin gösterilmez');
  assert.match(status, /Birikimin<\/b> \(3 alım\)/);
  assert.match(status, /<b>BTC<\/b> 0,000625 BTC · yatırılan €50,00/);
  assert.match(status, /<b>ETH<\/b> 0,070000 ETH · yatırılan €150 · ort\. €2\.143 · değeri €175 \(\+%16,7\)/);
  assert.match(status, /Toplam: yatırılan €200 · değeri €225 \(\+%12,5\)/);
  assert.match(await handleMessage(env, msg('/alimlar'), deps), /0,020000 ETH/);

  const before = net.sent.length;
  await runScheduled(env, { fetch: net.fetcher, now: NOW });
  const alert = net.sent[before].text;
  assert.match(alert, /<b>BTC<\/b> €80\.000\n📉 <b>Son 24 saatte −%9,4<\/b> düştü\./);
  assert.match(alert, /<b>ETH<\/b> €2\.500\n📈 <b>Son 24 saatte \+%8,1<\/b> yükseldi\./);
  assert.equal(net.sent.filter((m) => m.text.includes('Son 24 saatte')).length, 1, 'iki coin tek mesajda');
  assert.deepEqual(Object.keys(env.STATE.dump('cooldowns')).sort(), ['bitcoin', 'ethereum']);
  assert.deepEqual(Object.keys(env.STATE.dump('market').coins).sort(), ['bitcoin', 'ethereum']);

  // Bir saat sonra yalnızca yeni eşiği aşan coin bildirilir.
  const later = fakeNet({ market: [...two, { id: 'solana', current_price: 150, price_change_percentage_24h_in_currency: -12 }] });
  await runScheduled(env, { fetch: later.fetcher, now: NOW + 3600000 });
  assert.equal(later.sent.length, 1);
  assert.match(later.sent[0].text, /^<b>SOL<\/b>/);
  assert.ok(!later.sent[0].text.includes('BTC'));
});

test('coinler: eski kayıtlar ana coine sayılır; COINS ve eski COIN ayarı', async () => {
  const { readConfig, coinFromArg } = await import('../src/config.js');
  assert.deepEqual(readConfig({}).coins, ['bitcoin', 'ethereum', 'solana', 'ripple', 'binancecoin']);
  assert.deepEqual(readConfig({ COIN: 'ethereum' }).coins, ['ethereum']);
  assert.deepEqual(readConfig({ COINS: ' Bitcoin, ethereum ,bitcoin, <x> ', COIN: 'solana' }).coins, ['bitcoin', 'ethereum']);
  assert.equal(readConfig({ COINS: 'ethereum,bitcoin' }).coin, 'ethereum');
  assert.equal(coinFromArg('XRP', ['bitcoin', 'ripple']), 'ripple');
  assert.equal(coinFromArg('ripple', ['bitcoin', 'ripple']), 'ripple');
  assert.equal(coinFromArg('eth', ['bitcoin']), null);

  const env = ENV({ STATE: fakeKV({ purchases: [{ date: '2026-09-01', amount: 100, price: 50000, qty: 0.002 }] }) });
  const status = await handleMessage(env, msg('/durum'), { fetch: fakeNet().fetcher, now: NOW });
  assert.match(status, /<b>BTC<\/b> 0,002000 BTC · yatırılan €100 · ort\. €50\.000 · değeri €160/);
  assert.ok(!status.includes('Toplam'), 'tek coin varken toplam satırı yok');
});

test('profil: /setup botun açıklamasını ve komut menüsünü dört dilde yazar', async () => {
  const { profileFor, setupProfile } = await import('../src/profile.js');
  const { readConfig } = await import('../src/config.js');
  const { parseCommand } = await import('../src/telegram.js');
  const pub = readConfig({ PUBLIC_MODE: 'true' });
  for (const lang of ['tr', 'en', 'de', 'fa']) {
    const p = profileFor(lang, pub, 'kripto-asistan.example.com');
    assert.ok(p.description.length <= 512, `${lang} açıklama`);
    assert.ok(p.short.length <= 120 && p.short.endsWith('kripto-asistan.example.com'), `${lang} kısa açıklama`);
    for (const c of p.commands) {
      assert.match(c.command, /^[a-z0-9_]{1,32}$/, `${lang} /${c.command}`);
      assert.ok(c.description.length >= 1 && c.description.length <= 256);
      assert.notEqual(parseCommand(`/${c.command}`).name, 'unknown', `${lang} /${c.command} botta tanımlı`);
    }
    assert.ok(p.commands.some((c) => parseCommand(`/${c.command}`).name === 'forget'), 'ortak kipte /unut menüde');
    assert.ok(!p.commands.some((c) => parseCommand(`/${c.command}`).name === 'ask'), 'ortak kipte /sor menüde değil');
  }
  assert.equal(profileFor('tr', pub, 'x'.repeat(200)).short.length <= 120, true, 'adres sığmazsa eklenmez');
  const single = profileFor('tr', readConfig({ ANTHROPIC_API_KEY: 'k' }), '');
  assert.ok(single.commands.some((c) => c.command === 'sor') && !single.commands.some((c) => c.command === 'unut'));

  const calls = [];
  const fetcher = async (url, init) => { calls.push({ method: String(url).split('/').pop(), body: JSON.parse(init.body) }); return Response.json({ ok: true }); };
  const out = await setupProfile(ENV(), pub, 'https://kripto-asistan.example.com', fetcher);
  assert.deepEqual(out, { ok: true, done: 15, total: 15 });
  assert.deepEqual([...new Set(calls.map((c) => c.body.language_code))], [undefined, 'tr', 'en', 'de', 'fa']);
  assert.match(calls.find((c) => c.method === 'setMyDescription' && c.body.language_code === 'de').body.description, /Ein wacher Wächter/);
  assert.match(calls.find((c) => c.method === 'setMyShortDescription' && c.body.language_code === 'fa').body.short_description, /kripto-asistan\.example\.com$/);
  assert.ok(calls.every((c) => !JSON.stringify(c.body).includes('test-token')));

  const failing = await setupProfile(ENV(), pub, 'https://x.example', async () => Response.json({ ok: false, description: 'nope' }));
  assert.deepEqual(failing, { ok: false, done: 0, total: 15 });
  assert.deepEqual(await setupProfile(ENV({ TELEGRAM_BOT_TOKEN: '' }), pub, 'https://x.example', fetcher), { ok: false, done: 0, total: 0 });
});

test('profil resmi: bir kez yüklenir, başarısız olursa yeniden denenir', async () => {
  const { setupPhoto } = await import('../src/profile.js');
  const env = ENV({ STATE: fakeKV({}) });
  assert.equal(await setupPhoto(env, async () => Response.json({ ok: false })), 'failed');
  const calls = [];
  const fetcher = async (url, init) => { calls.push({ url: String(url), form: init.body }); return Response.json({ ok: true }); };
  assert.equal(await setupPhoto(env, fetcher), 'set');
  assert.match(calls[0].url, /\/setMyProfilePhoto$/);
  assert.deepEqual(JSON.parse(calls[0].form.get('photo')), { type: 'static', photo: 'attach://file' });
  const head = new Uint8Array(await calls[0].form.get('file').arrayBuffer()).slice(0, 3);
  assert.deepEqual([...head], [0xff, 0xd8, 0xff], 'JPG');
  assert.equal(await setupPhoto(env, fetcher), 'same');
  assert.equal(calls.length, 1);
});

test('komut: /piyasa, /ozet ve /haber saklanan ölçümden ve havuzdan çalışır', async () => {
  const snapshot = { coins: { bitcoin: { price: 80000, change24h: 1, change7d: 2 } }, overview: { capChange24h: -1.5, btcDominance: 54.1, mood: 30, stable: {} }, at: NOW };
  const pool = [
    { id: 'a', title: 'Spot ETF inflows rise', link: 'https://n.example/a', source: 'n.example', at: NOW - 3600000, level: 1 },
    { id: 'b', title: 'Sıradan <haber>', link: 'https://n.example/b', source: 'n.example', at: NOW - 1800000, level: 0 },
    { id: 'c', title: 'Çok eski', link: 'https://n.example/c', source: 'n.example', at: NOW - 5 * 86400000, level: 2 },
  ];
  const env = ENV({ STATE: fakeKV({ market: snapshot, pool }) });
  const net = fakeNet({ movers: [{ symbol: 'aaa', price_change_percentage_24h: 30 }, { symbol: 'bbb', price_change_percentage_24h: -20 }, { symbol: 'usdt', price_change_percentage_24h: 50 }] });
  const deps = { fetch: net.fetcher, now: NOW };

  const market = await handleMessage(env, msg('/piyasa'), deps);
  assert.match(market, /Piyasa: toplam değer 24 sa −%1,5 · BTC payı %54,1 · duygu 30\/100 \(korku\)/);
  assert.match(market, /En çok yükselenler[^\n]*<\/b>\nAAA \+%30,0/);
  assert.match(market, /En çok düşenler[^\n]*<\/b>\nBBB −%20,0/);
  assert.ok(!market.includes('USDT'));

  const news = await handleMessage(env, msg('/haber'), deps);
  assert.ok(news.indexOf('Sıradan &lt;haber&gt;') < news.indexOf('Spot ETF'), 'en yeni önce');
  assert.ok(!news.includes('Çok eski'));

  const brief = await handleMessage(env, msg('/ozet'), deps);
  assert.match(brief, /Günlük özet<\/b> · 2026-11-30[\s\S]*<b>BTC<\/b> €80\.000[\s\S]*Öne çıkan haberler/);
  assert.ok(brief.indexOf('Spot ETF') < brief.indexOf('Sıradan'), 'özette önemli olan önce');
  assert.match(await handleMessage(env, msg('/ozet kapat'), deps), /Günlük özet kapalı/);
  assert.equal(env.STATE.dump('settings').brief, false);
  assert.match(await handleMessage(env, msg('/ozet ac'), deps), /Günlük özet açık/);

  const empty = ENV();
  assert.match(await handleMessage(empty, msg('/piyasa'), { fetch: fakeNet().fetcher, now: NOW }), /Piyasa verisine şu an ulaşılamıyor/);
  assert.match(await handleMessage(empty, msg('/ozet'), { fetch: fakeNet().fetcher, now: NOW }), /ulaşılamıyor/);
});

test('worker: zamanlayıcı türü, kaynak durumu ve sitede piyasa satırı', async () => {
  const { MARKET_CRON, NEWS_CRON } = await import('../src/config.js');
  // Giriş dosyası yalnızca varsayılan nesneyi dışa verir; başka dışa verme wrangler dev'i başlatmaz.
  assert.deepEqual(Object.keys(await import('../src/index.js')), ['default']);
  const { readFileSync } = await import('node:fs');
  const toml = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8');
  assert.ok(toml.includes(`"${MARKET_CRON}"`) && toml.includes(`"${NEWS_CRON}"`), 'wrangler.toml ile kod aynı zamanlayıcıları kullanır');

  const ctx = { waitUntil: () => {} };
  const env = PUB({ STATE: fakeKV({
    feeds: { 'https://news.example/feed': { ok: true, count: 12, at: NOW }, 'https://eski.example/feed': { ok: false, count: 0, at: NOW } },
    market: { coins: { bitcoin: { price: 80000, change24h: 1, change7d: 2 } }, overview: { capChange24h: 2.5, btcDominance: 54.1, mood: 62, stable: {} }, at: NOW },
  }) });
  const plain = await (await worker.fetch(new Request('https://w.example/health'), env, ctx)).json();
  assert.equal(plain.feeds, undefined);
  const withFeeds = await (await worker.fetch(new Request('https://w.example/health?feeds=1'), env, ctx)).json();
  assert.deepEqual(withFeeds.feeds, [{ feed: 'https://news.example/feed', ok: true, count: 12, at: NOW }]);
  const html = await offline(async () => (await worker.fetch(new Request('https://w.example/en'), env, ctx)).text());
  assert.match(html, /62 <small>Greed<\/small>/i);
  assert.match(html, /--m:62%/);
  assert.match(html, /54\.1%/);
});
