import test from 'node:test';
import assert from 'node:assert/strict';
import { readConfig } from '../src/config.js';
import { holdingEnd, isDate, localParts, addDays } from '../src/time.js';
import { priceAlerts } from '../src/rules.js';
import { addPurchase, removePurchase, summarize, withHolding, reminders } from '../src/plan.js';
import { parseFeed, selectNews, decode } from '../src/news.js';
import { parseCommand, parseAmount, safeEqual, chunk } from '../src/telegram.js';
import { parseMarket, sparkline } from '../src/price.js';
import { strings } from '../src/i18n.js';

const cfg = readConfig({});
const H = 3600000;

test('yapılandırma: varsayılanlar ve sınırlar', () => {
  assert.equal(cfg.lang, 'tr');
  assert.equal(cfg.dayThreshold, 7);
  assert.equal(readConfig({ DAY_THRESHOLD: '0' }).dayThreshold, 1);
  assert.equal(readConfig({ DAY_THRESHOLD: 'abc' }).dayThreshold, 7);
  assert.equal(readConfig({ SAVINGS_PLAN_DAY: '31' }).savingsPlanDay, null);
  assert.equal(readConfig({ SAVINGS_PLAN_DAY: '5' }).savingsPlanDay, 5);
  assert.deepEqual(readConfig({ NEWS_FEEDS: 'http://x.example/a, https://y.example/b' }).feeds, ['https://y.example/b']);
});

test('tarih: bekleme süresi bir yıldan uzun olmalı', () => {
  assert.equal(holdingEnd('2026-12-01', 1), '2027-12-02');
  assert.equal(holdingEnd('2024-02-29', 1), '2025-03-01');
  assert.equal(holdingEnd('2026-12-31', 1), '2028-01-01');
  assert.ok(isDate('2026-02-28'));
  assert.ok(!isDate('2026-02-30'));
  assert.ok(!isDate('01.12.2026'));
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});

test('tarih: yerel saat dilimi', () => {
  const p = localParts(new Date('2026-11-29T23:30:00Z'), 'Europe/Berlin');
  assert.deepEqual(p, { date: '2026-11-30', day: 30, hour: 0, weekday: 1 });
});

test('fiyat uyarısı: eşik, bekleme ve yön değişimi', () => {
  const calm = priceAlerts({ change24h: 3, change7d: 5 }, cfg, {}, 0);
  assert.equal(calm.alerts.length, 0);

  const drop = priceAlerts({ change24h: -9, change7d: -5 }, cfg, {}, 1000);
  assert.deepEqual(drop.alerts, [{ window: 'day', change: -9, direction: 'down' }]);

  const again = priceAlerts({ change24h: -10, change7d: -5 }, cfg, drop.cooldowns, 1000 + 5 * H);
  assert.equal(again.alerts.length, 0, 'aynı yön 24 saat içinde yinelenmez');

  const later = priceAlerts({ change24h: -10, change7d: -5 }, cfg, drop.cooldowns, 1000 + 25 * H);
  assert.equal(later.alerts.length, 1);

  const flip = priceAlerts({ change24h: 8, change7d: 0 }, cfg, drop.cooldowns, 1000 + 2 * H);
  assert.equal(flip.alerts[0].direction, 'up', 'yön değişince hemen bildirilir');

  const both = priceAlerts({ change24h: -8, change7d: -20 }, cfg, {}, 0);
  assert.deepEqual(both.alerts.map((a) => a.window), ['day', 'week']);
  assert.equal(priceAlerts({ change24h: null, change7d: undefined }, cfg, {}, 0).alerts.length, 0);
});

test('plan: alım ekleme, özet, silme', () => {
  let list = addPurchase([], { date: '2026-12-15', amount: 50, price: 100000 });
  list = addPurchase(list, { date: '2026-12-01', amount: 50, price: 50000 });
  assert.deepEqual(list.map((p) => p.date), ['2026-12-01', '2026-12-15']);
  const s = summarize(list, 75000);
  assert.equal(s.invested, 100);
  assert.ok(Math.abs(s.qty - 0.0015) < 1e-12);
  assert.ok(Math.abs(s.avgPrice - 66666.6667) < 0.01);
  assert.ok(Math.abs(s.value - 112.5) < 1e-9);
  assert.ok(Math.abs(s.pnlPct - 12.5) < 1e-9);
  assert.equal(summarize([], 75000).avgPrice, null);
  assert.equal(summarize(list, null).value, null);
  assert.equal(removePurchase(list, 3), null);
  assert.equal(removePurchase(list, 0), null);
  assert.equal(removePurchase(list, 1).length, 1);
});

