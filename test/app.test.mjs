import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { runScheduled, handleMessage } from '../src/app.js';
import { ENV, MARKET, FEED, fakeNet, fakeKV } from './helpers.mjs';

const NOW = Date.parse('2026-11-30T09:30:00Z'); // Pazartesi, Berlin 10:30
const msg = (text, chat = 42) => ({ chat: { id: chat }, text });

test('zamanlanmış: sakin günde ve ilk çalıştırmada mesaj gitmez', async () => {
  const env = ENV();
  const net = fakeNet({ feed: FEED([{ title: 'Haltefrist fällt', link: 'https://n.example/1', at: NOW - 3600000 }]) });
  const out = await runScheduled(env, { fetch: net.fetcher, now: NOW });
  assert.equal(net.sent.length, 0);
  assert.deepEqual(out.sent, []);
  assert.deepEqual(env.STATE.dump('seen'), ['https://n.example/1'], 'ilk çalıştırma haberleri yalnızca işaretler');
  assert.equal(env.STATE.dump('meta').lastDaily, '2026-11-30');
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

test('zamanlanmış: izlenen haber aynı gün, günde yalnızca bir kez', async () => {
  const tuesday = NOW + 86400000;
  const env = ENV({ STATE: fakeKV({ seen: ['eski'] }) });
  const net = fakeNet({ feed: FEED([
    { title: 'Haltefrist <b>fällt</b> & "mehr"', link: 'https://n.example/1', at: tuesday - 3600000 },
    { title: 'Sıradan haber', link: 'https://n.example/2', at: tuesday - 3600000 },
  ]) });
  await runScheduled(env, { fetch: net.fetcher, now: tuesday });
  assert.equal(net.sent.length, 1);
  assert.match(net.sent[0].text, />Haltefrist fällt &amp; "mehr"<\/a>/, 'etiketler atılır, başlık HTML olarak kaçışlanır');
  assert.doesNotMatch(net.sent[0].text, /Sıradan haber/, 'hafta içi yalnızca izlenenler');
  await runScheduled(env, { fetch: net.fetcher, now: tuesday + 3600000 });
  assert.equal(net.sent.length, 1);
});

test('zamanlanmış: haftalık gün bütün başlıkları gönderir; digest saatinden önce göndermez', async () => {
  const feed = FEED([{ title: 'Sıradan haber', link: 'https://n.example/2', at: NOW - 3600000 }]);
  const early = ENV({ STATE: fakeKV({ seen: ['eski'] }) });
  const netEarly = fakeNet({ feed });
  await runScheduled(early, { fetch: netEarly.fetcher, now: Date.parse('2026-11-30T05:00:00Z') });
  assert.equal(netEarly.sent.length, 0);

  const env = ENV({ STATE: fakeKV({ seen: ['eski'] }) });
  const net = fakeNet({ feed });
  await runScheduled(env, { fetch: net.fetcher, now: NOW });
  assert.match(net.sent[0].text, /Haftanın haberleri/);
  assert.match(net.sent[0].text, /Sıradan haber/);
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
  assert.equal((await worker.fetch(new Request('https://w.example/'), env, ctx)).status, 404);
});

test('worker: /health kurulum durumunu gösterir, gizli değer sızdırmaz', async () => {
  const ctx = { waitUntil: () => {} };
  const get = async (env) => (await worker.fetch(new Request('https://w.example/health'), env, ctx)).text();
  const body = await get(ENV());
  assert.deepEqual(JSON.parse(body), { ok: true, storage: true, telegram: true, webhookSecret: true, owner: true, ai: false });
  assert.ok(!body.includes('test-token') && !body.includes('secret-secret'));
  const fresh = JSON.parse(await get(ENV({ TELEGRAM_BOT_TOKEN: '', TELEGRAM_CHAT_ID: '', WEBHOOK_SECRET: '' })));
  assert.deepEqual(fresh, { ok: true, storage: true, telegram: false, webhookSecret: false, owner: false, ai: false });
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
