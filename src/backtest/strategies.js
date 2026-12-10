// Test masasının ayarları: adres çubuğundan okunur, sınırlanır ve kurallara (sinyallere) çevrilir.
// Her ayarın bir alt ve üst sınırı vardır; sınır dışı ya da bozuk değer varsayılana döner. Böylece
// sayfa her zaman sınırlı bir iş yapar.

import { movingAverage, rsi, bollinger, macd, crossedAbove, crossedBelow, above, below } from './indicators.js';

export const STRATEGIES = ['ma', 'rsi', 'bb', 'macd', 'hold', 'dca'];
export const TIMEFRAMES = ['d', 'w'];

export const DEFAULTS = Object.freeze({
  s: 'ma', tf: 'd', from: '', to: '', cash: 1000, fee: 0.5, slip: 0.1, sl: 0, tp: 0, tr: false, opt: false,
  f: 20, l: 50, e: false,
  rn: 14, rl: 30, rh: 70,
  bn: 20, bk: 2,
  mf: 12, ms: 26, mg: 9,
  da: 100, de: 'm',
});

// [alt, üst] sınırlar; sayfa da aynı tabloyu giriş alanlarına yazar.
export const LIMITS = Object.freeze({
  cash: [10, 1e9], fee: [0, 5], slip: [0, 2], sl: [0, 90], tp: [0, 1000],
  f: [2, 200], l: [3, 400],
  rn: [2, 100], rl: [1, 49], rh: [51, 99],
  bn: [2, 200], bk: [0.5, 5],
  mf: [2, 100], ms: [3, 200], mg: [2, 100],
  da: [1, 1e6],
});

// Hangi stratejinin hangi ayarları kullandığı (paylaşılan adres yalnızca bunları taşır).
export const FIELDS = Object.freeze({
  ma: ['f', 'l', 'e'],
  rsi: ['rn', 'rl', 'rh'],
  bb: ['bn', 'bk'],
  macd: ['mf', 'ms', 'mg'],
  hold: [],
  dca: ['da', 'de'],
});

const TRADING = new Set(['ma', 'rsi', 'bb', 'macd']);
export const isTrading = (s) => TRADING.has(s);

function number(raw, key, decimals = 0) {
  const [lo, hi] = LIMITS[key];
  const text = String(raw ?? '').trim().replace(',', '.');
  if (!/^-?\d{1,12}(\.\d{1,6})?$/.test(text)) return DEFAULTS[key];
  const scale = 10 ** decimals;
  const v = Math.round(Number(text) * scale) / scale;
  return v < lo ? lo : v > hi ? hi : v;
}

const flag = (raw) => raw === '1' || raw === 'on' || raw === 'true' || raw === true;
const day = (raw) => (/^\d{4}-\d{2}-\d{2}$/.test(String(raw ?? '')) && !Number.isNaN(Date.parse(`${raw}T00:00:00Z`)) ? String(raw) : '');

// get: (ad) => değer | null. coins: seçilebilir coin kimlikleri (ilki varsayılan).
export function parseSpec(get, coins) {
  const pick = (name, allowed, fallback) => (allowed.includes(get(name)) ? get(name) : fallback);
  const spec = {
    c: pick('c', coins, coins[0]),
    tf: pick('tf', TIMEFRAMES, DEFAULTS.tf),
    s: pick('s', STRATEGIES, DEFAULTS.s),
    from: day(get('from')),
    to: day(get('to')),
    cash: number(get('cash'), 'cash', 2),
    fee: number(get('fee'), 'fee', 3),
    slip: number(get('slip'), 'slip', 3),
    sl: number(get('sl'), 'sl', 1),
    tp: number(get('tp'), 'tp', 1),
    tr: flag(get('tr')),
    opt: flag(get('opt')),
    f: number(get('f'), 'f'),
    l: number(get('l'), 'l'),
    e: flag(get('e')),
    rn: number(get('rn'), 'rn'),
    rl: number(get('rl'), 'rl'),
    rh: number(get('rh'), 'rh'),
    bn: number(get('bn'), 'bn'),
    bk: number(get('bk'), 'bk', 1),
    mf: number(get('mf'), 'mf'),
    ms: number(get('ms'), 'ms'),
    mg: number(get('mg'), 'mg'),
    da: number(get('da'), 'da', 2),
    de: pick('de', ['m', 'w'], DEFAULTS.de),
  };
  if (spec.from && spec.to && spec.from > spec.to) [spec.from, spec.to] = [spec.to, spec.from];
  // Hızlı pencere yavaştan küçük olmalı.
  if (spec.f > spec.l) [spec.f, spec.l] = [spec.l, spec.f];
  if (spec.f === spec.l) spec.l = spec.f + 1;
  if (spec.mf > spec.ms) [spec.mf, spec.ms] = [spec.ms, spec.mf];
  if (spec.mf === spec.ms) spec.ms = spec.mf + 1;
  // Zarar-kes yoksa «izleyen» seçeneğinin anlamı yoktur; al-tut ve düzenli alımda satış kuralı olmaz.
  if (!isTrading(spec.s)) { spec.sl = 0; spec.tp = 0; spec.opt = false; }
  if (!spec.sl) spec.tr = false;
  return spec;
}