test('plan: bekleme süresi ve hatırlatmalar', () => {
  const list = addPurchase([], { date: '2026-12-01', amount: 50, price: 80000 });
  const [row] = withHolding(list, 1, '2027-11-25');
  assert.equal(row.freeFrom, '2027-12-02');
  assert.equal(row.daysLeft, 7);
  assert.equal(withHolding(list, 0, '2027-11-25')[0].freeFrom, null);

  const c = { ...cfg, savingsPlanDay: 5 };
  const keys = (date) => reminders(list, c, { date, day: Number(date.slice(8)) }).map((r) => r.key);
  assert.deepEqual(keys('2027-11-25'), ['holdSoon']);
  assert.deepEqual(keys('2027-12-02'), ['holdDone']);
  assert.deepEqual(keys('2027-01-05'), ['planToday']);
  assert.deepEqual(keys('2027-01-03'), ['planSoon']);
  assert.deepEqual(keys('2027-01-10'), ['yearStatement']);
  assert.deepEqual(keys('2027-03-15'), []);
  assert.deepEqual(reminders(list, { ...c, holdingYears: 0 }, { date: '2027-12-02', day: 2 }), []);
});

test('haber: RSS ve Atom ayrıştırma', () => {
  const rss = '<rss><channel><item><title><![CDATA[Bitcoin &amp; <b>Steuer</b>]]></title><link>https://a.example/1</link><guid>g1</guid><pubDate>Mon, 23 Nov 2026 10:00:00 GMT</pubDate></item><item><title>Kötü bağlantı</title><link>javascript:alert(1)</link></item><item><title></title><link>https://a.example/2</link></item></channel></rss>';
  const items = parseFeed(rss, 'a.example');
  assert.equal(items.length, 1);
  assert.deepEqual(items[0], { id: 'g1', title: 'Bitcoin & Steuer', link: 'https://a.example/1', at: Date.parse('2026-11-23T10:00:00Z'), source: 'a.example' });

  const atom = '<feed><entry><title>Atom &#39;başlık&#39;</title><link href="https://b.example/x"/><id>tag:1</id><updated>2026-11-23T10:00:00Z</updated></entry></feed>';
  assert.equal(parseFeed(atom, 'b')[0].title, "Atom 'başlık'");
  assert.equal(parseFeed(atom, 'b')[0].link, 'https://b.example/x');
  assert.deepEqual(parseFeed('bozuk', 'x'), []);
  assert.equal(decode('<script>x</script>&lt;b&gt;'), 'x<b>');
});

test('haber: seçim, görülenler, yaş ve izlenen kelimeler', () => {
  const now = Date.parse('2026-11-28T08:00:00Z');
  const day = 86400000;
  const items = [
    { id: '1', title: 'Markt ruhig', link: 'https://x/1', at: now - day, source: 's' },
    { id: '2', title: 'Haltefrist soll fallen', link: 'https://x/2', at: now - 2 * day, source: 's' },
    { id: '3', title: 'Alt haber', link: 'https://x/3', at: now - 30 * day, source: 's' },
    { id: '4', title: 'Zaten görüldü', link: 'https://x/4', at: now - day, source: 's' },
    { id: '5', title: 'markt ruhig', link: 'https://x/5', at: now - day, source: 't' },
  ];
  const picked = selectNews(items, ['4'], cfg, now);
  assert.deepEqual(picked.all.map((i) => i.id), ['2', '1'], 'önemliler önde');
  assert.deepEqual(picked.all.map((i) => i.level), [1, 0]);
  assert.deepEqual(picked.watched.map((i) => i.id), ['2']);
  assert.deepEqual(picked.top.map((i) => i.id), ['2', '1'], 'izlenen kelime öne alınır');
});

