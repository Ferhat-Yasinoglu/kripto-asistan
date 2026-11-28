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

test('komut: yabancı sohbete yanıt yok; kurulumda yalnızca /start numarayı söyler', async () => {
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

  // Gizli değer tanımlı değilse üretilir; boş ya da yanlış başlık yine reddedilir, üretilen değer kabul edilir.
  const auto = ENV({ WEBHOOK_SECRET: '' });
  assert.equal((await post(auto, { 'x-telegram-bot-api-secret-token': '' })).status, 403);
  assert.equal((await post(auto, { 'x-telegram-bot-api-secret-token': 'tahmin' })).status, 403);
  const generated = auto.STATE.dump('setup').secret;
  assert.match(generated, /^[0-9a-f]{64}$/);
  assert.equal((await post(auto, { 'x-telegram-bot-api-secret-token': generated })).status, 200);
  assert.equal((await worker.fetch(new Request('https://w.example/'), env, ctx)).status, 404);
});

test('worker: /health webhook\'u bir kez kaydeder, gizli değer sızdırmaz', async () => {
  const ctx = { waitUntil: () => {} };
  const real = globalThis.fetch;
  const net = fakeNet();
  globalThis.fetch = net.fetcher;
  try {
    const env = ENV({ WEBHOOK_SECRET: '', TELEGRAM_CHAT_ID: '' });
    const first = await (await worker.fetch(new Request('https://w.example/health'), env, ctx)).text();
    assert.deepEqual(JSON.parse(first), { ok: true, storage: true, telegram: true, webhook: true, owner: false, ai: false });
    assert.equal(net.sent.length, 1);
    assert.equal(net.sent[0].url, 'https://w.example/telegram');
    assert.equal(net.sent[0].secret_token, env.STATE.dump('setup').secret);
    assert.ok(!first.includes(net.sent[0].secret_token) && !first.includes('test-token'));
    await worker.fetch(new Request('https://w.example/health'), env, ctx);
    assert.equal(net.sent.length, 1, 'aynı adres için yeniden kaydetmez');

    const noToken = await (await worker.fetch(new Request('https://w.example/health'), ENV({ TELEGRAM_BOT_TOKEN: '' }), ctx)).json();
    assert.equal(noToken.telegram, false);
    assert.equal(noToken.webhook, false);

    // Telegram reddederse dakikada bir kezden fazla denemez.
    let tries = 0;
    globalThis.fetch = async () => { tries += 1; return new Response('{"ok":false}', { status: 401 }); };
    const bad = ENV({ WEBHOOK_SECRET: '' });
    for (let i = 0; i < 3; i += 1) {
      const body = await (await worker.fetch(new Request('https://w.example/health'), bad, ctx)).json();
      assert.equal(body.webhook, false);
    }
    assert.equal(tries, 1);
  } finally {
    globalThis.fetch = real;
  }
});