// Paylaşılabilir adres: yalnızca seçili stratejinin ayarları ve varsayılandan farklı ortak ayarlar.
export function specQuery(spec, overrides = {}) {
  const s = { ...spec, ...overrides };
  const out = [['c', s.c], ['tf', s.tf], ['s', s.s]];
  for (const key of FIELDS[s.s]) out.push([key, typeof s[key] === 'boolean' ? (s[key] ? '1' : '') : s[key]]);
  for (const key of ['cash', 'fee', 'slip', 'sl', 'tp', 'from', 'to']) if (s[key] !== DEFAULTS[key]) out.push([key, s[key]]);
  if (s.tr) out.push(['tr', '1']);
  if (s.opt) out.push(['opt', '1']);
  return out.filter(([, v]) => v !== '' && v !== false).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
}

// Göstergenin ilk değer verdiği mum (bu mumdan önce kural çalışamaz).
export function warmup(spec) {
  switch (spec.s) {
    case 'ma': return spec.l - 1;
    case 'rsi': return spec.rn;
    case 'bb': return spec.bn - 1;
    case 'macd': return spec.ms + spec.mg - 2;
    default: return 0;
  }
}

// Kuralı bütün veri üzerinde hesaplar. Dönen diziler verinin tamamı uzunluğundadır; çağıran sınama
// dönemine göre keser. `overlays`: grafikte fiyatın üstüne, `panel`: ayrı alt grafiğe çizilenler.
export function buildSignals(spec, close) {
  switch (spec.s) {
    case 'ma': {
      const fast = movingAverage(close, spec.f, spec.e);
      const slow = movingAverage(close, spec.l, spec.e);
      return { entries: crossedAbove(fast, slow), exits: crossedBelow(fast, slow), overlays: { fast, slow } };
    }
    case 'rsi': {
      const line = rsi(close, spec.rn);
      return { entries: below(line, spec.rl), exits: above(line, spec.rh), panel: { rsi: line } };
    }
    case 'bb': {
      const bands = bollinger(close, spec.bn, spec.bk);
      return { entries: below(close, bands.lower), exits: above(close, bands.upper), overlays: bands };
    }
    case 'macd': {
      const m = macd(close, spec.mf, spec.ms, spec.mg, true);
      return { entries: crossedAbove(m.macd, m.signal), exits: crossedBelow(m.macd, m.signal), panel: m };
    }
    default:
      return { entries: new Uint8Array(close.length), exits: new Uint8Array(close.length) };
  }
}

const uniqueSorted = (list) => [...new Set(list)].sort((a, b) => a - b);

// Parametre taramasının eksenleri: yaygın değerler ve seçili değerin kendisi. `maxWindow`: verinin
// kaldırabileceği en uzun pencere (daha uzunları ızgaraya girmez).
export function sweepAxes(spec, maxWindow) {
  const fit = (list, own) => uniqueSorted([...list, own]).filter((v) => v <= maxWindow || v === own);
  switch (spec.s) {
    case 'ma':
      return {
        x: 'f', y: 'l',
        xs: fit([5, 10, 15, 20, 30, 40, 50], spec.f),
        ys: fit([20, 30, 50, 75, 100, 150, 200], spec.l),
        valid: (x, y) => x < y,
      };
    case 'rsi':
      return { x: 'rn', y: 'rl', xs: fit([7, 10, 14, 21, 28], spec.rn), ys: uniqueSorted([20, 25, 30, 35, 40, spec.rl]), valid: () => true };
    case 'bb':
      return { x: 'bn', y: 'bk', xs: fit([10, 15, 20, 30, 40, 50], spec.bn), ys: uniqueSorted([1, 1.5, 2, 2.5, 3, spec.bk]), valid: () => true };
    case 'macd':
      return {
        x: 'mf', y: 'ms',
        xs: fit([6, 8, 12, 16, 20], spec.mf),
        ys: fit([18, 26, 35, 50], spec.ms),
        valid: (x, y) => x < y,
      };
    default:
      return null;
  }
}