test('telegram: komut ayrıştırma', () => {
  assert.deepEqual(parseCommand('/alim 50 2026-12-01'), { name: 'buy', args: ['50', '2026-12-01'], rest: '50 2026-12-01', isStart: false });
  assert.equal(parseCommand('/ALIM@BenimBotum 50').name, 'buy');
  assert.equal(parseCommand('/alım 50').name, 'buy');
  assert.equal(parseCommand('/yardım').name, 'help');
  assert.equal(parseCommand('/käufe').name, 'buys');
  assert.equal(parseCommand('/kauf 50').name, 'buy');
  assert.equal(parseCommand('/löschen 2').name, 'delete');
  assert.equal(parseCommand('/Sprache de').name, 'lang');
  assert.equal(parseCommand('/dil fa').name, 'lang');
  assert.equal(parseCommand('/start').isStart, true);
  assert.equal(parseCommand('/bilinmeyen').name, 'unknown');
  assert.deepEqual(parseCommand('Haltefrist ne demek?'), { name: 'ask', args: [], rest: 'Haltefrist ne demek?' });
  assert.equal(parseCommand('   '), null);
  assert.equal(parseAmount('50,5'), 50.5);
  assert.equal(parseAmount('-5'), null);
  assert.equal(parseAmount('abc'), null);
});

test('telegram: gizli değer karşılaştırma ve uzun mesaj bölme', () => {
  assert.ok(safeEqual('abc', 'abc'));
  assert.ok(!safeEqual('abc', 'abd'));
  assert.ok(!safeEqual('abc', 'abcd'));
  assert.ok(!safeEqual(null, 'abc'));
  assert.ok(!safeEqual('', 'abc'));
  const parts = chunk(Array.from({ length: 300 }, (_, i) => `satır ${i} ${'x'.repeat(30)}`).join('\n'));
  assert.ok(parts.length > 1);
  assert.ok(parts.every((p) => p.length <= 4000));
});

test('fiyat: API yanıtı ayrıştırma', () => {
  assert.equal(parseMarket([]), null);
  assert.equal(parseMarket({ error: 'x' }), null);
  assert.deepEqual(parseMarket([{ current_price: 1, price_change_percentage_24h: 2 }]), { price: 1, change1h: null, change24h: 2, change7d: null, ath: null, fromAth: null, name: null, rank: null, cap: null, volume: null, high24h: null, low24h: null, spark: null });
  const rich = parseMarket([{ name: 'Bitcoin', market_cap_rank: 1, market_cap: 2e12, total_volume: 3e10, current_price: 9, sparkline_in_7d: { price: Array.from({ length: 168 }, (_, i) => 100 + i) } }]);
  assert.equal(rich.name, 'Bitcoin');
  assert.equal(rich.rank, 1);
  assert.equal(rich.spark.length, 42);
  assert.equal(rich.spark[0], 100);
  assert.equal(rich.spark[41], 267);
  assert.equal(sparkline([1, 2, 3]), null);
  assert.equal(parseMarket([{ current_price: 1, price_change_percentage_1h_in_currency: -4.5 }]).change1h, -4.5);
});

test('i18n: dört dilde aynı anahtarlar, dil seçimi ve sayı biçimleri', async () => {
  const { LANGS, pickLang, formatters } = await import('../src/i18n.js');
  assert.deepEqual(LANGS, ['tr', 'en', 'de', 'fa']);
  const keys = Object.keys(strings('tr')).sort();
  for (const lang of LANGS) {
    assert.deepEqual(Object.keys(strings(lang)).sort(), keys, lang);
    for (const k of keys) assert.equal(typeof strings(lang)[k], typeof strings('tr')[k], `${lang}.${k}`);
  }
  assert.equal(pickLang('de-AT'), 'de');
  assert.equal(pickLang('FA'), 'fa');
  assert.equal(pickLang('fr'), null);
  assert.equal(pickLang(undefined), null);
  const f = (lang) => formatters({ lang, currency: 'eur', coin: 'bitcoin' });
  assert.equal(f('tr').pct(-8.2), '−%8,2');
  assert.equal(f('de').pct(-8.2), '−8,2 %');
  assert.equal(f('en').pct(8.2), '+8.2%');
  assert.equal(f('fa').pct(-8.2), '−8.2%', 'Farsçada Latin rakam');
  assert.match(f('fa').qty(0.000625), /^0\.000625 BTC$/);
});

test('metinler: al-sat yönlendirmesi içermez', () => {
  for (const lang of ['tr', 'en', 'de', 'fa']) {
    const text = JSON.stringify(strings(lang), (k, v) => (typeof v === 'function' ? v({}, {}) : v)).toLowerCase();
    for (const phrase of ['şimdi al', 'hemen al', 'hemen sat', 'buy now', 'sell now', 'jetzt kaufen', 'jetzt verkaufen', 'garantiert', 'الان بخرید', 'الان بفروشید', 'تضمین', 'garanti', 'guaranteed']) {
      assert.ok(!text.includes(phrase), `${lang}: "${phrase}"`);
    }
  }
});

