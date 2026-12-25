// Test masasının veri, adres ve sayfa katmanı: Kraken yanıtının okunması, önbellek, CSV, kurallı
// adres, istek sınırları ve üretilen sayfanın güvenlik özellikleri (betik yok, kaçışsız metin yok).

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { parseKraken, loadHistory, parseCsv, historyCoins, MAX_CSV_BYTES, MAX_BARS } from '../src/backtest/data.js';
import { parseSpec, specQuery, DEFAULTS, LIMITS, STRATEGIES } from '../src/backtest/strategies.js';
import { runTest, planMask, holdingPeriods } from '../src/backtest/run.js';
import { dashboard } from '../src/backtest/route.js';
import { makeFormat } from '../src/backtest/format.js';
import { readConfig } from '../src/config.js';
import { LANGS } from '../src/i18n.js';
import worker from '../src/index.js';
import { handleMessage } from '../src/app.js';
import { parseCommand } from '../src/telegram.js';
import { profileFor } from '../src/profile.js';
import { fakeNet, ENV as BOT_ENV } from './helpers.mjs';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/vectorbt-referans.json', import.meta.url), 'utf8'));
const ENV = { COINS: 'bitcoin,ethereum,solana', CURRENCY: 'eur', LANGUAGE: 'tr' };
const ORIGIN = 'https://ornek.example';

// Referans dosyasındaki gerçek mumlar; zaman saniyeye çevrilir.
function series(name) {
  const d = fixture[name];
  return { ...d, time: d.dates.map((x) => Date.parse(`${x}T00:00:00Z`) / 1000) };
}

// Sınamalarda Kraken yerine geçer: referans dosyasındaki gerçek mumları Kraken'in biçiminde verir.
function krakenBody(tf) {
  const d = series(tf === 'w' ? 'weekly' : 'daily');
  const rows = d.time.map((t, i) => [t, String(d.open[i]), String(d.high[i]), String(d.low[i]), String(d.close[i]), '0', '0', 0]);
  const last = rows[rows.length - 1];
  rows.push([last[0] + (tf === 'w' ? 604800 : 86400), last[4], last[4], last[4], last[4], '0', '0', 0]); // kapanmamış mum
  return { error: [], result: { XXBTZEUR: rows, last: 0 } };
}

function fakeKraken(calls = []) {
  return async (url) => {
    calls.push(String(url));
    const interval = new URL(url).searchParams.get('interval');
    return new Response(JSON.stringify(krakenBody(interval === '10080' ? 'w' : 'd')), { headers: { 'content-type': 'application/json' } });
  };
}

function fakeCache() {
  const store = new Map();
  return {
    store,
    async match(key) { const hit = store.get(typeof key === 'string' ? key : key.url); return hit ? hit.clone() : undefined; },
    async put(key, response) { store.set(typeof key === 'string' ? key : key.url, response.clone()); },
  };
}

const get = (path, deps = {}) => dashboard(new Request(`${ORIGIN}${path}`), ENV, path.slice(1, 3), { fetch: fakeKraken(), cache: null, ...deps });

function upload(path, fields, file, { length } = {}) {
  const boundary = '----sinama';
  let body = '';
  for (const [name, value] of Object.entries(fields)) body += `--${boundary}\r\ncontent-disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`;
  if (file !== null) body += `--${boundary}\r\ncontent-disposition: form-data; name="file"; filename="veri.csv"\r\ncontent-type: text/csv\r\n\r\n${file}\r\n`;
  body += `--${boundary}--\r\n`;
  const headers = { 'content-type': `multipart/form-data; boundary=${boundary}` };
  if (length !== null) headers['content-length'] = String(length ?? Buffer.byteLength(body));
  return dashboard(new Request(`${ORIGIN}${path}`, { method: 'POST', headers, body }), ENV, path.slice(1, 3), { fetch: fakeKraken(), cache: null });
}

