// Test masasının dört dildeki metinleri aynı anahtarları taşımalı; her işlev her dilde düzgün bir
// cümle üretmeli (eksik değişken, «undefined» ya da boş metin olmamalı).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import tr from '../src/backtest/lang/tr.js';

const COUNTS = new Set(['n', 'closed', 'wins', 'bars', 'count', 'rows', 'beat', 'buys', 'have', 'need', 'stop', 'trail', 'target', 'shown', 'total', 'dropped', 'kept', 'skipped', 'f', 'l', 'rn', 'rl', 'rh', 'bn', 'bk', 'mf', 'ms', 'mg']);
const FLAGS = new Set(['up', 'ahead', 'e', 'ohlc']);
const sample = (count, flag, unit, every) => new Proxy({}, {
  get: (_, key) => (COUNTS.has(key) ? count : FLAGS.has(key) ? flag : key === 'unit' ? unit : key === 'every' ? every : `‹${String(key)}›`),
});

function shape(value) {
  if (typeof value === 'function') return 'fn';
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]));
  return typeof value;
}

function eachFunction(value, path, visit) {
  if (typeof value === 'function') visit(value, path);
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) eachFunction(v, `${path}.${k}`, visit);
}

function eachString(value, path, visit) {
  if (typeof value === 'string') visit(value, path);
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) eachString(v, `${path}.${k}`, visit);
}

const langs = { tr };
for (const code of ['en', 'de', 'fa']) {
  if (existsSync(new URL(`../src/backtest/lang/${code}.js`, import.meta.url))) langs[code] = (await import(`../src/backtest/lang/${code}.js`)).default;
}

for (const [code, t] of Object.entries(langs)) {
  test(`test masası metinleri: ${code} Türkçe ile aynı anahtarları taşır`, () => {
    assert.deepEqual(shape(t), shape(tr));
  });

  test(`test masası metinleri: ${code} işlevleri her girdide düzgün cümle üretir`, () => {
    eachFunction(t, code, (fn, path) => {
      for (const args of [sample(1, true, 'd', 'm'), sample(3, false, 'w', 'w'), sample(0, false, 'x', 'm')]) {
        const out = fn(args);
        assert.equal(typeof out, 'string', path);
        assert.ok(out.trim().length > 0, `${path}: boş`);
        assert.ok(!/undefined|NaN|\[object|null/.test(out), `${path}: ${out}`);
      }
    });
  });

  test(`test masası metinleri: ${code} boş ya da ham HTML içeren metin taşımaz`, () => {
    eachString(t, code, (text, path) => {
      assert.ok(text.trim().length > 0, `${path}: boş`);
      assert.ok(!/[<>]/.test(text), `${path}: metinlerde HTML olmaz`);
    });
  });
}

// Sayfa bazı sayıları (gün, mum, satır sayısı) biçimlenmiş metin olarak verir; «n === 1» o zaman hiç
// tutmaz ve «1 days», «1 Tage» çıkar. Tekil-çoğul ayrımı olan dillerde metinle de doğru seçilmeli.
test('test masası metinleri: biçimlenmiş sayıyla da tekil ve çoğul doğru seçilir', () => {
  const { en, de } = langs;
  if (!en || !de) return;
  assert.equal(en.bars({ n: '1', unit: 'd' }), '1 day');
  assert.equal(en.bars({ n: '1', unit: 'w' }), '1 week');
  assert.equal(en.bars({ n: '1,234', unit: 'd' }), '1,234 days');
  assert.equal(en.bars({ n: '1.0', unit: 'w' }), '1.0 weeks');
  assert.equal(de.bars({ n: '1', unit: 'd' }), '1 Tag');
  assert.equal(de.bars({ n: '1.000', unit: 'd' }), '1.000 Tage');
  assert.equal(de.bars({ n: '1,0', unit: 'w' }), '1,0 Wochen');
  assert.match(en.sayRecovered({ bars: '1', unit: 'd' }), /took 1 day to/);
  assert.match(de.sayRecovered({ bars: '1', unit: 'w' }), /dauerte es 1 Woche,/);
  assert.match(en.dataCsvSkipped({ skipped: '1' }), /^One row was skipped/);
  assert.match(de.dataCsvSkipped({ skipped: '1' }), /^1 Zeile wurde/);
  assert.doesNotMatch(en.warmLine({ bars: '1' }), /1 candles/);
  assert.doesNotMatch(de.warmLine({ bars: '1' }), /1 Kerzen/);
});