test('fiyat: CoinGecko yanıt vermezse Kraken mumlarına düşer', async () => {
  const { fetchMarket, fetchPriceOn, parseCandles } = await import('../src/price.js');
  const t0 = 1795000000 - (1795000000 % 3600);
  const hourly = Array.from({ length: 200 }, (_, i) => [t0 + i * 3600, '0', '0', '0', String(i === 199 ? 110 : i === 175 ? 100 : i === 31 ? 88 : 50), '0', '0', 1]);
  const parsed = parseCandles(hourly);
  assert.equal(parsed.price, 110);
  assert.ok(Math.abs(parsed.change24h - 10) < 1e-9);
  assert.ok(Math.abs(parsed.change7d - 25) < 1e-9);
  assert.equal(parsed.spark.length, 42, 'yedek kaynakta da 7 günlük küçük grafik');
  assert.equal(parsed.spark[41], 110);
  assert.equal(parseCandles([]), null);

  const day = Date.UTC(2026, 10, 1) / 1000;
  const calls = [];
  const net = async (url) => {
    calls.push(String(url));
    if (String(url).includes('coingecko')) return new Response('', { status: 429 });
    const rows = String(url).includes('interval=1440') ? [[day - 86400, '1', '1', '1', '70000', '1', '1', 1], [day, '1', '1', '1', '71000.5', '1', '1', 1]] : hourly;
    return Response.json({ error: [], result: { XXBTZEUR: rows, last: 1 } });
  };
  const cfg = { coin: 'bitcoin', currency: 'eur' };
  assert.equal((await fetchMarket({}, cfg, net)).price, 110);
  assert.equal(await fetchPriceOn({}, cfg, '2026-11-01', net), 71000.5);
  assert.equal(await fetchPriceOn({}, cfg, '2020-01-01', net), null);
  assert.ok(calls.some((u) => u.includes('pair=XBTEUR&interval=60')));
  assert.equal(await fetchMarket({}, { coin: 'bilinmeyen-coin', currency: 'eur' }, net), null, 'eşleşmeyen coin için yedek yok');
});

test('haber: anahtar eşleşmesi, aciliyet düzeyi, kaynak grupları ve Binance duyuruları', async () => {
  const { matches, levelOf, feedGroup, parseBinance, fetchFeeds } = await import('../src/news.js');
  assert.ok(matches('Exchange hacked for $40M', 'hack'));
  assert.ok(!matches('Whackamole launches', 'hack'), 'sözcük ortasında aranmaz');
  assert.ok(matches('China to ban mining', 'ban ') && !matches('Bank of England speaks', 'ban '));
  assert.ok(matches('Borsa çekimleri durdurdu', 'çekimleri durdurdu'));
  assert.ok(matches('SEC sues exchange', 'sec ') && !matches('Secure wallet ships', 'sec '));
  assert.equal(levelOf({ title: 'Bridge exploit drains funds', source: 's' }, cfg), 2);
  assert.equal(levelOf({ title: 'Spot ETF inflows rise', source: 's' }, cfg), 1);
  assert.equal(levelOf({ title: 'Markt ruhig', source: 's' }, cfg), 0);
  assert.equal(levelOf({ title: 'Notice of Removal of Spot Trading Pairs', source: 'binance · delisting' }, cfg), 2);

  const feeds = Array.from({ length: 13 }, (_, i) => `f${i}`);
  const turns = [0, 1, 2].map((t) => feedGroup(feeds, t));
  assert.ok(turns.every((g) => g.length <= 5));
  assert.deepEqual(turns.flat().sort(), [...feeds].sort(), 'üç turda bütün kaynaklar okunur');
  assert.deepEqual(feedGroup(feeds, 3), turns[0]);
  assert.deepEqual(feedGroup(['a'], 7), ['a']);

  const body = { data: { catalogs: [{ articles: [{ code: 'abc123def456', title: 'Binance Will Delist <b>XYZ</b>', releaseDate: 1764489600000 }, { code: '../x', title: 'kötü kod' }, { title: 'kodsuz' }] }] } };
  assert.deepEqual(parseBinance(body, '161'), [{ id: 'binance:abc123def456', title: 'Binance Will Delist XYZ', link: 'https://www.binance.com/en/support/announcement/abc123def456', at: 1764489600000, source: 'binance · delisting' }]);
  assert.deepEqual(parseBinance({ code: 'error' }, '48'), []);

  const fetcher = async (url) => {
    if (String(url).includes('binance.com')) return Response.json(body);
    if (String(url).includes('down.example')) throw new Error('offline');
    return new Response('<rss><channel><item><title>Haber</title><link>https://ok.example/1</link></item></channel></rss>');
  };
  const out = await fetchFeeds(['https://ok.example/feed', 'https://down.example/feed', 'binance:161'], fetcher);
  assert.deepEqual(out.report, [{ feed: 'https://ok.example/feed', ok: true, count: 1 }, { feed: 'https://down.example/feed', ok: false, count: 0 }, { feed: 'binance:161', ok: true, count: 1 }]);
  assert.equal(out.items.length, 2, 'yanıt vermeyen kaynak öbürlerini etkilemez');
});