function csvFrom(tf = 'daily', count = 300) {
  const d = series(tf);
  const from = d.time.length - count;
  let text = 'Date,Open,High,Low,Close\n';
  for (let i = from; i < d.time.length; i++) text += `${new Date(d.time[i] * 1000).toISOString().slice(0, 10)},${d.open[i]},${d.high[i]},${d.low[i]},${d.close[i]}\n`;
  return text;
}

// ---------------------------------------------------------------------------------------------
// Kraken ve önbellek

test('Kraken yanıtı: kapanmamış son mum atılır, sayılar okunur', () => {
  const hist = parseKraken(krakenBody('d'), 'd');
  const d = series('daily');
  assert.equal(hist.close.length, d.close.length);
  assert.equal(hist.t[0], d.time[0]);
  assert.equal(hist.close[hist.close.length - 1], d.close[d.close.length - 1]);
  assert.equal(hist.barDays, 1);
  assert.equal(parseKraken(krakenBody('w'), 'w').barDays, 7);
});

test('Kraken yanıtı bozuksa veri kabul edilmez', () => {
  assert.equal(parseKraken(null, 'd'), null);
  assert.equal(parseKraken({ result: {} }, 'd'), null);
  assert.equal(parseKraken({ result: { X: [[1, '1', '1', '1', '1']] } }, 'd'), null);
  const bad = krakenBody('d');
  bad.result.XXBTZEUR[10][4] = 'NaN';
  assert.equal(parseKraken(bad, 'd'), null);
  const zero = krakenBody('d');
  zero.result.XXBTZEUR[10][4] = '0';
  assert.equal(parseKraken(zero, 'd'), null);
  const unordered = krakenBody('d');
  unordered.result.XXBTZEUR[10][0] = unordered.result.XXBTZEUR[9][0];
  assert.equal(parseKraken(unordered, 'd'), null);
});

test('geçmiş veri: istekte yalnızca coin, para birimi ve aralık var; ikinci istek önbellekten gelir', async () => {
  const cfg = readConfig(ENV);
  const calls = [];
  const cache = fakeCache();
  const first = await loadHistory(cfg, 'bitcoin', 'd', { fetcher: fakeKraken(calls), cache, cacheBase: ORIGIN });
  assert.equal(calls.length, 1);
  assert.equal(calls[0], 'https://api.kraken.com/0/public/OHLC?pair=XBTEUR&interval=1440');
  const second = await loadHistory(cfg, 'bitcoin', 'd', { fetcher: fakeKraken(calls), cache, cacheBase: ORIGIN });
  assert.equal(calls.length, 1, 'ikinci okuma Kraken\'e gitmemeli');
  assert.deepEqual(Array.from(second.close), Array.from(first.close));
  assert.deepEqual(Array.from(second.t), Array.from(first.t));
  assert.ok(second.t instanceof Float64Array);
  assert.deepEqual([...cache.store.keys()], [`${ORIGIN}/_cache/ohlc/XBTEUR/1440`]);
});

test('geçmiş veri: kaynak yanıt vermezse ya da coin tanınmıyorsa boş döner', async () => {
  const cfg = readConfig(ENV);
  assert.equal(await loadHistory(cfg, 'bitcoin', 'd', { fetcher: async () => new Response('x', { status: 500 }) }), null);
  assert.equal(await loadHistory(cfg, 'bitcoin', 'd', { fetcher: async () => { throw new Error('ağ'); } }), null);
  assert.equal(await loadHistory(cfg, 'dogecoin', 'd', { fetcher: fakeKraken() }), null);
  assert.equal(await loadHistory(cfg, 'bitcoin', 'h', { fetcher: fakeKraken() }), null);
  assert.deepEqual(historyCoins(readConfig({ ...ENV, CURRENCY: 'try' })), []);
  assert.deepEqual(historyCoins(readConfig({ ...ENV, COINS: 'bitcoin,dogecoin' })), ['bitcoin']);
});

// ---------------------------------------------------------------------------------------------
// CSV

