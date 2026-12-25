// Birikim hesaplayıcı: hesap, adres alanları ve sayfadaki bölüm.

import test from 'node:test';
import assert from 'node:assert/strict';

import { TEXT, YEARS, parseSavings, savingsQuery, computeSavings } from '../src/savings.js';
import { dashboard } from '../src/backtest/route.js';
import { LANGS } from '../src/i18n.js';

const WEEK = 604800;
const COINS = ['bitcoin', 'ethereum'];
const START = Date.UTC(2020, 0, 2) / 1000; // perşembe; Kraken'in haftalık mumları gibi
const make = (n, price) => {
  const t = Float64Array.from({ length: n }, (_, i) => START + i * WEEK);
  return { t, close: Float64Array.from(t, (_, i) => price(i)), barDays: 7, source: 'kraken' };
};
const read = (q) => { const p = new URLSearchParams(q); return parseSavings((k) => p.get(k), COINS); };

test('birikim: fiyat hiç değişmezse sonuç yalnızca masraf kadar eksiktir', () => {
  const r = computeSavings({ coin: 'bitcoin', amount: 50, years: 3 }, make(300, () => 100));
  assert.equal(r.count, 36);
  assert.equal(r.paid, 1800);
  assert.equal(r.full, true);
  assert.ok(Math.abs(r.final - 1800 / 1.005 / 1.001) < 1e-6);
  assert.equal(r.worst, 0, 'alım masrafı düşüş sayılmaz');
});

test('birikim: her ay tam bir alım yapılır', () => {
  const r = computeSavings({ coin: 'bitcoin', amount: 10, years: 5 }, make(300, (i) => 100 + i));
  const months = r.orders.map((o) => new Date(r.t[o.i] * 1000).toISOString().slice(0, 7));
  assert.equal(months.length, 60);
  assert.equal(new Set(months).size, 60);
  for (let i = 1; i < 60; i++) {
    const [a, b] = [months[i - 1], months[i]].map((m) => Number(m.slice(0, 4)) * 12 + Number(m.slice(5)));
    assert.equal(b - a, 1);
  }
});

test('birikim: en kötü an ve altta geçen süre; kısa geçmişte eldeki kadar', () => {
  const r = computeSavings({ coin: 'bitcoin', amount: 50, years: 10 }, make(60, (i) => (i < 30 ? 100 : 50)));
  assert.equal(r.full, false);
  assert.ok(r.worst < -0.45 && r.worst > -0.51, String(r.worst));
  assert.equal(r.worstAt, 30);
  const late = computeSavings({ coin: 'bitcoin', amount: 50, years: 10 }, make(60, (i) => (i < 50 ? 100 : 50)));
  assert.ok(late.fall < -0.3 && late.peakAt < 50, 'geç düşüşte en yüksek değer geride kalır');
  assert.ok(r.below > 0.4 && r.below < 0.6);
  assert.deepEqual(r.starts.map((s) => s.years), [1], 'verisi yetmeyen başlangıçlar tabloda yok');
});

test('birikim ayarları: bozuk değer varsayılana döner, sınır dışı sınırlanır', () => {
  assert.deepEqual(read(''), { coin: 'bitcoin', amount: 50, years: 3 });
  assert.deepEqual(read('sc=dogecoin&sa=<b>&sy=11'), { coin: 'bitcoin', amount: 50, years: 3 });
  assert.equal(read('sa=0').amount, 1);
  assert.equal(read('sa=999999999').amount, 100000);
  assert.equal(read('sa=12,345').amount, 12.35);
  const s = read('sc=ethereum&sa=75.5&sy=5');
  assert.deepEqual(read(savingsQuery(s)), s);
});

test('birikim metinleri dört dilde eksiksiz', () => {
  const shape = (o) => Object.entries(o).map(([k, v]) => (v && typeof v === 'object' ? `${k}{${shape(v)}}` : `${k}:${typeof v}`)).sort().join();
  assert.deepEqual(Object.keys(TEXT).sort(), [...LANGS].sort());
  for (const l of LANGS) assert.equal(shape(TEXT[l]).replace(/even:\w+/, ''), shape(TEXT.en).replace(/even:\w+/, ''), l);
});

const ENV = { COINS: 'bitcoin,ethereum', CURRENCY: 'eur', LANGUAGE: 'tr' };
const kraken = (calls = [], fail = () => false) => async (url) => {
  calls.push(String(url));
  if (fail(String(url))) return new Response('', { status: 503 });
  const step = String(url).includes('interval=10080') ? WEEK : 86400;
  const rows = Array.from({ length: 600 }, (_, i) => [START + i * step, ...Array(4).fill(String(100 + i)), '0', '0', 0]);
  return Response.json({ error: [], result: { X: rows, last: 0 } });
};
const get = (path, deps = {}) => dashboard(new Request(`https://ornek.example${path}`), ENV, path.slice(1, 3), { fetch: kraken(), cache: null, ...deps });

test('birikim sayfası: dört dilde açılır, betik yok, seçimler formda kalır', async () => {
  for (const l of LANGS) {
    const res = await get(`/${l}?sc=ethereum&sa=75&sy=5`);
    assert.equal(res.status, 200, l);
    const body = await res.text();
    const part = body.slice(body.indexOf('id="save"'), body.indexOf('id="test"'));
    assert.ok(part.includes(TEXT[l].h) && part.includes(TEXT[l].caveat), l);
    assert.match(part, /name="sc" value="ethereum" checked/);
    assert.match(part, /name="sa"[^>]*value="75"/);
    assert.match(part, /name="sy" value="5" checked/);
    assert.equal((part.match(/name="sy"/g)).length, YEARS.length);
    assert.doesNotMatch(body, /<script|undefined|NaN/);
  }
});

test('birikim adresi: kurallısına yönlenir, testin ayarlarını bozmaz', async () => {
  const loc = async (p) => (await get(p)).headers.get('location');
  assert.equal(await loc('/tr?sa=20'), '/tr?sc=bitcoin&sa=20&sy=3');
  assert.equal(await loc('/tr?sy=5&c=ethereum&tf=w&s=hold'), '/tr?c=ethereum&tf=w&s=hold&sc=bitcoin&sa=50&sy=5');
  assert.equal((await get('/tr?c=ethereum&tf=w&s=hold&sc=bitcoin&sa=50&sy=5')).status, 200);
  assert.equal((await get('/tr?sc=bitcoin&sa=20&sy=3')).status, 200);
});

test('birikim: haftalık fiyat gelmezse sayfa açılır, bunu söyler ve saklanmaz', async () => {
  const store = [];
  const cache = { async match() {}, async put(k) { store.push(k.url ?? k); } };
  const res = await get('/tr', { cache, fetch: kraken([], (u) => u.includes('interval=10080')) });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.ok((await res.text()).includes(TEXT.tr.error));
  assert.ok(!store.some((k) => k.endsWith('/tr')));
});

test('birikim: test ile aynı fiyat geçmişi bir kez istenir', async () => {
  const calls = [];
  await get('/tr?c=bitcoin&tf=w&s=hold', { fetch: kraken(calls) });
  assert.equal(calls.length, 1);
});