test('piyasa geneli: veri ayrıştırma, gösterge kademeleri, en çok oynayanlar ve uyarılar', async () => {
  const { fetchOverview, moodKey, pickMovers, overviewAlerts } = await import('../src/overview.js');
  const full = async (url) => {
    const u = String(url);
    if (u.includes('/global')) return Response.json({ data: { market_cap_change_percentage_24h_usd: -6.5, market_cap_percentage: { btc: 54.12 } } });
    if (u.includes('alternative.me')) return Response.json({ data: [{ value: '23' }] });
    return Response.json({ tether: { usd: 0.972 }, 'usd-coin': { usd: 1.0002 } });
  };
  const o = await fetchOverview({}, cfg, full);
  assert.deepEqual(o, { capChange24h: -6.5, btcDominance: 54.12, mood: 23, stable: { tether: 0.972, 'usd-coin': 1.0002 } });
  assert.deepEqual(await fetchOverview({}, cfg, async () => new Response('', { status: 429 })), { capChange24h: null, btcDominance: null, mood: null, stable: {} }, 'kaynak yoksa uydurulmaz');
  assert.deepEqual([0, 24, 25, 44, 45, 55, 56, 74, 75, 100].map(moodKey), ['fear2', 'fear2', 'fear', 'fear', 'neutral', 'neutral', 'greed', 'greed', 'greed2', 'greed2']);

  const movers = pickMovers([{ symbol: 'aaa', price_change_percentage_24h: 30 }, { symbol: 'usdt', price_change_percentage_24h: 99 }, { symbol: 'bbb', price_change_percentage_24h: -20 }, { symbol: 'ccc', price_change_percentage_24h: 5 }, { symbol: 'wbtc', price_change_percentage_24h: -50 }, { symbol: 'ddd' }]);
  assert.deepEqual(movers, { up: [{ sym: 'AAA', change: 30 }, { sym: 'CCC', change: 5 }], down: [{ sym: 'BBB', change: -20 }] });

  const first = overviewAlerts(o, cfg, {}, 1000);
  assert.deepEqual(first.alerts, [{ type: 'market', change: -6.5, direction: 'down' }, { type: 'depeg', coin: 'tether', price: 0.972 }]);
  assert.deepEqual(overviewAlerts(o, cfg, first.cooldowns, 1000 + 3600000).alerts, [], 'bekleme süresinde yinelenmez');
  assert.equal(overviewAlerts(o, cfg, first.cooldowns, 1000 + 13 * 3600000).alerts.length, 1, 'sapma 12 saat sonra yeniden bildirilir');
  assert.deepEqual(overviewAlerts({ capChange24h: 2, stable: { tether: 1.004 } }, cfg, {}, 0).alerts, []);
  assert.deepEqual(overviewAlerts(null, cfg, {}, 0).alerts, []);
});

test('fiyat uyarısı: saatlik pencere', () => {
  const H = 3600000;
  const fast = priceAlerts({ change1h: -4.6, change24h: -5, change7d: 1 }, cfg, {}, 0);
  assert.deepEqual(fast.alerts, [{ window: 'hour', change: -4.6, direction: 'down' }]);
  assert.equal(priceAlerts({ change1h: -5 }, cfg, fast.cooldowns, 2 * H).alerts.length, 0, 'üç saat içinde yinelenmez');
  assert.equal(priceAlerts({ change1h: -5 }, cfg, fast.cooldowns, 4 * H).alerts.length, 1);
  assert.equal(priceAlerts({ change1h: 3.9 }, cfg, {}, 0).alerts.length, 0);
});