test('CSV: yaygın biçimler okunur (ayraç, tarih, ondalık, sıra, yinelenen gün)', () => {
  const rows = [];
  for (let i = 0; i < 40; i++) rows.push([new Date(Date.UTC(2025, 0, 1 + i)), 1000 + i * 1.5]);
  const iso = `Date,Close\n${rows.map(([d, c]) => `${d.toISOString().slice(0, 10)},${c}`).join('\n')}`;
  const a = parseCsv(iso).hist;
  assert.equal(a.close.length, 40);
  assert.equal(a.close[1], 1001.5);
  assert.equal(a.barDays, 1);
  assert.equal(a.ohlc, false);

  const pad = (n) => String(n).padStart(2, '0');
  const de = `Datum;Schlusskurs\n${[...rows].reverse().map(([d, c]) => `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}.${d.getUTCFullYear()};${c.toLocaleString('de-DE', { minimumFractionDigits: 2 })}`).join('\n')}`;
  const b = parseCsv(de).hist;
  assert.deepEqual(Array.from(b.close), Array.from(a.close), 'Almanca biçim aynı sayıları vermeli');
  assert.deepEqual(Array.from(b.t), Array.from(a.t), 'sondan başa sıralı dosya düzeltilmeli');

  const us = `﻿"Date","Close"\n${rows.map(([d, c]) => `"${pad(d.getUTCMonth() + 1)}/${pad(d.getUTCDate())}/${d.getUTCFullYear()}","${c.toLocaleString('en-US', { minimumFractionDigits: 2 })}"`).join('\n')}`;
  assert.deepEqual(Array.from(parseCsv(us).hist.close), Array.from(a.close), 'tırnaklı ve binlik ayraçlı biçim');

  const unix = `time\tclose\n${rows.map(([d, c]) => `${d.getTime() / 1000}\t${c}`).join('\n')}`;
  assert.deepEqual(Array.from(parseCsv(unix).hist.t), Array.from(a.t));

  const twice = `${iso}\n2025-01-05,5555`;
  const c = parseCsv(twice).hist;
  assert.equal(c.close.length, 40);
  assert.equal(c.close[4], 5555, 'aynı günün son satırı geçerli');
});

test('CSV: mum sütunları varsa kullanılır, tutarsız mumda yalnızca kapanış', () => {
  let text = 'date,open,high,low,close\n';
  for (let i = 0; i < 35; i++) text += `2025-02-${String(1 + (i % 28)).padStart(2, '0')}T00:00:00Z,10,12,9,11\n`.replace('2025-02', i < 28 ? '2025-02' : '2025-03');
  text += '2025-04-01,10,8,9,11\n';
  const { hist } = parseCsv(text);
  assert.equal(hist.ohlc, true);
  assert.equal(hist.high[0], 12);
  const last = hist.close.length - 1;
  assert.equal(hist.high[last], 11, 'tutarsız satırda en yüksek = kapanış');
  assert.equal(hist.low[last], 11);
});

test('CSV: bozuk dosyalar anlaşılır bir hata verir, sayfa çökmez', () => {
  assert.equal(parseCsv('').error, 'empty');
  assert.equal(parseCsv('tek satır').error, 'empty');
  assert.equal(parseCsv('a,b\n1,2\n3,4').error, 'columns');
  assert.deepEqual(parseCsv('date,close\n2025-01-01,10\n2025-01-02,11'), { error: 'rows', rows: 2 });
  const junk = `date,close\n${Array.from({ length: 50 }, (_, i) => `olmaz-${i},abc`).join('\n')}`;
  assert.deepEqual(parseCsv(junk), { error: 'rows', rows: 0 });
  const negative = `date,close\n${Array.from({ length: 40 }, (_, i) => `2025-01-${String(1 + (i % 28)).padStart(2, '0')},-5`).join('\n')}`;
  assert.equal(parseCsv(negative).error, 'rows');
});

test('CSV: çok uzun dosyada yalnızca son mumlar kullanılır ve bu bildirilir', () => {
  let text = 'date,close\n';
  const total = MAX_BARS + 250;
  for (let i = 0; i < total; i++) text += `${new Date(Date.UTC(2010, 0, 1 + i)).toISOString().slice(0, 10)},${100 + i}\n`;
  const { hist } = parseCsv(text);
  assert.equal(hist.close.length, MAX_BARS);
  assert.equal(hist.dropped, 250);
  assert.equal(hist.close[hist.close.length - 1], 100 + total - 1);
});

// ---------------------------------------------------------------------------------------------
// Ayarlar ve kurallı adres

test('ayarlar: sınır dışı ve bozuk değerler sınırlanır ya da varsayılana döner', () => {
  const from = (q) => { const p = new URLSearchParams(q); return parseSpec((k) => p.get(k), ['bitcoin', 'ethereum']); };
  assert.equal(from('c=dogecoin').c, 'bitcoin');
  assert.equal(from('c=ethereum').c, 'ethereum');
  assert.equal(from('s=<script>').s, DEFAULTS.s);
  assert.equal(from('tf=h').tf, 'd');
  assert.equal(from('s=rsi&rn=99999').rn, LIMITS.rn[1]);
  assert.equal(from('l=99999').l, LIMITS.l[1]);
  assert.equal(from('s=rsi&rn=-4').rn, LIMITS.rn[0]);
  assert.equal(from('f=1e9').f, DEFAULTS.f);
  assert.equal(from('f=abc').f, DEFAULTS.f);
  assert.equal(from('cash=1,5').cash, LIMITS.cash[0], 'virgüllü ondalık okunur, sonra alt sınıra çekilir');
  assert.equal(from('fee=0,25').fee, 0.25);
  assert.equal(from('from=2025-13-45').from, '');
  assert.equal(from('from=2025-06-01&to=2025-01-01').from, '2025-01-01');
  const swapped = from('f=50&l=20');
  assert.deepEqual([swapped.f, swapped.l], [20, 50]);
  const same = from('f=30&l=30');
  assert.ok(same.f < same.l);
  assert.equal(from('s=hold&sl=10&tp=5&opt=1').sl, 0);
  assert.equal(from('s=hold&opt=1').opt, false);
  assert.equal(from('sl=0&tr=1').tr, false, 'zarar-kes yokken «izleyen» anlamsız');
});

test('kurallı adres: aynı ayar hep aynı adresi verir (yönlendirme döngüsü olmaz)', () => {
  const coins = ['bitcoin', 'ethereum'];
  let seed = 7;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const junk = ['', '0', '-1', '1e5', 'abc', '2.5', '0,75', '999999999999', '14', '50', '<b>', '%', ' 12 ', '1'];
  const keys = ['c', 'tf', 's', 'from', 'to', 'cash', 'fee', 'slip', 'sl', 'tp', 'tr', 'opt', 'f', 'l', 'e', 'rn', 'rl', 'rh', 'bn', 'bk', 'mf', 'ms', 'mg', 'da', 'de', 'x'];
  for (let n = 0; n < 2000; n++) {
    const p = new URLSearchParams();
    for (const k of keys) {
      if (rnd() < 0.5) continue;
      p.set(k, k === 's' ? pick([...STRATEGIES, 'zz']) : k === 'c' ? pick([...coins, 'q']) : k === 'tf' ? pick(['d', 'w', 'x']) : k === 'from' || k === 'to' ? pick(['2025-01-01', '2026-03-09', 'dün', '']) : k === 'de' ? pick(['m', 'w', 'y']) : pick(junk));
    }
    const once = specQuery(parseSpec((k) => p.get(k), coins));
    const again = new URLSearchParams(once);
    const twice = specQuery(parseSpec((k) => again.get(k), coins));
    assert.equal(twice, once, `kararsız adres: ${p}`);
    assert.match(once, /^[a-z0-9=&.%-]+$/i);
  }
});

// ---------------------------------------------------------------------------------------------
// Test koşusu

test('düzenli alım günleri: her ayın ve her haftanın ilk mumu', () => {
  const day = 86400;
  const start = Date.UTC(2025, 0, 30) / 1000; // perşembe
  const t = Float64Array.from({ length: 10 }, (_, i) => start + i * day);
  assert.deepEqual(Array.from(planMask(t, 'm')), [1, 0, 1, 0, 0, 0, 0, 0, 0, 0], '30 Ocak, sonra 1 Şubat');
  assert.deepEqual(Array.from(planMask(t, 'w')), [1, 0, 0, 0, 1, 0, 0, 0, 0, 0], 'ilk mum, sonra 3 Şubat pazartesi');
});

test('bekleme süreleri: bütün başlangıçlar sayılır', () => {
  const close = Float64Array.from({ length: 40 }, (_, i) => 100 + i);
  const [p] = holdingPeriods(close, [10]);
  assert.equal(p.count, 30);
  assert.equal(p.positive, 1);
  assert.ok(Math.abs(p.best - 0.1) < 1e-12);
  assert.ok(Math.abs(p.worst - 10 / 129) < 1e-12);
  assert.deepEqual(holdingPeriods(close, [30]), [], 'yeterli başlangıç yoksa satır çıkmaz');
});

test('test koşusu: dönem ısınmadan sonra başlar; al-tut aynı dönemde ve aynı masrafla ölçülür', () => {
  const hist = parseKraken(krakenBody('d'), 'd');
  const p = new URLSearchParams('s=ma&f=20&l=50&fee=0.1&slip=0.05&cash=10000');
  const spec = parseSpec((k) => p.get(k), ['bitcoin']);
  const r = runTest(spec, hist);
  assert.equal(r.window.a, 49);
  assert.equal(r.window.bars, hist.close.length - 49);
  assert.equal(r.w.close.length, r.window.bars);
  assert.equal(r.hold.sum.orders, 1);
  assert.ok(r.hold.sum.fees > 0);
  assert.equal(r.strat.sim.value.length, r.window.bars);
  assert.ok(r.free.final >= r.strat.sum.final, 'masrafsız sonuç daha kötü olamaz');
  assert.equal(r.years.reduce((g, y) => g * (1 + y.strategy), 1).toFixed(9), (r.strat.sum.final / spec.cash).toFixed(9), 'yıllık getiriler toplam getiriye çarpılır');

  const short = new URLSearchParams('s=ma&f=20&l=50&from=2026-11-20');
  const tooShort = runTest(parseSpec((k) => short.get(k), ['bitcoin']), hist);
  assert.equal(tooShort.error, 'short');
});

test('parametre taraması: her hücre aynı dönemde; seçili ayar ızgarada işaretli', () => {
  const hist = parseKraken(krakenBody('w'), 'w');
  const p = new URLSearchParams('tf=w&s=ma&f=10&l=40&opt=1');
  const r = runTest(parseSpec((k) => p.get(k), ['bitcoin']), hist);
  const s = r.sweep;
  assert.ok(s && s.count > 10);
  const own = s.grid.flat().filter((c) => c && c.own);
  assert.equal(own.length, 1);
  assert.deepEqual([own[0].x, own[0].y], [10, 40]);
  assert.ok(s.grid.flat().every((c) => c === null || c.x < c.y));
  assert.ok(s.best.ret >= s.median && s.median >= s.worst.ret);
  assert.ok(s.from < s.splitDate && s.splitDate < s.to);
});

// ---------------------------------------------------------------------------------------------
// İstekler ve sayfa

test('sayfa: dört dilde üretilir, betik ve dış kaynak içermez', async () => {
  for (const lang of LANGS) {
    const res = await get(`/${lang}`);
    assert.equal(res.status, 200);
    const csp = res.headers.get('content-security-policy');
    assert.match(csp, /default-src 'none'/);
    assert.match(csp, /form-action 'self'/);
    assert.doesNotMatch(csp, /script-src/);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    const html = await res.text();
    assert.match(html, new RegExp(`<html lang="${lang}" dir="${lang === 'fa' ? 'rtl' : 'ltr'}">`));
    assert.doesNotMatch(html, /<script|javascript:|\son[a-z]+\s*=|<iframe|<img|<link rel="stylesheet"|@import|url\(/i);
    const outside = [...html.matchAll(/(?:href|src|action)="(https?:[^"]*)"/g)].map((m) => m[1]).filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('https://github.com/'));
    assert.deepEqual(outside, [], 'dışarıya yalnızca kaynak kodu bağlantısı gider');
    assert.match(html, /id="r"/);
    assert.match(html, /class="plot"/);
    assert.doesNotMatch(html, /undefined|NaN|\[object|null</);
  }
});

test('sayfa: her kural ve düzenli alım hatasız üretilir', async () => {
  const paths = [
    '/tr?c=bitcoin&tf=d&s=rsi&rn=14&rl=30&rh=70&sl=10&tr=1',
    '/de?c=bitcoin&tf=d&s=bb&bn=20&bk=2&tp=15',
    '/en?c=bitcoin&tf=w&s=macd&mf=12&ms=26&mg=9&opt=1',
    '/fa?c=bitcoin&tf=w&s=ma&f=20&l=50&opt=1',
    '/tr?c=bitcoin&tf=w&s=dca&da=100&de=w',
    '/en?c=bitcoin&tf=d&s=dca&da=25&de=m&fee=1',
    '/de?c=bitcoin&tf=w&s=hold',
    '/tr?c=bitcoin&tf=d&s=ma&f=5&l=20&e=1&from=2025-06-01&to=2026-06-01',
  ];
  for (const path of paths) {
    const res = await get(path);
    assert.equal(res.status, 200, path);
    const html = await res.text();
    assert.doesNotMatch(html, /undefined|NaN|\[object|null</, path);
    assert.match(html, /class="verdict"/, path);
    assert.match(html, /class="tiles"/, path);
    if (path.includes('opt=1')) assert.match(html, /class="heat"/, path);
  }
});

test('adres: kurallı olmayan istek kurallı adrese yönlenir', async () => {
  const messy = await get('/tr?s=ma&f=50&l=20&cash=1000&file=veri.csv&x=%3Cscript%3E');
  assert.equal(messy.status, 302);
  assert.equal(messy.headers.get('location'), '/tr?c=bitcoin&tf=d&s=ma&f=20&l=50');
  const clean = await get('/tr?c=bitcoin&tf=d&s=ma&f=20&l=50');
  assert.equal(clean.status, 200);
  const slash = await dashboard(new Request(`${ORIGIN}/tr/`), ENV, 'tr', { fetch: fakeKraken(), cache: null });
  assert.equal(slash.status, 302);
  assert.equal(slash.headers.get('location'), '/tr');
  const first = await get('/tr');
  assert.equal(first.status, 200, 'adreste ayar yoksa varsayılan test: düzenli alım');
  assert.match(await first.text(), /value="dca" checked/);
});

test('adres: zararlı girdi sayfaya yansımaz', async () => {
  const attack = '"><script>alert(1)</script>';
  const p = new URLSearchParams({ c: attack, s: attack, tf: attack, from: attack, to: attack, f: attack, cash: attack, de: attack });
  const res = await get(`/tr?${p}`);
  assert.equal(res.status, 302);
  const location = res.headers.get('location');
  assert.doesNotMatch(location, /script|%3C|</i);
  const html = await (await get(location)).text();
  assert.doesNotMatch(html, /alert\(1\)/);
});

test('önbellek: aynı adresin ikinci isteği hesap yapmadan yanıtlanır', async () => {
  const cache = fakeCache();
  const calls = [];
  const deps = { fetch: fakeKraken(calls), cache };
  const first = await get('/tr?c=bitcoin&tf=d&s=ma&f=20&l=50', deps);
  // Sunucu önbelleği 5 dakika; tarayıcıya saklama yok (yoksa eski fiyat kalır).
  assert.equal(first.headers.get('cache-control'), 'no-store');
  const body = await first.text();
  // İki istek: testin günlük, birikim hesabının haftalık fiyatları.
  assert.equal(calls.length, 2);
  const second = await get('/tr?c=bitcoin&tf=d&s=ma&f=20&l=50', deps);
  assert.equal(second.headers.get('cache-control'), 'no-store');
  assert.match(second.headers.get('content-security-policy'), /default-src 'none'/);
  assert.equal(await second.text(), body);
  assert.equal(calls.length, 2);
  // Başka bir kural aynı fiyat verisini önbellekten alır, sayfası ayrı saklanır.
  await get('/tr?c=bitcoin&tf=d&s=rsi&rn=14&rl=30&rh=70', deps);
  assert.equal(calls.length, 2);
  assert.equal(cache.store.size, 4);
});

test('kaynak yanıt vermezse panel açılır, test bölümü hatayı söyler; sayfa önbelleğe girmez', async () => {
  const cache = fakeCache();
  const res = await get('/tr', { fetch: async () => new Response('', { status: 502 }), cache });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.match(await res.text(), /role="alert"/);
  assert.equal(cache.store.size, 0);
});

test('Kraken\'de olmayan para biriminde sayfa yine açılır ve CSV yüklemeyi önerir', async () => {
  const res = await dashboard(new Request(`${ORIGIN}/tr`), { ...ENV, CURRENCY: 'try' }, 'tr', { fetch: fakeKraken(), cache: null });
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /role="alert"/);
  assert.match(html, /type="file"/);
  assert.doesNotMatch(html, /name="c"/);
});

test('CSV yükleme: geçerli dosya test edilir, sonuç saklanmaz ve paylaşılmaz', async () => {
  const res = await upload('/tr', { s: 'ma', f: '10', l: '30', cash: '5000' }, csvFrom('daily', 300));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  const html = await res.text();
  assert.match(html, /class="tiles"/);
  assert.match(html, /noindex/);
  assert.doesNotMatch(html, /veri\.csv/, 'dosya adı sayfaya yazılmaz');
  assert.doesNotMatch(html, /undefined|NaN|\[object/);
  const result = html.slice(html.indexOf('id="r"'), html.indexOf('id="bot"'));
  assert.ok(result.length > 1000);
  assert.doesNotMatch(result, /€/, 'yüklenen verinin para birimi bilinmez');
  const weekly = await upload('/en', { s: 'dca', da: '50', de: 'm' }, csvFrom('weekly', 400));
  assert.equal(weekly.status, 200);
});

test('CSV yükleme: sınırlar ve hatalar', async () => {
  assert.equal((await upload('/tr', {}, 'x', { length: MAX_CSV_BYTES + 64 * 1024 })).status, 413);
  assert.equal((await upload('/tr', {}, 'x', { length: null })).status, 411);
  assert.equal((await upload('/tr', {}, '')).status, 400);
  assert.equal((await upload('/tr', {}, null)).status, 400);
  assert.equal((await upload('/tr', {}, 'a,b\n1,2\n3,4')).status, 422);
  const few = await upload('/tr', {}, 'date,close\n2025-01-01,1\n2025-01-02,2');
  assert.equal(few.status, 422);
  assert.match(await few.text(), /role="alert"/);
  const plain = await dashboard(new Request(`${ORIGIN}/tr`, { method: 'POST', headers: { 'content-type': 'text/plain', 'content-length': '5' }, body: 'hello' }), ENV, 'tr', { cache: null });
  assert.equal(plain.status, 415);
  const attack = await upload('/tr', { s: '<script>alert(1)</script>' }, `date,close\n<img src=x onerror=alert(1)>,1\n${csvFrom('daily', 60).split('\n').slice(1).join('\n')}`);
  assert.doesNotMatch(await attack.text(), /alert\(1\)|onerror/);
});

// ---------------------------------------------------------------------------------------------
// Site ve bot bağlantıları

test('yönlendirici: eski /test adresleri panelin test bölümüne gider; robots.txt ayar bileşimlerini kapatır', async () => {
  const ctx = { waitUntil() {} };
  const plain = await worker.fetch(new Request(`${ORIGIN}/test?s=rsi`, { headers: { 'accept-language': 'de-DE,de;q=0.9' } }), ENV, ctx);
  assert.equal(plain.status, 302);
  assert.equal(plain.headers.get('location'), '/de?s=rsi#test');
  const old = await worker.fetch(new Request(`${ORIGIN}/en/test?c=bitcoin&s=hold`), ENV, ctx);
  assert.equal(old.status, 301);
  assert.equal(old.headers.get('location'), '/en?c=bitcoin&s=hold#test');
  const robots = await worker.fetch(new Request(`${ORIGIN}/robots.txt`), ENV, ctx);
  assert.match(await robots.text(), /Disallow: \/\*\?/);
  assert.equal((await worker.fetch(new Request(`${ORIGIN}/trtest`), ENV, ctx)).status, 404);
  const wrong = await worker.fetch(new Request(`${ORIGIN}/tr`, { method: 'DELETE' }), ENV, ctx);
  assert.equal(wrong.status, 404);
  assert.equal((await worker.fetch(new Request(`${ORIGIN}/xx/test`), ENV, ctx)).status, 404);
});

test('panel dört dilde test bölümüne bağlanır; formlar panelin kendi adresine gider', async () => {
  for (const lang of LANGS) {
    const html = await (await get(`/${lang}`)).text();
    assert.match(html, /href="#test"/);
    assert.match(html, new RegExp(`action="/${lang}#r"`));
    assert.match(html, new RegExp(`formaction="/${lang}#r"`));
  }
});

test('bot: /test kullanıcının dilindeki adresi verir; öneri cümlesi yoktur', async () => {
  for (const word of ['/test', '/backtest', '/strateji', '/Strategie']) assert.equal(parseCommand(word).name, 'test');
  const net = fakeNet();
  const text = await handleMessage(BOT_ENV({ LANGUAGE: 'de' }), { chat: { id: 42, type: 'private' }, text: '/test' }, { fetch: net.fetcher, origin: ORIGIN });
  assert.match(text, new RegExp(`${ORIGIN}/de#test`));
  assert.equal(net.sent.length, 1);
  assert.equal(net.calls.length, 1, 'yalnızca Telegram\'a gidilir');
  // Adres bilinmiyorsa (sınama ortamı gibi) uydurma bağlantı verilmez.
  assert.doesNotMatch(await handleMessage(BOT_ENV(), { chat: { id: 42, type: 'private' }, text: '/test' }, { fetch: fakeNet().fetcher }), /https?:/);
  for (const lang of LANGS) assert.ok(profileFor(lang, readConfig(ENV), '').commands.some((c) => c.command === 'test'));
});

test('sayı biçimi: dile göre yüzde ve para; eksi işareti sayıdan ayrılmaz', () => {
  const tr = makeFormat('tr', 'eur');
  const de = makeFormat('de', 'eur');
  const en = makeFormat('en', 'usd');
  const bare = makeFormat('en', null);
  const clean = (s) => s.replace(/[⁠  ]/g, ' ').replace(/ +/g, ' ').trim();
  assert.equal(clean(tr.pct(-0.258)), '− %25,8');
  assert.equal(clean(de.pct(0.5)), '+ 50,0 %');
  assert.equal(clean(en.pct(0.123, false)), '12.3%');
  assert.equal(clean(en.money(-12.5)), '− US$12.50');
  assert.equal(bare.money(1234.5), '1,235');
  assert.equal(tr.pct(NaN), '—');
  assert.equal(tr.ratio(Infinity), '∞');
  assert.match(tr.pct(-0.1), /^−⁠/);
});
